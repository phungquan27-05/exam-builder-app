import type { AppRole } from './role';

export const supportsGoogleSignIn = false;

export async function signInWithGoogle(_role: AppRole, _signal: AbortSignal): Promise<boolean> {
  return false;
}

export async function clearGoogleSignIn(): Promise<void> {}
