import type { ReferralMe } from '@/lib/api/referrals';
import { SITE_URL } from '@/lib/config';

/** Kênh gắn vào link để đo kênh nào hiệu quả, giữ đúng mã kênh của web. */
export const CHANNELS = { native: 'n', reminder: 'r' } as const;

export type TemplateKey = 'cung' | 'khac';

export const TEMPLATES: readonly { value: TemplateKey; label: string }[] = [
  { value: 'cung', label: 'Cùng trường' },
  { value: 'khac', label: 'Trường khác' },
];

export function inviteLink(code: string, channel?: string) {
  return `${SITE_URL}/moi/${code}${channel ? `?c=${channel}` : ''}`;
}

/** Viết số điểm kiểu Việt Nam: 20000 thành 20.000. */
export const formatPoints = (points: number) => Math.round(points).toLocaleString('vi-VN');

/** Người mới nhận điểm sẵn có của tài khoản mới cộng quà; mọi chữ gửi tới họ đều ghi tổng này. */
export function signupTotal(gift: number, welcome = 0) {
  return gift > 0 ? gift + welcome : 0;
}

/** Số lượt soạn đề ước tính từ số điểm. */
export function turnsFor(points: number, pointsPerTurn: number) {
  if (pointsPerTurn <= 0) return 0;
  return Math.max(1, Math.round(points / pointsPerTurn));
}

/** Điều kiện dùng thử; chỉ cần một ngày thì không nhắc "ngày khác nhau". */
export function activationText(turns: number, days: number) {
  return days > 1 ? `${turns} lượt soạn đề trong ${days} ngày khác nhau` : `${turns} lượt soạn đề`;
}

export function selfIntro(me: ReferralMe) {
  const given = me.profile.defaultName.trim().split(/\s+/).pop() ?? '';
  const school = me.profile.inviteName.split(' - ').slice(1).join(' - ').trim();
  if (!given) return '';
  return school ? `${given}, giáo viên ${school}` : given;
}

/** Lời mời giống mẫu trên web; link gắn kênh chia sẻ hệ thống (`n`) như nút Chia sẻ của web. */
export function inviteMessage(key: TemplateKey, input: { code: string; gift: number; selfIntro?: string }) {
  const gift = formatPoints(input.gift);
  const link = inviteLink(input.code, CHANNELS.native);
  if (key === 'khac') {
    const intro = input.selfIntro?.trim();
    return `Chào thầy/cô, ${intro ? `em là ${intro}. ` : ''}Em gửi thầy/cô trang soandethi.com, trợ lý AI giúp soạn đề kiểm tra, chuyển ảnh đề sang Word, làm đáp án và barem. Đăng ký qua link được tặng ${gift} điểm:\n${link}`;
  }
  return `Thầy cô ơi, em đang dùng soandethi.com để soạn đề, làm đáp án và barem bằng AI, xuất ra Word luôn, đỡ mất thời gian lắm. Thầy cô đăng ký qua link này được tặng ${gift} điểm dùng thử nhé:\n${link}`;
}

/** Lời nhắc gửi đồng nghiệp đã đăng ký mà chưa dùng thử. */
export function reminderMessage(input: { turns: number; days: number }) {
  return `Thầy cô ơi, tài khoản soandethi.com của thầy cô đã có sẵn điểm quà rồi đó. Thầy cô thử nhờ trợ lý AI soạn một đề kiểm tra (ví dụ: "Đề giữa kỳ I Toán 8, 45 phút, kèm đáp án và barem") nhé, chỉ cần ${activationText(input.turns, input.days)} là quen tay: ${SITE_URL}/doc/new`;
}
