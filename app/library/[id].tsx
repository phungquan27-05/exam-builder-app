import { useLocalSearchParams } from 'expo-router';
import { LibraryDetailPage } from '@/domains/library/LibraryPage';

export default function LibraryDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <LibraryDetailPage key={id} id={id} />;
}
