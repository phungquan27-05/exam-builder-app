import { router } from 'expo-router';
import { useRef, type ComponentRef } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { isZoomActive, launchZoom, useZoomLaunch } from '@/components/navigation/ZoomLaunch';
import { useNavigationPreferences } from '@/components/navigation/useNavigationPreferences';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { isTabDestination, shortcutColors, type Shortcut } from './shortcuts';

const PRESSED_SCALE = 0.88;
const ICON_RADIUS = 12;

/** Lưới công cụ ở Trang chủ: bấm không đổi nền, biểu tượng co lại rồi tràn ra thành màn mới. */
export function ToolGrid({ items }: { items: Shortcut[] }) {
  return (
    <Card className="flex-row flex-wrap gap-0 rounded-2xl p-1.5 shadow-none sm:p-2">
      {items.map((item) => <ToolTile key={item.label} item={item} />)}
    </Card>
  );
}

function openShortcut(item: Shortcut) {
  if (isTabDestination(item.path)) router.navigate(item.path);
  else router.push(item.path);
}

function ToolTile({ item }: { item: Shortcut }) {
  const { reducedMotion } = useNavigationPreferences();
  const launching = useZoomLaunch()?.source === item.label;
  const iconBox = useRef<ComponentRef<typeof View>>(null);
  const scale = useSharedValue(1);
  const [boxClass, glyphClass, tint] = shortcutColors[item.color];

  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  function press(to: number, duration: number) {
    if (reducedMotion) return;
    scale.set(withTiming(to, { duration, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.Never }));
  }

  function onPress() {
    if (isZoomActive()) return;
    const box = iconBox.current;
    if (reducedMotion || !box) {
      openShortcut(item);
      return;
    }
    const startScale = scale.get();
    box.measureInWindow((x, y, width, height) => {
      const launched = width > 0 && height > 0 && launchZoom({
        source: item.label,
        rect: { x, y, width, height },
        scale: startScale,
        radius: ICON_RADIUS,
        color: tint,
        icon: item.icon,
        iconClassName: glyphClass,
        open: () => {
          scale.set(1);
          openShortcut(item);
        },
      });
      if (!launched) {
        press(1, 160);
        openShortcut(item);
      }
    });
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.accessibilityLabel}
      onPressIn={() => press(PRESSED_SCALE, 110)}
      onPressOut={() => { if (!isZoomActive()) press(1, 180); }}
      onPress={onPress}
      className="min-h-[78px] min-w-0 basis-1/4 items-center justify-center gap-1.5 rounded-xl px-1 py-2 sm:min-h-[88px] web:outline-none web:focus-visible:ring-2 web:focus-visible:ring-ring/50"
    >
      {/* Khung đo không biến đổi: lớp phủ bắt đầu đúng vị trí ô, kể cả khi ô đang co. */}
      <View ref={iconBox} collapsable={false} className="size-10 sm:size-11">
        <Animated.View style={[iconStyle, { opacity: launching ? 0 : 1 }]}
          className={cn('size-10 items-center justify-center rounded-xl sm:size-11', boxClass)}>
          <Icon as={item.icon} size={20} className={cn('size-[20px]', glyphClass)} />
        </Animated.View>
      </View>
      <Text numberOfLines={1} className="max-w-full shrink-0 text-center text-[11.5px] leading-[15px] font-body-medium sm:text-[12.5px]">{item.label}</Text>
    </Pressable>
  );
}
