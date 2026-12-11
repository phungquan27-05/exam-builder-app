import { router } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { Action } from '@/components/common/Form';
import { BackButton, PageTitle, Screen } from '@/components/common/Screen';
import { Notice, ResourceState, Row, Rows, Stats } from '@/components/common/Surface';
import { Text } from '@/components/ui/text';
import { useResource } from '@/hooks/useResource';
import { formatApiError } from '@/lib/api/client';
import { formatScore } from '@/lib/api/roomTypes';
import { loadStudentResult } from '@/lib/auth/studentSession';
import { useSessionUser } from '@/lib/auth/useSessionUser';
import { formatDate } from '@/lib/format';
import { roomLink } from '@/lib/web';

export function StudentResultPage({ id }: { id: string }) {
  const { user } = useSessionUser();
  return user ? <Result id={id} userId={user.id} /> : null;
}

function Result({ id, userId }: { id: string; userId: string }) {
  const load = useCallback((signal: AbortSignal) => loadStudentResult(userId, id, signal), [id, userId]);
  const { data: result, loading, error, refresh } = useResource(load);
  const [openError, setOpenError] = useState('');
  const score = result?.essayWaiting ? result.autoScore : result?.score;
  const max = result?.essayWaiting ? result.autoMax : result?.room.maxScore;

  return (
    <Screen detail>
      <BackButton label="Đề thi" onPress={() => router.canGoBack() ? router.back() : router.replace({ pathname: '/exams', params: { section: 'submitted' } })} />
      <PageTitle title={result?.room.title || 'Kết quả'} description={result?.room.teacher} />
      <ResourceState loading={loading} error={error} retry={refresh} />
      {result ? <>
        <Stats values={[
          { label: result.essayWaiting ? 'Điểm trắc nghiệm' : 'Điểm', value: result.showScore && score !== undefined ? `${formatScore(score)} / ${formatScore(max)}` : '—' },
          { label: 'Đã trả lời', value: `${result.answered} / ${result.room.questions}` },
        ]} />
        <Rows>
          <Row title="Trạng thái" description={result.status === 'submitted' ? 'Đã nộp bài' : 'Đang làm'} last={!result.submittedAt} />
          {result.submittedAt ? <Row title="Nộp lúc" description={formatDate(result.submittedAt, true)} last /> : null}
        </Rows>
        {!result.showScore && result.status === 'submitted' ? <Notice>Điểm sẽ hiển thị khi thầy cô công bố kết quả.</Notice> : null}
        {result.showScore && result.essayWaiting ? <Notice>Thầy cô chưa trả điểm phần tự luận.</Notice> : null}
        {result.showScore && !result.essayWaiting && result.essayPending > 0 ? <Notice>{`Còn ${result.essayPending} câu tự luận chờ chấm.`}</Notice> : null}
        {result.showScore && result.comment ? <View className="gap-2">
          <Text variant="h2">Nhận xét của thầy cô</Text><Text selectable className="leading-[21px]">{result.comment}</Text>
        </View> : null}
        {result.revision ? <Notice>{result.revision.submittedAt ? 'Em đã nộp bài sửa.' : 'Thầy cô yêu cầu sửa bài. Mở phòng trên cổng học sinh để nộp lại.'}</Notice> : null}
        {openError ? <Notice error>{openError}</Notice> : null}
        <Action variant="outline" onPress={() => {
          setOpenError('');
          void openBrowserAsync(roomLink(result.room.code)).catch((cause) => setOpenError(formatApiError(cause)));
        }}>Mở phòng trên cổng học sinh</Action>
      </> : null}
    </Screen>
  );
}
