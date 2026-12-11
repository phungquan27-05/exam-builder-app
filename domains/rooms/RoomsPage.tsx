import { router } from 'expo-router';
import { DoorOpen, FileStack, Plus, Users } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { SearchField } from '@/components/common/Form';
import { Screen } from '@/components/common/Screen';
import { Segmented, SegmentedPanel } from '@/components/common/Segmented';
import { Empty, ItemCard, ResourceState, Stats, StatusPill } from '@/components/common/Surface';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useRefreshOnFocus, useResource } from '@/hooks/useResource';
import { getRoomWorkspace } from '@/lib/api/rooms';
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
  const { user } = useSessionUser();
  return <Screen>
    <View className="flex-row items-center justify-between gap-3">
      <Text variant="h1">Phòng thi</Text>
      {user ? (
        <Button
          size="sm"
          className="h-9 rounded-xl px-3 sm:h-9"
          onPress={() => router.push('/phong-thi/tao')}
        >
          <Icon as={Plus} size={15} className="text-primary-foreground" />
          <Text className="text-[13px] font-body-medium text-primary-foreground">Mở phòng thi</Text>
        </Button>
      ) : null}
    </View>
    {user ? <TeacherRooms key={user.id} /> : null}
  </Screen>;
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
      <SegmentedPanel activeKey={section} index={sections.findIndex((item) => item.value === section)} className="gap-5">
        <SearchField
          value={query}
          onChangeText={setQuery}
          placeholder={section === 'rooms' ? 'Tìm tên hoặc mã phòng...' : section === 'sets' ? 'Tìm bộ đề...' : 'Tìm lớp học...'}
          accessibilityLabel={section === 'rooms' ? 'Tìm tên hoặc mã phòng' : section === 'sets' ? 'Tìm bộ đề' : 'Tìm lớp học'}
        />
        <ResourceState loading={loading && !data} error={error} retry={refresh} />
        {data && (empty ? (
          <Empty icon={DoorOpen} title={query.trim() ? 'Không tìm thấy kết quả' : 'Chưa có dữ liệu'}
            description={query.trim() ? 'Thử tìm theo tên khác.' : 'Bộ đề, lớp học và các phòng đã tạo trên web sẽ xuất hiện ở đây.'} />
        ) : <View className="gap-2.5">
          {section === 'rooms' && rooms.map((room) => {
            const status = roomStatus(room, now);
            return (
              <ItemCard
                key={room.id}
                icon={DoorOpen}
                title={room.title}
                description={`${room.submitted.toLocaleString('vi-VN')} bài đã nộp`}
                badge={
                  <StatusPill
                    label={status.label}
                    tone={status.tone === 'live' ? 'done' : status.tone === 'soon' ? 'live' : 'muted'}
                  />
                }
                onPress={() => router.push({ pathname: '/phong-thi/[id]', params: { id: room.id } })}
              />
            );
          })}
          {section === 'sets' && sets.map((set) => (
            <ItemCard
              key={set.id}
              icon={FileStack}
              title={set.title}
              description={`${set.questionCount} câu · ${set.rooms} phòng`}
              badge={
                <StatusPill
                  label={set.status === 'ready' ? 'Sẵn sàng' : 'Cần soát'}
                  tone={set.status === 'ready' ? 'done' : 'warn'}
                />
              }
              onPress={() => router.push({ pathname: '/phong-thi/bo-de/[id]', params: { id: set.id } })}
            />
          ))}
          {section === 'classes' && classes.map((item) => (
            <ItemCard
              key={item.id}
              icon={Users}
              title={item.name}
              description={[item.subject, `${item.students} học sinh`].filter(Boolean).join(' · ')}
              onPress={() => router.push({ pathname: '/phong-thi/lop/[id]', params: { id: item.id } })}
            />
          ))}
        </View>)}
      </SegmentedPanel>
    </>
  );
}
