import { ApiError } from '@/lib/api/client';
import { getStudentMe, getStudentResult, studentLogout } from '@/lib/api/student';
import { API_ROOT } from '@/lib/config';
import { sessionStorage } from './storage';

const studentKey = (userId: string) =>
  `exam-builder-student.${API_ROOT}.${userId}`.replace(/[^a-zA-Z0-9._-]/g, '_');

export async function loadStudent(userId: string, signal: AbortSignal) {
  const key = studentKey(userId);
  const token = await sessionStorage.get(key);
  if (!token) return null;
  try {
    return (await getStudentMe(token, signal)).me;
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 401)) throw error;
    if (!signal.aborted && await sessionStorage.get(key) === token) await sessionStorage.remove(key);
    return null;
  }
}

export async function saveStudentSession(userId: string, token: string) {
  const key = studentKey(userId);
  const previous = await sessionStorage.get(key);
  await sessionStorage.set(key, token);
  if (previous && previous !== token) void studentLogout(previous).catch(() => {});
}

export async function loadStudentResult(userId: string, id: string, signal: AbortSignal) {
  const token = await sessionStorage.get(studentKey(userId));
  if (!token) throw new Error('Hãy kết nối lại hồ sơ lớp để xem kết quả.');
  return (await getStudentResult(id, token, signal)).result;
}

export async function disconnectStudent(userId: string) {
  const key = studentKey(userId);
  const token = await sessionStorage.get(key);
  if (!token) return;
  await sessionStorage.remove(key);
  void studentLogout(token).catch(() => {});
}
