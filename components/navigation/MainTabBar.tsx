import { BlurView, type BlurViewProps } from 'expo-blur';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Bell, ClipboardList, DoorOpen, House, UserRound, type LucideIcon } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import type { AppRole } from '@/lib/auth/role';
import { cn } from '@/lib/utils';
import { ScanAnimation } from './ScanAnimation';
import { TabHighlight } from './TabHighlight';
import { useNavigationPreferences } from './useNavigationPreferences';

const DOME_RISE = 20;
const RAIL_HEIGHT = 62;
const QR_WIDTH = 56;
const PILL_INSET = 4;
const PILL_VERTICAL_INSET = 5;
const BAR_HEIGHT = DOME_RISE + RAIL_HEIGHT;
const DOME_CENTER_Y = 30;

function bottomGap(inset: number) {
  if (Platform.OS === 'ios' && inset > 0) return Math.max(16, inset - 11);
  return inset + 4;
}

export function tabBarContentInset(bottomInset: number) {
  return BAR_HEIGHT + bottomGap(bottomInset);
}

/**
 * Builds a C1-continuous capsule silhouette with a raised circular center dome
 * that frames the QR scanner button inside the same glass body.
 */
function buildNavSilhouettePath(w: number, inset = 0) {
  const cx = w / 2;
  const topY = DOME_RISE + inset;
  const botY = BAR_HEIGHT - inset;
  const r = RAIL_HEIGHT / 2 - inset;
  const leftCapX = inset + r;
  const rightCapX = w - inset - r;

  const rd = DOME_CENTER_Y - inset;
  const rf = 15 + inset;
  const dy = DOME_CENTER_Y - (topY - rf);
  const sumR = rd + rf;
  const rawDx = Math.sqrt(Math.max(0, sumR * sumR - dy * dy));
  const maxDx = Math.max(0, (w - 2 * (inset + r)) / 2 - 4);
  const dx = Math.min(rawDx, maxDx);
  const ratio = rawDx > 0 ? dx / rawDx : 0;

  const lx = cx - (dx * rd) / sumR;
  const rx = cx + (dx * rd) / sumR;
  const ty = DOME_CENTER_Y - (dy * ratio * rd) / sumR;
  const fStartLeft = cx - dx;
  const fStartRight = cx + dx;

  return [
    `M ${leftCapX} ${topY}`,
    `L ${fStartLeft} ${topY}`,
    `A ${rf} ${rf} 0 0 0 ${lx} ${ty}`,
    `A ${rd} ${rd} 0 0 1 ${rx} ${ty}`,
    `A ${rf} ${rf} 0 0 0 ${fStartRight} ${topY}`,
    `L ${rightCapX} ${topY}`,
    `A ${r} ${r} 0 0 1 ${rightCapX} ${botY}`,
    `L ${leftCapX} ${botY}`,
    `A ${r} ${r} 0 0 1 ${leftCapX} ${topY}`,
    'Z',
  ].join(' ');
}

const tabs = {
  index: { label: 'Trang chủ', icon: House },
  exams: { label: 'Phòng thi', icon: DoorOpen },
  notifications: { label: 'Thông báo', icon: Bell },
  profile: { label: 'Cá nhân', icon: UserRound },
} as const;
type TabName = keyof typeof tabs;
const tabOrder: readonly TabName[] = ['index', 'exams', 'notifications', 'profile'];

function TabItem({
  label,
  icon,
  selected,
  onPress,
}: {
  label: string;
  icon: LucideIcon;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      className="min-w-0 flex-1 items-center justify-center gap-1 rounded-full px-0.5 web:focus-visible:outline-ring"
      style={{ height: RAIL_HEIGHT, marginTop: DOME_RISE }}
      onPress={onPress}
    >
      <Icon as={icon} size={19} className={selected ? 'text-accent-foreground' : 'text-secondaryText'} />
      <Text className={cn('text-center text-[10px] leading-[13px] font-body-semibold', selected ? 'text-accent-foreground' : 'text-secondaryText')}>
        {label}
      </Text>
    </Pressable>
  );
}

export function MainTabBar({ state, emitter, navigateToTab, insets, role, blurTarget }: BottomTabBarProps & {
  role: AppRole;
  blurTarget: BlurViewProps['blurTarget'];
}) {
  const { reducedMotion, reducedTransparency } = useNavigationPreferences();
  const [width, setWidth] = useState(0);
  const [scrubIndex, setScrubIndex] = useState<number | null>(null);
  const prevWidth = useRef(0);
  const selectedName = state.routes[state.index]?.name;
  const selectedIndex = tabOrder.findIndex((name) => name === selectedName);
  const activeTabIndex = reducedMotion ? selectedIndex : (scrubIndex ?? selectedIndex);
  const cellWidth = Math.max(0, (width - QR_WIDTH) / tabOrder.length);
  const pillWidth = Math.max(0, cellWidth - PILL_INSET * 2);
  const pillHeight = RAIL_HEIGHT - PILL_VERTICAL_INSET * 2;
  const target = selectedIndex >= 0
    ? selectedIndex * cellWidth + (selectedIndex >= 2 ? QR_WIDTH : 0) + PILL_INSET
    : 0;

  const lensOffset = useSharedValue(target);
  const lensTrail = useSharedValue(target);
  const lensActive = useSharedValue(0);
  const lensPulse = useSharedValue(0);
  const isScrubbing = useSharedValue(0);
  const lastScrubIdx = useSharedValue(-1);
  const scanScale = useSharedValue(1);

  const scanStyle = useAnimatedStyle(() => ({ transform: [{ scale: scanScale.value }] }));

  useEffect(() => {
    if (width <= 0 || selectedIndex < 0) return;
    const isInitialLayout = prevWidth.current === 0;
    prevWidth.current = width;

    if (isScrubbing.value === 1) return;

    if (isInitialLayout || reducedMotion) {
      lensOffset.set(target);
      lensTrail.set(target);
      lensPulse.set(0);
      return;
    }

    lensOffset.set(withSpring(target, {
      damping: 26,
      stiffness: 290,
      mass: 0.82,
      reduceMotion: ReduceMotion.Never,
    }));
    lensTrail.set(withSpring(target, {
      damping: 22,
      stiffness: 185,
      mass: 0.98,
      reduceMotion: ReduceMotion.Never,
    }));
    lensPulse.set(withSequence(
      withTiming(1, { duration: 95, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.Never }),
      withSpring(0, { damping: 20, stiffness: 240, reduceMotion: ReduceMotion.Never }),
    ));
  }, [isScrubbing, lensOffset, lensPulse, lensTrail, reducedMotion, selectedIndex, target, width]);

  useEffect(() => {
    if (!reducedMotion) return;
    lensActive.set(0);
    lensPulse.set(0);
    scanScale.set(1);
  }, [lensActive, lensPulse, reducedMotion, scanScale]);

  const selectTabByName = useCallback((name: TabName) => {
    const route = state.routes.find((candidate) => candidate.name === name);
    if (!route) return;
    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (name !== selectedName && !event.defaultPrevented) navigateToTab(route.key);
  }, [emitter, navigateToTab, selectedName, state.routes]);

  const finishScrub = useCallback((index: number | null) => {
    setScrubIndex(null);
    if (index !== null) {
      const name = tabOrder[index];
      if (name) selectTabByName(name);
    }
  }, [selectTabByName]);

  const panGesture = usePanGesture({
    activeOffsetX: [-10, 10],
    failOffsetY: [-14, 14],
    enabled: !reducedMotion && width > 0 && cellWidth > 0,
    onActivate: (event) => {
      'worklet';
      isScrubbing.set(1);
      lensActive.set(withSpring(1, { damping: 20, stiffness: 320, reduceMotion: ReduceMotion.Never }));
      let bestIndex = 0;
      let bestDistance = Number.POSITIVE_INFINITY;
      for (let i = 0; i < 4; i++) {
        const slotLeft = i * cellWidth + (i >= 2 ? QR_WIDTH : 0) + PILL_INSET;
        const center = slotLeft + pillWidth / 2;
        const dist = Math.abs(event.x - center);
        if (dist < bestDistance) {
          bestDistance = dist;
          bestIndex = i;
        }
      }
      lastScrubIdx.set(bestIndex);
      scheduleOnRN(setScrubIndex, bestIndex);
    },
    onUpdate: (event) => {
      'worklet';
      const maxLeft = Math.max(PILL_INSET, width - pillWidth - PILL_INSET);
      const clamped = Math.min(maxLeft, Math.max(PILL_INSET, event.x - pillWidth / 2));
      lensOffset.set(clamped);
      lensTrail.set(withSpring(clamped, {
        damping: 22,
        stiffness: 260,
        mass: 0.65,
        reduceMotion: ReduceMotion.Never,
      }));
      let bestIndex = 0;
      let bestDistance = Number.POSITIVE_INFINITY;
      for (let i = 0; i < 4; i++) {
        const slotLeft = i * cellWidth + (i >= 2 ? QR_WIDTH : 0) + PILL_INSET;
        const center = slotLeft + pillWidth / 2;
        const dist = Math.abs(event.x - center);
        if (dist < bestDistance) {
          bestDistance = dist;
          bestIndex = i;
        }
      }
      if (bestIndex !== lastScrubIdx.value) {
        lastScrubIdx.set(bestIndex);
        scheduleOnRN(setScrubIndex, bestIndex);
      }
    },
    onDeactivate: (event) => {
      'worklet';
      let bestIndex = 0;
      let bestDistance = Number.POSITIVE_INFINITY;
      for (let i = 0; i < 4; i++) {
        const slotLeft = i * cellWidth + (i >= 2 ? QR_WIDTH : 0) + PILL_INSET;
        const center = slotLeft + pillWidth / 2;
        const dist = Math.abs(event.x - center);
        if (dist < bestDistance) {
          bestDistance = dist;
          bestIndex = i;
        }
      }
      const snapLeft = bestIndex * cellWidth + (bestIndex >= 2 ? QR_WIDTH : 0) + PILL_INSET;
      lensOffset.set(withSpring(snapLeft, { damping: 25, stiffness: 290, mass: 0.8, reduceMotion: ReduceMotion.Never }));
      lensTrail.set(withSpring(snapLeft, { damping: 22, stiffness: 210, mass: 0.92, reduceMotion: ReduceMotion.Never }));
      isScrubbing.set(0);
      lastScrubIdx.set(-1);
      lensActive.set(withSpring(0, { damping: 24, stiffness: 280, reduceMotion: ReduceMotion.Never }));
      scheduleOnRN(finishScrub, bestIndex);
    },
    onFinalize: () => {
      'worklet';
      if (isScrubbing.value === 1) {
        isScrubbing.set(0);
        lastScrubIdx.set(-1);
        lensActive.set(withSpring(0, { damping: 24, stiffness: 280, reduceMotion: ReduceMotion.Never }));
        lensOffset.set(withSpring(target, { damping: 25, stiffness: 290, mass: 0.8, reduceMotion: ReduceMotion.Never }));
        lensTrail.set(withSpring(target, { damping: 22, stiffness: 210, mass: 0.92, reduceMotion: ReduceMotion.Never }));
        scheduleOnRN(finishScrub, null);
      }
    },
  });

  function renderTab(name: TabName, index: number) {
    const item = name === 'exams' && role === 'student' ? { ...tabs.exams, label: 'Đề thi', icon: ClipboardList } : tabs[name];
    return (
      <TabItem
        key={name}
        label={item.label}
        icon={item.icon}
        selected={index === activeTabIndex}
        onPress={() => selectTabByName(name)}
      />
    );
  }

  return (
    <View pointerEvents="box-none" className="absolute inset-x-0 bottom-0 z-10 items-center"
      style={{ paddingBottom: bottomGap(insets.bottom), paddingLeft: insets.left + 10, paddingRight: insets.right + 10 }}>
      <View testID="workspace-tab-backdrop" pointerEvents="none" style={styles.backdrop}>
        {!reducedTransparency ? <BlurView blurTarget={blurTarget} blurMethod="dimezisBlurViewSdk31Plus"
          intensity={30} tint={Platform.OS === 'ios' ? 'systemChromeMaterialLight' : 'light'} style={styles.backdropBlur} /> : null}
        <View style={styles.backdropFade} />
      </View>

      <GestureDetector gesture={panGesture}>
        <View
          testID="workspace-tab-bar"
          accessibilityRole="tablist"
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          style={styles.bar}
        >
          {width > 0 ? (
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              {!reducedTransparency ? (
                <View style={styles.railBlurClip}>
                  <BlurView
                    blurTarget={blurTarget}
                    blurMethod="dimezisBlurViewSdk31Plus"
                    intensity={Platform.OS === 'ios' ? 68 : 54}
                    tint={Platform.OS === 'ios' ? 'systemChromeMaterialLight' : 'light'}
                    style={StyleSheet.absoluteFill}
                  />
                </View>
              ) : null}
              <Svg width={width} height={BAR_HEIGHT} style={StyleSheet.absoluteFill}>
                <Defs>
                  <LinearGradient id="liquidGlassBody" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#f4f5f7" stopOpacity={reducedTransparency ? '1' : '0.88'} />
                    <Stop offset="0.52" stopColor="#eef0f3" stopOpacity={reducedTransparency ? '1' : '0.74'} />
                    <Stop offset="1" stopColor="#f2f3f6" stopOpacity={reducedTransparency ? '1' : '0.84'} />
                  </LinearGradient>
                  <LinearGradient id="liquidGlassRim" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#ffffff" stopOpacity="0.98" />
                    <Stop offset="0.55" stopColor="#ffffff" stopOpacity="0.62" />
                    <Stop offset="1" stopColor="#ffffff" stopOpacity="0.22" />
                  </LinearGradient>
                </Defs>
                <Path d={buildNavSilhouettePath(width, 0)} fill="url(#liquidGlassBody)" />
                <Path d={buildNavSilhouettePath(width, 1.25)} fill="none" stroke="url(#liquidGlassRim)" strokeWidth={1.25} />
                <Path d={buildNavSilhouettePath(width, 0.5)} fill="none" stroke="rgba(55, 53, 47, 0.11)" strokeWidth={0.85} />
              </Svg>
            </View>
          ) : null}

          {pillWidth > 0 && selectedIndex >= 0 ? (
            <TabHighlight
              lensOffset={lensOffset}
              lensTrail={lensTrail}
              lensActive={lensActive}
              lensPulse={lensPulse}
              width={pillWidth}
              height={pillHeight}
              top={DOME_RISE + PILL_VERTICAL_INSET}
              reducedMotion={reducedMotion}
              reducedTransparency={reducedTransparency}
            />
          ) : null}

          {renderTab('index', 0)}
          {renderTab('exams', 1)}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quét QR"
            onPress={() => router.push('/scan')}
            onPressIn={() => {
              if (!reducedMotion) scanScale.set(withSpring(0.92, { damping: 20, stiffness: 340, reduceMotion: ReduceMotion.Never }));
            }}
            onPressOut={() => {
              scanScale.set(reducedMotion ? 1 : withSpring(1, { damping: 15, stiffness: 280, reduceMotion: ReduceMotion.Never }));
            }}
            className="items-center justify-start rounded-full web:focus-visible:outline-ring"
            style={{ width: QR_WIDTH, paddingTop: 7 }}
          >
            <Animated.View style={scanStyle}>
              <View testID="qr-button-face" className="size-[48px] items-center justify-center rounded-full border border-white/25 bg-primary"
                style={styles.qrShadow}>
                <ScanAnimation reducedMotion={reducedMotion} />
              </View>
            </Animated.View>
            <Text className="mt-1 text-[10px] leading-[13px] font-body-semibold text-secondaryText">Quét QR</Text>
          </Pressable>

          {renderTab('notifications', 2)}
          {renderTab('profile', 3)}
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    width: '100%',
    maxWidth: 620,
    height: BAR_HEIGHT,
    flexDirection: 'row',
    filter: 'drop-shadow(0 6px 18px rgba(55, 53, 47, 0.11))',
  },
  railBlurClip: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: DOME_RISE,
    height: RAIL_HEIGHT,
    borderRadius: RAIL_HEIGHT / 2,
    overflow: 'hidden',
  },
  qrShadow: {
    boxShadow: '0 4px 12px rgba(55, 53, 47, 0.22)',
  },
  backdrop: { position: 'absolute', left: 0, right: 0, top: -24, bottom: 0 },
  backdropBlur: { ...StyleSheet.absoluteFill, top: 30, opacity: 0.24 },
  backdropFade: {
    ...StyleSheet.absoluteFill,
    backgroundImage: 'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.24) 55%, rgba(255,255,255,0.72) 100%)',
  },
});
