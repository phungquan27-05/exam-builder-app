import { Redirect, router, type Href } from 'expo-router';
import { ArrowLeft, ChevronRight, Search, X } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { BackHandler, Keyboard, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  ReduceMotion,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Screen } from '@/components/common/Screen';
import { ResourceState } from '@/components/common/Surface';
import { useNavigationPreferences } from '@/components/navigation/useNavigationPreferences';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useAppRole, type AppRole } from '@/lib/auth/role';
import { useSessionUser } from '@/lib/auth/useSessionUser';
import { fold } from '@/lib/format';
import { cn } from '@/lib/utils';
import { isTabDestination, shortcutColors, studentShortcuts, teacherRooms, teacherShortcuts } from './shortcuts';

const HEADER_TOP = 10;
const teacherFeatures = [...teacherShortcuts, teacherRooms];

export function FeatureSearchPage({ startY }: { startY?: number; startH?: number }) {
  const { ready, role } = useAppRole();
  const session = useSessionUser();
  if (!ready || !session.ready) return <Screen detail><ResourceState loading error="" retry={() => {}} /></Screen>;
  if (!session.user || !role) return <Redirect href="/login" />;
  return <FeatureSearch role={role} startY={startY} />;
}

function FeatureSearch({ role, startY }: { role: AppRole; startY?: number }) {
  const { top } = useSafeAreaInsets();
  const { reducedMotion } = useNavigationPreferences();
  const input = useRef<ComponentRef<typeof Input>>(null);
  const closingRef = useRef(false);
  const [query, setQuery] = useState('');

  const travelY = startY === undefined ? 0 : Math.min(280, Math.max(0, startY - top - HEADER_TOP));
  const progress = useSharedValue(reducedMotion ? 1 : 0);
  const backdrop = useSharedValue(reducedMotion ? 1 : 0);

  const keyword = fold(query.trim());
  const features = role === 'teacher' ? teacherFeatures : studentShortcuts;
  const matches = features.filter(({ label, accessibilityLabel }) => fold(`${label} ${accessibilityLabel}`).includes(keyword));

  useEffect(() => {
    if (reducedMotion) {
      progress.set(1);
      backdrop.set(1);
    } else {
      backdrop.set(withTiming(1, {
        duration: 240,
        easing: Easing.bezier(0.32, 0.72, 0, 1),
        reduceMotion: ReduceMotion.Never,
      }));
      progress.set(withTiming(1, {
        duration: 250,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        reduceMotion: ReduceMotion.Never,
      }));
    }

    if (Platform.OS === 'web') {
      const frame = requestAnimationFrame(() => input.current?.focus());
      return () => cancelAnimationFrame(frame);
    }
    const timer = setTimeout(() => input.current?.focus(), 220);
    return () => clearTimeout(timer);
  }, [backdrop, progress, reducedMotion]);

  const finishClose = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, []);

  const close = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    input.current?.blur();
    Keyboard.dismiss();

    if (reducedMotion) {
      finishClose();
      return;
    }

    const exitConfig = {
      duration: 240,
      easing: Easing.bezier(0.32, 0.72, 0, 1),
      reduceMotion: ReduceMotion.Never,
    };

    backdrop.set(withTiming(0, exitConfig));
    progress.set(withTiming(0, exitConfig, (finished) => {
      'worklet';
      if (finished) scheduleOnRN(finishClose);
    }));
  }, [backdrop, finishClose, progress, reducedMotion]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => sub.remove();
  }, [close]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdrop.value,
  }));

  const searchBarStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: reducedMotion ? 0 : travelY * (1 - progress.value) }],
  }));

  const searchIconStyle = useAnimatedStyle(() => ({
    opacity: reducedMotion ? 0 : interpolate(progress.value, [0, 0.45], [1, 0], Extrapolation.CLAMP),
  }));

  const arrowIconStyle = useAnimatedStyle(() => ({
    opacity: reducedMotion ? 1 : interpolate(progress.value, [0.35, 0.85], [0, 1], Extrapolation.CLAMP),
  }));

  const listStyle = useAnimatedStyle(() => {
    if (reducedMotion) return { opacity: 1, transform: [{ translateY: 0 }] };
    return {
      opacity: interpolate(progress.value, [0.35, 1], [0, 1], Extrapolation.CLAMP),
      transform: [{ translateY: interpolate(progress.value, [0.35, 1], [14, 0], Extrapolation.CLAMP) }],
    };
  });

  function openFeature(path: Href) {
    Keyboard.dismiss();
    if (isTabDestination(path)) router.navigate(path);
    else router.replace(path);
  }

  return (
    <View className="flex-1 bg-transparent">
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, backdropStyle]} className="bg-background" />

      <SafeAreaView edges={['top', 'left', 'right']} className="z-10">
        <View className="mx-auto w-full max-w-[720px] px-4 pb-3 sm:px-8" style={{ paddingTop: HEADER_TOP }}>
          <Animated.View testID="feature-search-field" style={searchBarStyle}>
            <View className="relative justify-center">
              <Pressable
                onPress={close}
                accessibilityRole="button"
                accessibilityLabel="Về trang chủ"
                className="absolute inset-y-0 left-0 z-10 w-12 items-center justify-center rounded-l-2xl active:opacity-70 web:focus-visible:outline-ring"
              >
                <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }, searchIconStyle]}>
                  <Icon as={Search} size={18} className="text-subtle" />
                </Animated.View>
                <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }, arrowIconStyle]}>
                  <Icon as={ArrowLeft} size={19} className="text-foreground" />
                </Animated.View>
              </Pressable>

              <Input
                ref={input}
                accessibilityLabel="Tìm tính năng"
                placeholder="Tìm tính năng..."
                value={query}
                onChangeText={setQuery}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
                className="h-[50px] rounded-2xl border border-[#e4e8ec] bg-background pl-12 pr-11 text-[14.5px] shadow-none placeholder:text-subtle sm:h-[50px] web:focus-visible:border-ring"
                style={{ boxShadow: '0 2px 10px rgba(55, 53, 47, 0.05)' }}
              />

              {query ? (
                <Button size="icon" variant="ghost" className="absolute right-1 z-10 rounded-full"
                  accessibilityLabel="Xóa tìm kiếm" onPress={() => { setQuery(''); input.current?.focus(); }}>
                  <Icon as={X} size={16} className="text-secondaryText" />
                </Button>
              ) : null}
            </View>
          </Animated.View>
        </View>
      </SafeAreaView>

      <SafeAreaView edges={['bottom', 'left', 'right']} className="flex-1 bg-transparent">
        <ScrollView
          className="flex-1"
          contentContainerClassName="mx-auto w-full max-w-[720px] px-4 pb-8 pt-2 sm:px-8"
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View style={listStyle} className="gap-3">
            <Text variant="h2">{keyword ? 'Kết quả tìm kiếm' : 'Tính năng'}</Text>
            {matches.length > 0 ? (
              <View className="overflow-hidden rounded-xl border border-border bg-card">
                {matches.map((item, index) => (
                  <Pressable
                    key={item.label}
                    onPress={() => openFeature(item.path)}
                    accessibilityRole="button"
                    accessibilityLabel={item.accessibilityLabel}
                    className={cn(
                      'min-h-[58px] flex-row items-center gap-3 px-3.5 py-2.5 active:bg-muted web:hover:bg-muted web:focus-visible:outline-ring',
                      index < matches.length - 1 && 'border-b border-border',
                    )}
                  >
                    <View className={cn('size-9 items-center justify-center rounded-xl', shortcutColors[item.color][0])}>
                      <Icon as={item.icon} size={18} className={shortcutColors[item.color][1]} />
                    </View>
                    <View className="min-w-0 flex-1 gap-0.5">
                      <Text className="text-[14px] leading-[20px] font-body-semibold" numberOfLines={1}>{item.accessibilityLabel}</Text>
                      <Text className="text-[12px] leading-[16px] text-subtle" numberOfLines={1}>{item.label}</Text>
                    </View>
                    <Icon as={ChevronRight} size={16} className="text-subtle" />
                  </Pressable>
                ))}
              </View>
            ) : (
              <Text accessibilityLiveRegion="polite" className="rounded-xl border border-border bg-card px-4 py-5 text-[13.5px] text-subtle">
                Không tìm thấy tính năng phù hợp.
              </Text>
            )}
          </Animated.View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
