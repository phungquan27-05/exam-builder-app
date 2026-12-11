import { FileText, FolderOpen } from 'lucide-react-native';
import { useState } from 'react';
import { SearchField } from '@/components/common/Form';
import { BackButton, PageTitle, Screen } from '@/components/common/Screen';
import { Empty, Notice, ResourceState, Row, Rows } from '@/components/common/Surface';
import { TeacherGate } from '@/components/common/TeacherGate';
import { useRefreshOnFocus, useResource } from '@/hooks/useResource';
import { formatApiError } from '@/lib/api/client';
import { listExamDocuments } from '@/lib/api/documents';
import { fold, formatDate } from '@/lib/format';
import { openSite } from '@/lib/web';

export function MyExamsPage() {
  return <TeacherGate detail title="Đề thi của tôi" description="Đăng nhập để xem đề của bạn."><ExamDocuments /></TeacherGate>;
}

function ExamDocuments() {
  const { data, loading, error, refresh } = useResource(listExamDocuments);
  useRefreshOnFocus(refresh);
  const [query, setQuery] = useState('');
  const [openError, setOpenError] = useState('');
  const search = fold(query.trim());
  const exams = (data?.documents ?? []).filter((doc) => fold(doc.title).includes(search));

  return <Screen detail refresh={refresh} refreshing={loading && Boolean(data)}>
    <BackButton label="Quay lại" />
    <PageTitle title="Đề thi của tôi" description="Đề bạn soạn hoặc sao chép về. Chọn một đề để mở trên web." />
    <SearchField value={query} onChangeText={setQuery} placeholder="Tìm theo tên đề..." accessibilityLabel="Tìm theo tên đề" />
    <ResourceState loading={loading && !data} error={error} retry={refresh} />
    {openError ? <Notice error>{openError}</Notice> : null}
    {exams.length ? <Rows>{exams.map((doc, index) => (
      <Row key={doc.id} icon={FileText} title={doc.title || 'Đề không tên'} description={formatDate(doc.updatedAt, true)}
        last={index === exams.length - 1} onPress={() => {
          setOpenError('');
          void openSite(`/doc/${encodeURIComponent(doc.id)}`).catch((cause) => setOpenError(formatApiError(cause)));
        }} />
    ))}</Rows> : data ? <Empty icon={FolderOpen} title={search ? 'Không tìm thấy đề' : 'Chưa có đề nào'}
      description={search ? 'Thử tìm bằng tên khác.' : 'Đề soạn trên web hoặc sao chép từ Đề cộng đồng sẽ hiện ở đây.'} /> : null}
  </Screen>;
}
