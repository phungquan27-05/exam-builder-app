import { useLocalSearchParams } from 'expo-router';
import { CommunityExamDetailPage } from '@/domains/community/CommunityExamDetailPage';

export default function CommunityExamRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <CommunityExamDetailPage key={id} id={id} />;
}
