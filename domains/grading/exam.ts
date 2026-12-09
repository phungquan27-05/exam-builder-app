/**
 * Kỳ thi chấm phiếu: bảng đáp án trắc nghiệm A–D theo từng mã đề, mọi câu cùng điểm
 * (chia đều tổng điểm của bài). Dữ liệu lưu trên máy chủ theo tài khoản, dạng JSON thuần:
 * `{ questionCount, totalScore, codes: [{ code, answers: "ABCD…" }], sources }`.
 */

import { z } from "zod";
import { type AnswerKeyCode, type AnswerKeyItem, normalizeAnswer } from "@/lib/answer-key/tnmaker";
import { prepareAnswerKeys } from "@/lib/answer-key/answerKey";
import type { ScoringConfig } from "./omr/grade.ts";
import { MAX_CHOICE, type SheetConfig } from "./omr/layout.ts";

export const MAX_CODES = 30;
export const CHOICES = ["A", "B", "C", "D"] as const;
export const DEFAULT_TOTAL_SCORE = 10;
export const MAX_TOTAL_SCORE = 100;

export type { ExamData } from "@/lib/api/gradingTypes";
import type { ExamCode, ExamData, ExamPaper, ExamSource } from "@/lib/api/gradingTypes";

export function totalScoreOf(data: Pick<ExamData, "totalScore">): number {
  return data.totalScore && data.totalScore > 0 ? data.totalScore : DEFAULT_TOTAL_SCORE;
}

/** Đọc ô tổng điểm (chấp nhận dấu phẩy); 0 nếu không hợp lệ. */
export function parseTotalScore(text: string): number {
  const clean = text.trim();
  const value = Number(clean.replace(",", "."));
  return /^\d+([.,]\d{1,2})?$/.test(clean) && value > 0 && value <= MAX_TOTAL_SCORE ? value : 0;
}

/** Mọi câu cùng điểm, không trừ điểm, chia đều tổng điểm của bài. */
export function equalScoring(data: Pick<ExamData, "totalScore">): ScoringConfig {
  return { choice: 1, choicePenalty: 0, trueFalse: 0, trueFalseMode: "bgd", shortAnswer: 0, scaleTo: totalScoreOf(data) };
}

export function sheetConfigOf(data: ExamData): SheetConfig {
  const longest = Math.max(3, ...data.codes.map((entry) => entry.code.length));
  return { choice: data.questionCount, trueFalse: 0, shortAnswer: 0, codeDigits: Math.min(4, longest) };
}

/** Bảng đáp án dạng bộ chấm cần. */
export function answerKeyOf(data: ExamData): AnswerKeyCode[] {
  return data.codes.map((entry) => ({
    code: entry.code,
    items: Array.from({ length: data.questionCount }, (_, i) => ({ label: `Câu ${i + 1}`, kind: "choice" as const, answer: entry.answers[i] ?? "", solved: false })),
  }));
}

// ---- Biểu mẫu ----

export interface ExamFormCode {
  code: string;
  answers: string[];
  paper?: ExamPaper;
}

export interface ExamFormValues {
  title: string;
  questionCount: number;
  totalScore: number;
  codes: ExamFormCode[];
}

export const examFormSchema = z
  .object({
    title: z.string().trim().min(1, "Nhập tên kỳ thi.").max(200, "Tên kỳ thi tối đa 200 ký tự."),
    questionCount: z
      .number({ error: "Nhập số câu." })
      .int("Số câu là số nguyên.")
      .min(1, "Ít nhất 1 câu.")
      .max(MAX_CHOICE, `Tối đa ${MAX_CHOICE} câu.`),
    totalScore: z
      .number({ error: "Nhập tổng điểm." })
      .gt(0, "Tổng điểm phải lớn hơn 0.")
      .max(MAX_TOTAL_SCORE, `Tổng điểm tối đa ${MAX_TOTAL_SCORE}.`),
    codes: z
      .array(z.object({
        code: z.string().regex(/^\d{3,4}$/, "Mã đề gồm 3 hoặc 4 chữ số."),
        answers: z.array(z.string()),
        paper: z.object({ content: z.string(), documentId: z.string().uuid().optional(), tabId: z.string().uuid().optional() }).optional(),
      }))
      .min(1, "Cần ít nhất một mã đề.")
      .max(MAX_CODES, `Tối đa ${MAX_CODES} mã đề.`),
  })
  .superRefine((value, ctx) => {
    value.codes.forEach((entry, index) => {
      if (entry.code && value.codes.findIndex((other) => Number(other.code) === Number(entry.code)) < index) {
        ctx.addIssue({ code: "custom", path: ["codes", index, "code"], message: `Mã đề ${entry.code} bị trùng.` });
      }
      const missing = missingAnswers(entry.answers, value.questionCount);
      if (missing.length > 0) {
        const shown = missing.slice(0, 6).join(", ");
        ctx.addIssue({
          code: "custom",
          path: ["codes", index, "answers"],
          message: `Còn ${missing.length} câu chưa chọn đáp án: ${shown}${missing.length > 6 ? "…" : ""}.`,
        });
      }
    });
  });

/** Số thứ tự (từ 1) các câu chưa có đáp án. */
export function missingAnswers(answers: string[], count: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) if (!CHOICES.includes(answers[i] as (typeof CHOICES)[number])) out.push(i + 1);
  return out;
}

export function resizeAnswers(answers: string[], count: number): string[] {
  return Array.from({ length: count }, (_, i) => answers[i] ?? "");
}

/** Mã đề tiếp theo chưa dùng: lớn nhất + 1 (giữ số chữ số), mặc định 101. */
export function nextCode(codes: string[]): string {
  const numeric = codes.filter((code) => /^\d{3,4}$/.test(code));
  if (numeric.length === 0) return "101";
  const width = Math.max(...numeric.map((code) => code.length));
  let next = Math.max(...numeric.map(Number)) + 1;
  while (codes.includes(String(next).padStart(width, "0"))) next++;
  const text = String(next).padStart(width, "0");
  return text.length <= 4 ? text : "101";
}

/**
 * Dán nhanh đáp án: "ABCD…", "1A 2B 3C", "1.A, 2.B"… Lấy các chữ A–D theo thứ tự, bỏ qua
 * số thứ tự câu; điền từ câu đầu, không vượt số câu.
 */
export function parseAnswers(text: string, count: number): string[] {
  const letters = (text.toUpperCase().match(/[A-D]/g) ?? []) as string[];
  return letters.slice(0, count);
}

export function formToData(values: ExamFormValues, sources: ExamSource[] = []): { title: string; data: ExamData } {
  return {
    title: values.title.trim(),
    data: {
      questionCount: values.questionCount,
      totalScore: values.totalScore,
      codes: values.codes.map((entry) => ({ code: entry.code, answers: resizeAnswers(entry.answers, values.questionCount).join(""), ...(entry.paper ? { paper: entry.paper } : {}) })),
      sources,
    },
  };
}

export function dataToForm(title: string, data: ExamData): ExamFormValues {
  return {
    title,
    questionCount: data.questionCount,
    totalScore: totalScoreOf(data),
    codes: data.codes.map((entry) => ({ code: entry.code, answers: resizeAnswers([...entry.answers], data.questionCount), ...(entry.paper ? { paper: entry.paper } : {}) })),
  };
}

export function emptyForm(title = "", questionCount = 40, totalScore = DEFAULT_TOTAL_SCORE): ExamFormValues {
  return { title, questionCount, totalScore, codes: [{ code: "101", answers: resizeAnswers([], questionCount) }] };
}

export interface ImportedKey {
  values: ExamFormValues;
  /** Số câu đề có nhưng phiếu không chấm (đúng/sai, trả lời ngắn, tự luận). */
  skipped: number;
  /** Số đáp án AI tự giải vì đề chưa có sẵn. */
  solved: number;
}

/**
 * Ghép đáp án AI lập từ nhiều đề thành một kỳ thi: chỉ giữ câu nhiều lựa chọn có đúng
 * một đáp án A–D, mỗi mã đề một tab. Mã đề trống được đặt mã mới; mã trùng giữ nguyên
 * để giáo viên thấy và sửa.
 */
export function importAnswerKeys(title: string, docs: { title: string; codes: AnswerKeyCode[] }[], totalScore = DEFAULT_TOTAL_SCORE): ImportedKey {
  let skipped = 0;
  let solved = 0;
  const raw: { code: string; answers: string[] }[] = [];
  for (const doc of docs) {
    for (const entry of doc.codes) {
      const choices = entry.items.filter((item: AnswerKeyItem) => item.kind === "choice");
      if (!choices.length) throw new Error(`Đề “${doc.title}” (mã ${entry.code || "chưa đặt"}) không có câu trắc nghiệm A–D để chấm.`);
      if (choices.length > MAX_CHOICE) throw new Error(`Đề “${doc.title}” có ${choices.length} câu trắc nghiệm; mỗi phiếu tối đa ${MAX_CHOICE} câu. Hãy tách đề trước khi nhập.`);
      skipped += entry.items.length - choices.length;
      solved += choices.filter((item) => item.solved).length;
      raw.push({ code: entry.code, answers: choices.map((item) => {
        const answer = normalizeAnswer("choice", item.answer);
        return /^[A-D]$/.test(answer) ? answer : "";
      }) });
    }
  }
  if (!raw.length) throw new Error("Không tìm thấy bảng đáp án để nhập. Hãy lập lại đáp án hoặc tự nhập.");
  if (raw.length > MAX_CODES) throw new Error(`Đã chọn ${raw.length} mã đề; mỗi kỳ thi tối đa ${MAX_CODES} mã. Hãy chọn ít đề hơn.`);
  const questionCount = Math.max(...raw.map((entry) => entry.answers.length));
  const codes: ExamFormCode[] = [];
  for (const entry of raw) {
    const code = /^\d{3,4}$/.test(entry.code) ? entry.code : nextCode([...codes.map((c) => c.code), ...raw.map((r) => r.code)]);
    codes.push({ code, answers: resizeAnswers(entry.answers, questionCount) });
  }
  return { values: { title, questionCount, totalScore, codes: codes.length ? codes : emptyForm(title).codes }, skipped, solved };
}

/** Đáp án AI trả về đưa về đúng dạng ("b." → "B"). */
export function normalizeKey(codes: { code: string; questions: AnswerKeyItem[] }[]): AnswerKeyCode[] {
  return prepareAnswerKeys(codes);
}
