import { requestJson } from './client';

/** `submission`: chia sẻ đề/câu hỏi; `daily_checkin`: điểm danh; `link_share`: chia sẻ bài ở `link`. Máy chủ cũ không gửi thì là `submission`. */
export type MissionKind = 'submission' | 'daily_checkin' | 'link_share';

export interface Mission {
  id: string;
  title: string;
  description: string;
  rewardPoints: number;
  /** null = không giới hạn số lượt. */
  maxAttempts: number | null;
  /** null = không làm mới (đếm trên toàn bộ lịch sử). */
  resetHours: number | null;
  enabled: boolean;
  kind?: MissionKind;
  /** Bài Facebook cần chia sẻ (chỉ `link_share`). */
  link?: string;
  attemptsUsed: number;
  attemptsRemaining: number | null;
  windowStart: string | null;
  nextResetAt: string | null;
  approved: number;
  pending: number;
  pointsEarned: number;
}

export interface MissionClaim {
  missionId: string;
  rewardPoints: number;
  balance: number;
}

export const getMissions = (signal: AbortSignal) =>
  requestJson<{ missions: Mission[]; serverTime: string }>('GET', '/missions', undefined, { signal });

/** Nhận thưởng nhiệm vụ điểm danh, hoặc xác minh bài chia sẻ (`shareUrl`) của nhiệm vụ `link_share`. */
export const claimMission = (id: string, shareUrl?: string) =>
  requestJson<{ claim: MissionClaim }>('POST', `/missions/${encodeURIComponent(id)}/claim`, shareUrl ? { shareUrl } : undefined);
