import { router } from 'expo-router';
import { Globe2, KeyRound, ShieldCheck, UserRound } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Image, View } from 'react-native';
import { Action } from '@/components/common/Form';
import { PageTitle, Screen } from '@/components/common/Screen';
import { Empty, Notice, ResourceState, Row, Rows, Stats } from '@/components/common/Surface';
import { Text } from '@/components/ui/text';
import { useRefreshOnFocus, useResource } from '@/hooks/useResource';
import { formatApiError } from '@/lib/api/client';
import { getPublicProfile, getWallet } from '@/lib/api/profile';
import { logout } from '@/lib/auth/api';
import { clearGoogleSignIn } from '@/lib/auth/google';
import type { AuthUser } from '@/lib/auth/session';
import { useSessionUser } from '@/lib/auth/useSessionUser';
import { formatDate } from '@/lib/format';
import { openSite } from '@/lib/web';

export function ProfilePage() {
  const { user, ready } = useSessionUser();
  if (user) return <Account key={user.id} user={user} />;
  return (
    <Screen>
      <PageTitle title="Hồ sơ" description="Quản lý tài khoản và điểm sử dụng." />
      {ready ? <Empty icon={UserRound} title="Đăng nhập vào Soạn Đề Thi" description="Xem thông tin tài khoản, số dư điểm và các đề đã chia sẻ."
        action="Đăng nhập" onPress={() => router.push('/login')} /> : <ResourceState loading error="" retry={() => {}} />}
      <Action variant="link" onPress={() => router.push('/chinh-sach')}>Điều khoản và chính sách bảo mật</Action>
    </Screen>
  );
}

function Account({ user }: { user: AuthUser }) {
  const loadProfile = useCallback((signal: AbortSignal) => getPublicProfile(user.id, signal), [user.id]);
  const profile = useResource(loadProfile);
  const wallet = useResource(getWallet);
  const refresh = useCallback(() => { profile.refresh(); wallet.refresh(); }, [profile.refresh, wallet.refresh]);
  useRefreshOnFocus(refresh);
  const [confirm, setConfirm] = useState(false);
  const [ending, setEnding] = useState(false);
  const [error, setError] = useState('');
  const info = profile.data?.profile;
  const balance = wallet.data;

  async function signOut() {
    setEnding(true);
    if (user.providers?.includes('google')) await clearGoogleSignIn().catch(() => {});
    try {
      await logout();
    } catch (cause) {
      setError(formatApiError(cause));
    } finally {
      setEnding(false);
    }
  }

  return (
    <Screen refresh={refresh} refreshing={(profile.loading || wallet.loading) && Boolean(info || balance)}>
      <PageTitle title="Hồ sơ" />
      <View className="flex-row items-center gap-4 rounded-xl border border-border bg-muted p-4">
        <View className="size-14 items-center justify-center overflow-hidden rounded-full border border-border bg-background">
          {user.avatarUrl ? <Image source={{ uri: user.avatarUrl }} style={{ width: 56, height: 56 }} /> :
            <Text className="font-display text-[29px]">{user.displayName.trim()[0]?.toLocaleUpperCase('vi') || 'S'}</Text>}
        </View>
        <View className="min-w-0 flex-1 gap-1">
          <Text variant="h2">{info?.displayName || user.displayName}</Text>
          {user.email ? <Text className="text-sm text-subtle" selectable>{user.email}</Text> : null}
          {info?.joinedAt ? <Text className="text-[13px] text-subtle">Tham gia từ {formatDate(info.joinedAt)}</Text> : null}
        </View>
      </View>
      <ResourceState loading={(profile.loading || wallet.loading) && !info && !balance} error={wallet.error || profile.error} retry={refresh} />
      <Stats values={[
        { label: 'Điểm hiện có', value: balance?.balance.toLocaleString('vi-VN') ?? '—' },
        { label: 'Đề đã chia sẻ', value: info?.sharedExams ?? '—' },
        { label: 'Lượt sao chép', value: info?.totalCopies ?? '—' },
      ]} />
      {balance?.expiring ? <Notice>{`${balance.expiring.points.toLocaleString('vi-VN')} điểm sẽ hết hạn ngày ${formatDate(balance.expiring.at)}.`}</Notice> : null}
      <View className="gap-3">
        <Text variant="h2">Tài khoản</Text>
        <Rows>
          <Row icon={KeyRound} title="Đăng nhập và bảo mật" description="Xem phương thức đăng nhập và đổi mật khẩu"
            onPress={() => router.push('/security')} />
          <Row icon={Globe2} title="Hồ sơ trên web" description="Xem tài liệu, đề thi và lịch sử điểm"
            onPress={() => void openSite('/profile')} />
          <Row icon={ShieldCheck} title="Điều khoản và chính sách" last
            onPress={() => router.push('/chinh-sach')} />
        </Rows>
      </View>
      {error ? <Notice error>{error}</Notice> : null}
      {confirm ? <View className="gap-2 rounded-xl border border-border p-3">
        <Text>Xác nhận đăng xuất trên thiết bị này?</Text>
        <View className="flex-row gap-2">
          <Action variant="outline" className="flex-1" disabled={ending} onPress={() => setConfirm(false)}>Huỷ</Action>
          <Action variant="destructive" className="flex-1" disabled={ending} onPress={() => void signOut()}>{ending ? 'Đang đăng xuất…' : 'Đăng xuất'}</Action>
        </View>
      </View> : <Action variant="outline" onPress={() => setConfirm(true)}>Đăng xuất</Action>}
    </Screen>
  );
}
