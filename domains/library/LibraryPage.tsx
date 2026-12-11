import { router } from 'expo-router';
import { FileText, FolderOpen } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { Action, SearchField } from '@/components/common/Form';
import { BackButton, PageTitle, Screen } from '@/components/common/Screen';
import { Empty, Notice, ResourceState, Row, Rows, StatusPill } from '@/components/common/Surface';
import { TeacherGate } from '@/components/common/TeacherGate';
import { Text } from '@/components/ui/text';
import { useRefreshOnFocus, useResource } from '@/hooks/useResource';
import { formatApiError } from '@/lib/api/client';
import { getLibraryDocument, listLibrary, type LibraryDocument } from '@/lib/api/library';
import { fold, formatDate } from '@/lib/format';
import { openSite } from '@/lib/web';

const statuses = {
  queued: { label: 'Đang chờ', tone: 'muted' },
  processing: { label: 'Đang đọc', tone: 'live' },
  ready: { label: 'Đã đọc', tone: 'done' },
  failed: { label: 'Đọc lỗi', tone: 'warn' },
} as const;

function metadata(doc: LibraryDocument) {
  return [doc.format.toUpperCase(), doc.subject, doc.grade && `Lớp ${doc.grade}`, doc.pageCount > 0 && `${doc.pageCount} trang`]
    .filter(Boolean).join(' · ');
}

export function LibraryPage() {
  return <TeacherGate detail title="Kho tài liệu" description="Đăng nhập để xem tài liệu đã lưu trên web."><LibraryList /></TeacherGate>;
}

function LibraryList() {
  const { data, loading, error, refresh } = useResource(listLibrary);
  useRefreshOnFocus(refresh);
  const [query, setQuery] = useState('');
  const search = fold(query.trim());
  const docs = (data?.documents ?? []).filter((doc) => fold(`${doc.name} ${doc.originalName} ${doc.subject}`).includes(search));

  return (
    <Screen detail refresh={refresh} refreshing={Boolean(data) && loading}>
      <BackButton label="Quay lại" />
      <PageTitle title="Kho tài liệu" description="Đề mẫu, ma trận và tài liệu tham khảo đã lưu trên Soạn Đề Thi." />
      <SearchField value={query} onChangeText={setQuery} placeholder="Tìm tài liệu..." accessibilityLabel="Tìm tài liệu" />
      <ResourceState loading={loading && !data} error={error} retry={refresh} />
      {docs.length ? <Rows>{docs.map((doc, index) => (
        <Row key={doc.id} icon={FileText} title={doc.name} description={metadata(doc)}
          trailing={<StatusPill {...statuses[doc.status]} />} last={index === docs.length - 1}
          onPress={() => router.push({ pathname: '/library/[id]', params: { id: doc.id } })} />
      ))}</Rows> : data ? <Empty icon={FolderOpen}
        title={search ? 'Không tìm thấy tài liệu' : 'Kho tài liệu còn trống'}
        description={search ? 'Thử tìm bằng tên tệp hoặc tên môn khác.' : 'Tài liệu đã tải lên từ web sẽ xuất hiện ở đây.'} /> : null}
    </Screen>
  );
}

export function LibraryDetailPage({ id }: { id: string }) {
  return <TeacherGate detail title="Tài liệu" description="Đăng nhập để xem tài liệu."><Document id={id} /></TeacherGate>;
}

function Document({ id }: { id: string }) {
  const load = useCallback((signal: AbortSignal) => getLibraryDocument(id, signal), [id]);
  const { data, loading, error, refresh } = useResource(load);
  const [openError, setOpenError] = useState('');
  const doc = data?.document;

  return (
    <Screen detail>
      <BackButton label="Kho tài liệu" onPress={() => router.canGoBack() ? router.back() : router.replace('/library')} />
      <PageTitle title={doc?.name || 'Tài liệu'} description={doc && metadata(doc)} />
      <ResourceState loading={loading} error={error} retry={refresh} />
      {doc ? <>
        <View className="flex-row flex-wrap items-center gap-2">
          <StatusPill {...statuses[doc.status]} />
          <Text className="text-[12.5px] leading-[18px] text-subtle">{formatDate(doc.updatedAt)}</Text>
        </View>
        {doc.errorMessage ? <Notice error>{doc.errorMessage}</Notice> : null}
        {doc.summary ? <View className="gap-2"><Text variant="h2">Tóm tắt</Text><Text selectable className="leading-[21px]">{doc.summary}</Text></View> : null}
        {doc.content ? <View className="gap-2">
          <Text variant="h2">Nội dung đã đọc</Text>
          <Text selectable className="leading-[21px]">{doc.content.length > 3000 ? `${doc.content.slice(0, 3000)}…` : doc.content}</Text>
        </View> : null}
        {openError ? <Notice error>{openError}</Notice> : null}
        <Action variant="outline" onPress={() => {
          setOpenError('');
          void openSite(`/library/${encodeURIComponent(id)}`).catch((cause) => setOpenError(formatApiError(cause)));
        }}>Mở tài liệu trên web</Action>
      </> : null}
    </Screen>
  );
}
