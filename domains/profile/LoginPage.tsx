import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Action, Field } from '@/components/common/Form';
import { BackButton, PageTitle, Screen } from '@/components/common/Screen';
import { Notice } from '@/components/common/Surface';
import { formatApiError } from '@/lib/api/client';
import { login, requestEmailCode, verifyEmailCode } from '@/lib/auth/api';
import { signInWithGoogle, supportsGoogleSignIn } from '@/lib/auth/google';
import { openSite } from '@/lib/web';
import { GoogleLoginButton } from './GoogleLoginButton';

type Mode = 'login' | 'register' | 'password';
const titles: Record<Mode, string> = { login: 'Đăng nhập', register: 'Tạo tài khoản', password: 'Đặt lại mật khẩu' };

export function LoginPage() {
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [code, setCode] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<'email' | 'google' | null>(null);
  const active = useRef<AbortController | null>(null);

  useEffect(() => () => active.current?.abort(), []);

  async function run(method: 'email' | 'google', authenticate: (signal: AbortSignal) => Promise<boolean>) {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(method);
    setError('');
    try {
      const signedIn = await authenticate(controller.signal);
      if (!signedIn || controller.signal.aborted) return;
      if (router.canGoBack()) router.back();
      else router.replace('/profile');
    } catch (cause) {
      if (!controller.signal.aborted) setError(formatApiError(cause));
    } finally {
      active.current = null;
      if (!controller.signal.aborted) setBusy(null);
    }
  }

  function select(next: Mode) {
    if (active.current) return;
    setMode(next);
    setError('');
    setPassword('');
    setSentTo('');
    setCode('');
  }

  function submit() {
    if (active.current) return;
    const address = email.trim();
    if (!address || !address.includes('@')) { setError('Nhập địa chỉ email hợp lệ.'); return; }
    if (mode === 'register' && !sentTo && !displayName.trim()) { setError('Nhập tên hiển thị.'); return; }
    if ((mode === 'login' || (mode === 'register' && !sentTo) || (mode === 'password' && sentTo)) && !password) {
      setError('Nhập mật khẩu.');
      return;
    }
    if (sentTo && !/^\d{6}$/.test(code.trim())) { setError('Nhập đủ 6 chữ số trong email.'); return; }
    void run('email', async (signal) => {
      if (mode === 'login') await login(address, password, signal);
      else if (sentTo) await verifyEmailCode(mode, sentTo, code.trim(), password, signal);
      else {
        const result = await requestEmailCode(mode, address, displayName.trim(), password, signal);
        if (!signal.aborted) {
          setSentTo(result.email || address);
          setPassword('');
        }
        return false;
      }
      return true;
    });
  }

  return (
    <Screen detail>
      <BackButton label={mode === 'login' ? 'Quay lại' : 'Về đăng nhập'} onPress={mode === 'login' ? undefined : () => select('login')} />
      <PageTitle title={titles[mode]} description={mode === 'login' ? 'Dùng tài khoản Soạn Đề Thi của thầy cô.' : undefined} />
      <View className="gap-4">
        {mode === 'register' && !sentTo ? <Field label="Tên hiển thị" value={displayName} onChangeText={setDisplayName} editable={!busy} autoComplete="name" /> : null}
        {sentTo ? <Notice>{`Mã xác nhận đã được gửi đến ${sentTo}.`}</Notice> : <Field label="Email" value={email}
          onChangeText={setEmail} editable={!busy} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" />}
        {sentTo ? <Field label="Mã xác nhận" value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code" maxLength={6} editable={!busy} /> : null}
        {(mode === 'login' || (mode === 'register' && !sentTo) || (mode === 'password' && sentTo)) ? (
          <Field label={mode === 'password' ? 'Mật khẩu mới' : 'Mật khẩu'} value={password} onChangeText={setPassword} secureTextEntry editable={!busy}
            autoCapitalize="none" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} onSubmitEditing={() => void submit()} />
        ) : null}
        {error ? <Notice error>{error}</Notice> : null}
        <Action disabled={Boolean(busy)} onPress={() => void submit()}>{busy === 'email' ? 'Đang xử lý…' : mode === 'login' ? 'Đăng nhập' : sentTo ? 'Xác nhận' : 'Gửi mã xác nhận'}</Action>
      </View>
      {mode === 'login' && supportsGoogleSignIn ? (
        <GoogleLoginButton disabled={Boolean(busy)} loading={busy === 'google'} onPress={() => void run('google', signInWithGoogle)} />
      ) : null}
      {mode === 'login' ? <View className="gap-2">
        <Action variant="outline" disabled={Boolean(busy)} onPress={() => select('register')}>Tạo tài khoản</Action>
        <Action variant="ghost" disabled={Boolean(busy)} onPress={() => select('password')}>Quên mật khẩu</Action>
      </View> : null}
      {sentTo ? <Action variant="ghost" disabled={Boolean(busy)} onPress={() => { setSentTo(''); setCode(''); setError(''); }}>Nhập lại email hoặc gửi mã mới</Action> : null}
      {mode === 'login' && !supportsGoogleSignIn ? <Action variant="link" onPress={() => void openSite('/profile?tab=bao-mat')}>Đặt mật khẩu cho tài khoản Google trên web</Action> : null}
      <Action variant="link" disabled={Boolean(busy)} onPress={() => router.push('/chinh-sach')}>Điều khoản và chính sách bảo mật</Action>
    </Screen>
  );
}
