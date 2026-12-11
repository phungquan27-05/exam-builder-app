import { requestJson } from './client';

/** Phần của `Submission` (web `lib/api/community.ts`) mà app dùng cho đề cộng đồng. */
export interface PublicExam {
  id: string;
  title: string;
  excerpt?: string;
  metadata: { subject?: string; grade?: number | string; examType?: string; [key: string]: unknown };
  questionCount: number;
  copyCount: number;
  viewCount?: number;
  authorName: string;
  authorAvatarUrl?: string;
  isSystem?: boolean;
  /** Ảnh WebP trang đầu, máy chủ dựng sẵn (chỉ đề đang hiện ở cộng đồng). Chưa có thì dùng `excerpt`. */
  previewUrl?: string;
  createdAt: string;
  reviewedAt: string | null;
}

export interface MetadataOption { value: string; label: string }
export interface MetadataOptions { subjects: MetadataOption[]; grades: number[]; examTypes: MetadataOption[] }

export type PublicExamSort = 'recommended' | 'newest' | 'popular';
export type SavedExamSort = 'recent' | 'oldest' | 'name';
export type ExamPage = { exams: PublicExam[]; total: number };

/** `subject`: mã môn; `grade`: "0" là đề không theo lớp. Rỗng là không lọc. */
export function listPublicExams(
  { search = '', subject = '', grade = '', sort = 'recommended', limit = 20, offset = 0 }:
  { search?: string; subject?: string; grade?: string; sort?: PublicExamSort; limit?: number; offset?: number },
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset), search });
  if (subject) params.set('subject', subject);
  if (grade) params.set('grade', grade);
  if (sort !== 'recommended') params.set('sort', sort);
  return requestJson<ExamPage>('GET', `/public-exams?${params}`, undefined, { signal });
}

export const getPublicExam = (id: string, signal?: AbortSignal) =>
  requestJson<{ exam: PublicExam }>('GET', `/public-exams/${encodeURIComponent(id)}`, undefined, { signal });

/** Sao đề về tài liệu của giáo viên; bản sao hiện ở Đề của tôi. */
export const copyPublicExam = (id: string) =>
  requestJson<{ document: { id: string; title: string } }>('POST', `/public-exams/${encodeURIComponent(id)}/copy`);

export const getMetadataOptions = (signal?: AbortSignal) =>
  requestJson<{ options: MetadataOptions }>('GET', '/community/options', undefined, { auth: false, signal });

/** URL CDN của bản PDF máy chủ in sẵn (lần đầu có người tải thì máy chủ in, mất vài giây). */
export async function publicExamPdfUrl(id: string) {
  const { url } = await requestJson<{ url: string }>('GET', `/public-exams/${encodeURIComponent(id)}/pdf`);
  return url;
}

export function listSavedExams(
  { search = '', sort = 'recent', limit = 20, offset = 0 }: { search?: string; sort?: SavedExamSort; limit?: number; offset?: number },
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({ search, sort, limit: String(limit), offset: String(offset) });
  return requestJson<ExamPage>('GET', `/saved-exams?${params}`, undefined, { signal });
}

export const getExamSaved = (id: string, signal?: AbortSignal) =>
  requestJson<{ saved: boolean }>('GET', `/saved-exams/${encodeURIComponent(id)}`, undefined, { signal });

export const setExamSaved = (id: string, saved: boolean) =>
  requestJson<{ saved: boolean }>(saved ? 'PUT' : 'DELETE', `/saved-exams/${encodeURIComponent(id)}`);
