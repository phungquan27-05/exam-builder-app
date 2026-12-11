import { router } from 'expo-router';
import { BadgeCheck, ChevronRight, Coins, Globe2, GraduationCap, KeyRound, LogOut, ShieldCheck } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConfirmModal } from '@/components/common/ConfirmModal';
import { Screen } from '@/components/common/Screen';
import { MenuRow, PROFILE_SURFACE, ResourceState, SectionCard } from '@/components/common/Surface';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useRefreshOnFocus, useResource } from '@/hooks/useResource';
import { formatApiError } from '@/lib/api/client';
import { getPublicProfile, getWallet } from '@/lib/api/profile';
import { logout } from '@/lib/auth/api';
import { clearGoogleSignIn } from '@/lib/auth/google';
import { useAppRole } from '@/lib/auth/role';
import type { AuthUser } from '@/lib/auth/session';
import { disconnectStudent } from '@/lib/auth/studentSession';
import { useSessionUser } from '@/lib/auth/useSessionUser';
import { formatDate } from '@/lib/format';
import { openSite } from '@/lib/web';

export function ProfilePage() {
  const { user } = useSessionUser();
  const { role } = useAppRole();
  if (!user) return null;
  if (role === 'teacher') return <TeacherProfile key={user.id} user={user} />;
  return (
    <Screen insetTop={false} surfaceClassName={PROFILE_SURFACE} className="max-w-none gap-0 px-0 pt-0 sm:px-0">
      <ProfileHero user={user} />
      <View className="mx-auto w-full max-w-[720px] gap-3.5 px-4 pt-3.5 sm:px-8">
        <AccountOptions user={user} teacher={false} />
      </View>
    </Screen>
  );
}

function ProfileHero({
  user,
  name,
  joinedAt,
}: {
  user: AuthUser;
  name?: string;
  joinedAt?: string;
}) {
  const { top } = useSafeAreaInsets();
  const displayName = name || user.displayName;

  return (
    <View className="overflow-hidden border-b border-border/60 bg-background pb-5" style={{ paddingTop: top + 18 }}>
      <View pointerEvents="none" className="absolute -left-16 -top-16 size-48 rounded-full bg-[#edf5fa]/85" />
      <View pointerEvents="none" className="absolute -right-12 -top-20 size-52 rounded-full bg-[#f6eedb]/65" />

      <View className="mx-auto w-full max-w-[720px] items-center px-6">
        <View
          className="size-[72px] items-center justify-center overflow-hidden rounded-full border-2 border-white bg-muted"
          style={{ boxShadow: '0 4px 14px rgba(55, 53, 47, 0.08)' }}
        >
          {user.avatarUrl ? (
            <Image source={{ uri: user.avatarUrl }} style={{ width: 72, height: 72 }} />
          ) : (
            <Text className="font-display text-[28px] leading-[32px]">
              {displayName.trim()[0]?.toLocaleUpperCase('vi') || 'S'}
            </Text>
          )}
        </View>

        <View className="mt-3 flex-row items-center justify-center gap-1.5">
          <Text numberOfLines={1} className="font-body-semibold text-[18px] leading-[24px] text-foreground">
            {displayName}
          </Text>
          <Icon as={BadgeCheck} size={17} className="shrink-0 text-success" />
        </View>

        {user.email ? (
          <Text numberOfLines={1} selectable className="mt-0.5 text-center text-[13px] leading-[18px] text-subtle">
            {user.email}
          </Text>
        ) : null}

        {joinedAt ? (
          <Text numberOfLines={1} className="mt-1 text-center text-[12px] leading-[16px] text-subtle/85">
            {`Tham gia từ ${formatDate(joinedAt)}`}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function AccountOptions({ user, teacher }: { user: AuthUser; teacher: boolean }) {
  return (
    <>
      <SectionCard title="Tài khoản">
        {!teacher ? (
          <MenuRow icon={GraduationCap} title="Hồ sơ lớp" onPress={() => router.navigate('/exams')} />
        ) : null}
        <MenuRow icon={KeyRound} title="Đăng nhập và bảo mật" last={!teacher} onPress={() => router.push('/security')} />
        {teacher ? (
          <MenuRow icon={Globe2} title="Hồ sơ trên web" last onPress={() => void openSite('/profile')} />
        ) : null}
      </SectionCard>

      <SectionCard title="Pháp lý & hỗ trợ">
        <MenuRow icon={ShieldCheck} title="Điều khoản và chính sách" last onPress={() => router.push('/chinh-sach')} />
      </SectionCard>

      <SignOut key={user.id} user={user} />
    </>
  );
}

function TeacherProfile({ user }: { user: AuthUser }) {
  const loadProfile = useCallback((signal: AbortSignal) => getPublicProfile(user.id, signal), [user.id]);
  const profile = useResource(loadProfile);
  const wallet = useResource(getWallet);
  const refresh = useCallback(() => {
    profile.refresh();
    wallet.refresh();
  }, [profile.refresh, wallet.refresh]);
  useRefreshOnFocus(refresh);
  const info = profile.data?.profile;
  const balance = wallet.data;

  return (
    <Screen
      insetTop={false}
      surfaceClassName={PROFILE_SURFACE}
      className="max-w-none gap-0 px-0 pt-0 sm:px-0"
      refresh={refresh}
      refreshing={(profile.loading || wallet.loading) && Boolean(info || balance)}
    >
      <ProfileHero user={user} name={info?.displayName} joinedAt={info?.joinedAt} />

      <View className="mx-auto w-full max-w-[720px] gap-3.5 px-4 pt-3.5 sm:px-8">
        <Pressable
          onPress={() => void openSite('/profile')}
          accessibilityRole="button"
          accessibilityLabel="Mở hồ sơ giáo viên trên web"
          className="rounded-2xl bg-background p-4 active:bg-muted/40 web:focus-visible:outline-ring"
          style={{ boxShadow: '0 1px 3px rgba(55, 53, 47, 0.04)' }}
        >
          <View className="flex-row items-center justify-between gap-3">
            <View className="min-w-0 flex-1 flex-row items-center gap-3">
              <View className="size-10 items-center justify-center rounded-xl bg-warning-soft">
                <Icon as={Coins} size={18} className="text-warning" />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="text-[12px] leading-4 text-subtle">Điểm hiện có</Text>
                <Text numberOfLines={1} className="font-display text-[24px] leading-[30px] tabular-nums text-foreground">
                  {balance ? `${balance.balance.toLocaleString('vi-VN')} điểm` : '—'}
                </Text>
              </View>
            </View>
            <View className="flex-row items-center gap-0.5">
              <Text className="text-[12.5px] leading-4 font-body-medium text-accent-foreground">Hồ sơ web</Text>
              <Icon as={ChevronRight} size={15} className="text-accent-foreground" />
            </View>
          </View>

          <View className="mt-3.5 flex-row items-center border-t border-border/70 pt-3">
            <View className="min-w-0 flex-1 pr-3">
              <Text className="text-[11.5px] leading-4 text-subtle">Đề đã chia sẻ</Text>
              <Text className="mt-0.5 text-[15px] leading-5 font-body-semibold tabular-nums text-foreground">
                {info?.sharedExams.toLocaleString('vi-VN') ?? '—'}
              </Text>
            </View>
            <View className="h-7 w-px bg-border/80" />
            <View className="min-w-0 flex-1 pl-4">
              <Text className="text-[11.5px] leading-4 text-subtle">Lượt sao chép</Text>
              <Text className="mt-0.5 text-[15px] leading-5 font-body-semibold tabular-nums text-foreground">
                {info?.totalCopies.toLocaleString('vi-VN') ?? '—'}
              </Text>
            </View>
          </View>
        </Pressable>

        <ResourceState
          loading={(profile.loading || wallet.loading) && !info && !balance}
          error={wallet.error || profile.error}
          retry={refresh}
        />

        {balance?.expiring ? (
          <View className="rounded-2xl border border-[#f0d9a8] bg-warning-soft px-4 py-3">
            <Text className="text-[13px] leading-[18px] font-body-medium text-warning">
              {`${balance.expiring.points.toLocaleString('vi-VN')} điểm sẽ hết hạn ngày ${formatDate(balance.expiring.at)}.`}
            </Text>
          </View>
        ) : null}

        <AccountOptions user={user} teacher />
      </View>
    </Screen>
  );
}

function SignOut({ user }: { user: AuthUser }) {
  const [confirm, setConfirm] = useState(false);
  const [ending, setEnding] = useState(false);
  const [error, setError] = useState('');

  async function signOut() {
    if (ending) return;
    setEnding(true);
    setError('');
    try {
      await Promise.all([
        disconnectStudent(user.id),
        user.providers?.includes('google') ? clearGoogleSignIn().catch(() => {}) : undefined,
      ]);
      await logout();
    } catch (cause) {
      setError(formatApiError(cause));
    } finally {
      setEnding(false);
    }
  }

  return (
    <>
      <SectionCard>
        <MenuRow
          icon={LogOut}
          title="Đăng xuất"
          destructive
          hideChevron
          last
          onPress={() => {
            setError('');
            setConfirm(true);
          }}
        />
      </SectionCard>
      <ConfirmModal
        visible={confirm}
        title="Đăng xuất tài khoản?"
        description="Bạn sẽ cần đăng nhập lại để tiếp tục sử dụng trên thiết bị này."
        confirmLabel="Đăng xuất"
        destructive
        busy={ending}
        error={error}
        onCancel={() => setConfirm(false)}
        onConfirm={() => void signOut()}
      />
    </>
  );
}
