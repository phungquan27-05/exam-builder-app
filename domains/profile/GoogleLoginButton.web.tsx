import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Action } from '@/components/common/Form';
import { Notice } from '@/components/common/Surface';
import type { GoogleLoginButtonProps } from './GoogleLoginButton';

type GoogleIdentity = {
  accounts: { id: {
    initialize: (options: { client_id: string; callback: (result: { credential: string }) => void }) => void;
    renderButton: (element: HTMLElement, options: {
      theme: string; size: string; shape: string; logo_alignment: string; text: string; locale: string; width: number;
    }) => void;
  } };
};

function identity() {
  return (window as Window & { google?: GoogleIdentity }).google;
}

let loadingScript: Promise<void> | undefined;
function loadGoogle() {
  if (identity()) return Promise.resolve();
  return loadingScript ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      loadingScript = undefined;
      reject(new Error('Không tải được đăng nhập Google. Hãy kiểm tra mạng rồi thử lại.'));
    };
    document.head.appendChild(script);
  });
}

export function GoogleLoginButton({ clientId, providerLoading, providerError, disabled, loading, onRetry, onCredential }: GoogleLoginButtonProps) {
  const element = useRef<HTMLDivElement>(null);
  const callback = useRef(onCredential);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => { callback.current = onCredential; }, [onCredential]);
  useEffect(() => {
    const target = element.current;
    if (!clientId || !target) return;
    let active = true;
    let observer: ResizeObserver | undefined;
    setReady(false);
    setError('');
    void loadGoogle().then(() => {
      if (!active) return;
      const google = identity();
      if (!google) throw new Error('Không tải được đăng nhập Google.');
      google.accounts.id.initialize({ client_id: clientId, callback: ({ credential }) => {
        if (active && credential) callback.current(credential);
      } });
      let renderedWidth = 0;
      const render = () => {
        const width = Math.max(200, Math.min(400, Math.round(target.clientWidth)));
        if (width === renderedWidth) return;
        renderedWidth = width;
        target.replaceChildren();
        google.accounts.id.renderButton(target, {
          theme: 'outline', size: 'large', shape: 'pill', logo_alignment: 'center', text: 'signin_with', locale: 'vi', width,
        });
      };
      render();
      observer = new ResizeObserver(render);
      observer.observe(target);
      setReady(true);
    }).catch((cause: Error) => { if (active) setError(cause.message); });
    return () => { active = false; observer?.disconnect(); target.replaceChildren(); };
  }, [clientId, attempt]);

  const message = error || providerError || (!providerLoading && !clientId ? 'Dịch vụ chưa bật đăng nhập bằng Google.' : '');
  const showButton = ready && !loading && !message;
  return <View className="gap-2">
    <div ref={element} inert={!showButton || disabled} aria-hidden={!showButton || disabled}
      style={{ height: showButton ? 44 : 0, visibility: showButton ? 'visible' : 'hidden', opacity: disabled ? 0.5 : 1, display: 'flex', justifyContent: 'center' }} />
    {message ? <Notice error>{message}</Notice> : null}
    {!showButton ? <Action variant="outline" className="h-[50px] w-full rounded-full sm:h-[50px]" disabled={disabled || !message} onPress={() => {
      if (error) setAttempt((value) => value + 1); else onRetry();
    }}>{message ? 'Thử lại Google' : loading ? 'Đang đăng nhập bằng Google…' : 'Đang tải đăng nhập Google…'}</Action> : null}
  </View>;
}
