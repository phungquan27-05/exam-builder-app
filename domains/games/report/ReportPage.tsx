import { Gamepad2, ListChecks, Users } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Action } from '@/components/common/Form';
import { BackButton, PageTitle, Screen } from '@/components/common/Screen';
import { Segmented, SegmentedPanel } from '@/components/common/Segmented';
import { Empty, ResourceState, Row, Rows, Stats, StatusPill } from '@/components/common/Surface';
import { TeacherGate } from '@/components/common/TeacherGate';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { useResource } from '@/hooks/useResource';
import { getGameReport } from '@/lib/api/games';
import { formatScore } from '@/lib/api/roomTypes';
import { openSite } from '@/lib/web';
import { readAssignSettings } from '../assign/settings';
import { buildReport } from './aggregate';
import { percent } from './format';
import { MODE_LABEL, shortDate, statusView } from './labels';

const sections = [
  { value: 'questions', label: 'Câu hỏi' }, { value: 'players', label: 'Học sinh' }, { value: 'teams', label: 'Đội chơi' },
] as const;

export function ReportPage({ id }: { id: string }) {
  return <TeacherGate title="Báo cáo trò chơi" description="Đăng nhập để xem báo cáo của lớp." detail><Report id={id} key={id} /></TeacherGate>;
}

function Report({ id }: { id: string }) {
  const load = useCallback(async (signal: AbortSignal) => {
    const response = await getGameReport(id, signal);
    if (!response.session) throw new Error('Không tìm thấy lượt chơi này.');
    return { session: response.session, model: buildReport(response) };
  }, [id]);
  const { data, loading, error, refresh } = useResource(load);
  const [section, setSection] = useState<typeof sections[number]['value']>('questions');
  const [expanded, setExpanded] = useState('');
  const { session, model } = data ?? {};
  const status = session ? statusView(session.mode, session.status, readAssignSettings(session.settingsJson).deadline, Date.now()) : null;
  const needingHelp = useMemo(() => new Set(model?.needHelp.map((player) => player.id)), [model]);

  return <Screen detail refresh={refresh} refreshing={loading && Boolean(data)}>
    <BackButton label="Phân tích trò chơi" />
    <ResourceState loading={loading && !data} error={error} retry={refresh} />
    {session && model ? <>
      <PageTitle title={session.title || 'Hoạt động tương tác'} description={[MODE_LABEL[session.mode], shortDate(session.createdAt)].filter(Boolean).join(' · ')} />
      {status?.label ? <View className="items-start"><StatusPill {...status} /></View> : null}
      <Stats values={[
        { label: 'Đã tham gia', value: model.started },
        { label: 'Hoàn thành', value: model.finished },
        { label: 'Tỉ lệ đúng', value: percent(model.avgRate) },
      ]} />
      {model.hardest ? <Rows>
        <Row icon={ListChecks} title={`Câu cần ôn lại · Câu ${model.hardest.no}`} description={model.hardest.text}
          trailing={<StatusPill label={percent(model.hardest.rate)} tone="warn" />} last
          onPress={() => { setSection('questions'); setExpanded(model.hardest?.id ?? ''); }} />
      </Rows> : null}
      <Segmented label="Chi tiết báo cáo" value={section} options={sections} onChange={(value) => { setSection(value); setExpanded(''); }} />
      <SegmentedPanel activeKey={section} index={sections.findIndex((item) => item.value === section)}>
        {section === 'questions' && (model.items.length ? <Rows>{model.items.map((item, index) => {
          const open = expanded === item.id;
          return <View key={item.id}>
            <Row title={`Câu ${item.no}`} description={item.text || 'Câu hỏi'}
              trailing={<StatusPill label={percent(item.rate)} tone={item.rate !== null && item.rate < 0.5 ? 'warn' : 'muted'} />}
              last={index === model.items.length - 1 && !open} onPress={() => setExpanded(open ? '' : item.id)} />
            {open ? <View className="gap-3 border-b border-border bg-muted p-4">
              <Text className="text-sm">{item.correct}/{item.answered} lượt trả lời đúng</Text>
              <Progress value={Math.round((item.rate ?? 0) * 100)} accessibilityLabel="Tỉ lệ trả lời đúng" />
              {item.answerText ? <Text className="text-sm text-secondaryText">Đáp án: {item.answerText}</Text> : null}
              {item.choices.map((choice) => <View key={choice.key} className="flex-row items-start justify-between gap-3">
                <Text className="flex-1 text-sm" numberOfLines={3}>{choice.label}</Text>
                <StatusPill label={`${choice.count} lượt`} tone={choice.correct ? 'done' : 'muted'} />
              </View>)}
            </View> : null}
          </View>;
        })}</Rows> : <Empty icon={Gamepad2} title="Chưa có số liệu câu hỏi" description="Kết quả sẽ hiện khi có câu trả lời." />)}
        {section === 'players' && (model.players.length ? <Rows>{model.players.map((player, index) => (
          <Row key={player.id} icon={Users} title={player.name}
            description={`${player.correct}/${player.answered} câu đúng · ${formatScore(player.score)} điểm`}
            trailing={<StatusPill label={needingHelp.has(player.id) ? 'Cần hỗ trợ' : percent(player.rate)} tone={needingHelp.has(player.id) ? 'warn' : 'muted'} />}
            last={index === model.players.length - 1} />
        ))}</Rows> : <Empty icon={Users} title="Chưa có học sinh" description="Lượt chơi chưa ghi nhận kết quả cá nhân." />)}
        {section === 'teams' && (model.teams.length ? <Rows>{model.teams.map((team, index) => (
          <Row key={team.id} icon={Users} title={team.name} description={`${formatScore(team.score)} điểm`} last={index === model.teams.length - 1} />
        ))}</Rows> : <Empty icon={Users} title="Chưa có đội chơi" description="Điểm theo đội sẽ xuất hiện nếu lượt chơi có chia đội." />)}
      </SegmentedPanel>
      <Action variant="outline" onPress={() => void openSite(`/tro-choi/bao-cao/${encodeURIComponent(id)}`)}>Mở báo cáo đầy đủ trên web</Action>
    </> : null}
  </Screen>;
}
