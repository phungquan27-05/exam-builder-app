import type { LucideIcon } from 'lucide-react-native';
import { useEffect, useRef, useSyncExternalStore, type ComponentRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  ReduceMotion,
  cancelAnimation,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon } from '@/components/ui/icon';

export type ZoomRect = { x: number; y: number; width: number; height: number };

/** Một lần mở màn từ ô biểu tượng: ô co lại một nhịp rồi tràn ra toàn màn hình, xong mới chuyển trang. */
export type ZoomLaunch = {
  /** Khoá của ô nguồn, để ô đó ẩn biểu tượng thật trong lúc lớp phủ đang chạy. */
  source: string;
  rect: ZoomRect;
  /** Tỉ lệ hiện tại của ô (đang co dở khi nhấn giữ) để lớp phủ bắt đầu đúng cỡ. */
  scale: number;
  radius: number;
  color: string;
  icon: LucideIcon;
  iconClassName: string;
  /** Chuyển trang. Gọi một lần khi lớp phủ đã phủ kín màn hình. */
  open: () => void;
};

const SQUEEZE = 0.86;
const SQUEEZE_MS = 110;
const EXPAND_MS = 320;
/** Chờ màn mới gắn và vẽ khung đầu dưới lớp phủ trước khi mờ dần lớp phủ. */
const SETTLE_MS = 90;
const REVEAL_MS = 200;
const FAILSAFE_MS = 2000;

type ActiveZoom = ZoomLaunch & { id: number; frame: ZoomRect };

let current: ActiveZoom | null = null;
/** Khung của lớp chứa trong toạ độ cửa sổ; `null` khi chưa đo được (lúc đó mở trang bình thường). */
let hostFrame: ZoomRect | null = null;
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
const snapshot = () => current;

/**
 * Trả về `false` khi không chạy được hiệu ứng (đang có lớp phủ khác, hoặc lớp chứa chưa đo xong);
 * nơi gọi tự chuyển trang theo cách thường.
 */
export function launchZoom(launch: ZoomLaunch) {
  if (current || !hostFrame) return false;
  current = { ...launch, id: ++seq, frame: hostFrame };
  emit();
  return true;
}

/** Đang có lớp phủ chạy: ô nguồn dùng để chặn bấm đúp. */
export function isZoomActive() {
  return current !== null;
}

function finish(id: number) {
  if (current?.id !== id) return;
  current = null;
  emit();
}

/** Lần mở đang chạy, hoặc `null`. Stack gốc dùng để tắt hiệu ứng trượt của màn được đẩy dưới lớp phủ. */
export function useZoomLaunch() {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

/** Đặt một lần ở layout gốc, sau `Stack`, để lớp phủ nằm trên cả thanh tab. */
export function ZoomLaunchHost() {
  const launch = useZoomLaunch();
  const host = useRef<ComponentRef<typeof View>>(null);
  const measure = () => host.current?.measureInWindow((x, y, width, height) => {
    hostFrame = width > 0 && height > 0 ? { x, y, width, height } : null;
  });
  useEffect(() => () => { hostFrame = null; }, []);

  return (
    <View ref={host} pointerEvents="box-none" style={StyleSheet.absoluteFill} onLayout={measure}>
      {launch ? <ZoomOverlay key={launch.id} launch={launch} /> : null}
    </View>
  );
}

function ZoomOverlay({ launch }: { launch: ActiveZoom }) {
  const { frame } = launch;
  const { width, height } = frame;
  const squeeze = useSharedValue(0);
  const expand = useSharedValue(0);
  const fade = useSharedValue(1);
  const opened = useRef(false);
  const { id, rect, radius, color, open } = launch;
  const startScale = Math.min(1, Math.max(SQUEEZE, launch.scale));

  useEffect(() => {
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    const reveal = () => {
      settleTimer = setTimeout(() => {
        fade.set(withTiming(0, { duration: REVEAL_MS, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.Never }, (done) => {
          'worklet';
          if (done) scheduleOnRN(finish, id);
        }));
      }, SETTLE_MS);
    };
    const navigate = () => {
      if (opened.current) return;
      opened.current = true;
      try {
        open();
      } finally {
        reveal();
      }
    };

    squeeze.set(withTiming(1, { duration: SQUEEZE_MS, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.Never }));
    expand.set(withDelay(SQUEEZE_MS, withTiming(1, {
      duration: EXPAND_MS,
      easing: Easing.bezier(0.2, 0.85, 0.25, 1),
      reduceMotion: ReduceMotion.Never,
    }, (done) => {
      'worklet';
      if (done) scheduleOnRN(navigate);
    })));
    // Lưới an toàn: hoạt ảnh bị huỷ giữa chừng thì vẫn chuyển trang và gỡ lớp phủ.
    const failsafe = setTimeout(() => {
      navigate();
      finish(id);
    }, FAILSAFE_MS);

    return () => {
      clearTimeout(settleTimer);
      clearTimeout(failsafe);
      cancelAnimation(squeeze);
      cancelAnimation(expand);
      cancelAnimation(fade);
    };
  }, [expand, fade, id, open, squeeze]);

  const boxStyle = useAnimatedStyle(() => {
    const s = interpolate(squeeze.value, [0, 1], [startScale, SQUEEZE]);
    const e = expand.value;
    const w0 = rect.width * s;
    const h0 = rect.height * s;
    const x0 = rect.x - frame.x + (rect.width - w0) / 2;
    const y0 = rect.y - frame.y + (rect.height - h0) / 2;
    return {
      left: x0 * (1 - e),
      top: y0 * (1 - e),
      width: w0 + (width - w0) * e,
      height: h0 + (height - h0) * e,
      borderRadius: interpolate(e, [0, 0.5, 1], [radius * s, 24, 0], Extrapolation.CLAMP),
      backgroundColor: interpolateColor(e, [0, 0.55], [color, '#ffffff']),
      opacity: fade.value,
    };
  });

  const glyphStyle = useAnimatedStyle(() => ({
    opacity: interpolate(expand.value, [0, 0.3], [1, 0], Extrapolation.CLAMP),
    transform: [{
      scale: interpolate(squeeze.value, [0, 1], [startScale, SQUEEZE]) * interpolate(expand.value, [0, 0.3], [1, 1.35], Extrapolation.CLAMP),
    }],
  }));

  return (
    <Animated.View
      pointerEvents="auto"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.box, boxStyle]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, styles.center, glyphStyle]}>
        <Icon as={launch.icon} size={20} className={launch.iconClassName} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: { position: 'absolute', overflow: 'hidden', zIndex: 1000 },
  center: { alignItems: 'center', justifyContent: 'center' },
});
