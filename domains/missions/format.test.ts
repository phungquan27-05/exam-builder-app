import assert from 'node:assert/strict';
import test from 'node:test';
import type { Mission } from '@/lib/api/missions';
import { missionAttemptsText, missionRewardText, missionStatus, resetPeriodText } from './format';

const base: Mission = {
  id: 'daily_checkin', title: 'Điểm danh', description: '', rewardPoints: 1000, maxAttempts: 1, resetHours: 24, enabled: true,
  kind: 'daily_checkin', attemptsUsed: 0, attemptsRemaining: 1, windowStart: null, nextResetAt: null, approved: 0, pending: 0, pointsEarned: 0,
};

test('resetPeriodText đổi giờ sang ngày, tuần', () => {
  assert.equal(resetPeriodText(24), 'mỗi ngày');
  assert.equal(resetPeriodText(336), 'mỗi 2 tuần');
  assert.equal(resetPeriodText(12), 'mỗi 12 giờ');
});

test('missionStatus theo loại nhiệm vụ', () => {
  assert.equal(missionStatus(base).label, 'Có thể nhận');
  assert.equal(missionStatus({ ...base, attemptsUsed: 1, attemptsRemaining: 0 }).label, 'Đã nhận');
  assert.equal(missionStatus({ ...base, enabled: false }).label, 'Tạm dừng');
  const submission: Mission = { ...base, id: 'share_exam', kind: 'submission', maxAttempts: 3, attemptsRemaining: 3 };
  assert.equal(missionStatus(submission).label, 'Đang làm');
  assert.equal(missionStatus({ ...submission, pending: 1 }).label, 'Chờ duyệt');
  assert.equal(missionStatus({ ...submission, attemptsRemaining: 0 }).label, 'Hết lượt');
  assert.equal(missionStatus({ ...submission, kind: undefined, attemptsRemaining: 0, approved: 2 }).label, 'Đã nhận');
});

test('missionRewardText và missionAttemptsText', () => {
  assert.equal(missionRewardText({ ...base, rewardPoints: 0 }), 'Chưa có điểm thưởng');
  assert.match(missionRewardText(base), /^\+1.000 điểm$/);
  assert.equal(missionAttemptsText({ ...base, maxAttempts: null, attemptsUsed: 2 }), 'Đã làm 2 lượt');
  assert.equal(missionAttemptsText(base), 'Đã dùng 0/1 lượt mỗi ngày');
});
