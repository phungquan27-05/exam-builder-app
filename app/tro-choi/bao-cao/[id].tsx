import { useLocalSearchParams } from 'expo-router';
import { ReportPage } from '@/domains/games/report/ReportPage';

export default function ReportRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ReportPage id={id} />;
}
