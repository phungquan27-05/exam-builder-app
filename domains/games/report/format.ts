import type { GameItemJSON, ItemKind } from "../items/model";

const FENCE = /```[\s\S]*?(?:```|$)/g;
const IMAGE = /!\[[^\]]*\]\([^)]*\)(\{[^}]*\})?/g;

/** Chữ thường của một đoạn Exam Markdown (giữ `$...$` để hiện công thức), dùng cho bảng, biểu đồ, mô tả. */
export function mdToPlain(md: string | undefined | null): string {
  if (!md) return "";
  return md
    .replace(FENCE, " [hình] ")
    .replace(IMAGE, " [hình] ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/^:::.*$/gm, " ")
    .replace(/<\/?(u|sup|sub|size|color|highlight|font|link|box)[^>]*>/g, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*\n]+)\*/g, "$1")
    .replace(/\[\[([^\]|]+)(\|[^\]]*)?\]\]/g, "....")
    .replace(/\s+/g, " ")
    .trim();
}

export function shorten(text: string, max = 90): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > max * 0.6 ? space : cut.length).replace(/[\s,.;:-]+$/, "")}…`;
}

export const KIND_SHORT: Record<ItemKind, string> = {
  mc: "A-D",
  tf: "Đ/S",
  tf4: "Đ/S 4 ý",
  short: "Trả lời ngắn",
  essay: "Tự luận",
  pairs: "Ghép cặp",
  groups: "Phân nhóm",
  order: "Thứ tự",
  words: "Từ",
  cloze: "Điền chỗ trống",
  labels: "Gắn nhãn",
};

function truthy(v: unknown): boolean | null {
  if (v === true || v === "true" || v === "Đúng" || v === "đúng" || v === "Đ" || v === 1) return true;
  if (v === false || v === "false" || v === "Sai" || v === "sai" || v === "S" || v === 0) return false;
  return null;
}

/** Câu trả lời hoặc đáp án ở dạng chữ gọn cho bảng, Excel, màn xem lại. */
export function formatAnswer(kind: ItemKind | string | undefined, value: unknown): string {
  if (value === undefined || value === null || value === "") return "";
  if (kind === "tf") {
    const b = truthy(value);
    if (b !== null) return b ? "Đúng" : "Sai";
  }
  if (kind === "mc") {
    if (Array.isArray(value)) return value.map(String).join(", ");
    return String(value);
  }
  if (kind === "tf4" && typeof value === "object" && !Array.isArray(value)) {
    const v = value as Record<string, unknown>;
    if (typeof v.id === "string" && "value" in v) return `${v.id}) ${truthy(v.value) ? "Đ" : "S"}`;
    return Object.entries(v)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, b]) => `${k}) ${truthy(b) ? "Đ" : "S"}`)
      .join(", ");
  }
  if (kind === "short" && typeof value === "object" && !Array.isArray(value)) {
    const accept = (value as { accept?: unknown }).accept;
    if (Array.isArray(accept) && accept.length) return String(accept[0]);
  }
  if (kind === "essay" && typeof value === "object" && value && "sample" in value) return mdToPlain(String((value as { sample: unknown }).sample));
  if (kind === "pairs" && Array.isArray(value)) return `${value.length} cặp`;
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") return value ? "Đúng" : "Sai";
  if (Array.isArray(value)) return value.map((v) => (typeof v === "object" ? JSON.stringify(v) : String(v))).join(", ");
  if (typeof value === "object") {
    const v = value as Record<string, unknown>;
    if (typeof v.id === "string" && "value" in v) return String(v.value);
    if ("display" in v) return String(v.display);
    return Object.values(v)
      .map((x) => (x && typeof x === "object" && "display" in (x as object) ? String((x as { display: unknown }).display) : Array.isArray(x) ? String(x[0] ?? "") : String(x)))
      .join(", ");
  }
  return String(value);
}

/** Đáp án đúng của câu (dạng API, có đáp án) ở dạng chữ gọn. */
export function itemAnswerText(item: GameItemJSON): string {
  switch (item.kind) {
    case "mc":
    case "tf":
    case "tf4":
      return formatAnswer(item.kind, item.answer);
    case "short":
      return [typeof item.answer === "string" ? item.answer : "", ...(item.accept ?? [])].filter(Boolean)[0] ?? "";
    case "essay":
      return mdToPlain(item.sample);
    case "pairs":
      return (item.pairs ?? []).map(([l, r]) => `${mdToPlain(l)} - ${mdToPlain(r)}`).join("; ");
    case "groups":
      return (item.groups ?? []).map((g) => `${g.name}: ${g.entries.map(mdToPlain).join(", ")}`).join("; ");
    case "order":
      return (item.steps ?? []).map(mdToPlain).join(" → ");
    case "words":
      return (item.words ?? []).map((w) => w.word).join(", ");
    case "cloze":
      return [...(item.cloze ?? "").matchAll(/\[\[([^\]|]+)/g)].map((m) => m[1].trim()).join(", ");
    case "labels":
      return (item.points ?? []).map((p) => p.label).join(", ");
    default:
      return formatAnswer(item.kind, item.answer);
  }
}

export function percent(rate: number | null | undefined): string {
  if (rate === null || rate === undefined || !Number.isFinite(rate)) return "-";
  return `${Math.round(rate * 100)}%`;
}
