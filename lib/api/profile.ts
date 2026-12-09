import { requestJson } from './client';

export interface Wallet {
  balance: number;
  debt?: number;
  expiring?: { points: number; at: string } | null;
}

export interface PublicProfile {
  id: string;
  displayName: string;
  avatarUrl?: string;
  joinedAt: string;
  sharedExams: number;
  totalCopies: number;
}

export const getWallet = (signal?: AbortSignal) =>
  requestJson<Wallet>('GET', '/auth/quota', undefined, { signal });

export const getPublicProfile = (id: string, signal?: AbortSignal) =>
  requestJson<{ profile: PublicProfile }>('GET', `/users/${encodeURIComponent(id)}/profile?limit=1&offset=0`, undefined, { signal });

export const getMe = (signal?: AbortSignal) => requestJson<{
  user: { email?: string; hasPassword: boolean; providers?: string[] };
}>('GET', '/auth/me', undefined, { signal });
