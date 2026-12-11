import { router } from 'expo-router';
import { ArrowLeftRight, Coins, GraduationCap, Presentation, Search, UserRound } from 'lucide-react-native';
import { useRef, useState, type ComponentRef } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Notice } from '@/components/common/Surface';
import { RolePicker } from '@/components/navigation/RolePicker';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { useRefreshOnFocus, useResource } from '@/hooks/useResource';
import { getWallet } from '@/lib/api/profile';
import { ROLE_LABEL, rememberRole, type AppRole } from '@/lib/auth/role';
import type { AuthUser } from '@/lib/auth/session';

export function HomeHeader({ user, role }: { user: AuthUser; role: AppRole }) {
  const { top } = useSafeAreaInsets();
  const searchAnchor = useRef<ComponentRef<typeof View>>(null);
  const [picking, setPicking] = useState(false);
  const [roleError, setRoleError] = useState(false);
  const wallet = useResource(getWallet);
  useRefreshOnFocus(wallet.refresh);
  const name = user.displayName.trim();
  const roleLabel = ROLE_LABEL[role];
  const RoleIcon = role === 'teacher' ? Presentation : GraduationCap;
  const balance = wallet.data?.balance;

  function openSearch() {
    if (!searchAnchor.current) {
      router.navigate('/tim-tinh-nang');
      return;
    }

    searchAnchor.current.measureInWindow((_, y, __, height) => {
      router.navigate({ pathname: '/tim-tinh-nang', params: { originY: String(y), originH: String(height) } });
    });
  }

  async function select(next: AppRole) {
    setPicking(false);
    if (next === role) return;
    setRoleError(false);
    try {
      await rememberRole(next);
    } catch {
      setRoleError(true);
    }
  }

  return (
    <View style={{ paddingTop: top }}>
      <View pointerEvents="none" className="absolute inset-x-0 bottom-8 top-0 overflow-hidden rounded-b-[28px] bg-[#f1f6fa]">
        <View className="absolute -right-10 -top-24 size-[280px] rounded-full bg-[#e2eef8]/80 sm:right-[12%]" />
        <View className="absolute -right-14 top-10 size-[240px] rounded-full bg-[#e6f3ef]/70 sm:right-[5%]" />
        <View className="absolute -right-20 -top-24 size-[210px] rounded-full bg-[#f6efdf]/75 sm:right-[3%]" />
      </View>

      <View className="mx-auto w-full max-w-[720px] gap-3.5 px-4 pt-3 sm:px-8 sm:pt-5">
        <View className="flex-row items-center justify-between gap-3">
          <View className="min-w-0 flex-1">
            {name ? <Text className="text-[12.5px] leading-[16px] font-body-medium text-secondaryText">Xin chào,</Text> : null}
            <Text variant="h1" numberOfLines={1} className="text-[24px] leading-[30px] sm:text-[28px] sm:leading-[34px]">{name || 'Trang chủ'}</Text>
          </View>
          <Button variant="outline" size="icon" hitSlop={4} onPress={() => router.navigate('/profile')}
            accessibilityLabel="Mở trang cá nhân" className="size-10 overflow-hidden rounded-full border-2 border-white bg-background/95 p-0">
            {user.avatarUrl ? <Image source={{ uri: user.avatarUrl }} className="size-full" /> :
              <Icon as={UserRound} size={19} className="text-secondaryText" />}
          </Button>
        </View>

        <View className="gap-2.5">
          <View ref={searchAnchor} collapsable={false}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tìm tính năng"
              onPress={openSearch}
              className="h-[50px] w-full flex-row items-center rounded-2xl border border-[#e4e8ec] bg-background pr-4 active:bg-muted/60 web:hover:border-input web:focus-visible:outline-ring"
              style={{ boxShadow: '0 2px 10px rgba(55, 53, 47, 0.05)' }}
            >
              <View className="h-full w-12 items-center justify-center">
                <Icon as={Search} size={18} className="size-[18px] text-subtle" />
              </View>
              <Text className="font-sans text-[14.5px] leading-[20px] text-subtle">Tìm tính năng...</Text>
            </Pressable>
          </View>

          <View className="flex-row gap-2.5">
            <View className="min-w-0 flex-1 rounded-2xl border border-[#e6e9ec] bg-background px-3.5 py-2.5"
              style={{ boxShadow: '0 2px 8px rgba(55, 53, 47, 0.04)' }}>
              <View className="flex-row items-center gap-1.5">
                <View className="size-6 items-center justify-center rounded-md bg-warning-soft">
                  <Icon as={Coins} size={13.5} className="text-warning" />
                </View>
                <Text numberOfLines={1} className="flex-1 text-[11.5px] leading-4 text-subtle">Điểm hiện có</Text>
              </View>
              <View className="mt-1.5 min-h-[22px] flex-row items-baseline gap-1">
                {typeof balance === 'number' ? (
                  <>
                    <Text numberOfLines={1} className="font-body-semibold text-[16px] leading-[22px] tabular-nums text-foreground">
                      {balance.toLocaleString('vi-VN')}
                    </Text>
                    <Text className="text-[11.5px] leading-4 text-subtle">điểm</Text>
                  </>
                ) : wallet.loading ? <Skeleton accessibilityLabel="Đang tải điểm" className="h-4 w-14 rounded" /> : (
                  <Pressable onPress={wallet.refresh} hitSlop={8} accessibilityRole="button" accessibilityLabel="Tải lại điểm hiện có"
                    className="justify-center active:opacity-70 web:focus-visible:outline-ring">
                    <Text className="text-[12.5px] leading-[18px] font-body-medium text-accent-foreground">Thử lại</Text>
                  </Pressable>
                )}
              </View>
            </View>

            <Pressable
              onPress={() => setPicking(true)}
              accessibilityRole="button"
              accessibilityState={{ expanded: picking }}
              accessibilityLabel={`Đổi tư cách, hiện là ${roleLabel}`}
              className="min-w-0 flex-1 rounded-2xl border border-[#e6e9ec] bg-background px-3.5 py-2.5 active:bg-muted web:hover:bg-muted/60 web:focus-visible:outline-ring"
              style={{ boxShadow: '0 2px 8px rgba(55, 53, 47, 0.04)' }}
            >
              <View className="flex-row items-center gap-1.5">
                <View className="size-6 items-center justify-center rounded-md bg-accent">
                  <Icon as={RoleIcon} size={13.5} className="text-accent-foreground" />
                </View>
                <Text numberOfLines={1} className="flex-1 text-[11.5px] leading-4 text-subtle">Tư cách</Text>
              </View>
              <View className="mt-1.5 min-h-[22px] flex-row items-center justify-between gap-1.5">
                <Text numberOfLines={1} className="min-w-0 flex-1 font-body-semibold text-[15px] leading-[22px] text-foreground">{roleLabel}</Text>
                <Icon as={ArrowLeftRight} size={14} className="shrink-0 text-accent-foreground" />
              </View>
            </Pressable>
          </View>
        </View>
        {roleError ? <Notice error>Chưa lưu được tư cách. Hãy thử đổi lại.</Notice> : null}
      </View>
      {picking ? <RolePicker current={role} onClose={() => setPicking(false)} onSelect={(next) => void select(next)} /> : null}
    </View>
  );
}
