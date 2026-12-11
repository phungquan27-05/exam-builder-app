import { useLocalSearchParams } from 'expo-router';
import { FeatureSearchPage } from '@/domains/home/FeatureSearchPage';

export default function FeatureSearchRoute() {
  const { originY, originH } = useLocalSearchParams<{ originY?: string; originH?: string }>();
  const startY = typeof originY === 'string' ? Number(originY) : NaN;
  const startH = typeof originH === 'string' ? Number(originH) : NaN;
  return (
    <FeatureSearchPage
      startY={Number.isFinite(startY) ? startY : undefined}
      startH={Number.isFinite(startH) ? startH : undefined}
    />
  );
}
