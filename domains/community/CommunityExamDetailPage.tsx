import { openBrowserAsync } from 'expo-web-browser';
import { Bookmark, BookmarkCheck, Copy, Download, ExternalLink, PencilLine } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { BackButton, Screen } from '@/components/common/Screen';
import { Notice, ResourceState, Stats } from '@/components/common/Surface';
import { TeacherGate } from '@/components/common/TeacherGate';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useResource } from '@/hooks/useResource';
import { ApiError, formatApiError } from '@/lib/api/client';
import {
  copyPublicExam, getExamSaved, getMetadataOptions, getPublicExam, publicExamPdfUrl, setExamSaved,
  type PublicExam,
} from '@/lib/api/community';
import { formatDate } from '@/lib/format';
import { openSite } from '@/lib/web';
import { examGrade, examTypeLabel, examWebPath, subjectLabel } from './examMeta';
import { ExamThumb } from './parts';

export function CommunityExamDetailPage({ id }: { id: string }) {
  return (
    <TeacherGate detail title="Đề cộng đồng" description="Đăng nhập để xem, lưu và sao chép đề thầy cô chia sẻ.">
      <ExamDetail id={id} />
    </TeacherGate>
  );
}

const loadOptions = (signal: AbortSignal) => getMetadataOptions(signal).then((result) => result.options);

function ExamDetail({ id }: { id: string }) {
  const load = useCallback((signal: AbortSignal) => getPublicExam(id, signal).then((result) => result.exam), [id]);
  const { data: exam, loading, error, refresh } = useResource(load);
  const options = useResource(loadOptions).data;

  if (!exam) {
    return (
      <Screen detail>
        <BackButton label="Đề cộng đồng" />
        <ResourceState loading={loading} error={error} retry={refresh} />
      </Screen>
    );
  }

  const grade = examGrade(exam);
  const tags = [
    subjectLabel(options, exam.metadata?.subject),
    grade ? `Lớp ${grade}` : '',
    examTypeLabel(options, exam.metadata?.examType),
  ].filter(Boolean);
  const byline = [exam.authorName, exam.reviewedAt ? `Duyệt ${formatDate(exam.reviewedAt)}` : formatDate(exam.createdAt)]
    .filter(Boolean).join(' · ');

  return (
    <Screen detail refresh={refresh} refreshing={loading}>
      <BackButton label="Đề cộng đồng" />
      <View className="gap-2">
        {tags.length ? (
          <View className="flex-row flex-wrap gap-1.5">
            {tags.map((tag) => (
              <View key={tag} className="rounded-md bg-[#f1f1ef] px-2 py-[3px]">
                <Text className="text-[12px] leading-[16px] font-body-medium">{tag}</Text>
              </View>
            ))}
          </View>
        ) : null}
        <Text variant="h1">{exam.title || 'Đề không tên'}</Text>
        {byline ? <Text className="text-[13px] leading-[18px] text-subtle">{byline}</Text> : null}
      </View>

      <Stats values={[
        { label: 'Câu hỏi', value: exam.questionCount.toLocaleString('vi-VN') },
        { label: 'Lượt chép', value: exam.copyCount.toLocaleString('vi-VN') },
        ...(exam.viewCount !== undefined ? [{ label: 'Lượt xem', value: exam.viewCount.toLocaleString('vi-VN') }] : []),
      ]} />

      <ExamActions exam={exam} />
    </Screen>
  );
}

/** Ảnh trang đầu máy chủ dựng sẵn, hiện đủ bề ngang theo đúng tỉ lệ ảnh. */
function Preview({ exam }: { exam: PublicExam }) {
  if (exam.previewUrl) {
    return (
      <View className="items-center rounded-2xl border border-border bg-muted p-3 sm:p-5">
        <ExamThumb uri={exam.previewUrl} fit="natural" label={`Trang đầu ${exam.title}`} className="w-full max-w-[520px] rounded-md" />
      </View>
    );
  }
  if (!exam.excerpt) return null;
  return (
    <View className="rounded-2xl border border-border bg-card px-4 py-3.5">
      <Text className="text-[14px] leading-[22px]" numberOfLines={16}>{exam.excerpt}</Text>
    </View>
  );
}

function ExamActions({ exam }: { exam: PublicExam }) {
  const [saved, setSaved] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [copying, setCopying] = useState(false);
  const [copiedId, setCopiedId] = useState('');
  const [pdfBusy, setPdfBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getExamSaved(exam.id, controller.signal)
      .then((result) => { if (!controller.signal.aborted) setSaved(result.saved); })
      .catch(() => { if (!controller.signal.aborted) setSaved(false); });
    return () => controller.abort();
  }, [exam.id]);

  async function toggleSaved() {
    if (saved === null || saving) return;
    const next = !saved;
    setSaved(next);
    setSaving(true);
    setMessage(null);
    try {
      setSaved((await setExamSaved(exam.id, next)).saved);
    } catch (cause) {
      setSaved(!next);
      setMessage({ text: `${next ? 'Chưa lưu được đề' : 'Chưa bỏ lưu được đề'}. ${formatApiError(cause)}`, error: true });
    } finally {
      setSaving(false);
    }
  }

  async function copy() {
    if (copying) return;
    setCopying(true);
    setMessage(null);
    try {
      const { document } = await copyPublicExam(exam.id);
      setCopiedId(document.id);
      setMessage({ text: 'Đã sao chép vào Đề của tôi. Mở trên web để chỉnh sửa, đổi mã đề hoặc in.' });
    } catch (cause) {
      setMessage({ text: formatApiError(cause), error: true });
    } finally {
      setCopying(false);
    }
  }

  async function downloadPdf() {
    if (pdfBusy) return;
    setPdfBusy(true);
    setMessage(null);
    try {
      await openBrowserAsync(await publicExamPdfUrl(exam.id));
    } catch (cause) {
      const busy = cause instanceof ApiError && (cause.status === 429 || cause.status === 503);
      setMessage({
        text: busy
          ? 'Máy chủ đang in nhiều đề. Thử lại sau ít phút, hoặc mở trên web để in bằng trình duyệt.'
          : `${formatApiError(cause)} Bạn có thể mở trên web để tải PDF.`,
        error: true,
      });
    } finally {
      setPdfBusy(false);
    }
  }

  function openOnWeb(path: `/${string}`) {
    setMessage(null);
    void openSite(path).catch((cause) => setMessage({ text: formatApiError(cause), error: true }));
  }

  return (
    <View className="gap-2.5">
      {copiedId ? (
        <Button onPress={() => openOnWeb(`/doc/${encodeURIComponent(copiedId)}`)} accessibilityLabel="Mở bản sao để chỉnh sửa trên web">
          <Icon as={PencilLine} size={17} className="text-primary-foreground" />
          <Text>Mở bản sao để chỉnh sửa</Text>
        </Button>
      ) : (
        <Button onPress={copy} disabled={copying} accessibilityLabel="Sao chép đề về Đề của tôi">
          <Icon as={Copy} size={17} className="text-primary-foreground" />
          <Text>{copying ? 'Đang sao chép...' : 'Sao chép về Đề của tôi'}</Text>
        </Button>
      )}
      <View className="flex-row gap-2.5">
        <Button variant="outline" className="flex-1" onPress={toggleSaved} disabled={saved === null || saving}
          accessibilityLabel={saved ? 'Bỏ lưu đề' : 'Lưu đề'} accessibilityState={{ checked: Boolean(saved) }}>
          <Icon as={saved ? BookmarkCheck : Bookmark} size={17} className={saved ? 'text-accent-foreground' : 'text-foreground'} />
          <Text>{saved ? 'Đã lưu' : 'Lưu'}</Text>
        </Button>
        <Button variant="outline" className="flex-1" onPress={downloadPdf} disabled={pdfBusy} accessibilityLabel="Tải bản PDF của đề">
          <Icon as={Download} size={17} className="text-foreground" />
          <Text>{pdfBusy ? 'Đang in PDF...' : 'Tải PDF'}</Text>
        </Button>
      </View>
      {message ? <Notice error={message.error}>{message.text}</Notice> : null}
      <View className="mt-2.5 gap-2.5">
        <Preview exam={exam} />
        <Button variant="outline" onPress={() => openOnWeb(examWebPath(exam))} accessibilityLabel="Xem toàn bộ đề trên web">
          <Icon as={ExternalLink} size={17} className="text-foreground" />
          <Text>Xem toàn bộ đề trên web</Text>
        </Button>
      </View>
    </View>
  );
}
