import { useLocalSearchParams } from 'expo-router';
import { RoomSetupPage } from '@/domains/rooms/RoomSetupPage';

export default function RoomSetupRoute() {
  const { setId } = useLocalSearchParams<{ setId?: string }>();
  return <RoomSetupPage setId={setId} />;
}
