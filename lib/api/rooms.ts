import { MOBILE_API_ENABLED } from '@/lib/config';
import { requestJson } from './client';
import type { RoomContent, RoomMode, RoomSettings } from './roomTypes';

export interface RoomSetSummary {
  id: string;
  title: string;
  subject: string;
  grade: number;
  documentId?: string;
  source: { kind?: string; name?: string };
  status: "review" | "ready";
  revision: number;
  questionCount: number;
  rooms: number;
  createdAt: string;
  updatedAt: string;
}

export interface RoomSet extends RoomSetSummary {
  content: RoomContent;
}

export interface SetInput {
  title: string;
  subject?: string;
  grade?: number;
  documentId?: string;
  source?: unknown;
  content: RoomContent;
  revision?: number;
}


export interface RoomClass {
  id: string;
  name: string;
  subject: string;
  /** Khối 1-12, 0 = chưa rõ. */
  grade: number;
  students: number;
  createdAt: string;
  updatedAt: string;
}

export interface RoomStudent {
  id: string;
  classId: string;
  name: string;
  hasPin: boolean;
  lockedUntil?: string;
  lastSeenAt?: string;
  createdAt: string;
}


export interface Room {
  id: string;
  setId?: string;
  code: string;
  title: string;
  mode: RoomMode;
  settings: RoomSettings;
  classIds: string[];
  maxScore: number;
  opensAt: string;
  closesAt?: string;
  closedAt?: string;
  freeAttempts: number;
  createdAt: string;
  updatedAt: string;
  ownerName: string;
  questions: number;
  submitted: number;
  inProgress: number;
  held: number;
  essayPending: number;
  /** Bài đã nộp chưa trả (chỉ có nghĩa khi phòng để trả bài bằng tay). */
  notReturned: number;
  avgScore?: number;
}

export interface RoomInput {
  setId?: string;
  title: string;
  mode: RoomMode;
  classIds: string[];
  opensAt?: string | null;
  closesAt?: string | null;
  settings: RoomSettings;
}

export interface QuestionResult {
  score: number;
  max: number;
  correct: number;
  status: "right" | "partial" | "wrong" | "blank" | "pending";
}

export interface StudentResponse {
  v: string;
  img?: string[];
}

/** Một nét phê trên ảnh. Toạ độ theo ảnh gốc chưa xoay, chuẩn hoá 0..1; `w` tính theo cạnh dài của ảnh. */
export interface Mark {
  t: "pen" | "hl" | "check" | "cross" | "text";
  c?: "r" | "b" | "g";
  w?: number;
  p?: [number, number][];
  x?: number;
  y?: number;
  s?: string;
}

export interface ImageFeedback {
  rot?: number;
  marks?: Mark[];
}

export interface QuestionFeedback {
  note?: string;
  /** Theo URL ảnh trong bài làm của câu. */
  images?: Record<string, ImageFeedback>;
  /** Khoá các ý barem đã tick (xem domains/rooms/rubric.ts), chỉ giáo viên thấy. */
  ticks?: string[];
}

export type EssayFeedback = Record<string, QuestionFeedback>;

export interface RoomAttempt {
  id: string;
  roomId: string;
  studentId?: string;
  classId?: string;
  name: string;
  attemptNo: number;
  status: "in_progress" | "submitted";
  startedAt: string;
  deadlineAt?: string;
  submittedAt?: string;
  autoSubmitted: boolean;
  answers?: Record<string, StudentResponse>;
  answerSeq: number;
  progress: number;
  currentQ: number;
  score?: number;
  autoScore?: number;
  results?: Record<string, QuestionResult>;
  essayGrades?: Record<string, number>;
  essayPending: number;
  comment?: string;
  focusLost: number;
  focusLostMs: number;
  devices: number;
  device?: { kind?: string; browser?: string; os?: string; model?: string };
  billingHold: boolean;
  updatedAt: string;
  gradedAt?: string;
  returnedAt?: string;
  /** Chỉ có khi đọc một bài. */
  feedback?: EssayFeedback;
}

export interface RoomFee {
  attemptPoints: number;
  freeAttempts: number;
}

export interface RoomDetail {
  room: Room;
  content: RoomContent;
  attempts: RoomAttempt[];
  classes: RoomClass[];
  students: RoomStudent[];
  fee?: RoomFee;
}

export const listRooms = (signal?: AbortSignal) =>
  requestJson<{ rooms: Room[]; total: number; serverNow: string }>('GET', '/rooms?limit=200', undefined, { signal });
export const listRoomSets = (signal?: AbortSignal) =>
  requestJson<{ sets: RoomSetSummary[]; total: number }>('GET', '/room-sets?limit=200', undefined, { signal });
export const getRoomSet = (id: string, signal?: AbortSignal) =>
  requestJson<{ set: RoomSet }>('GET', `/room-sets/${encodeURIComponent(id)}`, undefined, { signal });
export const listRoomClasses = (signal?: AbortSignal) =>
  requestJson<{ classes: RoomClass[] }>('GET', '/room-classes', undefined, { signal });
export const getRoomClass = (id: string, signal?: AbortSignal) =>
  requestJson<{ class: RoomClass; students: RoomStudent[] }>('GET', `/room-classes/${encodeURIComponent(id)}`, undefined, { signal });
export const createRoom = (input: RoomInput) => requestJson<{ room: Room }>('POST', '/rooms', input);
const roomPath = (id: string) => `/rooms/${encodeURIComponent(id)}`;
export const getRoom = (id: string, signal?: AbortSignal) =>
  requestJson<{ detail: RoomDetail; serverNow: string }>('GET', roomPath(id), undefined, { signal });
export const closeRoom = (id: string) => requestJson<{ success: true }>('POST', `${roomPath(id)}/close`);
export const reopenRoom = (id: string) => requestJson<{ success: true }>('POST', `${roomPath(id)}/reopen`);

export interface RoomWorkspace {
  rooms: Room[];
  total: number;
  serverNow: string;
  sets: RoomSetSummary[];
  classes: RoomClass[];
}

export async function getRoomWorkspace(signal?: AbortSignal): Promise<RoomWorkspace> {
  if (MOBILE_API_ENABLED) {
    return requestJson<RoomWorkspace>('GET', '/rooms/workspace', undefined, { signal });
  }
  const [rooms, sets, classes] = await Promise.all([listRooms(signal), listRoomSets(signal), listRoomClasses(signal)]);
  return { ...rooms, rooms: rooms.rooms ?? [], sets: sets.sets ?? [], classes: classes.classes ?? [] };
}
