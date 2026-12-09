import assert from 'node:assert/strict';
import test from 'node:test';
import { getQrDestination } from './qr';

const site = 'https://soandethi.com';
const student = 'https://hocsinh.soandethi.com';
const id = 'e397987e-210c-4c57-87f0-92761d20cd68';

test('chọn đúng luồng học sinh và chuẩn hoá mã', () => {
  assert.deepEqual(getQrDestination(`${student}/p/aBc123`, site, student), {
    kind: 'web', label: 'Vào phòng thi', url: `${student}/p/ABC123`,
  });
  assert.deepEqual(getQrDestination(`${site}/hoc-sinh/choi/123xyz`, site, student), {
    kind: 'web', label: 'Vào trò chơi', url: `${student}/choi/123XYZ`,
  });
  assert.equal(getQrDestination(`${site}/dieu-khien/654321`, site, student)?.label, 'Mở bàn điều khiển');
  assert.equal(getQrDestination(`${site}/submit/abcdefghijklmnopqrstuvwxyz`, site, student)?.label, 'Nộp phiếu trả lời');
});

test('link quản lý mở đúng màn native', () => {
  assert.equal(getQrDestination(`${site}/phong-thi/${id}`, site, student)?.kind, 'room');
  assert.equal(getQrDestination(`${site}/grading/${id}`, site, student)?.kind, 'exam');
  assert.equal(getQrDestination(`${site}/tro-choi/bao-cao/${id}`, site, student)?.kind, 'report');
});

test('không mở URL ngoài danh sách đích hoặc mã sai định dạng', () => {
  for (const url of [
    'https://hocsinh.soandethi.com.example.com/p/ABC123',
    'https://soandethi.com@other.test/dieu-khien/654321',
    'https://other.test@soandethi.com/dieu-khien/654321',
    'javascript:alert(1)',
    `${student}/p/abc`,
    `${site}/account`,
  ]) assert.equal(getQrDestination(url, site, student), null);
});

test('môi trường local giữ tiền tố cổng học sinh', () => {
  const local = 'http://localhost:3000';
  assert.deepEqual(getQrDestination(`${local}/hoc-sinh/p/rm0001`, local, `${local}/hoc-sinh`), {
    kind: 'web', label: 'Vào phòng thi', url: `${local}/hoc-sinh/p/RM0001`,
  });
});
