import { router } from 'expo-router';
import { BookOpen, ChevronRight, DoorOpen, FileStack, Plus, ScanLine, Users } from 'lucide-react-native';
import { useState } from 'react';
import { Image, View } from 'react-native';
import { Action, Field } from '@/components/common/Form';
import { PageTitle, Screen } from '@/components/common/Screen';
import { Segmented } from '@/components/common/Segmented';
import { Empty, ResourceState, Row, Rows, Stats, StatusPill } from '@/components/common/Surface';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useRefreshOnFocus, useResource } from '@/hooks/useResource';
import { getRoomWorkspace } from '@/lib/api/rooms';
import { MODE_LABEL } from '@/lib/api/roomTypes';
import { useSessionUser } from '@/lib/auth/useSessionUser';
import { fold } from '@/lib/format';
import { matchesQuery } from './roomFilter';
import { roomStatus } from './roomSettings';

const sections = [
  { value: 'rooms', label: 'Phòng thi' },
  { value: 'sets', label: 'Bộ đề' },
  { value: 'classes', label: 'Lớp học' },
] as const;
type Section = typeof sections[number]['value'];

export function RoomsPage() {
  const { user, ready } = useSessionUser();

  return (
    <Screen>
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <Image source={require('@/assets/app-512.png')} accessibilityIgnoresInvertColors style={{ width: 29, height: 29, borderRadius: 7 }} />
          <Text className="font-body-semibold text-[15px]">Soạn Đề Thi</Text>
        </View>
        <Button variant="ghost" className="px-2" onPress={() => router.navigate('/profile')}>
          <Text className="text-[13px]">{user ? 'Tài khoản' : 'Hồ sơ'}</Text>
          <Icon as={ChevronRight} size={14} />
        </Button>
      </View>
      <PageTitle title="Phòng thi" description="Tổ chức thi, giao bài và theo dõi bài làm của học sinh." />
      {!ready ? <ResourceState loading error="" retry={() => {}} /> : user ? <TeacherRooms key={user.id} /> : <GuestRooms />}
    </Screen>
  );
}

function GuestRooms() {
  return (
    <>
      <View className="gap-4 overflow-hidden rounded-2xl border border-border bg-muted p-5 sm:p-6">
        <View className="size-12 items-center justify-center rounded-xl border border-border bg-background">
          <Icon as={DoorOpen} size={24} className="text-foreground" />
        </View>
        <View className="gap-1.5">
          <Text className="font-display text-[29px] leading-9">Phòng thi của tôi</Text>
          <Text className="text-secondaryText leading-6">Đăng nhập để mở phòng từ bộ đề, gửi mã cho học sinh và xem bài đã nộp.</Text>
        </View>
        <Action className="self-start px-5" onPress={() => router.push('/login')}>Đăng nhập</Action>
      </View>
      <View className="gap-3">
        <Text variant="h2">Tham gia</Text>
        <Rows>
          <Row icon={BookOpen} title="Vào phòng bằng mã" description="Nhập mã phòng thầy cô đã gửi" onPress={() => router.push('/join-room')} />
          <Row icon={ScanLine} title="Quét mã QR" description="Mở link phòng thi hoặc trò chơi" onPress={() => router.push('/scan')} last />
        </Rows>
      </View>
    </>
  );
}

function TeacherRooms() {
  const [section, setSection] = useState<Section>('rooms');
  const [query, setQuery] = useState('');
  const { data, loading, error, refresh } = useResource(getRoomWorkspace);
  useRefreshOnFocus(refresh);
  const now = data?.serverNow ? Date.parse(data.serverNow) : Date.now();
  const rooms = data?.rooms.filter((room) => matchesQuery(room, query)) ?? [];
  const sets = data?.sets.filter((set) => fold(set.title).includes(fold(query.trim()))) ?? [];
  const classes = data?.classes.filter((item) => fold(item.name).includes(fold(query.trim()))) ?? [];
  const empty = section === 'rooms' ? !rooms.length : section === 'sets' ? !sets.length : !classes.length;

  return (
    <>
      {data ? <Stats values={[
        { label: 'Phòng thi', value: data.rooms.length },
        { label: 'Đang mở', value: data.rooms.filter((room) => roomStatus(room, now).tone === 'live').length },
        { label: 'Bài đã nộp', value: data.rooms.reduce((sum, room) => sum + room.submitted, 0) },
      ]} /> : null}
      <Segmented label="Mục phòng thi" value={section} options={sections} onChange={(value) => { setSection(value); setQuery(''); }} />
      <Field label={section === 'rooms' ? 'Tìm tên hoặc mã phòng' : section === 'sets' ? 'Tìm bộ đề' : 'Tìm lớp học'} value={query} onChangeText={setQuery} returnKeyType="search" />
      <Button onPress={() => router.push('/phong-thi/tao')}><Icon as={Plus} size={17} /><Text>Mở phòng từ bộ đề</Text></Button>
      <ResourceState loading={loading && !data} error={error} retry={refresh} />
      {data && (empty ? (
        <Empty icon={DoorOpen} title={query.trim() ? 'Không tìm thấy kết quả' : 'Chưa có dữ liệu'}
          description={query.trim() ? 'Thử tìm theo tên khác.' : 'Bộ đề, lớp học và các phòng đã tạo trên web sẽ xuất hiện ở đây.'} />
      ) : <Rows>
        {section === 'rooms' && rooms.map((room, index) => {
          const status = roomStatus(room, now);
          return <Row key={room.id} icon={DoorOpen} title={room.title}
            description={`${room.code} · ${MODE_LABEL[room.mode]} · ${room.submitted} bài nộp`}
            trailing={<StatusPill label={status.label} tone={status.tone === 'closed' ? 'muted' : status.tone === 'live' ? 'done' : 'live'} />}
            last={index === rooms.length - 1} onPress={() => router.push({ pathname: '/phong-thi/[id]', params: { id: room.id } })} />;
        })}
        {section === 'sets' && sets.map((set, index) => (
          <Row key={set.id} icon={FileStack} title={set.title} description={`${set.questionCount} câu · ${set.rooms} phòng`}
            trailing={<StatusPill label={set.status === 'ready' ? 'Sẵn sàng' : 'Cần soát'} tone={set.status === 'ready' ? 'done' : 'warn'} />}
            last={index === sets.length - 1}
            onPress={() => router.push({ pathname: '/phong-thi/bo-de/[id]', params: { id: set.id } })} />
        ))}
        {section === 'classes' && classes.map((item, index) => (
          <Row key={item.id} icon={Users} title={item.name} description={[item.subject, `${item.students} học sinh`].filter(Boolean).join(' · ')}
            last={index === classes.length - 1}
            onPress={() => router.push({ pathname: '/phong-thi/lop/[id]', params: { id: item.id } })} />
        ))}
      </Rows>)}
    </>
  );
}
