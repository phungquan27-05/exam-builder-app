import { requestJson } from './client';
import type { RoomMode } from './roomTypes';

export interface PublicRoom {
  code: string;
  title: string;
  mode: RoomMode;
  teacher: string;
  questions: number;
  durationMin: number;
  maxAttempts: number;
  opensAt: string;
  closesAt?: string;
  state: 'upcoming' | 'open' | 'late' | 'closed';
  allowGuests: boolean;
  classes: { id: string; name: string }[];
}

export interface StudentRosterEntry {
  id: string;
  name: string;
  hasPin: boolean;
}

export interface StudentAttempt {
  id: string;
  status: string;
  submittedAt?: string;
  score?: number;
  maxScore: number;
  pending: boolean;
  waiting?: boolean;
  gradedAt?: string;
  revisionStatus?: 'assigned' | 'submitted';
}

export interface StudentMe {
  name: string;
  className?: string;
  teacher?: string;
  guest: boolean;
  assignments: { room: PublicRoom; attempts: StudentAttempt[] }[];
  serverNow: string;
}

export interface StudentResult {
  room: PublicRoom & { maxScore: number };
  status: 'in_progress' | 'submitted';
  startedAt: string;
  submittedAt?: string;
  answered: number;
  showScore: boolean;
  score?: number;
  essayPending: number;
  essayWaiting?: boolean;
  autoScore?: number;
  autoMax?: number;
  comment?: string;
  revision?: { submittedAt?: string };
}

export const getPublicRoom = (code: string, signal: AbortSignal) =>
  requestJson<{ room: PublicRoom }>('GET', `/student/rooms/${encodeURIComponent(code)}`, undefined, { auth: false, signal });

export const getRoster = (code: string, id: string, signal: AbortSignal) =>
  requestJson<{ students: StudentRosterEntry[] }>('GET', `/student/rooms/${encodeURIComponent(code)}/roster/${encodeURIComponent(id)}`,
    undefined, { auth: false, signal });

export const studentLogin = (code: string, studentId: string, pin: string, signal: AbortSignal) =>
  requestJson<{ token: string; name: string; pinCreated: boolean }>('POST', '/student/login', { code, studentId, pin },
    { auth: false, signal });

export const getStudentMe = (accessToken: string, signal: AbortSignal) =>
  requestJson<{ me: StudentMe }>('GET', '/student/me', undefined, { accessToken, signal });

export const getStudentResult = (id: string, accessToken: string, signal: AbortSignal) =>
  requestJson<{ result: StudentResult }>('GET', `/student/attempts/${encodeURIComponent(id)}/result`, undefined,
    { accessToken, signal });

export const studentLogout = (accessToken: string) =>
  requestJson<{ success: true }>('POST', '/student/logout', undefined, { accessToken });
