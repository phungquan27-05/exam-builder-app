import { useLocalSearchParams } from 'expo-router';
import { JoinRoomPage } from '@/domains/rooms/JoinRoomPage';

export default function JoinRoomRoute() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  return <JoinRoomPage initialMode={mode === 'game' ? 'game' : 'room'} />;
}
