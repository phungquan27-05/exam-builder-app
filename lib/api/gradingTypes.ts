/** Bản đề tại thời điểm lấy đáp án; không đổi theo các lần sửa trong trình soạn. */
export interface ExamPaper {
  content: string;
  documentId?: string;
  tabId?: string;
}

export interface ExamCode {
  code: string;
  /** Mỗi ký tự một câu, A–D. */
  answers: string;
  paper?: ExamPaper;
}

export interface ExamSource {
  documentId: string;
  title: string;
}

export interface ExamData {
  questionCount: number;
  /** Điểm tối đa của bài; kỳ thi tạo trước khi có mục này không có, tính là 10. */
  totalScore?: number;
  codes: ExamCode[];
  sources: ExamSource[];
}

export interface GradingStats {
  sheets: number;
  graded: number;
  needsReview: number;
  average: number | null;
  highest: number | null;
  lowest: number | null;
  lastSheetAt: string | null;
}

export interface GradingExam {
  id: string;
  title: string;
  data: ExamData;
  stats: GradingStats;
  createdAt: string;
  updatedAt: string;
}

export interface SheetData {
  layout?: 'compact';
  name: string;
  at: number;
  tier?: 'worker' | 'main' | 'server';
  ms?: number;
  fills: Record<string, number[]>;
  overrides: Record<string, string>;
  codeOverride?: string;
}

export interface GradingSheetRecord {
  id: string;
  studentId: string;
  code: string;
  score: number | null;
  needsReview: boolean;
  data: SheetData;
  execution?: {
    scanId: string;
    engine: string;
    tier: 'worker' | 'main' | 'server';
    ms: number;
    fallbackReason?: string;
    device: { kind?: string; os?: string };
  } | null;
  images?: { scanId: string; originalUrl: string; previewUrl?: string } | null;
  className?: string;
  studentName?: string;
  submissionLinkId?: string | null;
  createdAt?: string;
  updatedAt?: string;
}
