/** Kiểu dữ liệu Phòng thi, khớp `internal/service/rooms` ở backend. */

export type QKind = "mc" | "tf" | "sa" | "essay";
export type RoomMode = "homework" | "exam" | "practice";
export type Reveal = "submit" | "close" | "never";
export type Proctor = "off" | "light" | "full";
/** Học sinh thấy điểm, lời phê tự luận khi nào: ngay khi chấm, hay khi thầy cô bấm Trả bài. */
export type EssayReturn = "auto" | "manual";
export type Flag = "green" | "amber" | "red";

export interface RoomPart {
  title: string;
  intro?: string;
}

export interface RoomGroup {
  id: string;
  context: string;
}

/** Cờ soát của một câu sau khi AI đọc đề. */
export interface QuestionMeta {
  flag?: Flag;
  /** Lý do cờ, viết cho giáo viên đọc. */
  notes?: string[];
  /** Đáp án lấy từ đâu: file (bảng/đánh dấu), ai (AI giải), teacher (giáo viên chọn). */
  answerSource?: "file" | "ai" | "teacher" | "";
  /** Đáp án trong file khi khác với AI giải. */
  fileAnswer?: string;
  aiAnswer?: string;
  /** Các đáp số AI giải ra khi hai lần giải không khớp, để giáo viên chọn nhanh. */
  aiOptions?: string[];
  aiNote?: string;
  hasFigure?: boolean;
  confirmed?: boolean;
  /** Nhãn câu trên đề gốc ("Câu 3"). */
  label?: string;
  /** AI tách câu viết câu này khác đề gốc nhiều (có thể đã sửa quá tay): cần đối chiếu. */
  rewritten?: boolean;
  /** Lời giải lấy từ đâu: file (phần lời giải của đề), ai (AI viết), teacher (giáo viên sửa). */
  solutionSource?: "file" | "ai" | "teacher";
  /** AI xét câu này và thấy không cần lời giải (hoặc không chắc): lí do, để không hỏi lại. */
  solutionSkipped?: string;
}

export interface RoomQuestion {
  id: string;
  no: number;
  part: number;
  kind: QKind;
  groupId?: string;
  stem: string;
  options?: string[];
  pinned?: boolean[];
  statements?: string[];
  answer: string;
  points: number;
  explanation?: string;
  rubric?: string;
  lockOptions?: boolean;
  meta?: QuestionMeta;
}

export interface RoomContent {
  parts: RoomPart[];
  groups: RoomGroup[];
  questions: RoomQuestion[];
}

export interface RoomSettings {
  durationMin: number;
  lateJoinMin: number;
  maxAttempts: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showScore: Reveal;
  showAnswers: Reveal;
  proctor: Proctor;
  allowGuests: boolean;
  /** Phòng cũ không có trường này: hiểu là "auto". */
  essayReturn?: EssayReturn;
}

export const KIND_LABEL: Record<QKind, string> = {
  mc: "Trắc nghiệm",
  tf: "Đúng/Sai",
  sa: "Trả lời ngắn",
  essay: "Tự luận",
};

export const MODE_LABEL: Record<RoomMode, string> = {
  homework: "Bài tập về nhà",
  exam: "Thi thử",
  practice: "Luyện tập",
};

export const OPTION_KEYS = "ABCDEF";
export const STATEMENT_KEYS = "abcd";

/** Thang điểm câu đúng/sai của khung 2025 theo số ý đúng. */
export const TF_SCALE = [0, 0.1, 0.25, 0.5, 1];

export function formatScore(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "-";
  return (Math.round(value * 100) / 100).toLocaleString("vi-VN", { maximumFractionDigits: 2 });
}

/** Điểm thầy cô gõ: nhận cả 2,5 và 2.5; chưa thành số (rỗng, "2,") thì null. */
export function parseScore(text: string): number | null {
  const clean = text.trim().replace(/\s/g, "").replace(",", ".");
  if (!/^\d*\.?\d+$/.test(clean)) return null;
  return Math.round(Number(clean) * 100) / 100;
}

export function totalPoints(content: Pick<RoomContent, "questions">): number {
  return Math.round(content.questions.reduce((sum, q) => sum + (q.points || 0), 0) * 100) / 100;
}

/** Câu thiếu đáp án (trừ tự luận): phòng chỉ mở khi đủ. */
export function missingAnswers(content: Pick<RoomContent, "questions">): RoomQuestion[] {
  return content.questions.filter((q) => q.kind !== "essay" && !q.answer);
}
