import { router } from 'expo-router';
import { BookOpen, FileStack, Users } from 'lucide-react-native';
import { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';
import { Action, Field } from '@/components/common/Form';
import { BackButton, PageTitle, Screen } from '@/components/common/Screen';
import { Segmented } from '@/components/common/Segmented';
import { Empty, Notice, ResourceState, Row, Rows } from '@/components/common/Surface';
import { TeacherGate } from '@/components/common/TeacherGate';
import { Text } from '@/components/ui/text';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useResource } from '@/hooks/useResource';
import { formatApiError } from '@/lib/api/client';
import { createRoom, getRoomClass, getRoomSet, listRoomClasses, listRoomSets } from '@/lib/api/rooms';
import type { RoomMode } from '@/lib/api/roomTypes';
import { openSite } from '@/lib/web';
import { presetSettings } from './roomSettings';

const modes = [
  { label: 'Bài về nhà', value: 'homework' }, { label: 'Thi thử', value: 'exam' }, { label: 'Luyện tập', value: 'practice' },
] as const;

export function RoomSetupPage({ setId }: { setId?: string }) {
  return <TeacherGate title="Mở phòng thi" description="Đăng nhập để mở phòng từ bộ đề của thầy cô." detail>
    {setId ? <RoomForm setId={setId} key={setId} /> : <SetPicker />}
  </TeacherGate>;
}

function SetPicker() {
  const { data, loading, error, refresh } = useResource(listRoomSets);
  const sets = (data?.sets ?? []).filter((set) => set.status === 'ready');
  return <Screen detail>
    <BackButton label="Phòng thi" />
    <PageTitle title="Mở phòng thi" description="Chọn một bộ đề đã sẵn sàng để giao cho học sinh." />
    <ResourceState loading={loading && !data} error={error} retry={refresh} />
    {data && (sets.length ? <Rows>{sets.map((set, index) => <Row key={set.id} icon={FileStack} title={set.title}
      description={`${set.questionCount} câu`} last={index === sets.length - 1}
      onPress={() => router.push({ pathname: '/phong-thi/tao', params: { setId: set.id } })} />)}</Rows>
      : <Empty icon={FileStack} title="Chưa có bộ đề sẵn sàng" description="Tạo hoặc soát bộ đề trên web trước khi mở phòng." action="Mở Phòng thi trên web" onPress={() => void openSite('/phong-thi')} />)}
  </Screen>;
}

function RoomForm({ setId }: { setId: string }) {
  const load = useCallback(async (signal: AbortSignal) => {
    const [set, classes] = await Promise.all([getRoomSet(setId, signal), listRoomClasses(signal)]);
    return { set: set.set, classes: classes.classes ?? [] };
  }, [setId]);
  const { data, loading, error, refresh } = useResource(load);
  const [title, setTitle] = useState<string | null>(null);
  const [mode, setMode] = useState<RoomMode>('homework');
  const [classIds, setClassIds] = useState<string[]>([]);
  const [actionError, setActionError] = useState('');
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  async function submit() {
    if (!data || savingRef.current) return;
    const name = (title ?? data.set.title).trim();
    if (!name) { setActionError('Nhập tên phòng.'); return; }
    savingRef.current = true;
    setSaving(true);
    setActionError('');
    try {
      const closes = new Date();
      closes.setDate(closes.getDate() + 3);
      closes.setHours(22, 0, 0, 0);
      const { room } = await createRoom({
        setId, title: name, mode, classIds, opensAt: null,
        closesAt: mode === 'exam' ? null : closes.toISOString(),
        settings: { ...presetSettings(mode), allowGuests: classIds.length === 0 },
      });
      router.replace({ pathname: '/phong-thi/[id]', params: { id: room.id } });
    } catch (cause) {
      setActionError(formatApiError(cause));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return <Screen detail>
    <BackButton label="Chọn bộ đề" />
    <PageTitle title="Thiết lập phòng" description={data?.set.title} />
    <ResourceState loading={loading && !data} error={error} retry={refresh} />
    {data && (data.set.status === 'ready' ? <>
      <Field label="Tên phòng" value={title ?? data.set.title} onChangeText={setTitle} maxLength={200} />
      <View className="gap-2"><Text variant="h2">Hình thức</Text><Segmented label="Hình thức phòng thi" value={mode} options={modes} onChange={setMode} /></View>
      {data.classes.length ? <View className="gap-2">
        <Text variant="h2">Lớp được tham gia</Text>
        <ToggleGroup type="multiple" value={classIds} onValueChange={setClassIds} accessibilityLabel="Chọn lớp" className="w-full flex-wrap gap-1.5">
          {data.classes.map((item) => <ToggleGroupItem key={item.id} value={item.id} className="h-11 rounded-md border border-border px-3">
            <Text className="text-sm">{item.name}</Text>
          </ToggleGroupItem>)}
        </ToggleGroup>
      </View> : null}
      <Notice>{`Phòng mở ngay ${mode === 'exam' ? 'với thời gian làm 60 phút' : 'và đóng lúc 22:00 sau 3 ngày'}. ${classIds.length ? 'Chỉ học sinh trong lớp đã chọn được vào.' : 'Học sinh có mã phòng có thể vào.'}`}</Notice>
      {actionError ? <Notice error>{actionError}</Notice> : null}
      <Action disabled={saving} onPress={() => void submit()}>{saving ? 'Đang mở phòng…' : 'Mở phòng'}</Action>
    </> : <Notice error>Bộ đề cần được soát trước khi mở phòng. Hãy mở bộ đề trên web để kiểm tra.</Notice>)}
  </Screen>;
}

export function RoomSetPage({ id }: { id: string }) {
  return <TeacherGate title="Bộ đề" description="Đăng nhập để xem bộ đề." detail><RoomSetDetail key={id} id={id} /></TeacherGate>;
}

function RoomSetDetail({ id }: { id: string }) {
  const load = useCallback((signal: AbortSignal) => getRoomSet(id, signal), [id]);
  const { data, loading, error, refresh } = useResource(load);
  return <Screen detail refresh={refresh} refreshing={loading && Boolean(data)}>
    <BackButton label="Bộ đề" />
    <ResourceState loading={loading && !data} error={error} retry={refresh} />
    {data ? <>
      <PageTitle title={data.set.title} description={`${data.set.questionCount} câu · ${data.set.rooms} phòng`} />
      {data.set.status === 'ready' ? <Action onPress={() => router.push({ pathname: '/phong-thi/tao', params: { setId: id } })}>Mở phòng từ bộ đề</Action> : null}
      <Action variant="outline" onPress={() => void openSite(`/phong-thi/bo-de/${encodeURIComponent(id)}`)}>Soát câu hỏi trên web</Action>
    </> : null}
  </Screen>;
}

export function RoomClassPage({ id }: { id: string }) {
  return <TeacherGate title="Lớp học" description="Đăng nhập để xem danh sách lớp." detail><ClassDetail id={id} key={id} /></TeacherGate>;
}

function ClassDetail({ id }: { id: string }) {
  const load = useCallback((signal: AbortSignal) => getRoomClass(id, signal), [id]);
  const { data, loading, error, refresh } = useResource(load);
  const students = data?.students ?? [];
  return <Screen detail refresh={refresh} refreshing={loading && Boolean(data)}>
    <BackButton label="Lớp học" />
    <ResourceState loading={loading && !data} error={error} retry={refresh} />
    {data ? <>
      <PageTitle title={data.class.name} description={`${students.length} học sinh`} />
      {students.length ? <Rows>{students.map((item, index) => <Row key={item.id} icon={Users} title={item.name} last={index === students.length - 1} />)}</Rows>
        : <Empty icon={BookOpen} title="Lớp chưa có học sinh" description="Thêm học sinh trong phần quản lý lớp trên web." />}
      <Action variant="outline" onPress={() => void openSite(`/phong-thi/lop/${encodeURIComponent(id)}`)}>Quản lý lớp trên web</Action>
    </> : null}
  </Screen>;
}
