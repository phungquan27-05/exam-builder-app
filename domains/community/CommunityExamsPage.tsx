import { router } from 'expo-router';
import { ArrowDownUp, Bookmark, SearchX } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { SearchField } from '@/components/common/Form';
import { BackButton, PageTitle, Screen } from '@/components/common/Screen';
import { Segmented } from '@/components/common/Segmented';
import { Empty, ResourceState } from '@/components/common/Surface';
import { TeacherGate } from '@/components/common/TeacherGate';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useRefreshOnFocus, useResource } from '@/hooks/useResource';
import { formatApiError } from '@/lib/api/client';
import {
  getMetadataOptions, listPublicExams, listSavedExams,
  type ExamPage, type PublicExam, type PublicExamSort,
} from '@/lib/api/community';
import { FilterSelect } from './FilterSelect';
import { ExamCard } from './parts';

const PAGE = 20;
const ALL = '';
const NO_GRADE = '0';
type Section = 'explore' | 'saved';

const sections = [
  { value: 'explore', label: 'Khám phá' },
  { value: 'saved', label: 'Đã lưu' },
] as const;

const sorts: { value: PublicExamSort; label: string }[] = [
  { value: 'recommended', label: 'Gợi ý' },
  { value: 'newest', label: 'Mới nhất' },
  { value: 'popular', label: 'Phổ biến' },
];

export function CommunityExamsPage() {
  return (
    <TeacherGate detail title="Đề cộng đồng" description="Đăng nhập để xem, lưu và sao chép đề thầy cô chia sẻ.">
      <CommunityExams />
    </TeacherGate>
  );
}

const loadOptions = (signal: AbortSignal) => getMetadataOptions(signal).then((result) => result.options);

function CommunityExams() {
  const [section, setSection] = useState<Section>('explore');
  const [query, setQuery] = useState('');
  const search = useDebounced(query.trim(), 300);
  const [subject, setSubject] = useState(ALL);
  const [grade, setGrade] = useState(ALL);
  const [sort, setSort] = useState<PublicExamSort>('recommended');
  const options = useResource(loadOptions).data;

  const fetchPage = useCallback((offset: number, signal: AbortSignal) => section === 'saved'
    ? listSavedExams({ search, limit: PAGE, offset }, signal)
    : listPublicExams({ search, subject, grade, sort, limit: PAGE, offset }, signal), [grade, search, section, sort, subject]);
  const list = usePagedExams(fetchPage);
  // Quay lại từ trang đề: chỉ mục Đã lưu cần tải lại (có thể vừa bỏ lưu); Khám phá giữ nguyên các trang đã xem.
  const { reload } = list;
  useRefreshOnFocus(useCallback(() => { if (section === 'saved') reload(); }, [reload, section]));

  const subjectOptions = [{ value: ALL, label: 'Tất cả các môn' }, ...(options?.subjects ?? [])];
  const gradeOptions = [
    { value: ALL, label: 'Tất cả các lớp' },
    ...(options?.grades ?? []).filter((value) => value > 0).map((value) => ({ value: String(value), label: `Lớp ${value}`, short: String(value) })),
    { value: NO_GRADE, label: 'Không theo lớp' },
  ];
  const sortLabel = sorts.find((item) => item.value === sort)?.label ?? '';
  const nextSort = () => setSort(sorts[(sorts.findIndex((item) => item.value === sort) + 1) % sorts.length].value);
  const filtered = Boolean(search || subject || grade);

  function clearFilters() {
    setQuery('');
    setSubject(ALL);
    setGrade(ALL);
  }

  return (
    <Screen detail refresh={list.pull} refreshing={list.refreshing}>
      <BackButton label="Quay lại" />
      <PageTitle title="Đề cộng đồng" description="Đề thầy cô chia sẻ đã được duyệt. Lưu để xem lại, hoặc sao chép về để chỉnh sửa." />
      <Segmented label="Nguồn đề" value={section} options={sections} onChange={setSection} />
      <SearchField value={query} onChangeText={setQuery}
        placeholder={section === 'saved' ? 'Tìm trong đề đã lưu...' : 'Tìm đề theo tên, chủ đề...'} />

      {section === 'explore' && options ? (
        <View className="-mt-1.5 flex-row gap-2.5">
          <FilterSelect label="Môn" placeholder="Tất cả" allValue={ALL} value={subject} options={subjectOptions} onChange={setSubject} />
          <FilterSelect label="Lớp" placeholder="Tất cả" allValue={ALL} value={grade} options={gradeOptions} onChange={setGrade} />
        </View>
      ) : null}

      <View className="gap-2.5">
        {list.data ? (
          <View className="min-h-[44px] flex-row items-center justify-between gap-3">
            <Text className="text-[13px] text-subtle tabular-nums">{list.data.total.toLocaleString('vi-VN')} đề</Text>
            {section === 'explore' ? (
              <Button variant="ghost" size="sm" onPress={nextSort} className="-mr-2"
                accessibilityLabel={`Sắp xếp: ${sortLabel}. Bấm để đổi cách sắp xếp`}>
                <Icon as={ArrowDownUp} size={15} className="text-secondaryText" />
                <Text className="text-[13px] font-body-medium text-secondaryText">{sortLabel}</Text>
              </Button>
            ) : null}
          </View>
        ) : null}

        <ResourceState loading={list.loading && !list.data} error={list.error} retry={list.reload} />

        {list.data?.exams.length ? (
          <View className={list.loading ? 'gap-2.5 opacity-60' : 'gap-2.5'}>
            {list.data.exams.map((exam) => (
              <ExamCard key={exam.id} exam={exam} options={options}
                onPress={() => router.push({ pathname: '/cong-dong/[id]', params: { id: exam.id } })} />
            ))}
          </View>
        ) : list.data && !list.loading ? (
          section === 'saved' && !filtered ? (
            <Empty icon={Bookmark} title="Chưa lưu đề nào" description="Mở một đề ở Khám phá rồi bấm Lưu để xem lại nhanh ở đây."
              action="Khám phá đề" onPress={() => setSection('explore')} />
          ) : (
            <Empty icon={SearchX} title="Không tìm thấy đề" description="Thử bỏ bớt bộ lọc hoặc tìm bằng từ khác."
              action={filtered ? 'Xoá bộ lọc' : undefined} onPress={filtered ? clearFilters : undefined} />
          )
        ) : null}

        {list.moreError ? <ResourceState loading={false} error={list.moreError} retry={list.more} /> : null}
        {list.data && list.data.exams.length < list.data.total && !list.moreError ? (
          <Button variant="outline" disabled={list.loadingMore || list.loading} onPress={list.more}>
            <Text>{list.loadingMore ? 'Đang tải...' : 'Xem thêm đề'}</Text>
          </Button>
        ) : null}
      </View>
    </Screen>
  );
}

function useDebounced<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [delay, value]);
  return debounced;
}

/** Trang đầu tải lại mỗi khi bộ lọc đổi; "Xem thêm" nối tiếp trang sau vào cuối danh sách. */
function usePagedExams(fetchPage: (offset: number, signal: AbortSignal) => Promise<ExamPage>) {
  const loadFirst = useCallback((signal: AbortSignal) => fetchPage(0, signal), [fetchPage]);
  const first = useResource(loadFirst);
  const base = first.data;
  // Các trang nối thêm gắn với đúng trang đầu đã tải; trang đầu đổi (lọc, làm mới) thì tự bỏ.
  const [extra, setExtra] = useState<{ base: ExamPage; exams: PublicExam[]; total: number } | null>(null);
  const [more, setMore] = useState<{ base: ExamPage; loading: boolean; error: string } | null>(null);
  const [pulledFrom, setPulledFrom] = useState<ExamPage | null>(null);
  const controller = useRef<AbortController | null>(null);

  const appended = base && extra?.base === base ? extra : null;
  const moreState = base && more?.base === base ? more : null;
  const data = base ? { exams: mergeExams(base.exams ?? [], appended?.exams ?? []), total: appended?.total ?? base.total ?? 0 } : null;
  const count = data?.exams.length ?? 0;
  const loadingMore = Boolean(moreState?.loading);

  useEffect(() => () => controller.current?.abort(), [base]);

  const loadMore = useCallback(() => {
    if (!base || loadingMore) return;
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    setMore({ base, loading: true, error: '' });
    fetchPage(count, request.signal).then((page) => {
      if (request.signal.aborted) return;
      setExtra((previous) => ({
        base,
        exams: [...(previous?.base === base ? previous.exams : []), ...(page.exams ?? [])],
        total: page.total ?? base.total,
      }));
      setMore({ base, loading: false, error: '' });
    }).catch((cause) => {
      if (!request.signal.aborted) setMore({ base, loading: false, error: formatApiError(cause) });
    });
  }, [base, count, fetchPage, loadingMore]);

  const { refresh } = first;
  return {
    data,
    loading: first.loading,
    error: first.error,
    loadingMore,
    moreError: moreState?.error ?? '',
    more: loadMore,
    reload: refresh,
    /** Chỉ hiện vòng quay của RefreshControl khi người dùng kéo để làm mới, không hiện khi đổi bộ lọc. */
    refreshing: first.loading && pulledFrom !== null && pulledFrom === base,
    pull: useCallback(() => { setPulledFrom(base); refresh(); }, [base, refresh]),
  };
}

function mergeExams(head: PublicExam[], tail: PublicExam[]) {
  if (!tail.length) return head;
  const seen = new Set(head.map((exam) => exam.id));
  return [...head, ...tail.filter((exam) => !seen.has(exam.id))];
}
