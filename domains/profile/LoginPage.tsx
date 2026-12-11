import { Redirect, router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Image, Platform, View } from 'react-native';
import { Action, FloatingInput } from '@/components/common/Form';
import { BackButton, PageTitle, Screen } from '@/components/common/Screen';
import { Notice, ResourceState } from '@/components/common/Surface';
import { RolePicker } from '@/components/navigation/RolePicker';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useResource } from '@/hooks/useResource';
import { formatApiError } from '@/lib/api/client';
import { getAuthProviders, login, loginWithGoogleToken, requestPasswordCode, resetPassword } from '@/lib/auth/api';
import { signInWithGoogle, supportsGoogleSignIn } from '@/lib/auth/google';
import { rememberRole, useAppRole, type AppRole } from '@/lib/auth/role';
import { useSessionUser } from '@/lib/auth/useSessionUser';
import { GoogleLoginButton } from './GoogleLoginButton';

export function LoginPage() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { role: savedRole, ready } = useAppRole();
  const session = useSessionUser();
  const [selected, setSelected] = useState<AppRole | null>(null);
  const [error, setError] = useState('');
  const role = selected ?? savedRole;

  if (!ready || !session.ready) return <Screen detail><ResourceState loading error="" retry={() => {}} /></Screen>;
  if (session.user && role && role === savedRole) {
    const destination = typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') &&
      !next.includes('\\') && !next.startsWith('/login') && (role === 'teacher' || next === '/security') ? next : '/';
    return <Redirect href={destination as Href} />;
  }

  function select(next: AppRole) {
    setSelected(next);
    if (session.user) void rememberRole(next).catch(() => setError('Chưa lưu được tư cách trên thiết bị.'));
  }

  return (
    <Screen detail className="max-w-[420px] flex-grow justify-between gap-6 px-5 pb-6 pt-3 sm:pt-8">
      {role ? (session.user ? <ResourceState loading={!error} error={error} retry={() => select(role)} /> :
        <LoginForm key={role} role={role} />) : <>
        <PageTitle title="Đăng nhập" />
        <RolePicker onSelect={select} />
      </>}
    </Screen>
  );
}

function LoginForm({ role }: { role: AppRole }) {
  const [mode, setMode] = useState<'login' | 'forgot' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [resendAt, setResendAt] = useState(0);
  const [wait, setWait] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<'email' | 'google' | null>(null);
  const active = useRef<AbortController | null>(null);
  const providers = useResource(getAuthProviders);

  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    if (!resendAt) return;
    const update = () => setWait(Math.max(0, Math.ceil((resendAt - Date.now()) / 1000)));
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [resendAt]);

  async function run(method: 'email' | 'google', task: (signal: AbortSignal) => Promise<unknown>) {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(method);
    setError('');
    try {
      await task(controller.signal);
    } catch (cause) {
      if (!controller.signal.aborted) setError(formatApiError(cause));
    } finally {
      active.current = null;
      if (!controller.signal.aborted) setBusy(null);
    }
  }

  function changeMode(next: typeof mode) {
    setMode(next);
    setError('');
    setPassword('');
    setCode('');
  }

  async function sendCode(address: string, resend: boolean, signal: AbortSignal) {
    const result = await requestPasswordCode(address, resend, signal);
    if (!signal.aborted) {
      setSentTo(result.email || address);
      setResendAt(Date.now() + result.resendAfter * 1000);
      setWait(result.resendAfter);
      changeMode('reset');
    }
  }

  function submit() {
    if (active.current) return;
    const address = mode === 'reset' ? sentTo : email.trim();
    if (!address.includes('@')) { setError('Nhập địa chỉ email hợp lệ.'); return; }
    if (mode === 'login' && !password) { setError('Nhập mật khẩu.'); return; }
    if (mode === 'reset' && !/^\d{6}$/.test(code.trim())) { setError('Nhập đủ 6 chữ số trong email.'); return; }
    if (mode === 'reset' && password.length < 8) { setError('Mật khẩu mới cần ít nhất 8 ký tự.'); return; }

    void run('email', async (signal) => {
      if (mode === 'forgot') return sendCode(address, false, signal);
      if (mode === 'reset') await resetPassword(address, code.trim(), password, role, signal);
      else await login(address, password, role, signal);
    });
  }

  const title = mode === 'login' ? 'Đăng nhập' : mode === 'forgot' ? 'Quên mật khẩu' : 'Đặt mật khẩu mới';
  const googleAvailable = Platform.OS === 'web' || supportsGoogleSignIn;
  const subtitle = mode === 'login'
    ? role === 'teacher' ? 'Đăng nhập để soạn đề, chấm bài và mở phòng thi.' : 'Đăng nhập để vào phòng thi và xem kết quả.'
    : mode === 'forgot' ? 'Nhập email để nhận mã đặt lại mật khẩu.' : '';

  return (
    <>
      <View className="gap-5">
        {mode !== 'login' ? (
          <BackButton label="Về đăng nhập" onPress={() => { if (!active.current) changeMode('login'); }} />
        ) : null}

        <View className={mode === 'login' ? 'items-center pt-4' : 'items-center pb-1 pt-2'}>
          <View
            className="overflow-hidden rounded-[16px]"
            style={{ boxShadow: '0 4px 14px rgba(55, 53, 47, 0.10)' }}
          >
            <Image
              source={require('@/assets/app-512.png')}
              style={{ width: 60, height: 60 }}
              accessibilityLabel="Soạn Đề Thi"
            />
          </View>
          <Text className="mt-3 text-center font-display text-[20px] leading-[26px] text-foreground">
            {mode === 'login' ? 'Soạn Đề Thi' : title}
          </Text>
          {subtitle ? (
            <Text className="mt-1 text-center text-[13px] leading-[19px] text-subtle">{subtitle}</Text>
          ) : null}
        </View>

        {error ? <Notice error>{error}</Notice> : null}

        {mode === 'login' && googleAvailable ? (
          <View className="gap-4">
            <GoogleLoginButton
              clientId={providers.data?.googleClientId}
              providerError={providers.error}
              providerLoading={providers.loading}
              onRetry={providers.refresh}
              disabled={Boolean(busy)}
              loading={busy === 'google'}
              onPress={() => void run('google', (signal) => signInWithGoogle(role, signal))}
              onCredential={(token) => void run('google', (signal) => loginWithGoogleToken(token, role, signal))}
            />
            <View className="flex-row items-center gap-3">
              <View className="h-px flex-1 bg-border" />
              <Text className="text-[12.5px] leading-[17px] text-subtle">hoặc tiếp tục với tài khoản và mật khẩu</Text>
              <View className="h-px flex-1 bg-border" />
            </View>
          </View>
        ) : null}

        <View className="gap-4">
          {mode === 'reset' ? (
            <>
              <Notice>{`Nếu email ${sentTo} có tài khoản, mã sẽ đến trong giây lát. Hãy kiểm tra cả thư rác.`}</Notice>
              <FloatingInput
                label="Mã xác nhận (6 chữ số)"
                value={code}
                onChangeText={(value) => setCode(value.replace(/\D/g, ''))}
                keyboardType="number-pad"
                autoComplete="one-time-code"
                maxLength={6}
                editable={!busy}
              />
            </>
          ) : (
            <FloatingInput
              label={mode === 'login' ? 'Email' : 'Email tài khoản'}
              value={email}
              onChangeText={setEmail}
              editable={!busy}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              autoComplete={mode === 'login' ? 'username' : 'email'}
            />
          )}

          {mode !== 'forgot' ? (
            <FloatingInput
              label={mode === 'login' ? 'Mật khẩu' : 'Mật khẩu mới (tối thiểu 8 ký tự)'}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              editable={!busy}
              autoCapitalize="none"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              onSubmitEditing={submit}
            />
          ) : null}

          {mode === 'login' && providers.data?.emailCodes ? (
            <Button
              variant="link"
              size="sm"
              className="-my-2 h-9 self-end px-1"
              hitSlop={6}
              disabled={Boolean(busy)}
              onPress={() => changeMode('forgot')}
            >
              <Text className="text-[13px] font-body-medium text-[#2383e2]">Quên mật khẩu?</Text>
            </Button>
          ) : null}

          <Action className="mt-1 h-[50px] w-full rounded-full sm:h-[50px]" disabled={Boolean(busy)} onPress={submit}>
            {busy === 'email' ? 'Đang xử lý…' : mode === 'forgot' ? 'Gửi mã' : title}
          </Action>

          {mode === 'reset' ? (
            <View className="flex-row flex-wrap gap-2">
              <Action
                className="h-[46px] flex-1 rounded-full sm:h-[46px]"
                variant="outline"
                disabled={Boolean(busy)}
                onPress={() => changeMode('forgot')}
              >
                Đổi email
              </Action>
              <Action
                className="h-[46px] flex-1 rounded-full sm:h-[46px]"
                variant="ghost"
                disabled={Boolean(busy) || wait > 0}
                onPress={() => void run('email', (signal) => sendCode(sentTo, true, signal))}
              >
                {wait > 0 ? `Gửi lại sau ${wait} giây` : 'Gửi lại mã'}
              </Action>
            </View>
          ) : null}
        </View>
      </View>

      {mode === 'login' ? (
        <View className="gap-3.5 pt-4">
          {!googleAvailable ? (
            <Text className="text-center text-[11.5px] leading-[16px] text-subtle">
              Đăng nhập Google cần bản cài Soạn Đề Thi đã cấu hình Google.
            </Text>
          ) : null}

          <Text className="px-2 text-center text-[11.5px] leading-[17px] text-subtle">
            {'Bằng cách tiếp tục, bạn đã đồng ý với '}
            <Text
              accessibilityRole="link"
              onPress={() => { if (!busy) router.push('/chinh-sach'); }}
              className="text-[11.5px] leading-[17px] font-body-medium text-secondaryText underline"
            >
              Điều khoản sử dụng
            </Text>
            {' và '}
            <Text
              accessibilityRole="link"
              onPress={() => { if (!busy) router.push('/chinh-sach'); }}
              className="text-[11.5px] leading-[17px] font-body-medium text-secondaryText underline"
            >
              Chính sách bảo mật
            </Text>
            {'.'}
          </Text>
        </View>
      ) : null}
    </>
  );
}
