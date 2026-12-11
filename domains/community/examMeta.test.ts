import assert from 'node:assert/strict';
import { test } from 'node:test';
import { examGrade, examSummary, examWebPath, slugify } from './examMeta.ts';

const exam = {
  id: 'A1B2C3D4-0000-4000-8000-0000000000AA',
  title: 'Đề kiểm tra giữa kì I – Toán 10',
  metadata: { subject: 'toan', grade: 10 },
  questionCount: 40,
  copyCount: 0,
  authorName: 'Cô Lan',
  createdAt: '2026-01-01T00:00:00Z',
  reviewedAt: null,
};
const options = { subjects: [{ value: 'toan', label: 'Toán' }], grades: [10], examTypes: [] };

test('slugify bỏ dấu tiếng Việt và ký tự lạ như web', () => {
  assert.equal(slugify('Đề kiểm tra giữa kì I – Toán 10'), 'de-kiem-tra-giua-ki-i-toan-10');
  assert.equal(slugify('  ??  '), '');
  assert.ok(slugify('a '.repeat(80)).length <= 80);
});

test('examWebPath ghép tên không dấu với mã đề viết thường', () => {
  assert.equal(examWebPath(exam), '/exams/de-kiem-tra-giua-ki-i-toan-10-a1b2c3d4-0000-4000-8000-0000000000aa');
  assert.equal(examWebPath({ id: 'ABC', title: '!!' }), '/exams/abc');
});

test('examGrade coi lớp 0, chữ hoặc thiếu là không theo lớp', () => {
  assert.equal(examGrade(exam), 10);
  assert.equal(examGrade({ metadata: { grade: '7' } }), 7);
  assert.equal(examGrade({ metadata: { grade: 0 } }), 0);
  assert.equal(examGrade({ metadata: {} }), 0);
});

test('examSummary bỏ phần thiếu', () => {
  assert.equal(examSummary(exam, options), 'Toán · Lớp 10 · 40 câu');
  assert.equal(examSummary({ ...exam, metadata: {}, questionCount: 0 }, options), '');
});
