import { BadgeCheck, CalendarCheck, CircleHelp, ExternalLink, FileText, Gift, ListChecks, Share2 } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, View } from 'react-native';
import { BackButton, PageTitle, Screen } from '@/components/common/Screen';
import { Empty, Notice, ResourceState, StatusPill } from '@/components/common/Surface';
import { TeacherGate } from '@/components/common/TeacherGate';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { InviteMissionCard } from '@/domains/referral';
import { useRefreshOnFocus, useResource } from '@/hooks/useResource';
import { formatApiError } from '@/lib/api/client';
import { claimMission, getMissions, type Mission } from '@/lib/api/missions';
import { formatDate } from '@/lib/format';
import { openSite } from '@/lib/web';
import {
  claimSuccessText,
  formatPoints,
  isClaimMission,
  missionAttemptsText,
  missionAvailable,
  missionResetText,
  missionResultText,
  missionRewardText,
  missionStatus,
} from './format';

const missionIcon: Record<string, LucideIcon> = {
  share_exam: FileText,
  share_question: CircleHelp,
  daily_checkin: CalendarCheck,
  share_facebook: Share2,
};

/** Mô tả ngắn theo web; nhiệm vụ mới chưa có ở đây thì dùng mô tả máy chủ trả về. */
const missionBlurb: Record<string, string> = {
  share_exam: 'Chia sẻ một đề của bạn lên mục Đề cộng đồng. Đề có nội dung mới sẽ được duyệt và hiển thị cho mọi người.',
  share_question: 'Gửi một câu hỏi của bạn (gõ chữ hoặc chụp ảnh). Câu hỏi mới sẽ được duyệt và cộng thêm điểm tín dụng AI.',
};

export function MissionsPage() {
  return (
    <TeacherGate detail title="Nhiệm vụ" description="Đăng nhập để xem nhiệm vụ và nhận điểm thưởng.">
      <Missions />
    </TeacherGate>
  );
}

function Missions() {
  const { data, loading, error, refresh } = useResource(getMissions);
  useRefreshOnFocus(refresh);
  const missions = data?.missions ?? [];

  return (
    <Screen detail refresh={refresh} refreshing={loading && Boolean(data)}>
      <BackButton label="Quay lại" />
      <PageTitle title="Nhiệm vụ" description="Làm nhiệm vụ để nhận điểm tín dụng AI. Bài chia sẻ cần quản trị viên duyệt trước khi cộng điểm." />
      <InviteMissionCard />
      <ResourceState loading={loading && !data} error={error ? `Chưa tải được nhiệm vụ. ${error}` : ''} retry={refresh} />
      {missions.length ? (
        <View className="gap-3">
          {missions.map((mission) => <MissionCard key={mission.id} mission={mission} onClaimed={refresh} />)}
        </View>
      ) : data ? (
        <Empty icon={ListChecks} title="Chưa có nhiệm vụ" description="Hiện chưa có nhiệm vụ nào đang mở. Kéo xuống để tải lại sau." />
      ) : null}
    </Screen>
  );
}

type ActionProps = { mission: Mission; onClaimed: (message: string) => void };

function MissionCard({ mission, onClaimed }: { mission: Mission; onClaimed: () => void }) {
  const [notice, setNotice] = useState('');
  const status = missionStatus(mission);
  const available = missionAvailable(mission);
  const nextReset = formatDate(mission.nextResetAt, true);
  const handleClaimed = (message: string) => {
    setNotice(message);
    onClaimed();
  };

  return (
    <View className="gap-3.5 rounded-2xl border border-border bg-card p-4" style={{ boxShadow: '0 1px 3px rgba(55, 53, 47, 0.03)' }}>
      <View className="flex-row items-center gap-3.5">
        <View className="size-10 shrink-0 items-center justify-center rounded-xl bg-muted">
          <Icon as={missionIcon[mission.id] ?? Gift} size={18} className="text-secondaryText" />
        </View>
        <View className="min-w-0 flex-1 gap-1.5">
          <Text numberOfLines={2} className="text-[14.5px] leading-[20px] font-body-semibold">{mission.title}</Text>
          <View className="flex-row items-center justify-between gap-2">
            <Text numberOfLines={1} className="min-w-0 flex-1 text-[13px] leading-[18px] font-body-medium tabular-nums">{missionRewardText(mission)}</Text>
            <StatusPill label={status.label} tone={status.tone} />
          </View>
        </View>
      </View>

      <Text className="text-[13px] leading-[19px] text-secondaryText">{missionBlurb[mission.id] ?? mission.description}</Text>

      <View className="gap-1.5">
        <View className="flex-row items-baseline justify-between gap-2">
          <Text className="min-w-0 flex-1 text-[12.5px] leading-[18px] text-subtle tabular-nums">{missionAttemptsText(mission)}</Text>
          {mission.attemptsRemaining !== null ? (
            <Text className="text-[12.5px] leading-[18px] text-subtle tabular-nums">còn {formatPoints(mission.attemptsRemaining)} lượt</Text>
          ) : null}
        </View>
        {mission.maxAttempts !== null && mission.maxAttempts > 0 ? (
          <Progress
            value={Math.min(100, (mission.attemptsUsed / mission.maxAttempts) * 100)}
            className="h-1.5 bg-border"
            accessibilityLabel={`Số lượt đã dùng của ${mission.title}`}
          />
        ) : null}
        <Text className="text-[12.5px] leading-[18px] text-subtle tabular-nums">{missionResetText(mission)}</Text>
        <Text className="text-[12.5px] leading-[18px] text-subtle tabular-nums">{missionResultText(mission)}</Text>
      </View>

      {mission.enabled && !available && !isClaimMission(mission) ? (
        <Text className="text-[12.5px] leading-[18px] text-warning">
          Bạn đã hết lượt{nextReset ? `, lượt mới có từ ${nextReset}` : ''}. Vẫn chia sẻ được nhưng không nhận điểm thưởng.
        </Text>
      ) : null}

      {mission.kind === 'daily_checkin' ? (
        <CheckinAction mission={mission} onClaimed={handleClaimed} />
      ) : mission.kind === 'link_share' ? (
        <ShareLinkAction mission={mission} onClaimed={handleClaimed} />
      ) : (
        <WebAction />
      )}
      {notice ? <Notice>{notice}</Notice> : null}
    </View>
  );
}

/** Điểm danh: mỗi kỳ một lần, nhận điểm ngay. */
function CheckinAction({ mission, onClaimed }: ActionProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const available = missionAvailable(mission);

  async function claim() {
    setBusy(true);
    setError('');
    try {
      const { claim: result } = await claimMission(mission.id);
      onClaimed(claimSuccessText(mission, result.rewardPoints));
    } catch (cause) {
      setError(formatApiError(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View className="gap-2">
      <Button disabled={busy || !available} accessibilityState={{ disabled: busy || !available, busy }} onPress={() => void claim()}>
        <Icon as={CalendarCheck} size={17} />
        <Text>{busy ? 'Đang điểm danh…' : available ? 'Điểm danh' : mission.enabled ? 'Đã điểm danh' : 'Đang tạm dừng'}</Text>
      </Button>
      {error ? <Notice error>{error}</Notice> : null}
    </View>
  );
}

/** Chia sẻ bài Facebook: mở bài gốc, chia sẻ lên trang cá nhân, dán link bài vừa đăng để máy chủ xác minh. */
function ShareLinkAction({ mission, onClaimed }: ActionProps) {
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const available = missionAvailable(mission);
  const link = mission.link;
  if (!link) return <Text className="text-[13px] leading-[19px] text-subtle">Nhiệm vụ đang được chuẩn bị.</Text>;

  async function submit() {
    const shareUrl = url.trim();
    if (!shareUrl || busy) return;
    setBusy(true);
    setError('');
    try {
      const { claim: result } = await claimMission(mission.id, shareUrl);
      setUrl('');
      onClaimed(claimSuccessText(mission, result.rewardPoints));
    } catch (cause) {
      setError(formatApiError(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View className="gap-2.5">
      <Text className="text-[13px] leading-[19px] text-secondaryText">
        {'1. Mở bài viết, bấm Chia sẻ lên trang Facebook của bạn ở chế độ Công khai.\n2. Sao chép link bài vừa đăng rồi dán vào ô bên dưới.'}
      </Text>
      <Button
        variant="outline"
        onPress={() => {
          setError('');
          void Linking.openURL(link).catch(() => setError('Chưa mở được bài viết. Kiểm tra ứng dụng Facebook hoặc trình duyệt rồi thử lại.'));
        }}
      >
        <Icon as={ExternalLink} size={17} />
        <Text>Mở bài viết để chia sẻ</Text>
      </Button>
      {available ? (
        <>
          <Input
            value={url}
            onChangeText={setUrl}
            editable={!busy}
            placeholder="https://www.facebook.com/…/posts/…"
            accessibilityLabel="Link bài bạn đã chia sẻ"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            returnKeyType="send"
            onSubmitEditing={() => void submit()}
          />
          <Button disabled={busy || !url.trim()} accessibilityState={{ disabled: busy || !url.trim(), busy }} onPress={() => void submit()}>
            <Icon as={BadgeCheck} size={17} />
            <Text>{busy ? 'Đang kiểm tra bài…' : 'Xác minh và nhận điểm'}</Text>
          </Button>
          {busy ? <Text className="text-[12.5px] leading-[18px] text-subtle">AI đang kiểm tra bài của bạn, có thể mất vài chục giây.</Text> : null}
        </>
      ) : (
        <Text className="text-[12.5px] leading-[18px] text-warning">Bạn đã hết lượt của nhiệm vụ này.</Text>
      )}
      {error ? <Notice error>{error}</Notice> : null}
      <Text className="text-[12px] leading-[17px] text-subtle">Mỗi bài chia sẻ chỉ dùng được một lần.</Text>
    </View>
  );
}

/** Chia sẻ đề hoặc câu hỏi cần chọn đề, chụp ảnh và chờ duyệt: làm trên web. */
function WebAction() {
  const [error, setError] = useState('');
  return (
    <View className="gap-2">
      <Button
        variant="outline"
        accessibilityHint="Mở trang Nhiệm vụ trên web để chia sẻ"
        onPress={() => {
          setError('');
          void openSite('/missions').catch(() => setError('Chưa mở được trang web. Kiểm tra mạng rồi thử lại.'));
        }}
      >
        <Icon as={ExternalLink} size={17} />
        <Text>Làm trên web</Text>
      </Button>
      {error ? <Notice error>{error}</Notice> : null}
    </View>
  );
}
