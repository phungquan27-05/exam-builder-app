import { useLocalSearchParams } from 'expo-router';
import { RoomClassPage } from '@/domains/rooms/RoomSetupPage';

export default function RoomClassRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RoomClassPage id={id} />;
}
