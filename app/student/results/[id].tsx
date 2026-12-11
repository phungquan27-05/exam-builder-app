import { useLocalSearchParams } from 'expo-router';
import { StudentResultPage } from '@/domains/rooms/student/StudentResultPage';

export default function StudentResultRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <StudentResultPage key={id} id={id} />;
}
