import { Check } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  ReduceMotion,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Pattern, Rect, Stop } from 'react-native-svg';
import { Icon } from '@/components/ui/icon';

const WINDOW = 196;
const RADIUS = 26;
const CORNER = 38;
const CORNER_WIDTH = 4;
const TRAIL = 76;
const DOT_BAND = 30;
const LOCKED = '#3ecf8e';
const BEAM = '#7cc0ff';
const SWEEP_MS = 1750;
const never = { reduceMotion: ReduceMotion.Never } as const;

/** Thời gian hoạt ảnh khoá mã chạy trước khi màn quét hiện kết quả. */
export const LOCK_DURATION_MS = 620;

type Size = { width: number; height: number };

function beamY(sweep: number) {
  'worklet';
  return sweep * WINDOW;
}

/** Tia hiện dần ở đầu, tắt dần ở cuối mỗi lượt quét, và tắt hẳn khi khung bắt đầu khoá mã. */
function beamVisibility(sweep: number, lock: number) {
  'worklet';
  return interpolate(sweep, [0, 0.06, 0.86, 1], [0, 1, 1, 0], Extrapolation.CLAMP) * (1 - Math.min(1, lock * 2));
}

/**
 * Khung ngắm trên camera: làm tối phần ngoài khung, bốn góc bay vào khoá khung, tia laser quét xuống kèm
 * vệt sáng và lưới chấm hiện theo tia. `locked` khi đã đọc được mã: khung chớp sáng, góc co lại chuyển
 * xanh, gợn sóng lan ra và dấu tích bật lên. Bật Giảm chuyển động thì chỉ còn khung tĩnh và dấu tích.
 */
export function ScanViewfinder({ reducedMotion, locked }: { reducedMotion: boolean; locked: boolean }) {
  const [size, setSize] = useState<Size | null>(null);
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={({ nativeEvent }) => setSize({ width: nativeEvent.layout.width, height: nativeEvent.layout.height })}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {size ? <Viewfinder size={size} reducedMotion={reducedMotion} locked={locked} /> : null}
    </View>
  );
}

function Viewfinder({ size, reducedMotion, locked }: { size: Size; reducedMotion: boolean; locked: boolean }) {
  const intro = useSharedValue(reducedMotion ? 1 : 0);
  const breath = useSharedValue(0);
  const sweep = useSharedValue(0);
  const lock = useSharedValue(0);
  const ripple = useSharedValue(0);
  const flash = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      intro.set(1);
      return;
    }
    intro.set(withSpring(1, { damping: 15, stiffness: 150, mass: 0.9, ...never }));
    breath.set(withDelay(500, withRepeat(withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.sin), ...never }), -1, true)));
    sweep.set(withDelay(280, withRepeat(withSequence(
      withTiming(1, { duration: SWEEP_MS, easing: Easing.bezier(0.45, 0, 0.3, 1), ...never }),
      withTiming(1, { duration: 260, ...never }),
      withTiming(0, { duration: 0, ...never }),
    ), -1, false)));
  }, [breath, intro, reducedMotion, sweep]);

  useEffect(() => {
    if (!locked) {
      lock.set(0);
      ripple.set(0);
      flash.set(0);
      return;
    }
    if (reducedMotion) {
      lock.set(1);
      return;
    }
    lock.set(withSpring(1, { damping: 13, stiffness: 210, mass: 0.8, ...never }));
    flash.set(withSequence(withTiming(0.38, { duration: 70, ...never }), withTiming(0, { duration: 280, ...never })));
    ripple.set(withDelay(90, withTiming(1, { duration: 620, easing: Easing.out(Easing.cubic), ...never })));
  }, [flash, lock, locked, reducedMotion, ripple]);

  const left = (size.width - WINDOW) / 2;
  const top = (size.height - WINDOW) / 2;

  const maskStyle = useAnimatedStyle(() => ({ opacity: interpolate(intro.value, [0, 1], [0, 1], Extrapolation.CLAMP) }));

  const frameStyle = useAnimatedStyle(() => {
    const idle = 1 - 0.035 * breath.value;
    return { transform: [{ scale: interpolate(lock.value, [0, 1], [idle, 0.82]) }] };
  });

  const trailStyle = useAnimatedStyle(() => ({
    opacity: reducedMotion ? 0 : beamVisibility(sweep.value, lock.value),
    transform: [{ translateY: beamY(sweep.value) - TRAIL }],
  }));

  // Dải chấm bám ngay sau tia; lưới bên trong dịch ngược lại để các chấm đứng yên so với khung.
  const dotBandStyle = useAnimatedStyle(() => ({
    opacity: reducedMotion ? 0 : beamVisibility(sweep.value, lock.value),
    transform: [{ translateY: beamY(sweep.value) - DOT_BAND }],
  }));
  const dotGridStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: DOT_BAND - beamY(sweep.value) }],
  }));

  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));

  const rippleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(ripple.value, [0, 0.15, 1], [0, 0.9, 0], Extrapolation.CLAMP),
    transform: [{ scale: interpolate(ripple.value, [0, 1], [0.55, 2.3]) }],
  }));

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(lock.value, [0, 0.4], [0, 1], Extrapolation.CLAMP),
    transform: [{ scale: interpolate(lock.value, [0, 1], [0.3, 1]) }],
  }));

  return (
    <>
      <Animated.View style={[StyleSheet.absoluteFill, maskStyle]}>
        <Svg width={size.width} height={size.height}>
          <Path d={maskPath(size, left, top)} fill="rgba(15, 15, 14, 0.46)" fillRule="evenodd" />
        </Svg>
      </Animated.View>

      <View style={{ position: 'absolute', left, top, width: WINDOW, height: WINDOW }}>
        <View style={styles.window}>
          <Animated.View style={[styles.dotBand, dotBandStyle]}>
            <Animated.View style={dotGridStyle}>
              <Svg width={WINDOW} height={WINDOW}>
                <Defs>
                  <Pattern id="scanDots" width={11} height={11} patternUnits="userSpaceOnUse">
                    <Circle cx={5.5} cy={5.5} r={1.15} fill="#d6ebff" />
                  </Pattern>
                </Defs>
                <Rect width={WINDOW} height={WINDOW} fill="url(#scanDots)" opacity={0.75} />
              </Svg>
            </Animated.View>
          </Animated.View>

          <Animated.View style={[styles.trail, trailStyle]}>
            <Svg width={WINDOW} height={TRAIL + 4}>
              <Defs>
                <LinearGradient id="scanTrail" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={BEAM} stopOpacity="0" />
                  <Stop offset="0.7" stopColor={BEAM} stopOpacity="0.16" />
                  <Stop offset="1" stopColor={BEAM} stopOpacity="0.42" />
                </LinearGradient>
                <LinearGradient id="scanLine" x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor="#ffffff" stopOpacity="0" />
                  <Stop offset="0.5" stopColor="#ffffff" stopOpacity="1" />
                  <Stop offset="1" stopColor="#ffffff" stopOpacity="0" />
                </LinearGradient>
              </Defs>
              <Rect y={0} width={WINDOW} height={TRAIL} fill="url(#scanTrail)" />
              <Rect x={4} y={TRAIL - 3} width={WINDOW - 8} height={6} rx={3} fill={BEAM} opacity={0.45} />
              <Rect x={4} y={TRAIL - 1} width={WINDOW - 8} height={2} rx={1} fill="url(#scanLine)" />
            </Svg>
          </Animated.View>

          <Animated.View style={[StyleSheet.absoluteFill, styles.flash, flashStyle]} />
        </View>

        <Animated.View style={[StyleSheet.absoluteFill, frameStyle]}>
          <IntroCorner intro={intro} lock={lock} x={-1} y={-1} style={[styles.corner, styles.topLeft]} />
          <IntroCorner intro={intro} lock={lock} x={1} y={-1} style={[styles.corner, styles.topRight]} />
          <IntroCorner intro={intro} lock={lock} x={-1} y={1} style={[styles.corner, styles.bottomLeft]} />
          <IntroCorner intro={intro} lock={lock} x={1} y={1} style={[styles.corner, styles.bottomRight]} />
        </Animated.View>

        <View style={[StyleSheet.absoluteFill, styles.center]}>
          <Animated.View style={[styles.ripple, rippleStyle]} />
          <Animated.View style={[styles.badge, badgeStyle]}>
            <Icon as={Check} size={30} strokeWidth={3} className="text-white" />
          </Animated.View>
        </View>
      </View>
    </>
  );
}

/** Một góc khung: bay vào từ phía ngoài theo đường chéo, đổi sang xanh khi khoá mã. */
function IntroCorner({ intro, lock, x, y, style }: {
  intro: SharedValue<number>;
  lock: SharedValue<number>;
  x: number;
  y: number;
  style: StyleProp<ViewStyle>;
}) {
  const animated = useAnimatedStyle(() => {
    const distance = (1 - intro.value) * 22;
    return {
      borderColor: interpolateColor(lock.value, [0, 1], ['#ffffff', LOCKED]),
      opacity: interpolate(intro.value, [0, 0.5], [0, 1], Extrapolation.CLAMP),
      transform: [{ translateX: x * distance }, { translateY: y * distance }],
    };
  });
  return <Animated.View style={[style, animated]} />;
}

/** Cả khung camera trừ ô vuông bo góc ở giữa (fillRule evenodd). */
function maskPath({ width, height }: Size, x: number, y: number) {
  const r = RADIUS;
  const w = WINDOW;
  return [
    `M0 0 H${width} V${height} H0 Z`,
    `M${x + r} ${y} H${x + w - r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + w - r}`,
    `A${r} ${r} 0 0 1 ${x + w - r} ${y + w} H${x + r} A${r} ${r} 0 0 1 ${x} ${y + w - r} V${y + r}`,
    `A${r} ${r} 0 0 1 ${x + r} ${y} Z`,
  ].join(' ');
}

const OUTSET = -3;
const styles = StyleSheet.create({
  window: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: RADIUS, overflow: 'hidden' },
  trail: { position: 'absolute', left: 0, top: 0, width: WINDOW, height: TRAIL + 4 },
  dotBand: { position: 'absolute', left: 0, top: 0, width: WINDOW, height: DOT_BAND, overflow: 'hidden' },
  flash: { backgroundColor: '#ffffff' },
  corner: { position: 'absolute', width: CORNER, height: CORNER, borderColor: '#ffffff' },
  topLeft: { left: OUTSET, top: OUTSET, borderLeftWidth: CORNER_WIDTH, borderTopWidth: CORNER_WIDTH, borderTopLeftRadius: RADIUS + 3 },
  topRight: { right: OUTSET, top: OUTSET, borderRightWidth: CORNER_WIDTH, borderTopWidth: CORNER_WIDTH, borderTopRightRadius: RADIUS + 3 },
  bottomLeft: { left: OUTSET, bottom: OUTSET, borderLeftWidth: CORNER_WIDTH, borderBottomWidth: CORNER_WIDTH, borderBottomLeftRadius: RADIUS + 3 },
  bottomRight: { right: OUTSET, bottom: OUTSET, borderRightWidth: CORNER_WIDTH, borderBottomWidth: CORNER_WIDTH, borderBottomRightRadius: RADIUS + 3 },
  center: { alignItems: 'center', justifyContent: 'center' },
  ripple: { position: 'absolute', width: 76, height: 76, borderRadius: 38, borderWidth: 2, borderColor: LOCKED },
  badge: {
    width: 58, height: 58, borderRadius: 29, backgroundColor: LOCKED, alignItems: 'center', justifyContent: 'center',
    boxShadow: '0 6px 18px rgba(20, 120, 80, 0.35)',
  },
});
