import { useLocalSearchParams } from 'expo-router';
import { RoomsPage } from '@/domains/rooms/RoomsPage';
import { StudentExamsPage } from '@/domains/rooms/student/StudentExamsPage';
import { useAppRole } from '@/lib/auth/role';

export default function ExamsRoute() {
  const { role } = useAppRole();
  const { section } = useLocalSearchParams<{ section?: string }>();
  return role === 'teacher' ? <RoomsPage /> : <StudentExamsPage section={section === 'submitted' ? 'submitted' : 'assigned'} />;
}
