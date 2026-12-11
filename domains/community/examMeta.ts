import type { MetadataOptions, PublicExam } from '@/lib/api/community';

const SLUG_MAX = 80;

/** Giống `slugify` ở web (`lib/community/examUrl.ts`): chữ thường không dấu, nối bằng "-". */
export function slugify(text: string) {
  const slug = text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (slug.length <= SLUG_MAX) return slug;
  const cut = slug.slice(0, SLUG_MAX + 1);
  return cut.slice(0, cut.lastIndexOf('-') > 20 ? cut.lastIndexOf('-') : SLUG_MAX).replace(/-+$/, '');
}

/** Đường dẫn trang đề trên web: `/exams/<tên không dấu>-<mã đề>`. */
export function examWebPath(exam: { id: string; title: string }): `/${string}` {
  const slug = slugify(exam.title);
  return `/exams/${slug ? `${slug}-` : ''}${exam.id.toLowerCase()}`;
}

export function examGrade(exam: Pick<PublicExam, 'metadata'>) {
  const grade = Number(exam.metadata?.grade);
  return Number.isInteger(grade) && grade > 0 ? grade : 0;
}

export function subjectLabel(options: MetadataOptions | null | undefined, value: unknown) {
  if (typeof value !== 'string' || !value) return '';
  return options?.subjects.find((item) => item.value === value)?.label ?? '';
}

export function examTypeLabel(options: MetadataOptions | null | undefined, value: unknown) {
  if (typeof value !== 'string' || !value) return '';
  return options?.examTypes.find((item) => item.value === value)?.label ?? '';
}

/** "Toán · Lớp 10 · 40 câu": phần nào thiếu thì bỏ. */
export function examSummary(exam: PublicExam, options?: MetadataOptions | null) {
  const grade = examGrade(exam);
  return [
    subjectLabel(options, exam.metadata?.subject),
    grade ? `Lớp ${grade}` : '',
    exam.questionCount > 0 ? `${exam.questionCount.toLocaleString('vi-VN')} câu` : '',
  ].filter(Boolean).join(' · ');
}
