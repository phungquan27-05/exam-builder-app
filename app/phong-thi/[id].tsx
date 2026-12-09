import { useLocalSearchParams } from 'expo-router';
import { RoomDetailPage } from '@/domains/rooms/RoomDetailPage';

export default function RoomRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RoomDetailPage id={id} />;
}
