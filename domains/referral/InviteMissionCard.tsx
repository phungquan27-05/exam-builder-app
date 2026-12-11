import { router } from 'expo-router';
import { Gift } from 'lucide-react-native';
import { ItemCard, StatusPill } from '@/components/common/Surface';
import { useResource } from '@/hooks/useResource';
import { getReferralStatus } from '@/lib/api/referrals';
import { formatPoints, signupTotal } from './share';

/** Thẻ "Mời đồng nghiệp" đầu trang Nhiệm vụ, nơi thầy cô quen tìm điểm. Ẩn khi chương trình chưa mở cho tài khoản. */
export function InviteMissionCard() {
  const { data } = useResource(getReferralStatus);
  const status = data?.status;
  if (!status?.available) return null;
  const total = signupTotal(status.gift, status.welcome);
  return (
    <ItemCard
      icon={Gift}
      title="Mời đồng nghiệp"
      description={total > 0 ? `Tặng đồng nghiệp ${formatPoints(total)} điểm` : 'Gửi lời mời dùng thử trợ lý AI'}
      badge={status.thanks > 0 ? <StatusPill label={`+${formatPoints(status.thanks)} điểm`} tone="live" /> : undefined}
      accessibilityHint="Mở trang Mời đồng nghiệp"
      onPress={() => router.push('/moi-dong-nghiep')}
    />
  );
}
