export type RevealMode = "check" | "finish" | "never";

export const REVEAL_OPTIONS: { value: RevealMode; label: string }[] = [
  { value: "check", label: "Ngay sau mỗi câu" },
  { value: "finish", label: "Sau khi nộp bài" },
  { value: "never", label: "Không cho xem" },
];

function readReveal(v: unknown): RevealMode {
  if (v === "check" || v === "finish" || v === "never") return v;
  if (v === false || v === "false") return "never";
  return "finish";
}

/** Cài đặt bài giao, lưu trong `settings_json` của phiên (`game.proto`, `bo-sung.md`). */
export type AssignSettings = {
  /** RFC3339, rỗng là không có hạn. */
  deadline: string;
  /** Số lần chơi, 0 là không giới hạn. */
  attempts: number;
  /** Khi nào em được xem đáp án, lời giải: ngay sau mỗi câu, sau khi nộp, hoặc không. */
  reveal: RevealMode;
  /** Em chọn tên trong lớp và nhập PIN (lớp của Phòng thi). */
  requireRoster: boolean;
  roomClassId: string;
};

export const DEFAULT_ASSIGN: AssignSettings = { deadline: "", attempts: 1, reveal: "finish", requireRoster: false, roomClassId: "" };

export function readAssignSettings(json: string | undefined | null): AssignSettings {
  let raw: Record<string, unknown> = {};
  try {
    raw = json ? (JSON.parse(json) as Record<string, unknown>) : {};
  } catch {
    raw = {};
  }
  const attempts = Number(raw.attempts);
  return {
    deadline: typeof raw.deadline === "string" ? raw.deadline : "",
    attempts: Number.isFinite(attempts) && attempts >= 0 ? Math.floor(attempts) : DEFAULT_ASSIGN.attempts,
    reveal: readReveal(raw.reveal),
    requireRoster: raw.requireRoster === true,
    roomClassId: typeof raw.roomClassId === "string" ? raw.roomClassId : "",
  };
}

/** Giữ nguyên các khoá khác trong `settings_json` cũ (khi gia hạn). */
export function writeAssignSettings(s: AssignSettings, base?: string): string {
  let rest: Record<string, unknown> = {};
  try {
    rest = base ? (JSON.parse(base) as Record<string, unknown>) : {};
  } catch {
    rest = {};
  }
  const out: Record<string, unknown> = { ...rest, attempts: s.attempts, reveal: s.reveal, requireRoster: s.requireRoster };
  if (s.deadline) out.deadline = s.deadline;
  else delete out.deadline;
  if (s.roomClassId) out.roomClassId = s.roomClassId;
  else delete out.roomClassId;
  return JSON.stringify(out);
}

export type DeadlinePreset = "none" | "today" | "3d" | "7d" | "custom";

function endOfDay(d: Date, addDays: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + addDays, 23, 59, 0, 0);
}

/** Hạn theo nút chọn nhanh: hết ngày hôm nay, hết ngày thứ 3, thứ 7 kể từ hôm nay (giờ máy). */
export function presetDeadline(preset: DeadlinePreset, now = new Date()): string {
  if (preset === "today") return endOfDay(now, 0).toISOString();
  if (preset === "3d") return endOfDay(now, 3).toISOString();
  if (preset === "7d") return endOfDay(now, 7).toISOString();
  return "";
}

const WEEKDAY = ["Chủ nhật", "thứ Hai", "thứ Ba", "thứ Tư", "thứ Năm", "thứ Sáu", "thứ Bảy"];

const pad = (n: number) => String(n).padStart(2, "0");

/** "23:59 hôm nay", "23:59 ngày mai", "23:59, thứ Năm 10/12". */
export function deadlineText(iso: string | undefined | null, now = new Date()): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(d) - day(now)) / 86_400_000);
  if (diff === 0) return `${time} hôm nay`;
  if (diff === 1) return `${time} ngày mai`;
  return `${time}, ${WEEKDAY[d.getDay()]} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
}

export function attemptsText(attempts: number): string {
  return attempts > 0 ? `${attempts} lần` : "Không giới hạn";
}

/** Tin nhắn dán vào nhóm Zalo lớp. */
export function shareMessage(input: { title: string; link: string; deadline?: string; roster: boolean; now?: Date }): string {
  const lines = [`🎮 ${input.title}`];
  const due = deadlineText(input.deadline, input.now);
  if (due) lines.push(`⏰ Hạn chơi: ${due}`);
  lines.push(`👉 Bấm vào: ${input.link}`);
  lines.push(input.roster ? "Chọn tên của em và nhập mã PIN 4 số để vào chơi." : "Nhập tên của em để vào chơi.");
  return lines.join("\n");
}
