import { requestJson } from '@/lib/api/client';
import { rememberRole, type AppRole } from './role';
import { clearSession, saveSession, type AuthSession } from './session';

async function startSession(path: string, body: object, role: AppRole, signal: AbortSignal) {
  const session = await requestJson<AuthSession>('POST', path, body, { auth: false, signal });
  if (signal.aborted) return;
  await rememberRole(role);
  if (!signal.aborted) await saveSession(session);
}

export function login(email: string, password: string, role: AppRole, signal: AbortSignal) {
  return startSession('/auth/login', { email, password }, role, signal);
}

export function getAuthProviders(signal?: AbortSignal) {
  return requestJson<{ googleClientId?: string; emailCodes?: boolean }>('GET', '/auth/providers', undefined, { auth: false, signal });
}

export function loginWithGoogleToken(idToken: string, role: AppRole, signal: AbortSignal) {
  return startSession('/auth/oauth/google/token', { idToken }, role, signal);
}

export async function logout() {
  const refreshToken = await clearSession();
  if (refreshToken) await requestJson('POST', '/auth/logout', { refreshToken }, { auth: false });
}

export function setPassword(currentPassword: string, newPassword: string) {
  return requestJson<{ success: true }>('PUT', '/auth/password', { currentPassword, newPassword });
}

export function requestPasswordCode(email: string, resend: boolean, signal: AbortSignal) {
  return requestJson<{ email: string; expiresIn: number; resendAfter: number }>('POST',
    resend ? '/auth/password/resend' : '/auth/password/forgot', { email }, { auth: false, signal });
}

export function resetPassword(email: string, code: string, newPassword: string, role: AppRole, signal: AbortSignal) {
  return startSession('/auth/password/reset', { email, code, newPassword }, role, signal);
}
