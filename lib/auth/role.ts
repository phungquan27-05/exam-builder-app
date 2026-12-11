import { useSyncExternalStore } from 'react';
import { API_ROOT } from '@/lib/config';
import { preferenceStorage } from './storage';

export type AppRole = 'teacher' | 'student';

export const ROLE_LABEL: Record<AppRole, string> = { teacher: 'Giáo viên', student: 'Học sinh' };

const key = `exam-builder-role.${API_ROOT.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
const listeners = new Set<() => void>();
let snapshot: { ready: boolean; role: AppRole | null } = { ready: false, role: null };
let hydration: Promise<void> | undefined;
let persistence = Promise.resolve();

function publish(role: AppRole | null) {
  snapshot = { ready: true, role };
  listeners.forEach((listener) => listener());
}

export function hydrateRole() {
  return hydration ??= preferenceStorage.get(key).catch(() => null).then((role) => {
    publish(role === 'teacher' || role === 'student' ? role : null);
  });
}

export function rememberRole(role: AppRole) {
  const write = persistence.then(async () => {
    await preferenceStorage.set(key, role);
    publish(role);
  });
  persistence = write.catch(() => {});
  return write;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

const getSnapshot = () => snapshot;

export function useAppRole() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
