import { SessionMode, SessionStatus } from "@/lib/api/gen/game/v1/game_pb";

export const MODE_LABEL: Record<SessionMode, string> = {
  [SessionMode.UNSPECIFIED]: "Hoạt động tương tác",
  [SessionMode.PROJECTOR]: "Trình chiếu trên lớp",
  [SessionMode.LIVE]: "Trực tiếp",
  [SessionMode.CARDS]: "Thẻ giấy",
  [SessionMode.ASSIGNMENT]: "Giao bài",
};

export type StatusView = { label: string; tone: "live" | "done" | "muted" | "warn" };

/** Nhãn trạng thái phiên; bài giao quá hạn mà máy chủ chưa đóng vẫn hiện "Hết hạn". */
export function statusView(mode: SessionMode, status: SessionStatus, deadline: string, now: number): StatusView {
  if (status === SessionStatus.CLOSED) return { label: "Đã đóng", tone: "muted" };
  if (status === SessionStatus.ENDED) return { label: "Đã xong", tone: "done" };
  if (mode === SessionMode.ASSIGNMENT) {
    if (deadline && Date.parse(deadline) < now) return { label: "Hết hạn", tone: "warn" };
    return { label: "Đang mở", tone: "live" };
  }
  if (status === SessionStatus.PLAYING) return { label: "Đang chơi", tone: "live" };
  if (status === SessionStatus.OPEN) return { label: mode === SessionMode.PROJECTOR ? "Đang chơi" : "Đang chờ", tone: "live" };
  return { label: "", tone: "muted" };
}

export function isActive(mode: SessionMode, status: SessionStatus): boolean {
  return status === SessionStatus.OPEN || status === SessionStatus.PLAYING || (mode === SessionMode.ASSIGNMENT && status === SessionStatus.UNSPECIFIED);
}

export function shortDate(iso: string | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}
