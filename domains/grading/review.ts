import type { SheetGrade } from "./omr/grade.ts";

export function reviewReasons(grade: SheetGrade | null): string[] {
  if (!grade) return [];
  const reasons: string[] = [];
  if (!grade.studentId) reasons.push("Chưa đọc được SBD: kiểm tra các ô tròn đã tô.");
  else if (grade.studentId.includes("?") || grade.studentIdUncertain) reasons.push("SBD có cột bỏ trống, tô mờ hoặc tô nhiều ô.");
  if (grade.keyCode === null) reasons.push(grade.code ? `Mã đề ${grade.code} chưa khớp bảng đáp án.` : "Chưa đọc được mã đề: chọn mã dùng để chấm.");
  else if (grade.codeUncertain) reasons.push("Mã đề tô chưa rõ; cần xác nhận mã dùng để chấm.");
  // Also covers older callers which only expose the combined flag.
  if (grade.idUncertain && !grade.studentIdUncertain && !grade.codeUncertain) reasons.push("SBD hoặc mã đề tô chưa rõ.");
  const faint = grade.questions.filter((question) => question.uncertain).length;
  const multiple = grade.questions.filter((question) => question.got.includes("*")).length;
  if (faint) reasons.push(`${faint} câu có ô tô mờ hoặc tẩy chưa sạch.`);
  if (multiple) reasons.push(`${multiple} câu tô nhiều ô trong cùng một lựa chọn.`);
  return reasons;
}

export function needsReview(grade: SheetGrade | null): boolean {
  return reviewReasons(grade).length > 0;
}
