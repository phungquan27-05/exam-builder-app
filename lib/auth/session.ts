import { API_ROOT, MOBILE_API_ENABLED } from '@/lib/config';
import { sessionStorage } from './storage';

export interface AuthUser {
  id: string;
  email?: string;
  displayName: string;
  avatarUrl?: string;
  role: 'user' | 'admin';
  providers?: string[];
}

export interface AuthSession {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  expiresAt?: number;
}

type Snapshot = { ready: boolean; user: AuthUser | null };
const sessionScope = MOBILE_API_ENABLED ? API_ROOT : API_ROOT.slice(0, -'/api'.length);
const key = `exam-builder-session.${sessionScope.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
const listeners = new Set<() => void>();
let snapshot: Snapshot = { ready: false, user: null };
let session: AuthSession | null = null;
let hydration: Promise<void> | undefined;
let refreshing: Promise<string | null> | undefined;
let persistence: Promise<void> = Promise.resolve();

function publish() {
  if (snapshot.ready && snapshot.user === session?.user) return;
  snapshot = { ready: true, user: session?.user ?? null };
  listeners.forEach((listener) => listener());
}

export function sessionSnapshot() { return snapshot; }
export function subscribeSession(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function hydrateSession() {
  return hydration ??= sessionStorage.get(key).then((raw) => {
    if (raw) {
      const value = JSON.parse(raw) as AuthSession;
      if (value.user?.id && value.accessToken && value.refreshToken) session = value;
    }
  }).catch(() => {}).finally(publish);
}

export function saveSession(value: AuthSession | null) {
  session = value && {
    user: value.user,
    accessToken: value.accessToken,
    refreshToken: value.refreshToken,
    expiresIn: value.expiresIn,
    expiresAt: Date.now() + value.expiresIn * 1000,
  };
  const stored = session;
  publish();
  const write = persistence.then(() => stored
    ? sessionStorage.set(key, JSON.stringify(stored))
    : sessionStorage.remove(key));
  persistence = write.catch(() => {});
  return write;
}

export async function sessionAccessToken(rejected?: string): Promise<string | null> {
  await hydrateSession();
  const current = session;
  if (!current) return null;
  if ((current.expiresAt ?? 0) > Date.now() + 30_000 && current.accessToken !== rejected) {
    return current.accessToken;
  }
  refreshing ??= (async () => {
    const response = await fetch(`${API_ROOT}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: current.refreshToken }),
    });
    if (session !== current) return null;
    if (response.status === 401) {
      await saveSession(null);
      return null;
    }
    if (!response.ok) throw new Error('Không thể làm mới phiên đăng nhập. Hãy thử lại.');
    const next = await response.json() as AuthSession;
    if (session !== current) return null;
    // Keep the rotated token in memory even if the storage write fails.
    await saveSession(next).catch(() => {});
    return session?.accessToken === next.accessToken ? next.accessToken : null;
  })().finally(() => { refreshing = undefined; });
  return refreshing;
}

export async function clearSession() {
  await hydrateSession();
  // Revoke the latest token if it was already being rotated.
  await refreshing?.catch(() => {});
  const refreshToken = session?.refreshToken;
  await saveSession(null);
  return refreshToken;
}
