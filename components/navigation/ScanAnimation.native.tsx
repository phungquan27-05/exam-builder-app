import LottieView from 'lottie-react-native';
import { Scan, ScanLine } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import animation from '@/assets/qr-scan.json';

export function ScanAnimation() {
  const [reducedMotion, setReducedMotion] = useState(true);

  useEffect(() => {
    let pending = true;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      pending = false;
      setReducedMotion(enabled);
    });
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (pending) setReducedMotion(enabled);
      })
      .catch(() => {});
    return () => {
      pending = false;
      subscription.remove();
    };
  }, []);

  const Frame = reducedMotion ? ScanLine : Scan;

  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Frame color="#fff" size={26} strokeWidth={1.8} />
      {!reducedMotion && (
        <LottieView source={animation} autoPlay loop style={StyleSheet.absoluteFill} />
      )}
    </View>
  );
}
