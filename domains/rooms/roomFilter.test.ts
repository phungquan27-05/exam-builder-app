import assert from "node:assert/strict";
import { test } from "node:test";
import { guessGrade, inScope, matchesQuery, scopeLabel, scopeOptions, sortClasses, validScope } from "./roomFilter.ts";

test("guessGrade lấy số đầu tiên từ 1 đến 12 trong tên lớp", () => {
  const cases: [string, number][] = [
    ["T9CB", 9],
    ["T9NC01", 9],
    ["V9CB", 9],
    ["T10CB", 10],
    ["T5CLC01", 5],
    ["Test", 0],
    ["12A3", 12],
    ["Lớp 10A1", 10],
    ["K11", 11],
    ["2025-2026 lớp 9", 9],
    ["Toán 9 nhóm 2", 9],
    ["13A", 0],
    ["", 0],
    ["Ôn thi 07", 7],
  ];
  for (const [name, want] of cases) assert.equal(guessGrade(name), want, name);
});

const classes = [
  { id: "a", name: "T9NC01", grade: 9 },
  { id: "b", name: "T9CB", grade: 9 },
  { id: "c", name: "T10CB", grade: 10 },
  { id: "d", name: "Test", grade: 0 },
];
const rooms = [
  { id: "1", classIds: ["a"], title: "Kiểm tra giữa kì", code: "ABC123" },
  { id: "2", classIds: ["b"], title: "Đề ôn số 2", code: "XYZ999" },
  { id: "3", classIds: ["a", "b"], title: "Đề chung khối 9", code: "K9K9K9" },
  { id: "4", classIds: ["c"], title: "Hàm số bậc hai", code: "QWE111" },
  { id: "5", classIds: [], title: "Phòng mở", code: "OPEN00" },
  { id: "6", classIds: ["d"], title: "Thử", code: "TST000" },
];

test("scopeOptions gom theo khối, khối chưa rõ để cuối, đếm phòng không trùng", () => {
  const o = scopeOptions(classes, rooms);
  assert.equal(o.all, 6);
  assert.equal(o.none, 1);
  assert.deepEqual(
    o.groups.map((g) => [g.grade, g.rooms]),
    [
      [9, 3],
      [10, 1],
      [0, 1],
    ],
  );
  assert.deepEqual(o.groups[0].classes, [
    { id: "b", name: "T9CB", rooms: 2 },
    { id: "a", name: "T9NC01", rooms: 2 },
  ]);
});

test("inScope lọc theo lớp, khối, không gắn lớp", () => {
  const ids = (scope: Parameters<typeof inScope>[1]) => rooms.filter((r) => inScope(r, scope, classes)).map((r) => r.id);
  assert.deepEqual(ids("all"), ["1", "2", "3", "4", "5", "6"]);
  assert.deepEqual(ids("k:9"), ["1", "2", "3"]);
  assert.deepEqual(ids("k:0"), ["6"]);
  assert.deepEqual(ids("c:b"), ["2", "3"]);
  assert.deepEqual(ids("none"), ["5"]);
});

test("validScope bỏ phạm vi đã lưu không còn hợp lệ", () => {
  assert.equal(validScope("c:a", classes), "c:a");
  assert.equal(validScope("c:zz", classes), "all");
  assert.equal(validScope("k:9", classes), "k:9");
  assert.equal(validScope("k:7", classes), "all");
  assert.equal(validScope("none", classes), "none");
  assert.equal(validScope(null, classes), "all");
  assert.equal(validScope("rác", classes), "all");
});

test("matchesQuery không phân biệt dấu, khớp cả mã phòng", () => {
  assert.ok(matchesQuery(rooms[0], "kiem tra"));
  assert.ok(matchesQuery(rooms[1], "đề ôn"));
  assert.ok(matchesQuery(rooms[3], "qwe"));
  assert.ok(matchesQuery(rooms[3], "  "));
  assert.ok(!matchesQuery(rooms[3], "giữa kì"));
});

test("scopeLabel", () => {
  assert.equal(scopeLabel("k:9", classes), "Khối 9");
  assert.equal(scopeLabel("c:c", classes), "T10CB");
  assert.equal(scopeLabel("k:0", classes), "Chưa rõ khối");
});

test("sortClasses theo khối rồi theo tên, chưa rõ khối để cuối", () => {
  assert.deepEqual(
    sortClasses(classes).map((c) => c.name),
    ["T9CB", "T9NC01", "T10CB", "Test"],
  );
});
