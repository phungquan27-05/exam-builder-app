import type { Room, RoomClass } from "@/lib/api/rooms";
import { fold } from "@/lib/format";

/**
 * Khối từ tên lớp: số đầu tiên từ 1 đến 12 (T9CB, T9NC01 -> 9; T10CB -> 10; "2025-2026 lớp 9" -> 9), không thấy thì 0.
 * Khớp GuessGrade bên BE (internal/service/rooms/service.go) và migration 000098.
 */
export function guessGrade(name: string): number {
  for (const m of name.matchAll(/\d+/g)) {
    if (m[0].length > 2) continue;
    const n = Number(m[0]);
    if (n >= 1 && n <= 12) return n;
  }
  return 0;
}

/** Phạm vi lọc phòng: tất cả, một khối, một lớp, hoặc phòng không gắn lớp. */
export type RoomScope = "all" | "none" | `k:${number}` | `c:${string}`;

type ScopeRoom = Pick<Room, "classIds">;
type ScopeClass = Pick<RoomClass, "id" | "name" | "grade">;

export interface ScopeGroup {
  /** 0 = lớp chưa rõ khối. */
  grade: number;
  rooms: number;
  classes: { id: string; name: string; rooms: number }[];
}

export interface ScopeOptions {
  all: number;
  none: number;
  groups: ScopeGroup[];
}

/** Nhóm lớp theo khối kèm số phòng; khối tăng dần, lớp chưa rõ khối để cuối. */
export function scopeOptions(classes: ScopeClass[], rooms: ScopeRoom[]): ScopeOptions {
  const byGrade = new Map<number, ScopeClass[]>();
  for (const c of classes) {
    const g = c.grade > 0 ? c.grade : 0;
    byGrade.set(g, [...(byGrade.get(g) ?? []), c]);
  }
  const grades = [...byGrade.keys()].sort((a, b) => (a === 0 ? 99 : a) - (b === 0 ? 99 : b));
  const groups = grades.map((grade) => {
    const list = byGrade.get(grade)!;
    const ids = new Set(list.map((c) => c.id));
    return {
      grade,
      rooms: rooms.filter((r) => r.classIds.some((id) => ids.has(id))).length,
      classes: list
        .map((c) => ({ id: c.id, name: c.name, rooms: rooms.filter((r) => r.classIds.includes(c.id)).length }))
        .sort((a, b) => a.name.localeCompare(b.name, "vi", { numeric: true })),
    };
  });
  return { all: rooms.length, none: rooms.filter((r) => r.classIds.length === 0).length, groups };
}

/** Phạm vi đã lưu còn dùng được không (lớp có thể đã xoá, khối đã đổi); không thì về "all". */
export function validScope(scope: string | null | undefined, classes: ScopeClass[]): RoomScope {
  if (scope === "all" || scope === "none") return scope;
  if (scope?.startsWith("c:") && classes.some((c) => c.id === scope.slice(2))) return scope as RoomScope;
  if (scope?.startsWith("k:")) {
    const g = Number(scope.slice(2));
    if (classes.some((c) => (c.grade > 0 ? c.grade : 0) === g)) return `k:${g}`;
  }
  return "all";
}

export function inScope(room: ScopeRoom, scope: RoomScope, classes: ScopeClass[]): boolean {
  if (scope === "all") return true;
  if (scope === "none") return room.classIds.length === 0;
  if (scope.startsWith("c:")) return room.classIds.includes(scope.slice(2));
  const g = Number(scope.slice(2));
  return classes.some((c) => (c.grade > 0 ? c.grade : 0) === g && room.classIds.includes(c.id));
}

/** Tìm theo tên phòng hoặc mã phòng, không phân biệt dấu. */
export function matchesQuery(room: Pick<Room, "title" | "code">, query: string): boolean {
  const needle = fold(query.trim());
  if (!needle) return true;
  return fold(`${room.title} ${room.code}`).includes(needle);
}

export function scopeLabel(scope: RoomScope, classes: ScopeClass[]): string {
  if (scope === "all") return "Tất cả lớp";
  if (scope === "none") return "Không gắn lớp";
  if (scope.startsWith("c:")) return classes.find((c) => c.id === scope.slice(2))?.name ?? "Tất cả lớp";
  const g = Number(scope.slice(2));
  return g > 0 ? `Khối ${g}` : "Chưa rõ khối";
}

/** Lớp theo khối tăng dần (chưa rõ khối để cuối), cùng khối theo tên. */
export function sortClasses<T extends ScopeClass>(classes: T[]): T[] {
  const key = (c: ScopeClass) => (c.grade > 0 ? c.grade : 99);
  return [...classes].sort((a, b) => key(a) - key(b) || a.name.localeCompare(b.name, "vi", { numeric: true }));
}
