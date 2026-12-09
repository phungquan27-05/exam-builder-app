import { requestJson } from '@/lib/api/client';
import { clearSession, saveSession, type AuthSession } from './session';

async function startSession(path: string, body: object, signal?: AbortSignal) {
  const session = await requestJson<AuthSession>('POST', path, body, { auth: false, signal });
  if (!signal?.aborted) await saveSession(session);
}

export function login(email: string, password: string, signal?: AbortSignal) {
  return startSession('/auth/login', { email, password }, signal);
}

export function getAuthProviders(signal?: AbortSignal) {
  return requestJson<{ googleClientId?: string }>('GET', '/auth/providers', undefined, { auth: false, signal });
}

export function loginWithGoogleToken(idToken: string, signal: AbortSignal) {
  return startSession('/auth/oauth/google/token', { idToken }, signal);
}

export async function logout() {
  const refreshToken = await clearSession();
  if (refreshToken) await requestJson('POST', '/auth/logout', { refreshToken }, { auth: false });
}

export function setPassword(currentPassword: string, newPassword: string) {
  return requestJson<{ success: true }>('PUT', '/auth/password', { currentPassword, newPassword });
}

export function requestEmailCode(mode: 'register' | 'password', email: string, displayName: string, password: string, signal?: AbortSignal) {
  const path = mode === 'register' ? '/auth/register/start' : '/auth/password/forgot';
  return requestJson<{ email: string; expiresIn: number; resendAfter: number }>(
    'POST', path, mode === 'register' ? { email, displayName, password } : { email }, { auth: false, signal },
  );
}

export function verifyEmailCode(mode: 'register' | 'password', email: string, code: string, newPassword: string, signal?: AbortSignal) {
  const path = mode === 'register' ? '/auth/register/verify' : '/auth/password/reset';
  return startSession(path, { email, code, ...(mode === 'password' && { newPassword }) }, signal);
}
