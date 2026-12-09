import { useLocalSearchParams } from 'expo-router';
import { RoomSetPage } from '@/domains/rooms/RoomSetupPage';

export default function RoomSetRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RoomSetPage id={id} />;
}
