import { router } from 'expo-router';
import { ClipboardCheck, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Action, SearchField } from '@/components/common/Form';
import { BackButton, PageTitle, Screen } from '@/components/common/Screen';
import { Empty, ResourceState, Row, Rows, Stats, StatusPill } from '@/components/common/Surface';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useRefreshOnFocus, useResource } from '@/hooks/useResource';
import { listGradingExams } from '@/lib/api/grading';
import { formatScore } from '@/lib/api/roomTypes';
import { TeacherGate } from '@/components/common/TeacherGate';
import { fold } from '@/lib/format';

export function GradingPage() {
  return <TeacherGate detail title="Chấm trắc nghiệm" description="Đăng nhập để quản lý kỳ thi và kết quả chấm."><GradingExams /></TeacherGate>;
}

function GradingExams() {
  const { data, loading, error, refresh } = useResource(listGradingExams);
  useRefreshOnFocus(refresh);
  const [query, setQuery] = useState('');
  const all = data?.exams ?? [];
  const exams = all.filter((exam) => fold(exam.title).includes(fold(query.trim())));

  return <Screen detail refresh={refresh} refreshing={loading && Boolean(data)}>
    <BackButton label="Quay lại" />
    <PageTitle title="Chấm trắc nghiệm" description="Quản lý kỳ thi và chấm phiếu trả lời A–D." />
    {data ? <Stats values={[
      { label: 'Kỳ thi', value: data.total },
      { label: 'Phiếu đã chấm', value: all.reduce((sum, item) => sum + item.stats.graded, 0) },
      { label: 'Cần soát', value: all.reduce((sum, item) => sum + item.stats.needsReview, 0) },
    ]} /> : null}
    <Button onPress={() => router.push('/grading/tao')}><Icon as={Plus} size={17} /><Text>Tạo kỳ thi</Text></Button>
    <SearchField value={query} onChangeText={setQuery} placeholder="Tìm kỳ thi..." accessibilityLabel="Tìm kỳ thi" />
    <ResourceState loading={loading && !data} error={error} retry={refresh} />
    {data && (exams.length ? <Rows>{exams.map((exam, index) => <Row key={exam.id} icon={ClipboardCheck} title={exam.title}
      description={`${exam.data.questionCount} câu · ${exam.stats.sheets} phiếu · TB ${formatScore(exam.stats.average)}`}
      trailing={exam.stats.needsReview ? <StatusPill label={`${exam.stats.needsReview} cần soát`} tone="warn" /> : undefined}
      last={index === exams.length - 1}
      onPress={() => router.push({ pathname: '/grading/[id]', params: { id: exam.id } })} />)}</Rows> :
      <Empty icon={ClipboardCheck} title={query.trim() ? 'Không tìm thấy kỳ thi' : 'Chưa có kỳ thi'}
        description={query.trim() ? 'Thử tìm theo tên khác.' : 'Tạo một kỳ thi và nhập đáp án để bắt đầu chấm phiếu.'} />)}
    <Action variant="link" onPress={() => router.push('/grading/huong-dan')}>Xem hướng dẫn chụp phiếu</Action>
  </Screen>;
}
