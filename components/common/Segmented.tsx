import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useNavigationPreferences } from '@/components/navigation/useNavigationPreferences';
import { Text } from '@/components/ui/text';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';

type ItemRect = { x: number; y: number; width: number; height: number };

export function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const { reducedMotion } = useNavigationPreferences();
  const [rects, setRects] = useState<Partial<Record<string, ItemRect>>>({});
  const hasAnimated = useRef(false);
  const pillX = useSharedValue(0);
  const pillY = useSharedValue(0);
  const pillW = useSharedValue(0);
  const pillH = useSharedValue(0);

  const activeRect = rects[value];
  const measured = Boolean(activeRect && activeRect.width > 0);

  useEffect(() => {
    if (!activeRect || activeRect.width <= 0) return;
    if (!hasAnimated.current || reducedMotion) {
      hasAnimated.current = true;
      pillX.set(activeRect.x);
      pillY.set(activeRect.y);
      pillW.set(activeRect.width);
      pillH.set(activeRect.height);
      return;
    }

    const spring = { damping: 26, stiffness: 320, mass: 0.78, reduceMotion: ReduceMotion.Never };
    pillX.set(withSpring(activeRect.x, spring));
    pillY.set(withSpring(activeRect.y, spring));
    pillW.set(withSpring(activeRect.width, spring));
    pillH.set(withSpring(activeRect.height, spring));
  }, [activeRect, pillH, pillW, pillX, pillY, reducedMotion]);

  const pillStyle = useAnimatedStyle(() => ({
    opacity: pillW.value > 0 ? 1 : 0,
    width: pillW.value,
    height: pillH.value,
    transform: [{ translateX: pillX.value }, { translateY: pillY.value }],
  }));

  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(next) => {
        const option = options.find((item) => item.value === next);
        if (option) onChange(option.value);
      }}
      accessibilityLabel={label}
      className="relative w-full flex-wrap gap-1 rounded-xl bg-muted p-1"
    >
      <Animated.View
        pointerEvents="none"
        style={[styles.indicator, pillStyle]}
        className="rounded-[9px] bg-background"
      />
      {options.map((option, index) => {
        const prevSelected = index > 0 && options[index - 1].value === value;
        const curSelected = option.value === value;
        return (
          <Fragment key={option.value}>
            {index > 0 ? (
              <View
                pointerEvents="none"
                className={cn('h-4 w-px self-center bg-border/80', (prevSelected || curSelected) && 'opacity-0')}
              />
            ) : null}
            <ToggleGroupItem
              value={option.value}
              hitSlop={4}
              accessibilityLabel={option.label}
              onLayout={(event) => {
                const { x, y, width, height } = event.nativeEvent.layout;
                setRects((prev) => {
                  const cur = prev[option.value];
                  if (cur && cur.x === x && cur.y === y && cur.width === width && cur.height === height) return prev;
                  return { ...prev, [option.value]: { x, y, width, height } };
                });
              }}
              className={cn(
                'z-10 h-10 min-w-[74px] flex-1 rounded-[9px] bg-transparent px-1.5 active:bg-transparent web:hover:bg-transparent',
                !measured && curSelected && 'bg-background active:bg-background web:hover:bg-background',
              )}
            >
              <Text className={cn('text-center text-[13px] leading-[17px] font-body-semibold', curSelected ? 'text-accent-foreground' : 'text-secondaryText')}>
                {option.label}
              </Text>
            </ToggleGroupItem>
          </Fragment>
        );
      })}
    </ToggleGroup>
  );
}

export function SegmentedPanel({
  activeKey,
  index,
  children,
  className,
}: {
  activeKey: string;
  index: number;
  children: ReactNode;
  className?: string;
}) {
  const { reducedMotion } = useNavigationPreferences();
  const prevRef = useRef({ key: activeKey, index });
  const opacity = useSharedValue(1);
  const offsetX = useSharedValue(0);

  useEffect(() => {
    const prev = prevRef.current;
    if (prev.key === activeKey) return;
    const dir = index >= prev.index ? 1 : -1;
    prevRef.current = { key: activeKey, index };

    if (reducedMotion) {
      opacity.set(1);
      offsetX.set(0);
      return;
    }

    opacity.set(0.25);
    offsetX.set(dir * 14);
    const config = { duration: 210, easing: Easing.bezier(0.22, 1, 0.36, 1), reduceMotion: ReduceMotion.Never };
    opacity.set(withTiming(1, config));
    offsetX.set(withTiming(0, config));
  }, [activeKey, index, offsetX, opacity, reducedMotion]);

  const panelStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: offsetX.value }],
  }));

  return (
    <Animated.View style={panelStyle} className={className}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  indicator: {
    position: 'absolute',
    left: 0,
    top: 0,
    boxShadow: '0 1px 4px rgba(55, 53, 47, 0.08)',
  },
});
