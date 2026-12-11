import LottieView from 'lottie-react-native';
import { StyleSheet, View } from 'react-native';
import animation from '@/assets/qr-scan.json';
import { ScanGlyph } from './ScanGlyph';

export function ScanAnimation({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <ScanGlyph hideCorners={!reducedMotion} />
      {!reducedMotion ? <LottieView source={animation} autoPlay loop style={StyleSheet.absoluteFill} /> : null}
    </View>
  );
}
