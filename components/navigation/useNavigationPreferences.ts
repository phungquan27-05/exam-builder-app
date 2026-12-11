import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

export function useNavigationPreferences() {
  const initialReducedMotion = useReducedMotion();
  const [reducedMotion, setReducedMotion] = useState(() =>
    Platform.OS === 'web' && typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : initialReducedMotion);
  const [reducedTransparency, setReducedTransparency] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') {
      const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
      const transparency = window.matchMedia('(prefers-reduced-transparency: reduce)');
      const sync = () => {
        setReducedMotion(motion.matches);
        setReducedTransparency(transparency.matches);
      };
      sync();
      motion.addEventListener('change', sync);
      transparency.addEventListener('change', sync);
      return () => {
        motion.removeEventListener('change', sync);
        transparency.removeEventListener('change', sync);
      };
    }

    let active = true;
    const motion = AccessibilityInfo.addEventListener('reduceMotionChanged', setReducedMotion);
    const transparency = Platform.OS === 'ios'
      ? AccessibilityInfo.addEventListener('reduceTransparencyChanged', setReducedTransparency)
      : undefined;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (active) setReducedMotion(value);
    }).catch(() => {});
    if (Platform.OS === 'ios') void AccessibilityInfo.isReduceTransparencyEnabled().then((value) => {
      if (active) setReducedTransparency(value);
    }).catch(() => {});
    return () => {
      active = false;
      motion.remove();
      transparency?.remove();
    };
  }, []);

  return { reducedMotion, reducedTransparency };
}
