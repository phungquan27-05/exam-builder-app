export const supportsGoogleSignIn = false;

export async function signInWithGoogle(_signal: AbortSignal): Promise<boolean> {
  return false;
}

export async function clearGoogleSignIn(): Promise<void> {}
