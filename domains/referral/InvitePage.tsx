import { Award, ExternalLink, Gift, Send, Share2, UserRound, Users } from 'lucide-react-native';
import { useState } from 'react';
import { Share, View } from 'react-native';
import { BackButton, PageTitle, Screen } from '@/components/common/Screen';
import { Segmented } from '@/components/common/Segmented';
import { Empty, Notice, ResourceState, Row, Rows, Stats, StatusPill } from '@/components/common/Surface';
import { TeacherGate } from '@/components/common/TeacherGate';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { useRefreshOnFocus, useResource } from '@/hooks/useResource';
import { getReferralMe, type RefereeRow, type ReferralMe } from '@/lib/api/referrals';
import { openSite } from '@/lib/web';
import {
  activationText,
  formatPoints,
  inviteLink,
  inviteMessage,
  reminderMessage,
  selfIntro,
  signupTotal,
  TEMPLATES,
  turnsFor,
  type TemplateKey,
} from './share';

type Tone = 'muted' | 'live' | 'done' | 'warn';

const CARD_SHADOW = { boxShadow: '0 1px 3px rgba(55, 53, 47, 0.03)' };

export function InvitePage() {
  return (
    <TeacherGate detail title="Mời đồng nghiệp" description="Đăng nhập để lấy mã mời và tặng đồng nghiệp điểm dùng thử trợ lý AI.">
      <Invite />
    </TeacherGate>
  );
}

function Invite() {
  const { data, loading, error, refresh } = useResource(getReferralMe);
  useRefreshOnFocus(refresh);
  const me = data?.referral;
  const code = me?.available ? me.code?.code : undefined;

  return (
    <Screen detail refresh={refresh} refreshing={loading && Boolean(data)}>
      <BackButton label="Quay lại" />
      {me && code ? (
        <InviteContent me={me} code={code} />
      ) : (
        <>
          <PageTitle title="Mời đồng nghiệp" />
          {me ? (
            <Empty
              icon={Gift}
              title="Chưa có mã mời"
              description={me.enabled
                ? 'Chương trình đang mở dần cho từng nhóm thầy cô. Tài khoản cần xác minh email để nhận mã mời.'
                : 'Chương trình Mời đồng nghiệp chưa mở. Thầy cô quay lại sau nhé.'}
            />
          ) : null}
        </>
      )}
      <ResourceState loading={loading && !data} error={error ? `Chưa tải được mã mời. ${error}` : ''} retry={refresh} />
    </Screen>
  );
}

/** Chia sẻ qua bảng chia sẻ hệ thống; trên web chưa có bảng chia sẻ thì sao chép. */
async function shareText(message: string): Promise<'shared' | 'copied'> {
  if (typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function') {
    await navigator.clipboard.writeText(message);
    return 'copied';
  }
  await Share.share({ message });
  return 'shared';
}

function InviteContent({ me, code }: { me: ReferralMe; code: string }) {
  const [template, setTemplate] = useState<TemplateKey>('cung');
  const [feedback, setFeedback] = useState<{ error: boolean; text: string } | null>(null);
  const rules = me.rules;
  const total = signupTotal(rules.gift, rules.welcome);
  const turns = turnsFor(total, rules.pointsPerTurn);
  const message = inviteMessage(template, { code, gift: total, selfIntro: selfIntro(me) });
  const displayName = me.profile.inviteName || me.profile.defaultName;
  const nextMilestone = me.milestones.find((milestone) => !milestone.reached) ?? me.milestones[me.milestones.length - 1];
  const badgeAt = me.milestones.find((milestone) => milestone.badge)?.count;
  const thanks = rules.thanks > 0 ? ` Khi đồng nghiệp dùng thử ${rules.activationTurns} lượt, thầy cô nhận thêm ${formatPoints(rules.thanks)} điểm cảm ơn.` : '';

  function send(text: string, copiedText: string) {
    setFeedback(null);
    shareText(text)
      .then((result) => { if (result === 'copied') setFeedback({ error: false, text: copiedText }); })
      .catch(() => setFeedback({ error: true, text: 'Chưa mở được bảng chia sẻ. Hãy thử lại.' }));
  }

  const steps = [
    { title: 'Gửi lời mời', body: 'Chia sẻ vào nhóm Zalo tổ chuyên môn hoặc nhắn riêng cho đồng nghiệp.' },
    { title: 'Đồng nghiệp đăng ký', body: `Nhận ngay ${formatPoints(total)} điểm vào tài khoản mới.` },
    {
      title: 'Đồng nghiệp dùng thử',
      body: `${activationText(rules.activationTurns, rules.activationDays)}.${rules.thanks > 0 ? ` Thầy cô nhận ${formatPoints(rules.thanks)} điểm ${rules.holdHours > 0 ? `sau khoảng ${rules.holdHours} giờ` : 'ngay sau khi hệ thống xác minh'}.` : ''}`,
    },
  ];
  const ruleLines = [
    `Kích hoạt: đồng nghiệp dùng trợ lý AI thành công ${rules.activationTurns} lượt${rules.activationDays > 1 ? ` trong ít nhất ${rules.activationDays} ngày khác nhau` : ''}, trong ${rules.activationWindowDays} ngày đầu.${rules.paymentActivates ? ' Nạp điểm lần đầu cũng tính là kích hoạt.' : ''}`,
    `Nhận điểm: ${rules.holdHours > 0 ? `khoảng ${rules.holdHours} giờ` : 'ngay'} sau khi đồng nghiệp kích hoạt.${rules.referrerMustActivate ? ' Thầy cô cũng cần tự dùng thử trợ lý AI.' : ''}`,
    rules.validDays > 0 ? `Điểm thưởng dùng được ${rules.validDays} ngày kể từ ngày nhận.` : 'Điểm thưởng không hết hạn.',
    rules.capMonthly > 0 ? `Mỗi tháng thưởng tối đa ${rules.capMonthly} người${rules.capDaily > 0 ? `, mỗi ngày ${rules.capDaily} người` : ''}.` : '',
    `Mã mời dành cho tài khoản mới, tạo chưa quá ${rules.manualWindowDays} ngày.`,
    'Điểm thưởng không quy đổi thành tiền.',
  ].filter(Boolean);

  return (
    <>
      <PageTitle
        title={total > 0 ? `Tặng đồng nghiệp ${formatPoints(total)} điểm` : 'Mời đồng nghiệp'}
        description={total > 0 ? `Khoảng ${formatPoints(turns)} lượt soạn đề với trợ lý AI.${thanks}` : thanks.trim() || undefined}
      />

      {rules.referrerMustActivate && !me.selfActivated && rules.thanks > 0 ? (
        <View className="rounded-xl border border-warning/25 bg-warning-soft px-4 py-3">
          <Text className="text-[13px] leading-[19px] text-warning">
            Để nhận quà cảm ơn, thầy cô cần tự dùng thử trợ lý AI {activationText(rules.activationTurns, rules.activationDays)} (đã có{' '}
            <Text className="text-[13px] leading-[19px] text-warning tabular-nums">{Math.min(me.selfTurns, rules.activationTurns)}/{rules.activationTurns}</Text>
            {' '}lượt). Quà của đồng nghiệp đã kích hoạt được giữ chờ thầy cô.
          </Text>
        </View>
      ) : null}

      <View className="gap-4 rounded-2xl border border-border bg-card p-4" style={CARD_SHADOW}>
        <View className="gap-1">
          <Text className="text-[12.5px] leading-[18px] text-subtle">Mã mời của thầy cô</Text>
          <Text selectable accessibilityLabel={`Mã mời ${code.split('').join(' ')}`} className="font-body-bold text-[30px] leading-[38px] tracking-[3px] text-foreground">
            {code}
          </Text>
          <Text selectable numberOfLines={1} className="text-[13px] leading-[18px] text-subtle">{inviteLink(code).replace(/^https?:\/\//, '')}</Text>
        </View>

        <Segmented label="Mẫu lời mời" value={template} options={TEMPLATES} onChange={(value) => { setTemplate(value); setFeedback(null); }} />
        <View className="rounded-xl bg-muted px-3.5 py-3">
          <Text selectable className="text-[13.5px] leading-[20px] text-secondaryText">{message}</Text>
        </View>

        <Button accessibilityHint="Mở bảng chia sẻ để gửi lời mời qua Zalo, Messenger hoặc tin nhắn" onPress={() => send(message, 'Đã sao chép lời mời, dán vào nhóm Zalo.')}>
          <Icon as={Share2} size={17} />
          <Text>Chia sẻ lời mời</Text>
        </Button>
        {feedback ? <Notice error={feedback.error}>{feedback.text}</Notice> : null}

        <View className="flex-row items-center justify-between gap-3 border-t border-border pt-3">
          <Text numberOfLines={2} className="min-w-0 flex-1 text-[13px] leading-[19px] text-secondaryText">
            {me.profile.showName
              ? <>Lời mời ghi tên: <Text className="text-[13px] leading-[19px] font-body-semibold">{displayName || 'chưa đặt'}</Text></>
              : 'Trang nhận quà đang ẩn tên của thầy cô'}
          </Text>
          <Button variant="ghost" size="sm" accessibilityHint="Mở trang Mời đồng nghiệp trên web để sửa tên" onPress={() => {
            void openSite('/moi-dong-nghiep').catch(() => setFeedback({ error: true, text: 'Chưa mở được trang web. Kiểm tra mạng rồi thử lại.' }));
          }}>
            <Icon as={ExternalLink} size={15} className="text-secondaryText" />
            <Text className="text-secondaryText">Sửa tên</Text>
          </Button>
        </View>
      </View>

      <View className="gap-3">
        <Text variant="h2">Cách nhận quà</Text>
        <View className="gap-3.5">
          {steps.map((step, index) => (
            <View key={step.title} className="flex-row items-start gap-3">
              <View className="size-7 items-center justify-center rounded-full border border-border bg-muted">
                <Text className="text-[13px] leading-[17px] font-body-semibold tabular-nums">{index + 1}</Text>
              </View>
              <View className="min-w-0 flex-1 gap-0.5 pt-0.5">
                <Text className="text-[14px] leading-[20px] font-body-semibold">{step.title}</Text>
                <Text className="text-[13px] leading-[19px] text-secondaryText">{step.body}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      <View className="gap-3">
        <Text variant="h2">Kết quả của thầy cô</Text>
        <Stats values={[
          { label: 'Đã mở link', value: formatPoints(me.stats.clicks) },
          { label: 'Đã đăng ký', value: formatPoints(me.stats.signups) },
          { label: 'Đã kích hoạt', value: formatPoints(me.stats.activated) },
        ]} />
        <Stats values={[
          { label: 'Điểm đã nhận', value: formatPoints(me.stats.pointsEarned) },
          { label: 'Đang xác minh', value: formatPoints(me.stats.pointsPending) },
        ]} />
        {nextMilestone && nextMilestone.count > 0 ? (
          <MilestoneMeter count={nextMilestone.count} points={nextMilestone.points} badge={nextMilestone.badge}
            activated={me.activated} ambassador={me.ambassador} badgeAt={badgeAt} />
        ) : null}
      </View>

      <View className="gap-3">
        <View className="flex-row items-baseline justify-between gap-3">
          <Text variant="h2" className="min-w-0 flex-1">Đồng nghiệp đã nhận lời mời</Text>
          {me.referees.length ? <Text className="text-[13px] leading-[18px] text-subtle tabular-nums">{formatPoints(me.referees.length)} người</Text> : null}
        </View>
        {me.referees.length ? (
          <Rows>
            {me.referees.map((row, index) => (
              <RefereeItem key={row.id} row={row} last={index === me.referees.length - 1}
                onRemind={() => send(reminderMessage({ turns: row.requiredTurns, days: row.requiredDays }), 'Đã sao chép lời nhắc.')} />
            ))}
          </Rows>
        ) : (
          <Empty icon={Users} title="Chưa có đồng nghiệp nhận lời mời"
            description="Chia sẻ lời mời vào nhóm Zalo tổ chuyên môn. Ai đăng ký qua link của thầy cô sẽ hiện ở đây." />
        )}
      </View>

      <View className="gap-3">
        <Text variant="h2">Thể lệ</Text>
        <View className="gap-2">
          {ruleLines.map((line) => (
            <View key={line} className="flex-row gap-2">
              <Text className="text-[13px] leading-[19px] text-subtle">•</Text>
              <Text className="min-w-0 flex-1 text-[13px] leading-[19px] text-secondaryText">{line}</Text>
            </View>
          ))}
        </View>
        <Button variant="ghost" size="sm" className="-ml-2 self-start px-2" onPress={() => {
          void openSite('/chinh-sach/moi-dong-nghiep').catch(() => setFeedback({ error: true, text: 'Chưa mở được thể lệ. Kiểm tra mạng rồi thử lại.' }));
        }}>
          <Icon as={ExternalLink} size={15} className="text-accent-foreground" />
          <Text className="text-accent-foreground">Xem thể lệ đầy đủ</Text>
        </Button>
      </View>
    </>
  );
}

function MilestoneMeter({ count, points, badge, activated, ambassador, badgeAt }: {
  count: number; points: number; badge: boolean; activated: number; ambassador: boolean; badgeAt?: number;
}) {
  const done = Math.min(activated, count);
  return (
    <View className="gap-2 rounded-2xl border border-border bg-card p-4" style={CARD_SHADOW}>
      <View className="flex-row items-baseline justify-between gap-3">
        <Text className="min-w-0 flex-1 text-[13.5px] leading-[19px] font-body-semibold tabular-nums">
          Mốc {count} người: +{formatPoints(points)} điểm{badge ? ' và huy hiệu Đại sứ' : ''}
        </Text>
        <Text className="text-[13px] leading-[18px] text-secondaryText tabular-nums">{done}/{count}</Text>
      </View>
      <Progress value={(done / count) * 100} className="h-1.5 bg-border" accessibilityLabel={`Tiến độ mốc ${count} người`} />
      <View className="flex-row items-start gap-1.5">
        {ambassador ? <Icon as={Award} size={15} className="mt-0.5 text-warning" /> : null}
        <Text className="min-w-0 flex-1 text-[12.5px] leading-[18px] text-subtle">
          {ambassador
            ? 'Thầy cô là Đại sứ soandethi, huy hiệu hiện trên trang hồ sơ.'
            : badgeAt
              ? `Đủ ${badgeAt} người kích hoạt: huy hiệu Đại sứ soandethi trên trang hồ sơ.`
              : 'Mỗi mốc nhận một lần.'}
        </Text>
      </View>
    </View>
  );
}

/** Trạng thái một đồng nghiệp; không nêu lý do từ chối để không lộ cách nhận diện gian lận (giống web). */
function refereeState(row: RefereeRow): { label: string; tone: Tone; detail: string } {
  switch (row.state) {
    case 'registered':
      return { label: 'Đã đăng ký', tone: 'muted', detail: 'chưa dùng thử' };
    case 'trial':
      return { label: 'Đang dùng thử', tone: 'live', detail: `${row.turns}/${row.requiredTurns} lượt` };
    case 'verifying':
      return { label: 'Đang xác minh', tone: 'warn', detail: 'thường xong trong 24 giờ' };
    case 'waiting': {
      const detail = {
        budget: 'thưởng cộng vào tháng sau',
        cap_day: 'thưởng cộng vào ngày mai',
        referrer_inactive: 'chờ thầy cô dùng thử',
        referrer_unverified: 'cần xác minh email',
      }[row.waiting ?? ''];
      return detail ? { label: 'Đã kích hoạt', tone: 'warn', detail } : { label: 'Đang xác minh', tone: 'warn', detail: 'thường xong trong 24 giờ' };
    }
    case 'rewarded':
      return { label: `+${formatPoints(row.points)} điểm`, tone: 'done', detail: 'đã kích hoạt' };
    case 'capped':
      return { label: 'Đã kích hoạt', tone: 'done', detail: 'vượt mức thưởng tháng' };
    case 'expired':
      return { label: 'Hết hạn', tone: 'muted', detail: 'chưa dùng thử trong hạn' };
    default:
      return { label: 'Không đủ điều kiện', tone: 'muted', detail: 'không nhận thưởng' };
  }
}

function dayMonth(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }) : '';
}

function RefereeItem({ row, last, onRemind }: { row: RefereeRow; last: boolean; onRemind: () => void }) {
  const state = refereeState(row);
  const name = row.name || 'Đồng nghiệp';
  const signedUp = dayMonth(row.createdAt);
  return (
    <Row
      icon={UserRound}
      title={name}
      description={[signedUp && `Đăng ký ${signedUp}`, state.detail].filter(Boolean).join(' · ')}
      last={last}
      trailing={row.state === 'registered' ? (
        <Button variant="outline" size="sm" accessibilityLabel={`Gửi lời nhắc cho ${name}`} onPress={onRemind}>
          <Icon as={Send} size={15} />
          <Text>Nhắc</Text>
        </Button>
      ) : <StatusPill label={state.label} tone={state.tone} />}
    />
  );
}
