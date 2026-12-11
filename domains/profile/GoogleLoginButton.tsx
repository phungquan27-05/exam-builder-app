export interface GoogleLoginButtonProps {
  clientId?: string;
  providerLoading: boolean;
  providerError: string;
  disabled: boolean;
  loading: boolean;
  onPress: () => void;
  onRetry: () => void;
  onCredential: (token: string) => void;
}

export function GoogleLoginButton(_props: GoogleLoginButtonProps) {
  return null;
}
