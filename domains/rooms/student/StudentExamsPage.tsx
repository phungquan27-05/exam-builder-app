import { router } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { ClipboardList, DoorOpen, FileCheck2, GraduationCap, Link2 } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { Action } from '@/components/common/Form';
import { PageTitle, Screen } from '@/components/common/Screen';
import { Segmented, SegmentedPanel } from '@/components/common/Segmented';
import { Empty, Notice, ResourceState, Row, Rows, StatusPill } from '@/components/common/Surface';
import { Text } from '@/components/ui/text';
import { useRefreshOnFocus, useResource } from '@/hooks/useResource';
import { formatApiError } from '@/lib/api/client';
import { formatScore, MODE_LABEL } from '@/lib/api/roomTypes';
import type { PublicRoom, StudentAttempt } from '@/lib/api/student';
import { loadStudent } from '@/lib/auth/studentSession';
import { useSessionUser } from '@/lib/auth/useSessionUser';
import { formatDate } from '@/lib/format';
import { roomLink } from '@/lib/web';

const sections = [{ value: 'assigned', label: 'Bài được giao' }, { value: 'submitted', label: 'Đã nộp' }] as const;
type Section = typeof sections[number]['value'];

const roomStatus = {
  upcoming: { label: 'Sắp mở', tone: 'muted' },
  open: { label: 'Đang mở', tone: 'done' },
  late: { label: 'Nộp muộn', tone: 'warn' },
  closed: { label: 'Đã đóng', tone: 'muted' },
} as const;

function assignmentStatus(room: PublicRoom, attempts: StudentAttempt[]) {
  return attempts.some((attempt) => attempt.status === 'in_progress')
    ? { label: 'Đang làm', tone: 'live' } as const : roomStatus[room.state];
}

function resultStatus(attempt: StudentAttempt) {
  if (attempt.revisionStatus === 'assigned') return { label: 'Cần sửa bài', tone: 'warn' } as const;
  if (attempt.revisionStatus === 'submitted') return { label: 'Đã nộp bài sửa', tone: 'live' } as const;
  if (attempt.score !== undefined) return { label: `${formatScore(attempt.score)} / ${formatScore(attempt.maxScore)}`, tone: 'done' } as const;
  return { label: attempt.waiting ? 'Chờ trả bài' : attempt.pending ? 'Chờ chấm' : 'Đã nộp', tone: 'muted' } as const;
}

export function StudentExamsPage({ section }: { section: Section }) {
  const { user } = useSessionUser();
  return user ? <Exams key={user.id} userId={user.id} section={section} /> : null;
}

function Exams({ userId, section }: { userId: string; section: Section }) {
  const load = useCallback((signal: AbortSignal) => loadStudent(userId, signal), [userId]);
  const { data: student, loading, error, refresh } = useResource(load);
  useRefreshOnFocus(refresh);
  const [openError, setOpenError] = useState('');
  const assignments = student?.assignments ?? [];
  const due = assignments.filter(({ room, attempts }) => {
    const submitted = attempts.filter((attempt) => attempt.status === 'submitted').length;
    return room.state !== 'closed' && (room.maxAttempts < 1 || submitted < room.maxAttempts || attempts.some((attempt) => attempt.status === 'in_progress'));
  });
  const submitted = assignments.flatMap(({ room, attempts }) => attempts
    .filter((attempt) => attempt.status === 'submitted')
    .map((attempt) => ({ room, attempt })))
    .sort((a, b) => (b.attempt.submittedAt ?? '').localeCompare(a.attempt.submittedAt ?? ''));

  function open(url: string) {
    setOpenError('');
    void openBrowserAsync(url).catch((cause) => setOpenError(formatApiError(cause)));
  }

  return (
    <Screen refresh={refresh} refreshing={Boolean(student) && loading}>
      <PageTitle title="Đề thi" description="Theo dõi bài được giao và kết quả đã nộp." />
      <Action onPress={() => router.push('/join-room')}>Nhập mã phòng</Action>
      <ResourceState loading={loading && !student} error={error} retry={refresh} />
      {openError ? <Notice error>{openError}</Notice> : null}
      {!student && !loading && !error ? <Empty icon={GraduationCap} title="Kết nối hồ sơ lớp"
        description="Dùng mã phòng và mã PIN của em để xem đề thi đã giao trong lớp."
        action="Kết nối hồ sơ" onPress={() => router.push('/student/link')} /> : null}
      {student ? <>
        <Rows><Row icon={GraduationCap} title={student.name}
          description={[student.className && `Lớp ${student.className}`, student.teacher].filter(Boolean).join(' · ')} last /></Rows>
        <Segmented label="Danh sách đề thi" value={section} options={sections} onChange={(value) => router.setParams({ section: value })} />
        <SegmentedPanel activeKey={section} index={sections.findIndex((item) => item.value === section)}>
          {section === 'assigned' ? (due.length ? <Rows>{due.map(({ room, attempts }, index) => (
            <Row key={room.code} icon={DoorOpen} title={room.title}
              description={[MODE_LABEL[room.mode], `${room.questions} câu`, room.durationMin > 0 && `${room.durationMin} phút`].filter(Boolean).join(' · ')}
              trailing={<StatusPill {...assignmentStatus(room, attempts)} />} last={index === due.length - 1}
              onPress={() => open(roomLink(room.code))} />
          ))}</Rows> : <Empty icon={ClipboardList} title="Chưa có bài cần làm"
            description="Khi thầy cô giao bài cho lớp, đề thi sẽ xuất hiện ở đây." />)
            : (submitted.length ? <Rows>{submitted.map(({ room, attempt }, index) => (
              <Row key={attempt.id} icon={FileCheck2} title={room.title}
                description={formatDate(attempt.submittedAt, true) || 'Đã nộp bài'}
                trailing={<StatusPill {...resultStatus(attempt)} />} last={index === submitted.length - 1}
                onPress={() => router.push({ pathname: '/student/results/[id]', params: { id: attempt.id } })} />
            ))}</Rows> : <Empty icon={FileCheck2} title="Chưa nộp bài" description="Kết quả sẽ xuất hiện sau khi em nộp bài." />)}
        </SegmentedPanel>
        <Text className="text-[12.5px] leading-[18px] text-subtle">Khi mở phòng thi trên trình duyệt, em có thể được hỏi lại mã PIN của lớp.</Text>
        <View className="gap-2">
          <Rows><Row icon={Link2} title="Đổi hồ sơ lớp" onPress={() => router.push('/student/link')} last /></Rows>
        </View>
      </> : null}
    </Screen>
  );
}
