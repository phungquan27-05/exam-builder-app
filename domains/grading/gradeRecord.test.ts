import assert from 'node:assert/strict';
import test from 'node:test';
import type { ExamData, GradingSheetRecord } from '@/lib/api/gradingTypes';
import { gradeRecord } from './gradeRecord';
import { fieldId } from './omr/layout';

const exam: ExamData = { questionCount: 4, codes: [{ code: '101', answers: 'ABCD' }], sources: [] };
const record: GradingSheetRecord = {
  id: 'id', studentId: '', code: '', score: null, needsReview: false,
  data: { name: 'Phiếu', at: 1, fills: {}, overrides: {} },
};

function overrides() {
  return {
    ...Object.fromEntries([... '012345'].map((digit, index) => [fieldId.studentId(index), digit])),
    [fieldId.choice(1)]: 'A',
    [fieldId.choice(2)]: 'B',
    [fieldId.choice(3)]: 'B',
    [fieldId.choice(4)]: 'D',
  };
}

test('giữ thang 10 của kỳ thi cũ và soát phiếu gọn', () => {
  const result = gradeRecord(exam, { ...record, data: { ...record.data, layout: 'compact', overrides: overrides(), codeOverride: '101' } });
  assert.equal(result.record.score, 7.5);
  assert.equal(result.record.studentId, '012345');
  assert.equal(result.record.needsReview, false);
});

test('đổi đáp án thủ công và dùng thang điểm đã lưu', () => {
  const result = gradeRecord({ ...exam, totalScore: 20 }, {
    ...record,
    data: { ...record.data, overrides: { ...overrides(), [fieldId.choice(3)]: 'C' }, codeOverride: '101' },
  });
  assert.equal(result.record.score, 20);
});

test('mã đề chưa khớp cần soát và chưa tính điểm', () => {
  const result = gradeRecord(exam, { ...record, data: { ...record.data, overrides: overrides(), codeOverride: '102' } });
  assert.equal(result.record.score, null);
  assert.equal(result.record.needsReview, true);
});
