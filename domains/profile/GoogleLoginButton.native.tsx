import { lazy, Suspense, type ComponentType } from 'react';
import type { GoogleSignInButtonProps } from 'react-native-nitro-google-signin';
import { Skeleton } from '@/components/ui/skeleton';
import type { GoogleLoginButtonProps } from './GoogleLoginButton';

const BrandedButton = lazy<ComponentType<GoogleSignInButtonProps>>(async () => {
  try {
    const { GoogleSignInButton } = await import('react-native-nitro-google-signin');
    return { default: GoogleSignInButton };
  } catch {
    // Keep email sign-in available in an older native build.
    return { default: () => null };
  }
});

export function GoogleLoginButton(props: GoogleLoginButtonProps) {
  return <Suspense fallback={<Skeleton className="h-12" />}>
    <BrandedButton
      {...props}
      size="wide"
      colorScheme="light"
      signInBehavior="none"
      accessibilityRole="button"
      accessibilityLabel="Đăng nhập bằng Google"
      style={{ width: '100%' }}
    />
  </Suspense>;
}
