import { examCodesInText, normalizeAnswer, type AnswerKeyCode, type AnswerKeyItem } from "./tnmaker.ts";

/** Shared by TNMaker export and grading imports. Never infer an answer from its label. */
export function prepareAnswerKeys(
  codes: { code: string; questions: AnswerKeyItem[] }[],
  content = "",
  defaultCode = "",
): AnswerKeyCode[] {
  const next = codes.map((entry) => ({
    code: entry.code.trim(),
    items: entry.questions.map((item) => ({ ...item, answer: normalizeAnswer(item.kind, item.answer) })),
  }));
  if (next.length === 1 && !next[0].code) next[0].code = examCodesInText(content)[0] ?? defaultCode;
  return next;
}

export function missingExamCodes(codes: AnswerKeyCode[], content: string): string[] {
  return examCodesInText(content).filter((code) => !codes.some((entry) => entry.code === code));
}
