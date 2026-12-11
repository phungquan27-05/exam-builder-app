import { useLocalSearchParams } from 'expo-router';
import { CommunityGameDetailPage } from '@/domains/games/community/CommunityGameDetailPage';

export default function CommunityGameRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return <CommunityGameDetailPage key={slug} slug={slug} />;
}
