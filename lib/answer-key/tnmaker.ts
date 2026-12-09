/**
 * Đáp án của đề cho ứng dụng chấm trắc nghiệm TNMaker: kiểm điều kiện phiếu, dựng
 * chuỗi mã QR và các ô của file Excel.
 *
 * Chuỗi QR theo đúng thứ trang qr-code.tnmaker.net sinh ra (định dạng chưa được
 * công bố, đọc từ mã nguồn trang đó): một JSON `{success, type, "<mã đề>": "<đáp án>"}`.
 * Đáp án là các chữ A–D viết liền, rồi `#` + các câu đúng/sai nối bằng `_`, rồi `#` +
 * các đáp số nối bằng `_` (dấu thập phân là dấu chấm). Một chuỗi chứa được nhiều mã
 * đề; trang đó xếp tối đa 9 mã đề vào một mã QR và tách file nhiều mã đề hơn thành
 * tối đa 3 mã QR để ứng dụng quét lần lượt. Kiểm thử ghim lại kết quả của chính mã
 * TNMaker.
 */

export type AnswerKind = "choice" | "trueFalse" | "shortAnswer" | "essay";

export interface AnswerKeyItem {
  /** Nhãn câu trong đề, vd "Câu 3". */
  label: string;
  kind: AnswerKind;
  /** "B" | "ĐSĐS" | "54,6" | "" (tự luận hoặc chưa có đáp án). */
  answer: string;
  /** true: đề không có sẵn đáp án, AI tự giải. */
  solved: boolean;
}

/** Bảng đáp án của một mã đề. */
export interface AnswerKeyCode {
  /** Mã đề, vd "001"; rỗng khi đề không ghi và giáo viên chưa điền. */
  code: string;
  items: AnswerKeyItem[];
}

/** Mẫu phiếu trả lời của TNMaker. */
export type TnmakerSheet = "bgd2025" | "classic";

export interface SheetSpec {
  label: string;
  /** Số `type` trong chuỗi QR, cũng là mục "Chọn định dạng" trên trang tạo QR của TNMaker. */
  qrType: number;
  limits: Record<Exclude<AnswerKind, "essay">, number>;
}

export const SHEETS: Record<TnmakerSheet, SheetSpec> = {
  bgd2025: {
    label: "Phiếu TLTN-BGD-2025 (3 phần)",
    qrType: 5,
    limits: { choice: 40, trueFalse: 8, shortAnswer: 6 },
  },
  classic: {
    label: "Phiếu thường 20–120 câu (chỉ A, B, C, D)",
    qrType: 3,
    limits: { choice: 120, trueFalse: 0, shortAnswer: 0 },
  },
};

export const KIND_LABEL: Record<AnswerKind, string> = {
  choice: "Nhiều lựa chọn",
  trueFalse: "Đúng/Sai",
  shortAnswer: "Trả lời ngắn",
  essay: "Tự luận",
};

/** Số mã đề trong một mã QR và số mã QR tối đa, đúng như trang tạo QR của TNMaker. */
export const QR_CODES_PER_IMAGE = 9;
export const QR_MAX_IMAGES = 3;
export const QR_MAX_CODES = QR_CODES_PER_IMAGE * QR_MAX_IMAGES;

/** Số ô tô của một câu trả lời ngắn trên phiếu (chữ số, dấu trừ, dấu phẩy). */
export const SHORT_ANSWER_CELLS = 4;

const PART_ORDER: Exclude<AnswerKind, "essay">[] = ["choice", "trueFalse", "shortAnswer"];

/** Đưa đáp án về đúng dạng ô Excel của TNMaker; không đoán thay người dùng. */
export function normalizeAnswer(kind: AnswerKind, raw: string): string {
  const text = raw.normalize("NFC").trim();
  switch (kind) {
    case "choice":
      return text.toUpperCase().replace(/[^A-Z]/g, "");
    case "trueFalse":
      return [...text.toUpperCase()]
        .map((char) => (char === "Đ" || char === "D" || char === "T" ? "Đ" : char === "S" || char === "F" ? "S" : ""))
        .join("");
    case "shortAnswer":
      return text.replace(/\s/g, "").replace(/−/g, "-").replace(/\./g, ",");
    default:
      return "";
  }
}

/** Lý do đáp án chưa dùng được, hoặc chuỗi rỗng khi hợp lệ. */
export function answerProblem(item: AnswerKeyItem): string {
  const answer = item.answer;
  if (item.kind === "essay") return "";
  if (!answer) return "chưa có đáp án";
  switch (item.kind) {
    case "choice":
      return /^[A-D]$/.test(answer) ? "" : "đáp án phải là đúng một chữ A, B, C hoặc D";
    case "trueFalse":
      return /^[ĐS]{4}$/.test(answer) ? "" : "cần đúng 4 ý, mỗi ý Đ hoặc S";
    default:
      if (!/^-?\d+(,\d+)?$/.test(answer)) return "đáp số chỉ gồm chữ số, dấu trừ và dấu phẩy";
      return answer.length <= SHORT_ANSWER_CELLS ? "" : `đáp số dài quá ${SHORT_ANSWER_CELLS} ô của phiếu`;
  }
}

export interface AnswerKeyIssue {
  /** `error` chặn xuất file; `warning` chỉ báo cho giáo viên biết. */
  level: "error" | "warning";
  message: string;
  /** Vị trí mã đề trong danh sách, nếu lỗi thuộc về một mã đề. */
  code?: number;
  /** Vị trí trong danh sách câu, nếu lỗi thuộc về một câu. */
  index?: number;
}

/** Các câu TNMaker chấm được, đã xếp theo ba phần của phiếu. */
export function gradableItems(items: AnswerKeyItem[]): AnswerKeyItem[] {
  return PART_ORDER.flatMap((kind) => items.filter((item) => item.kind === kind));
}

export function isValidExamCode(code: string): boolean {
  return /^\d{3,4}$/.test(code);
}

/**
 * Các mã đề ghi trong nội dung đề ("Mã đề: 001"), theo thứ tự xuất hiện. Dùng để
 * đối chiếu xem AI có bỏ sót mã đề nào không.
 */
export function examCodesInText(content: string): string[] {
  const found = [...content.normalize("NFC").matchAll(/mã\s*đề[\s:*_\\]*(\d{3,4})(?!\d)/gi)].map((match) => match[1]);
  return [...new Set(found)];
}

/** Đối chiếu bảng đáp án của các mã đề với những gì phiếu TNMaker chấm được. */
export function checkAnswerKey(codes: AnswerKeyCode[], sheet: TnmakerSheet): AnswerKeyIssue[] {
  const issues: AnswerKeyIssue[] = [];
  const spec = SHEETS[sheet];
  const many = codes.length > 1;
  const first = codes[0]?.items ?? [];
  const count = (kind: AnswerKind) => first.filter((item) => item.kind === kind).length;
  const name = (index: number) => codes[index].code || `thứ ${index + 1}`;

  codes.forEach((entry, index) => {
    if (!isValidExamCode(entry.code)) {
      issues.push({
        level: "error",
        code: index,
        message: many ? `Mã đề thứ ${index + 1} phải gồm 3 hoặc 4 chữ số.` : "Mã đề gồm 3 hoặc 4 chữ số.",
      });
    } else if (codes.findIndex((other) => other.code === entry.code) < index) {
      issues.push({ level: "error", code: index, message: `Mã đề ${entry.code} bị trùng.` });
    }
  });

  if (gradableItems(first).length === 0) {
    issues.push({ level: "error", message: "Đề không có câu nào TNMaker chấm được (trắc nghiệm, đúng/sai, trả lời ngắn)." });
  }
  for (const kind of PART_ORDER) {
    const total = count(kind);
    const limit = spec.limits[kind];
    if (total === 0 || total <= limit) continue;
    issues.push({
      level: "error",
      message: limit === 0
        ? `${spec.label} không chấm dạng ${KIND_LABEL[kind]}. Hãy chọn phiếu TLTN-BGD-2025.`
        : `Đề có ${total} câu ${KIND_LABEL[kind]}, phiếu chỉ có ${limit} câu.`,
    });
  }

  // Các mã đề của một bài chấm chung một phiếu nên phải cùng số câu, cùng dạng ở từng vị trí.
  codes.forEach((entry, codeIndex) => {
    if (codeIndex === 0) return;
    if (entry.items.length !== first.length) {
      issues.push({
        level: "error",
        code: codeIndex,
        message: `Mã đề ${name(codeIndex)} có ${entry.items.length} câu, mã đề ${name(0)} có ${first.length} câu. Các mã đề của một bài phải cùng số câu.`,
      });
      return;
    }
    entry.items.forEach((item, index) => {
      if (item.kind === first[index].kind) return;
      issues.push({
        level: "error",
        code: codeIndex,
        index,
        message: `Mã đề ${name(codeIndex)}, ${item.label}: dạng ${KIND_LABEL[item.kind]}, khác mã đề ${name(0)} (${KIND_LABEL[first[index].kind]}).`,
      });
    });
  });

  codes.forEach((entry, codeIndex) => {
    entry.items.forEach((item, index) => {
      const problem = answerProblem(item);
      if (!problem) return;
      issues.push({
        level: "error",
        code: codeIndex,
        index,
        message: many ? `Mã đề ${name(codeIndex)}, ${item.label}: ${problem}.` : `${item.label}: ${problem}.`,
      });
    });
  });

  const essays = count("essay");
  if (essays > 0) {
    issues.push({ level: "warning", message: `${essays} câu tự luận không nằm trong file đáp án, thầy cô chấm tay.` });
  }
  const kinds = first.filter((item) => item.kind !== "essay").map((item) => PART_ORDER.indexOf(item.kind as never));
  if (kinds.some((kind, index) => index > 0 && kind < kinds[index - 1])) {
    issues.push({
      level: "warning",
      message: "Các dạng câu trong đề đang xen kẽ. Phiếu TNMaker xếp nhiều lựa chọn trước, rồi đúng/sai, rồi trả lời ngắn.",
    });
  }
  if (codes.length > QR_MAX_CODES) {
    issues.push({
      level: "warning",
      message: `TNMaker chỉ nhận tối đa ${QR_MAX_CODES} mã đề qua mã QR. Đề có ${codes.length} mã đề, thầy cô nạp bằng file Excel.`,
    });
  }
  return issues;
}

/**
 * Các ô của file Excel: hàng 1 là tiêu đề `Câu\Mã đề` cùng các mã đề, mỗi hàng sau
 * là một câu (đánh số liên tục) với đáp án của từng mã đề.
 */
export function excelRows(codes: AnswerKeyCode[]): string[][] {
  const columns = codes.map((entry) => gradableItems(entry.items).map((item) => item.answer));
  const total = Math.max(0, ...columns.map((column) => column.length));
  return [
    ["Câu\\Mã đề", ...codes.map((entry) => entry.code)],
    ...Array.from({ length: total }, (_, row) => [String(row + 1), ...columns.map((column) => column[row] ?? "")]),
  ];
}

export interface TnmakerQr {
  /** Chuỗi đặt trong mã QR. */
  payload: string;
  /** Các mã đề nằm trong mã QR này. */
  codes: string[];
}

function qrAnswers(items: AnswerKeyItem[], sheet: TnmakerSheet): string {
  const of = (kind: AnswerKind) => items.filter((item) => item.kind === kind).map((item) => item.answer);
  let answers = of("choice").join("");
  if (sheet === "bgd2025") {
    const trueFalse = of("trueFalse");
    const short = of("shortAnswer").map((answer) => answer.replace(",", "."));
    if (trueFalse.length) answers += `#${trueFalse.join("_")}`;
    if (short.length) answers += `#${short.join("_")}`;
  }
  return answers;
}

/**
 * Các mã QR của bảng đáp án: mỗi mã chứa tối đa 9 mã đề, giáo viên quét lần lượt.
 * Trả mảng rỗng khi số mã đề vượt mức TNMaker nhận qua QR. Mã đề phải toàn chữ số
 * (TNMaker bỏ qua khoá khác).
 */
export function tnmakerQrPayloads(codes: AnswerKeyCode[], sheet: TnmakerSheet): TnmakerQr[] {
  if (codes.length > QR_MAX_CODES) return [];
  const images: TnmakerQr[] = [];
  for (let start = 0; start < codes.length; start += QR_CODES_PER_IMAGE) {
    const group = codes.slice(start, start + QR_CODES_PER_IMAGE);
    // Cùng cách dựng với trang của TNMaker để thứ tự khoá trong JSON giống hệt.
    const payload: Record<string, unknown> = { success: true, type: SHEETS[sheet].qrType };
    for (const entry of group) payload[entry.code] = qrAnswers(entry.items, sheet);
    images.push({ payload: JSON.stringify(payload), codes: group.map((entry) => entry.code) });
  }
  return images;
}
