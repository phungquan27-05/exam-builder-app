import { router } from 'expo-router';
import { ArrowRight, DoorOpen, GraduationCap } from 'lucide-react-native';
import { useCallback } from 'react';
import { View } from 'react-native';
import { Screen } from '@/components/common/Screen';
import { ItemCard, ResourceState, Row, Rows, StatusPill } from '@/components/common/Surface';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { roomStatus } from '@/domains/rooms';
import { useRefreshOnFocus, useResource } from '@/hooks/useResource';
import { listRooms } from '@/lib/api/rooms';
import { useAppRole } from '@/lib/auth/role';
import { loadStudent } from '@/lib/auth/studentSession';
import { useSessionUser } from '@/lib/auth/useSessionUser';
import { HomeHeader } from './HomeHeader';
import { studentShortcuts, teacherRooms, teacherShortcuts } from './shortcuts';
import { ToolGrid } from './ToolGrid';

export function HomePage() {
  const { role } = useAppRole();
  const { user } = useSessionUser();
  if (!role || !user) return null;

  const teacher = role === 'teacher';
  const shortcuts = teacher ? teacherShortcuts : studentShortcuts;

  return (
    <Screen insetTop={false} className="max-w-none gap-5 px-0 pt-0 sm:px-0">
      <HomeHeader key={user.id} user={user} role={role} />
      <View className="mx-auto w-full max-w-[720px] gap-5 px-4 sm:px-8">
        <View className="gap-2.5">
          <Text variant="h2">{teacher ? 'Công cụ giảng dạy' : 'Học tập'}</Text>
          <ToolGrid items={shortcuts} />
        </View>
        {teacher ? <RecentRooms key={user.id} /> : <StudentClass key={user.id} userId={user.id} />}
      </View>
    </Screen>
  );
}

const loadRecentRooms = (signal: AbortSignal) => listRooms(signal, 2);

function RecentRooms() {
  const { data, loading, error, refresh } = useResource(loadRecentRooms);
  useRefreshOnFocus(refresh);
  const rooms = data?.rooms ?? [];
  const now = data?.serverNow ? Date.parse(data.serverNow) : Date.now();

  return <View className="gap-1.5">
    <View className="flex-row items-center justify-between gap-3">
      <Text variant="h2" className="flex-1">Phòng thi gần đây</Text>
      <Button variant="link" className="px-0" onPress={() => router.navigate(teacherRooms.path)} accessibilityLabel={teacherRooms.accessibilityLabel}>
        <Text className="text-[12.5px] font-body-medium text-accent-foreground">Tất cả</Text>
        <Icon as={ArrowRight} size={14} className="text-accent-foreground" />
      </Button>
    </View>
    <ResourceState loading={loading && !data} error={error} retry={refresh} />
    {data ? <View className="gap-2.5">{rooms.length ? rooms.map((room) => {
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
    }) : (
      <ItemCard
        icon={DoorOpen}
        title="Chưa có phòng thi"
        description="Dùng bộ đề có sẵn để mở phòng đầu tiên."
        onPress={() => router.push('/phong-thi/tao')}
      />
    )}</View> : null}
  </View>;
}

function StudentClass({ userId }: { userId: string }) {
  const load = useCallback((signal: AbortSignal) => loadStudent(userId, signal), [userId]);
  const { data, loading, error, refresh } = useResource(load);
  useRefreshOnFocus(refresh);

  return <View className="gap-2.5">
    <Text variant="h2">Hồ sơ lớp</Text>
    <ResourceState loading={loading && !data} error={error} retry={refresh} />
    {data ? <Rows><Row icon={GraduationCap} title={data.className ? `Lớp ${data.className}` : data.name}
      description={[data.teacher, `${data.assignments.length.toLocaleString('vi-VN')} đề thi`].filter(Boolean).join(' · ')}
      onPress={() => router.navigate({ pathname: '/exams', params: { section: 'assigned' } })} last /></Rows> :
      !loading && !error ? <Rows><Row icon={GraduationCap} title="Kết nối hồ sơ lớp"
        description="Dùng mã phòng và PIN để xem bài được giao." onPress={() => router.push('/student/link')} last /></Rows> : null}
  </View>;
}
