import type { Room } from "@/lib/api/rooms";
import type { RoomMode, RoomSettings } from "@/lib/api/roomTypes";

export function roomStatus(room: Pick<Room, "opensAt" | "closesAt" | "closedAt">, now = Date.now()): { label: string; tone: "live" | "soon" | "closed" } {
  if (room.closedAt || (room.closesAt && Date.parse(room.closesAt) < now)) return { label: "Đã đóng", tone: "closed" };
  if (Date.parse(room.opensAt) > now) return { label: "Sắp mở", tone: "soon" };
  return { label: "Đang mở", tone: "live" };
}

export function presetSettings(mode: RoomMode): RoomSettings {
  switch (mode) {
    case "exam":
      return { durationMin: 60, lateJoinMin: 15, maxAttempts: 1, shuffleQuestions: true, shuffleOptions: true, showScore: "close", showAnswers: "close", proctor: "full", allowGuests: false, essayReturn: "manual" };
    case "practice":
      return { durationMin: 0, lateJoinMin: 0, maxAttempts: 0, shuffleQuestions: false, shuffleOptions: true, showScore: "submit", showAnswers: "submit", proctor: "off", allowGuests: false, essayReturn: "manual" };
    default:
      return { durationMin: 0, lateJoinMin: 0, maxAttempts: 1, shuffleQuestions: true, shuffleOptions: true, showScore: "submit", showAnswers: "close", proctor: "light", allowGuests: false, essayReturn: "manual" };
  }
}
