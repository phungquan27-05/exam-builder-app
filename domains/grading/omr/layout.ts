/**
 * Bố cục phiếu trả lời trắc nghiệm của soandethi.com: một hàm duy nhất sinh ra toạ độ
 * mọi ô tô, dùng chung cho in phiếu, chấm trên máy và chấm trên máy chủ (máy chủ nhận
 * nguyên `SheetTemplate` nên không phải chép lại bố cục sang Go).
 *
 * Cách định vị theo OMRSuite (github.com/drfperez/OMRSuite): bốn ô vuông đen ở bốn góc
 * làm mốc, ảnh chụp được nắn về khung phiếu bằng phép biến đổi phối cảnh rồi đo độ đậm
 * từng ô tô. Khác OMRSuite: có thêm một vạch đen cạnh mốc trên trái để biết chiều phiếu
 * (chụp ngược, chụp ngang vẫn chấm được), và phiếu có ba phần như mẫu của Bộ GD 2025.
 *
 * Toạ độ tính bằng điểm ảnh của trang A4 ở 150 dpi (1240 × 1754).
 */

export const LAYOUT_VERSION = 1;

export const SHEET_WIDTH = 1240;
export const SHEET_HEIGHT = 1754;
/** Bán kính ô tô. */
export const BUBBLE_RADIUS = 10;
/** Cạnh ô vuông mốc ở bốn góc. */
export const MARKER_SIZE = 44;
const MARKER_INSET = 56;
/** Trang in còn chỗ tới đây; quá thì phiếu không đủ chỗ cho số câu đã chọn. */
const CONTENT_BOTTOM = SHEET_HEIGHT - MARKER_INSET - MARKER_SIZE / 2 - 12;

export const MAX_CHOICE = 120;
export const MAX_TRUE_FALSE = 16;
export const MAX_SHORT_ANSWER = 12;
export const STUDENT_ID_DIGITS = 6;

export interface SheetConfig {
  choice: number;
  trueFalse: number;
  shortAnswer: number;
  /** Số chữ số của mã đề, 3 hoặc 4. */
  codeDigits: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Bubble extends Point {
  /** Giá trị khi ô này được tô: "A", "Đ", "7", "-", ","… */
  v: string;
}

/** Một trường chọn một: một chữ số của SBD, một câu trắc nghiệm, một ý đúng/sai… */
export interface Field {
  id: string;
  bubbles: Bubble[];
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Thứ máy đọc phiếu cần biết; cũng là thân JSON gửi lên máy chủ. */
export interface SheetTemplate {
  /** Phiếu gọn có thêm vạch nhận diện riêng; phiếu A4 đã in vẫn được hỗ trợ. */
  layout?: "compact";
  alternatives?: SheetTemplate[];
  version: number;
  width: number;
  height: number;
  radius: number;
  markerSize: number;
  /** Tâm bốn mốc theo chiều kim đồng hồ: trên trái, trên phải, dưới phải, dưới trái. */
  markers: [Point, Point, Point, Point];
  /** Vạch đen xác định chiều phiếu. */
  orientation: Rect;
  fields: Field[];
}

/** Chữ in trên phiếu; máy đọc không cần. */
export interface SheetLabel {
  x: number;
  y: number;
  text: string;
  size: number;
  bold?: boolean;
  anchor?: "start" | "middle" | "end";
  /** Vai trò của chữ, để lúc vẽ chọn kiểu; không có thì là chữ thường. */
  role?: "title" | "subtitle" | "part" | "number" | "hint";
}

export interface SheetLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  dashed?: boolean;
}

/** Khung mảnh trên phiếu, kèm vài chi tiết chỉ để vẽ cho dễ nhìn. */
export interface SheetBox extends Rect {
  /** Tô nền nhạt cả khung (khung hướng dẫn). */
  tint?: boolean;
  /** Chiều cao dải tiêu đề tô nền ở đầu khung. */
  band?: number;
  /** Dải nền xen kẽ theo hàng, từ `top`, mỗi hàng cao `row`, tô các hàng lẻ. */
  stripes?: { top: number; row: number; count: number };
}

export interface SheetLayout {
  template: SheetTemplate;
  labels: SheetLabel[];
  lines: SheetLine[];
  /** Khung chữ nhật mảnh (ô viết chữ số, khung từng phần). */
  boxes: SheetBox[];
}

export const CHOICE_OPTIONS = ["A", "B", "C", "D"];
export const TRUE_FALSE_OPTIONS = ["Đ", "S"];
export const TRUE_FALSE_STATEMENTS = ["a", "b", "c", "d"];
export const SHORT_ANSWER_CELLS = 4;
const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

export const fieldId = {
  studentId: (column: number) => `sbd${column}`,
  code: (column: number) => `code${column}`,
  choice: (question: number) => `c${question}`,
  trueFalse: (question: number, statement: number) => `t${question}${TRUE_FALSE_STATEMENTS[statement]}`,
  shortAnswer: (question: number, cell: number) => `s${question}_${cell}`,
};

/** Lý do cấu hình không in được thành phiếu, hoặc chuỗi rỗng. */
export function sheetProblem(config: SheetConfig): string {
  if (config.choice + config.trueFalse + config.shortAnswer === 0) return "Phiếu cần ít nhất một câu.";
  if (config.choice > MAX_CHOICE) return `Phần I tối đa ${MAX_CHOICE} câu.`;
  if (config.trueFalse > MAX_TRUE_FALSE) return `Phần II tối đa ${MAX_TRUE_FALSE} câu.`;
  if (config.shortAnswer > MAX_SHORT_ANSWER) return `Phần III tối đa ${MAX_SHORT_ANSWER} câu.`;
  if (config.codeDigits < 3 || config.codeDigits > 4) return "Mã đề gồm 3 hoặc 4 chữ số.";
  if (contentHeight(config) > CONTENT_BOTTOM)
    return "Một trang A4 không đủ chỗ cho chừng ấy câu. Hãy bớt số câu của một phần.";
  return "";
}

// ---- Kích thước các phần ----
const LEFT = 90;
const COLUMN_WIDTH = 270;
const COLUMNS = 4;
const ROW = 28;
const SHORT_ROW = 26;
const SHORT_BLOCK = 180;
const SHORT_COLUMNS = 6;
const PART_TITLE = 32;
const PART_GAP = 8;
const QUESTIONS_TOP = 462;
const CHOICE_ROWS = 10;
const TF_HEAD = 46;
const TF_BLOCK = TF_HEAD + 4 * ROW;
const SHORT_HEAD = 70;
const SHORT_BLOCK_HEIGHT = SHORT_HEAD + 11 * SHORT_ROW + 14;

function choiceHeight(count: number): number {
  let height = 0;
  for (let start = 0; start < count; start += CHOICE_ROWS * COLUMNS) {
    height += 34 + Math.min(CHOICE_ROWS, count - start) * ROW + 10;
  }
  return height;
}

function partHeight(kind: "choice" | "trueFalse" | "shortAnswer", count: number): number {
  if (count === 0) return 0;
  const body =
    kind === "choice"
      ? choiceHeight(count)
      : kind === "trueFalse"
        ? Math.ceil(count / COLUMNS) * (TF_BLOCK + 10)
        : Math.ceil(count / SHORT_COLUMNS) * (SHORT_BLOCK_HEIGHT + 6);
  return PART_TITLE + body + PART_GAP;
}

function contentHeight(config: SheetConfig): number {
  return (
    QUESTIONS_TOP +
    partHeight("choice", config.choice) +
    partHeight("trueFalse", config.trueFalse) +
    partHeight("shortAnswer", config.shortAnswer)
  );
}

const markers = (height = SHEET_HEIGHT): [Point, Point, Point, Point] => [
  { x: MARKER_INSET, y: MARKER_INSET },
  { x: SHEET_WIDTH - MARKER_INSET, y: MARKER_INSET },
  { x: SHEET_WIDTH - MARKER_INSET, y: height - MARKER_INSET },
  { x: MARKER_INSET, y: height - MARKER_INSET },
];

/** Vạch phụ: đen ở phiếu gọn, trắng ở A4 cũ, giúp chọn đúng toạ độ mà không đoán tỷ lệ ảnh. */
export function compactIdentity(template: SheetTemplate): Rect {
  const o = template.orientation;
  return { x: o.x + o.w + 24, y: o.y, w: 48, h: o.h };
}

export function templateForLayout(template: SheetTemplate, layout?: "compact"): SheetTemplate {
  return template.layout === layout ? template : (template.alternatives?.find((t) => t.layout === layout) ?? template);
}

/** Hai bố cục có cùng mã trường/đáp án; chỉ khác vị trí và dấu nhận diện trên bản in. */
export function buildGradingTemplate(config: SheetConfig): SheetTemplate {
  return { ...buildSheetLayout(config).template, alternatives: [buildSheetLayout(config, "", true).template] };
}

/** Phiếu theo cấu hình; gọi `sheetProblem` trước để biết cấu hình có in được không. */
export function buildSheetLayout(config: SheetConfig, title = "", compact = false): SheetLayout {
  const fields: Field[] = [];
  const labels: SheetLabel[] = [];
  const lines: SheetLine[] = [];
  const boxes: SheetBox[] = [];

  // ---- Đầu phiếu ----
  labels.push({ x: LEFT, y: 128, text: "PHIẾU TRẢ LỜI TRẮC NGHIỆM", size: 30, bold: true, role: "title" });
  if (title.trim()) labels.push({ x: LEFT, y: 168, text: truncate(title.trim(), 46), size: 20, role: "subtitle" });
  labels.push({ x: LEFT, y: 222, text: "Họ và tên:", size: 19 });
  lines.push({ x1: LEFT + 96, y1: 226, x2: 700, y2: 226, dashed: true });
  labels.push({ x: LEFT, y: 268, text: "Lớp:", size: 19 });
  lines.push({ x1: LEFT + 46, y1: 272, x2: 340, y2: 272, dashed: true });
  labels.push({ x: 360, y: 268, text: "Phòng thi:", size: 19 });
  lines.push({ x1: 456, y1: 272, x2: 700, y2: 272, dashed: true });
  labels.push({ x: LEFT, y: 314, text: "Chữ ký giám thị:", size: 19 });
  lines.push({ x1: LEFT + 152, y1: 318, x2: 700, y2: 318, dashed: true });
  labels.push({
    x: LEFT + 16,
    y: 382,
    role: "hint",
    text: "Dùng bút chì hoặc bút mực đen tô kín một ô cho mỗi lựa chọn.",
    size: 16,
  });
  labels.push({
    x: LEFT + 16,
    y: 406,
    role: "hint",
    text: "Ghi số báo danh, mã đề vào ô vuông rồi tô ô chữ số tương ứng ở cột dưới.",
    size: 16,
  });
  labels.push({
    x: LEFT + 16,
    y: 430,
    role: "hint",
    text: "Không gạch xoá, không làm bẩn bốn ô vuông đen ở góc phiếu.",
    size: 16,
  });

  boxes.push({ x: LEFT - 12, y: 356, w: 634, h: 90, tint: true });

  const codeLeft = 1040 - (config.codeDigits - 3) * 32;
  digitBlock(fields, labels, boxes, "Số báo danh", codeLeft - 250, STUDENT_ID_DIGITS, fieldId.studentId);
  digitBlock(fields, labels, boxes, "Mã đề", codeLeft, config.codeDigits, fieldId.code);

  // ---- Các phần câu hỏi ----
  let y = QUESTIONS_TOP;
  if (config.choice > 0) {
    const onlyChoice = config.trueFalse === 0 && config.shortAnswer === 0;
    partTitle(
      labels,
      y,
      onlyChoice ? "TRẮC NGHIỆM · Mỗi câu tô một ô A, B, C hoặc D" : "PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn",
    );
    y += PART_TITLE;
    const columnRows = compact ? Math.ceil(config.choice / COLUMNS) : CHOICE_ROWS;
    for (let start = 0; start < config.choice; start += columnRows * COLUMNS) {
      const rows = Math.min(columnRows, config.choice - start);
      for (let column = 0; column < COLUMNS; column++) {
        const first = start + column * columnRows;
        if (first >= config.choice) break;
        const x = LEFT + column * COLUMN_WIDTH;
        boxes.push({
          x: x + 4,
          y,
          w: COLUMN_WIDTH - 16,
          h: 34 + rows * ROW,
          band: 34,
          stripes: { top: y + 34, row: ROW, count: Math.min(rows, config.choice - first) },
        });
        CHOICE_OPTIONS.forEach((option, k) =>
          labels.push({ x: x + 86 + k * 36, y: y + 24, text: option, size: 16, bold: true, anchor: "middle" }),
        );
        for (let row = 0; row < rows && first + row < config.choice; row++) {
          const question = first + row + 1;
          const cy = y + 34 + row * ROW + ROW / 2;
          labels.push({ x: x + 56, y: cy + 6, text: String(question), size: 16, anchor: "end", role: "number" });
          fields.push({
            id: fieldId.choice(question),
            bubbles: CHOICE_OPTIONS.map((option, k) => ({ x: x + 86 + k * 36, y: cy, v: option })),
          });
        }
      }
      y += 34 + rows * ROW + 10;
    }
    y += PART_GAP;
  }

  if (config.trueFalse > 0) {
    partTitle(labels, y, "PHẦN II. Câu trắc nghiệm đúng sai");
    y += PART_TITLE;
    for (let index = 0; index < config.trueFalse; index++) {
      const column = index % COLUMNS;
      const top = y + Math.floor(index / COLUMNS) * (TF_BLOCK + 10);
      const x = LEFT + column * COLUMN_WIDTH;
      const question = index + 1;
      boxes.push({
        x: x + 4,
        y: top,
        w: COLUMN_WIDTH - 16,
        h: TF_BLOCK,
        band: TF_HEAD,
        stripes: { top: top + TF_HEAD, row: ROW, count: 4 },
      });
      labels.push({ x: x + 18, y: top + 22, text: `Câu ${question}`, size: 16, bold: true });
      labels.push({ x: x + 130, y: top + 40, text: "Đúng", size: 14, anchor: "middle" });
      labels.push({ x: x + 180, y: top + 40, text: "Sai", size: 14, anchor: "middle" });
      TRUE_FALSE_STATEMENTS.forEach((statement, s) => {
        const cy = top + TF_HEAD + s * ROW + ROW / 2;
        labels.push({ x: x + 60, y: cy + 6, text: `${statement})`, size: 16 });
        fields.push({
          id: fieldId.trueFalse(question, s),
          bubbles: [
            { x: x + 130, y: cy, v: "Đ" },
            { x: x + 180, y: cy, v: "S" },
          ],
        });
      });
    }
    y += Math.ceil(config.trueFalse / COLUMNS) * (TF_BLOCK + 10) + PART_GAP;
  }

  if (config.shortAnswer > 0) {
    partTitle(labels, y, "PHẦN III. Câu trắc nghiệm trả lời ngắn");
    y += PART_TITLE;
    for (let index = 0; index < config.shortAnswer; index++) {
      const column = index % SHORT_COLUMNS;
      const top = y + Math.floor(index / SHORT_COLUMNS) * (SHORT_BLOCK_HEIGHT + 6);
      const x = LEFT + column * SHORT_BLOCK;
      const question = index + 1;
      boxes.push({
        x: x + 4,
        y: top,
        w: SHORT_BLOCK - 12,
        h: SHORT_BLOCK_HEIGHT,
        band: 26,
        stripes: { top: top + SHORT_HEAD - SHORT_ROW / 2, row: SHORT_ROW, count: 12 },
      });
      labels.push({
        x: x + SHORT_BLOCK / 2,
        y: top + 20,
        text: `Câu ${question}`,
        size: 16,
        bold: true,
        anchor: "middle",
      });
      const cellX = (cell: number) => x + 56 + cell * 32;
      for (let cell = 0; cell < SHORT_ANSWER_CELLS; cell++)
        boxes.push({ x: cellX(cell) - 13, y: top + 27, w: 26, h: 28 });
      const rowValues = ["-", ",", ...DIGITS];
      rowValues.forEach((value, r) =>
        labels.push({ x: x + 26, y: top + SHORT_HEAD + r * SHORT_ROW + 6, text: value, size: 15, anchor: "middle" }),
      );
      for (let cell = 0; cell < SHORT_ANSWER_CELLS; cell++) {
        const bubbles: Bubble[] = [];
        rowValues.forEach((value, r) => {
          // Như phiếu của Bộ: dấu trừ chỉ ở ô đầu, dấu phẩy chỉ ở hai ô giữa.
          if (value === "-" && cell !== 0) return;
          if (value === "," && (cell === 0 || cell === SHORT_ANSWER_CELLS - 1)) return;
          bubbles.push({ x: cellX(cell), y: top + SHORT_HEAD + r * SHORT_ROW, v: value });
        });
        fields.push({ id: fieldId.shortAnswer(question, cell), bubbles });
      }
    }
    y += Math.ceil(config.shortAnswer / SHORT_COLUMNS) * (SHORT_BLOCK_HEIGHT + 6) + PART_GAP;
  }

  const height = compact ? Math.min(SHEET_HEIGHT, y + 100) : SHEET_HEIGHT;

  return {
    template: {
      ...(compact ? { layout: "compact" as const } : {}),
      version: LAYOUT_VERSION,
      width: SHEET_WIDTH,
      height,
      radius: BUBBLE_RADIUS,
      markerSize: MARKER_SIZE,
      markers: markers(height),
      orientation: { x: MARKER_INSET + MARKER_SIZE / 2 + 18, y: MARKER_INSET - 8, w: 160, h: 16 },
      fields,
    },
    labels,
    lines,
    boxes,
  };
}

function digitBlock(
  fields: Field[],
  labels: SheetLabel[],
  boxes: SheetBox[],
  name: string,
  left: number,
  digits: number,
  id: (column: number) => string,
) {
  labels.push({ x: left + ((digits - 1) * 32) / 2, y: 112, text: name, size: 16, bold: true, anchor: "middle" });
  DIGITS.forEach((digit, d) =>
    labels.push({ x: left - 24, y: 176 + d * ROW + 6, text: digit, size: 15, anchor: "middle" }),
  );
  for (let column = 0; column < digits; column++) {
    const x = left + column * 32;
    boxes.push({ x: x - 13, y: 122, w: 26, h: 30 });
    fields.push({ id: id(column), bubbles: DIGITS.map((digit, d) => ({ x, y: 176 + d * ROW, v: digit })) });
  }
  boxes.push({
    x: left - 40,
    y: 94,
    w: digits * 32 + 46,
    h: 176 + 9 * ROW + 22 - 94,
    band: 26,
    stripes: { top: 176 - ROW / 2, row: ROW, count: 10 },
  });
}

function partTitle(labels: SheetLabel[], y: number, text: string) {
  labels.push({ x: LEFT, y: y + 24, text, size: 18, bold: true, role: "part" });
}

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}
