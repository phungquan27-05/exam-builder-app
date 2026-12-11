import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

type TabHighlightProps = {
  lensOffset: SharedValue<number>;
  lensTrail: SharedValue<number>;
  lensActive: SharedValue<number>;
  lensPulse: SharedValue<number>;
  width: number;
  height: number;
  top: number;
  reducedMotion: boolean;
  reducedTransparency: boolean;
};

export function TabHighlight({
  lensOffset,
  lensTrail,
  lensActive,
  lensPulse,
  width,
  height,
  top,
  reducedMotion,
  reducedTransparency,
}: TabHighlightProps) {
  const pillStyle = useAnimatedStyle(() => {
    const delta = lensOffset.value - lensTrail.value;
    const travelRatio = Math.min(1, Math.abs(delta) / Math.max(width, 1));
    const liquidStretch = reducedMotion ? 0 : travelRatio * 0.2;
    const liquidSqueeze = reducedMotion ? 0 : travelRatio * 0.05;
    const magnify = reducedMotion ? 0 : lensActive.value * 0.065 + lensPulse.value * 0.03;
    const translateX = reducedMotion ? lensOffset.value : (lensOffset.value + lensTrail.value) / 2;

    return {
      transform: [
        { translateX },
        { scaleX: 1 + liquidStretch + magnify },
        { scaleY: 1 - liquidSqueeze + magnify },
      ],
    };
  });

  const rimStyle = useAnimatedStyle(() => ({
    opacity: reducedMotion ? 0 : lensActive.value * 0.35,
  }));

  return (
    <Animated.View
      testID="workspace-tab-highlight"
      pointerEvents="none"
      style={[{ position: 'absolute', left: 0, top, width, height }, pillStyle]}
    >
      <View
        className={reducedTransparency ? 'flex-1 rounded-full border border-border bg-background' : 'flex-1 overflow-hidden rounded-full'}
        style={reducedTransparency ? undefined : styles.glassLens}
      >
        {!reducedTransparency ? <Animated.View style={[styles.activeGlow, rimStyle]} /> : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  glassLens: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 1)',
    boxShadow: '0 2px 8px rgba(55, 53, 47, 0.09), 0 0.5px 1.5px rgba(55, 53, 47, 0.06)',
  },
  activeGlow: {
    ...StyleSheet.absoluteFill,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(35, 131, 226, 0.16)',
  },
});
