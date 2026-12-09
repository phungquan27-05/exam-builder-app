import { useLocalSearchParams } from 'expo-router';
import { ExamDetailPage } from '@/domains/grading/ExamDetailPage';

export default function ExamRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ExamDetailPage id={id} />;
}
