import { requestJson } from './client';

export interface RefereeProgress {
  state: 'trial' | 'verifying' | 'done' | 'expired' | 'ineligible';
  inviter: string;
  inviterInitial: string;
  code: string;
  giftPoints: number;
  giftStatus: 'paid' | 'deferred' | 'none' | 'reversed';
  giftExpiresAt: string | null;
  /** Điểm sẵn có khi gắn mã ngay lúc tạo tài khoản, 0 nếu gắn về sau. */
  welcomePoints?: number;
  referrerPoints: number;
  turns: number;
  days: number;
  requiredTurns: number;
  requiredDays: number;
  qualifyBy: string;
  createdAt: string;
  paymentActivates: boolean;
}

export interface ReferralStatus {
  available: boolean;
  gift: number;
  welcome?: number;
  thanks: number;
  pointsPerTurn: number;
  code?: string;
  referee: RefereeProgress | null;
  canAttach: boolean;
}

export interface ReferralRules {
  gift: number;
  welcome?: number;
  giftQualify: number;
  thanks: number;
  purchasePercent: number;
  purchaseDays: number;
  validDays: number;
  activationTurns: number;
  activationDays: number;
  activationWindowDays: number;
  paymentActivates: boolean;
  holdHours: number;
  referrerMustActivate: boolean;
  capDaily: number;
  capMonthly: number;
  capLifetime: number;
  manualWindowDays: number;
  pointsPerTurn: number;
}

export type RefereeState = 'registered' | 'trial' | 'verifying' | 'waiting' | 'rewarded' | 'capped' | 'expired' | 'ineligible';

export interface RefereeRow {
  id: string;
  name: string;
  initial: string;
  state: RefereeState;
  waiting?: string;
  capped?: string;
  turns: number;
  days: number;
  requiredTurns: number;
  requiredDays: number;
  points: number;
  createdAt: string;
  qualifyBy: string;
  rewardedAt?: string;
}

export interface ReferralMilestone {
  count: number;
  points: number;
  badge: boolean;
  reached: boolean;
  awardedAt?: string;
}

export interface ReferralProfile {
  inviteName: string;
  defaultName: string;
  showName: boolean;
  showAvatar: boolean;
  avatarUrl?: string;
}

export interface ReferralMe {
  available: boolean;
  enabled: boolean;
  code: { code: string; link: string; kind: string; status: string } | null;
  rules: ReferralRules;
  profile: ReferralProfile;
  stats: { clicks: number; signups: number; activated: number; pointsEarned: number; pointsPending: number };
  referees: RefereeRow[];
  milestones: ReferralMilestone[];
  activated: number;
  ambassador: boolean;
  selfActivated: boolean;
  selfTurns: number;
  selfDays: number;
  invitedBy: RefereeProgress | null;
  canAttach: boolean;
  sharedExams: { id: string; title: string }[];
  sharedExamCount: number;
  clickWindowDays: number;
  seenAt: string | null;
}

export const getReferralStatus = (signal: AbortSignal) =>
  requestJson<{ status: ReferralStatus }>('GET', '/referrals/status', undefined, { signal });

export const getReferralMe = (signal: AbortSignal) =>
  requestJson<{ referral: ReferralMe }>('GET', '/referrals/me', undefined, { signal });
