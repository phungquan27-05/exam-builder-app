import { QrCode, Scan } from 'lucide-react-native';
import { View } from 'react-native';

export function ScanGlyph({ hideCorners = false }: { hideCorners?: boolean }) {
  return (
    <View className="size-8 items-center justify-center" pointerEvents="none">
      {!hideCorners ? <Scan color="#b8ddfa" size={32} strokeWidth={1.45} style={{ position: 'absolute' }} /> : null}
      <QrCode color="#fff" size={19} strokeWidth={2.2} />
    </View>
  );
}
