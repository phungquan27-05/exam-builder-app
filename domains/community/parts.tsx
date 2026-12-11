import { FileText } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import type { MetadataOptions, PublicExam } from '@/lib/api/community';
import { cn } from '@/lib/utils';
import { examSummary } from './examMeta';

/** Tỉ lệ tờ A4 (794 × 1123), dùng khi chưa biết cỡ thật của ảnh. */
export const PAGE_RATIO = 794 / 1123;

/** Tỉ lệ rộng/cao thật của ảnh; ảnh xem trước máy chủ dựng không phải lúc nào cũng đủ khổ A4. */
function useImageRatio(uri?: string) {
  const [size, setSize] = useState<{ uri: string; ratio: number } | null>(null);
  useEffect(() => {
    if (!uri) return;
    let active = true;
    Image.getSize(uri, (width, height) => {
      if (active && width > 0 && height > 0) setSize({ uri, ratio: width / height });
    }, () => {});
    return () => { active = false; };
  }, [uri]);
  return size && size.uri === uri ? size.ratio : null;
}

/**
 * Ảnh trang đầu của đề, luôn hiện đủ bề ngang (không xén hai bên).
 * `page`: khung cố định khổ A4, ảnh bám mép trên, phần thừa phía dưới bị cắt (thẻ trong danh sách).
 * `natural`: khung theo đúng tỉ lệ ảnh (trang chi tiết).
 * Chưa có ảnh hoặc ảnh lỗi thì hiện khung giấy trống có biểu tượng.
 */
export function ExamThumb({ uri, className, label, fit = 'page' }: {
  uri?: string; className?: string; label: string; fit?: 'page' | 'natural';
}) {
  const [failed, setFailed] = useState(false);
  const ratio = useImageRatio(uri);
  const showImage = Boolean(uri) && !failed;
  const frameRatio = fit === 'natural' && showImage ? ratio ?? PAGE_RATIO : PAGE_RATIO;

  return (
    <View className={cn('overflow-hidden rounded-lg border border-border bg-background', className)} style={{ aspectRatio: frameRatio }}>
      {showImage ? (
        <Image source={{ uri }} accessibilityLabel={label} resizeMode="contain" onError={() => setFailed(true)}
          style={{ width: '100%', aspectRatio: fit === 'natural' ? frameRatio : ratio ?? PAGE_RATIO }} />
      ) : (
        <View className="flex-1 items-center justify-center bg-muted">
          <Icon as={FileText} size={20} className="text-subtle" />
        </View>
      )}
    </View>
  );
}

export function ExamCard({ exam, options, onPress }: { exam: PublicExam; options?: MetadataOptions | null; onPress: () => void }) {
  const summary = examSummary(exam, options);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={exam.title}
      accessibilityHint={summary || undefined}
      className="flex-row gap-3.5 rounded-2xl border border-border bg-card p-3 active:bg-muted/70 web:hover:bg-muted/50 web:focus-visible:outline-ring"
      style={{ boxShadow: '0 1px 3px rgba(55, 53, 47, 0.03)' }}
    >
      <ExamThumb uri={exam.previewUrl} label={`Trang đầu ${exam.title}`} className="w-[62px] sm:w-[72px]" />
      <View className="min-w-0 flex-1 justify-between gap-1.5 py-0.5">
        <Text numberOfLines={2} className="text-[14.5px] leading-[20px] font-body-semibold">{exam.title || 'Đề không tên'}</Text>
        {summary ? <Text numberOfLines={1} className="text-[13px] leading-[18px] text-secondaryText">{summary}</Text> : null}
        <View className="flex-row items-center justify-between gap-2">
          <Text numberOfLines={1} className="min-w-0 flex-1 text-[12px] leading-[16px] text-subtle">{exam.authorName}</Text>
          <Text className="text-[12px] leading-[16px] text-subtle tabular-nums">{exam.copyCount.toLocaleString('vi-VN')} lượt chép</Text>
        </View>
      </View>
    </Pressable>
  );
}
