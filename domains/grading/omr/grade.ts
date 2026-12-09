/**
 * Từ độ đậm từng ô ra câu trả lời của học sinh, rồi chấm theo bảng đáp án. Phần này luôn
 * chạy trên máy (rẻ), kể cả khi việc đọc ảnh phải nhờ máy chủ, nên hai đường cho cùng
 * một kết quả.
 */

import { gradableItems, type AnswerKeyCode, type AnswerKeyItem } from "@/lib/answer-key/tnmaker";
import { fieldId, SHORT_ANSWER_CELLS, STUDENT_ID_DIGITS, TRUE_FALSE_STATEMENTS, type Field, type SheetConfig, type SheetTemplate } from "./layout.ts";

/** Ô đậm từ mức này coi như đã tô. */
export const MARK_FILL = 0.45;
/** Ô đậm trong khoảng này là tô mờ hoặc tẩy chưa sạch: vẫn lấy nếu là ô duy nhất, nhưng gắn cờ. */
export const LOW_FILL = 0.22;

export type FieldStatus = "ok" | "blank" | "multiple" | "uncertain";

export interface FieldReading {
  /** Giá trị ô được tô; rỗng khi để trống hoặc tô nhiều ô. */
  value: string;
  status: FieldStatus;
}

export function readField(field: Field, fills: number[] | undefined): FieldReading {
  if (!fills || fills.length !== field.bubbles.length) return { value: "", status: "blank" };
  const order = fills.map((_, i) => i).sort((a, b) => fills[b] - fills[a]);
  const top = fills[order[0]] ?? 0;
  const second = fills[order[1]] ?? 0;
  const value = field.bubbles[order[0]].v;
  if (top >= MARK_FILL) {
    if (second < MARK_FILL) return { value, status: second >= LOW_FILL ? "uncertain" : "ok" };
    // Hai ô cùng đậm: thường là tẩy chưa sạch nếu một ô nhạt hẳn.
    return top - second >= 0.3 ? { value, status: "uncertain" } : { value: "", status: "multiple" };
  }
  if (top >= LOW_FILL && second < LOW_FILL * 0.6) return { value, status: "uncertain" };
  return { value: "", status: "blank" };
}

export type SheetReadings = Record<string, FieldReading>;

/** Đọc mọi trường; `overrides` là chỗ giáo viên sửa tay (giá trị rỗng = để trống). */
export function readSheet(template: SheetTemplate, fills: Record<string, number[]>, overrides: Record<string, string> = {}): SheetReadings {
  const out: SheetReadings = {};
  for (const field of template.fields) {
    const manual = overrides[field.id];
    out[field.id] = manual !== undefined ? { value: manual, status: manual ? "ok" : "blank" } : readField(field, fills[field.id]);
  }
  return out;
}

// ---- Thang điểm ----

export interface ScoringConfig {
  /** Điểm mỗi câu phần I. */
  choice: number;
  /** Điểm trừ mỗi câu phần I làm sai (0 = không trừ). */
  choicePenalty: number;
  /** Điểm tối đa mỗi câu phần II. */
  trueFalse: number;
  /** `bgd`: đúng 1/2/3/4 ý được 10%/25%/50%/100% điểm câu (quy chế 2025); `statement`: chia đều mỗi ý. */
  trueFalseMode: "bgd" | "statement";
  /** Điểm mỗi câu phần III. */
  shortAnswer: number;
  /** Quy tổng điểm về thang này (ví dụ 10); null thì giữ điểm thô. */
  scaleTo: number | null;
}

export const DEFAULT_SCORING: ScoringConfig = {
  choice: 0.25,
  choicePenalty: 0,
  trueFalse: 1,
  trueFalseMode: "bgd",
  shortAnswer: 0.5,
  scaleTo: 10,
};

const BGD_TRUE_FALSE = [0, 0.1, 0.25, 0.5, 1];

/** Cấu hình phiếu suy ra từ bảng đáp án (mọi mã đề cùng cấu trúc, lấy theo mã đầu). */
export function sheetConfigFor(codes: AnswerKeyCode[]): SheetConfig {
  const items = codes[0]?.items ?? [];
  const count = (kind: AnswerKeyItem["kind"]) => items.filter((item) => item.kind === kind).length;
  const longest = Math.max(3, ...codes.map((entry) => entry.code.length));
  return { choice: count("choice"), trueFalse: count("trueFalse"), shortAnswer: count("shortAnswer"), codeDigits: Math.min(4, longest) };
}

// ---- Chấm ----

export type QuestionStatus = "correct" | "wrong" | "partial" | "blank" | "multiple";
export type Part = "choice" | "trueFalse" | "shortAnswer";

export interface QuestionResult {
  part: Part;
  /** Số thứ tự câu trong phần, như in trên phiếu. */
  number: number;
  /** Nhãn câu trong đề ("Câu 13"). */
  label: string;
  expected: string;
  /** Học sinh tô: "B", "ĐS_Đ" (`_` ý bỏ trống, `*` tô nhiều), "-1,5". */
  got: string;
  status: QuestionStatus;
  points: number;
  max: number;
  /** Có ô tô mờ, nên xem lại. */
  uncertain: boolean;
  /** Các trường của câu, để màn xem lại tô màu và sửa tay. */
  fields: string[];
}

export interface SheetGrade {
  studentId: string;
  /** Mã đề đọc được trên phiếu. */
  code: string;
  /** Mã đề dùng để chấm; null khi chưa biết chấm theo mã nào. */
  keyCode: string | null;
  questions: QuestionResult[];
  /** Điểm cuối (đã quy thang 10 nếu chọn). */
  score: number | null;
  raw: number;
  max: number;
  correct: number;
  wrong: number;
  blank: number;
  uncertain: number;
  /** Trường mã số (SBD, mã đề) đọc không chắc chắn. */
  idUncertain: boolean;
  studentIdUncertain?: boolean;
  codeUncertain?: boolean;
}

/** Ghép các cột chữ số: cột trống ở hai đầu bỏ qua, trống ở giữa hoặc tô nhiều thành "?". */
export function readDigits(readings: SheetReadings, ids: string[]): { text: string; uncertain: boolean } {
  const chars = ids.map((id) => {
    const reading = readings[id];
    if (!reading || reading.status === "blank") return "_";
    if (reading.status === "multiple") return "?";
    return reading.value;
  });
  const text = chars.join("").replace(/^_+|_+$/g, "").replace(/_/g, "?");
  const uncertain = text.includes("?") || ids.some((id) => readings[id]?.status === "uncertain" || readings[id]?.status === "multiple");
  return { text, uncertain };
}

function sameNumber(a: string, b: string): boolean {
  if (a === b) return true;
  const pattern = /^-?\d*(,\d+)?$/;
  if (!a || !b || !pattern.test(a) || !pattern.test(b)) return false;
  const x = Number(a.replace(",", "."));
  const y = Number(b.replace(",", "."));
  return Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) < 1e-9;
}

/** Bảng đáp án ứng với mã đề đọc được; đề một mã thì luôn dùng mã đó. */
export function matchKey(codes: AnswerKeyCode[], code: string): AnswerKeyCode | null {
  if (codes.length === 1 && !code) return codes[0];
  if (!code || code.includes("?")) return null;
  const numeric = (text: string) => (/^\d+$/.test(text) ? String(Number(text)) : text);
  const matches = codes.filter((entry) => numeric(entry.code) === numeric(code));
  return matches.length === 1 ? matches[0] : null;
}

export function gradeSheet(
  readings: SheetReadings,
  codes: AnswerKeyCode[],
  config: SheetConfig,
  scoring: ScoringConfig,
  codeOverride?: string,
): SheetGrade {
  const studentId = readDigits(readings, Array.from({ length: STUDENT_ID_DIGITS }, (_, i) => fieldId.studentId(i)));
  const code = readDigits(readings, Array.from({ length: config.codeDigits }, (_, i) => fieldId.code(i)));
  const key = codeOverride ? (codes.find((entry) => entry.code === codeOverride) ?? null) : matchKey(codes, code.text);
  const base = {
    studentId: studentId.text,
    code: code.text,
    keyCode: key ? key.code : null,
    idUncertain: studentId.uncertain || (!codeOverride && code.uncertain),
    studentIdUncertain: studentId.uncertain,
    codeUncertain: !codeOverride && code.uncertain,
  };
  if (!key) return { ...base, questions: [], score: null, raw: 0, max: 0, correct: 0, wrong: 0, blank: 0, uncertain: 0 };

  const items = gradableItems(key.items);
  const of = (kind: Part) => items.filter((item) => item.kind === kind);
  const questions: QuestionResult[] = [];
  const uncertainOf = (ids: string[]) => ids.some((id) => readings[id]?.status === "uncertain");

  of("choice").slice(0, config.choice).forEach((item, index) => {
    const id = fieldId.choice(index + 1);
    const reading = readings[id] ?? { value: "", status: "blank" };
    const status: QuestionStatus =
      reading.status === "multiple" ? "multiple" : !reading.value ? "blank" : reading.value === item.answer ? "correct" : "wrong";
    const points = status === "correct" ? scoring.choice : status === "wrong" || status === "multiple" ? -scoring.choicePenalty : 0;
    questions.push({
      part: "choice", number: index + 1, label: item.label, expected: item.answer, got: reading.status === "multiple" ? "*" : reading.value,
      status, points, max: scoring.choice, uncertain: uncertainOf([id]), fields: [id],
    });
  });

  of("trueFalse").slice(0, config.trueFalse).forEach((item, index) => {
    const ids = TRUE_FALSE_STATEMENTS.map((_, s) => fieldId.trueFalse(index + 1, s));
    let right = 0;
    let answered = 0;
    const got = ids
      .map((id, s) => {
        const reading = readings[id] ?? { value: "", status: "blank" };
        if (reading.status === "multiple") return "*";
        if (!reading.value) return "_";
        answered++;
        if (reading.value === item.answer[s]) right++;
        return reading.value;
      })
      .join("");
    const share = scoring.trueFalseMode === "bgd" ? BGD_TRUE_FALSE[right] : right / 4;
    const status: QuestionStatus = right === 4 ? "correct" : right > 0 ? "partial" : answered === 0 && !got.includes("*") ? "blank" : "wrong";
    questions.push({
      part: "trueFalse", number: index + 1, label: item.label, expected: item.answer, got, status,
      points: share * scoring.trueFalse, max: scoring.trueFalse, uncertain: uncertainOf(ids), fields: ids,
    });
  });

  of("shortAnswer").slice(0, config.shortAnswer).forEach((item, index) => {
    const ids = Array.from({ length: SHORT_ANSWER_CELLS }, (_, cell) => fieldId.shortAnswer(index + 1, cell));
    const cells = ids.map((id) => readings[id] ?? { value: "", status: "blank" as const });
    const multiple = cells.some((cell) => cell.status === "multiple");
    const got = cells.map((cell) => (cell.status === "multiple" ? "*" : cell.value)).join("");
    const status: QuestionStatus = multiple ? "multiple" : !got ? "blank" : sameNumber(got, item.answer) ? "correct" : "wrong";
    questions.push({
      part: "shortAnswer", number: index + 1, label: item.label, expected: item.answer, got, status,
      points: status === "correct" ? scoring.shortAnswer : 0, max: scoring.shortAnswer, uncertain: uncertainOf(ids), fields: ids,
    });
  });

  const raw = Math.max(0, questions.reduce((sum, q) => sum + q.points, 0));
  const max = questions.reduce((sum, q) => sum + q.max, 0);
  const score = scoring.scaleTo === null ? raw : max > 0 ? (raw / max) * scoring.scaleTo : 0;
  return {
    ...base,
    questions,
    score: Math.round(score * 100) / 100,
    raw: Math.round(raw * 1000) / 1000,
    max,
    correct: questions.filter((q) => q.status === "correct").length,
    wrong: questions.filter((q) => q.status === "wrong" || q.status === "multiple").length,
    blank: questions.filter((q) => q.status === "blank").length,
    uncertain: questions.filter((q) => q.uncertain).length,
  };
}
