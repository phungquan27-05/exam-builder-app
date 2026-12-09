import { router } from 'expo-router';
import { Share2, Users } from 'lucide-react-native';
import { useCallback, useRef, useState } from 'react';
import { Share, View } from 'react-native';
import { Action } from '@/components/common/Form';
import { BackButton, PageTitle, Screen } from '@/components/common/Screen';
import { Segmented } from '@/components/common/Segmented';
import { Empty, Notice, ResourceState, Row, Rows, Stats, StatusPill } from '@/components/common/Surface';
import { TeacherGate } from '@/components/common/TeacherGate';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useResource } from '@/hooks/useResource';
import { formatApiError } from '@/lib/api/client';
import { closeRoom, getRoom, reopenRoom } from '@/lib/api/rooms';
import { formatScore, MODE_LABEL } from '@/lib/api/roomTypes';
import { formatDate } from '@/lib/format';
import { openSite, roomLink } from '@/lib/web';
import { roomStatus } from './roomSettings';

const filters = [
  { label: 'Tất cả', value: 'all' }, { label: 'Đang làm', value: 'in_progress' }, { label: 'Đã nộp', value: 'submitted' },
] as const;

export function RoomDetailPage({ id }: { id: string }) {
  return <TeacherGate title="Phòng thi" description="Đăng nhập để xem bài làm của học sinh." detail><RoomDetail key={id} id={id} /></TeacherGate>;
}

function RoomDetail({ id }: { id: string }) {
  const load = useCallback((signal: AbortSignal) => getRoom(id, signal), [id]);
  const { data, loading, error, refresh } = useResource(load);
  const [filter, setFilter] = useState<typeof filters[number]['value']>('all');
  const [confirm, setConfirm] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [actionError, setActionError] = useState('');
  const active = useRef(false);
  const room = data?.detail.room;
  const status = room ? roomStatus(room, Date.parse(data.serverNow)) : null;
  const attempts = (data?.detail.attempts ?? []).filter((item) => filter === 'all' || item.status === filter);

  async function changeStatus() {
    if (active.current || !status) return;
    active.current = true;
    setUpdating(true);
    setActionError('');
    try {
      await (status.tone === 'closed' ? reopenRoom(id) : closeRoom(id));
      setConfirm(false);
      refresh();
    } catch (cause) {
      setActionError(formatApiError(cause));
    } finally {
      active.current = false;
      setUpdating(false);
    }
  }

  const shareMessage = room ? `${room.title}\nMã phòng: ${room.code}\n${roomLink(room.code)}` : '';

  return (
    <Screen detail refresh={refresh} refreshing={loading && Boolean(data)}>
      <BackButton label="Phòng thi" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
      <ResourceState loading={loading && !data} error={error} retry={refresh} />
      {room && status ? <>
        <PageTitle title={room.title} description={`${MODE_LABEL[room.mode]} · ${room.questions} câu · Mã phòng ${room.code}`} />
        <View className="flex-row flex-wrap items-center gap-2">
          <StatusPill label={status.label} tone={status.tone === 'live' ? 'done' : status.tone === 'soon' ? 'live' : 'muted'} />
          <Text className="text-[13px] text-subtle">Mở lúc {formatDate(room.opensAt, true)}</Text>
        </View>
        <Stats values={[
          { label: 'Đang làm', value: room.inProgress },
          { label: 'Đã nộp', value: room.submitted },
          { label: 'Điểm TB', value: formatScore(room.avgScore) },
        ]} />
        <View className="gap-2">
          <Button onPress={() => {
            if (typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function') {
              void navigator.clipboard.writeText(shareMessage).then(() => setActionError('')).catch(() => setActionError('Chưa sao chép được mã phòng.'));
            } else {
              void Share.share({ message: shareMessage }).catch((cause) => setActionError(formatApiError(cause)));
            }
          }}><Icon as={Share2} size={17} /><Text>Chia sẻ mã phòng</Text></Button>
          <Text selectable className="text-center text-[13px] text-accent-foreground">{roomLink(room.code)}</Text>
          {confirm ? <View className="gap-2 rounded-xl border border-border p-3">
            <Text>Đóng phòng sẽ dừng lượt vào mới. Xác nhận đóng phòng?</Text>
            <View className="flex-row gap-2">
              <Action variant="outline" className="flex-1" disabled={updating} onPress={() => setConfirm(false)}>Huỷ</Action>
              <Action variant="destructive" className="flex-1" disabled={updating || loading} onPress={() => void changeStatus()}>Đóng phòng</Action>
            </View>
          </View> : <Action variant="outline" disabled={updating || loading} onPress={() => status.tone === 'closed' ? void changeStatus() : setConfirm(true)}>
            {status.tone === 'closed' ? 'Mở lại phòng' : 'Đóng phòng'}
          </Action>}
          {actionError ? <Notice error>{actionError}</Notice> : null}
        </View>
        <View className="gap-3">
          <Text variant="h2">Bài làm của học sinh</Text>
          <Segmented label="Lọc bài làm" value={filter} options={filters} onChange={setFilter} />
          {attempts.length ? <Rows>{attempts.map((attempt, index) => <Row key={attempt.id} icon={Users} title={attempt.name}
            description={attempt.status === 'submitted' ? `Đã nộp · ${formatDate(attempt.submittedAt, true)}` : `Đang làm · lượt ${attempt.attemptNo}`}
            trailing={<Text className="font-body-semibold tabular-nums">{formatScore(attempt.score)}</Text>} last={index === attempts.length - 1} />)}</Rows>
            : <Empty icon={Users} title="Chưa có bài làm" description="Bài làm của học sinh sẽ xuất hiện khi các em tham gia phòng." />}
          <Action variant="outline" onPress={() => void openSite(`/phong-thi/${encodeURIComponent(id)}`)}>Mở quản lý đầy đủ trên web</Action>
        </View>
      </> : null}
    </Screen>
  );
}
