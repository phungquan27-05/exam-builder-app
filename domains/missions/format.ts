import type { Mission } from '@/lib/api/missions';
import { formatDate } from '@/lib/format';

export type MissionTone = 'muted' | 'live' | 'done' | 'warn';

export const formatPoints = (points: number) => Math.round(points).toLocaleString('vi-VN');

/** "mỗi ngày", "mỗi 2 tuần", "mỗi 12 giờ". */
export function resetPeriodText(hours: number) {
  const unit = hours % 168 === 0 ? { size: hours / 168, label: 'tuần' } : hours % 24 === 0 ? { size: hours / 24, label: 'ngày' } : { size: hours, label: 'giờ' };
  return unit.size === 1 ? `mỗi ${unit.label}` : `mỗi ${unit.size} ${unit.label}`;
}

/** Nhiệm vụ nhận điểm trực tiếp (không qua bài chia sẻ chờ duyệt). */
export function isClaimMission(mission: Mission) {
  return mission.kind === 'daily_checkin' || mission.kind === 'link_share';
}

/** Lượt tiếp theo có được tính thưởng không. */
export function missionAvailable(mission: Mission) {
  return mission.enabled && (mission.attemptsRemaining === null || mission.attemptsRemaining > 0);
}

export function missionRewardText(mission: Mission) {
  return mission.rewardPoints > 0 ? `+${formatPoints(mission.rewardPoints)} điểm` : 'Chưa có điểm thưởng';
}

export function missionAttemptsText(mission: Mission) {
  if (mission.maxAttempts === null) return `Đã làm ${formatPoints(mission.attemptsUsed)} lượt`;
  const period = mission.resetHours === null ? '' : ` ${resetPeriodText(mission.resetHours)}`;
  return `Đã dùng ${formatPoints(mission.attemptsUsed)}/${formatPoints(mission.maxAttempts)} lượt${period}`;
}

export function missionResetText(mission: Mission) {
  if (mission.resetHours === null) return 'Không làm mới lượt';
  const next = formatDate(mission.nextResetAt, true);
  return `Làm mới ${resetPeriodText(mission.resetHours)}${next ? ` · lần tới ${next}` : ''}`;
}

export function missionResultText(mission: Mission) {
  const earned = `đã nhận ${formatPoints(mission.pointsEarned)} điểm`;
  return isClaimMission(mission)
    ? `${formatPoints(mission.approved)} lượt đã nhận · ${earned}`
    : `${formatPoints(mission.pending)} chờ duyệt · ${formatPoints(mission.approved)} đã duyệt · ${earned}`;
}

export function missionStatus(mission: Mission): { label: string; tone: MissionTone } {
  if (!mission.enabled) return { label: 'Tạm dừng', tone: 'muted' };
  const available = missionAvailable(mission);
  if (isClaimMission(mission)) return available ? { label: 'Có thể nhận', tone: 'live' } : { label: 'Đã nhận', tone: 'done' };
  if (mission.pending > 0) return { label: 'Chờ duyệt', tone: 'warn' };
  if (!available) return mission.approved > 0 ? { label: 'Đã nhận', tone: 'done' } : { label: 'Hết lượt', tone: 'muted' };
  return { label: 'Đang làm', tone: 'live' };
}

export const claimSuccessText = (mission: Mission, points: number) => {
  const reward = points > 0 ? ` Bạn nhận được +${formatPoints(points)} điểm tín dụng AI.` : '';
  return mission.kind === 'daily_checkin' ? `Điểm danh thành công.${reward}` : `Đã xác minh bài chia sẻ của bạn.${reward}`;
};
