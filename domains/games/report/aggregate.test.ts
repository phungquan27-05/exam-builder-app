import assert from "node:assert/strict";
import test from "node:test";
import { buildReport, needsHelp, reportRows, reviewPayload, reviewTargets, type ReportInput } from "./aggregate";
import { formatAnswer, mdToPlain } from "./format";

const snapshot = {
  items: [
    { id: "q1", kind: "mc", prompt: "Câu **một** $x^2$", choices: ["1", "2", "3", "4"], answer: "B" },
    { id: "q2", kind: "tf", prompt: "Hai", answer: false },
    { id: "q3", kind: "short", prompt: "Ba ![](https://x/y.png)", answer: "27", accept: ["27 cm"] },
  ],
  teams: [],
};

function input(over: Partial<ReportInput> = {}): ReportInput {
  return {
    items: [
      { itemId: "q1", answered: 4, correct: 1, choiceCountsJson: JSON.stringify({ A: 2, B: 1, C: 1 }) },
      { itemId: "q2", answered: 4, correct: 3, choiceCountsJson: JSON.stringify({ true: 1, false: 3 }) },
    ],
    players: [
      { playerId: "p1", name: "An", teamId: "", score: 3, answered: 3, correct: 3, answersJson: JSON.stringify({ q1: { correct: true, score: 1, response: "B" }, q2: { correct: true, score: 1, response: false }, q3: { correct: true, score: 1, response: "27" } }), finishedAt: "2026-12-04T10:00:00Z" },
      { playerId: "p2", name: "Bình", teamId: "", score: 0, answered: 3, correct: 0, answersJson: JSON.stringify({ q1: { correct: false, score: 0, response: "A" }, q2: { correct: false, score: 0, response: true }, q3: { correct: false, score: 0, response: "20" } }), finishedAt: "2026-12-04T10:05:00Z" },
      { playerId: "p3", name: "Chi", teamId: "", score: 1, answered: 2, correct: 1, answersJson: JSON.stringify({ q1: { correct: false, score: 0, response: "C" }, q2: { correct: true, score: 1, response: false } }), finishedAt: "" },
      { playerId: "p4", name: " ", teamId: "", score: 0, answered: 0, correct: 0, answersJson: "", finishedAt: "" },
    ],
    scoresJson: "{}",
    summaryJson: "",
    snapshotJson: JSON.stringify(snapshot),
    ...over,
  };
}

test("gộp theo câu: tỉ lệ đúng, câu khó nhất, phân bố lựa chọn, tự đếm câu thiếu số liệu", () => {
  const m = buildReport(input());
  assert.equal(m.items.length, 3);
  const [q1, q2, q3] = m.items;
  assert.equal(q1.rate, 0.25);
  assert.equal(q1.text, "Câu một $x^2$");
  assert.deepEqual(q1.choices.map((c) => [c.key, c.count, c.correct]), [["A", 2, false], ["B", 1, true], ["C", 1, false], ["D", 0, false]]);
  assert.equal(q1.topWrong?.key, "A");
  assert.deepEqual(q2.choices.map((c) => [c.label, c.count, c.correct]), [["Đúng", 1, false], ["Sai", 3, true]]);
  assert.equal(q3.answered, 2, "câu không có ItemStat thì đếm từ câu trả lời của từng em");
  assert.equal(q3.correct, 1);
  assert.equal(q3.text, "Ba [hình]");
  assert.equal(q3.answerText, "27");
  assert.equal(m.hardest?.id, "q1");
  assert.equal(m.avgRate, (1 + 3 + 1) / (4 + 4 + 2));
  assert.equal(m.finished, 2);
  assert.equal(m.started, 3);
  assert.deepEqual(m.players.map((p) => p.name), ["An", "Chi", "Bình", "Chưa đặt tên"]);
  assert.deepEqual(m.needHelp.map((p) => p.name), ["Bình"]);
});

test("em cần giúp: làm ít nhất nửa số câu hoặc đã nộp mà đúng dưới 50%", () => {
  assert.equal(needsHelp({ answered: 1, rate: 0, finishedAt: "" }, 10), false);
  assert.equal(needsHelp({ answered: 5, rate: 0.4, finishedAt: "" }, 10), true);
  assert.equal(needsHelp({ answered: 2, rate: 0, finishedAt: "x" }, 10), true);
  assert.equal(needsHelp({ answered: 6, rate: 0.5, finishedAt: "" }, 10), false);
});

test("câu cần ôn: dưới ngưỡng trước, khó nhất lên đầu; không có thì lấy câu chưa trọn", () => {
  const m = buildReport(input());
  assert.deepEqual(reviewTargets(m).map((i) => i.id), ["q1", "q3"]);
  assert.deepEqual(reviewTargets(m, { threshold: 0.3 }).map((i) => i.id), ["q1"]);
  assert.deepEqual(reviewTargets(m, { threshold: 0.1 }).map((i) => i.id), ["q1", "q3", "q2"]);
});

test("ván theo đội: điểm đội lấy từ scores_json và tên trong bản chụp", () => {
  const m = buildReport(input({
    players: [],
    items: [],
    scoresJson: JSON.stringify({ t1: 50, t2: 70 }),
    snapshotJson: JSON.stringify({ ...snapshot, teams: [{ id: "t1", name: "Tổ 1" }, { id: "t2", name: "Tổ 2" }] }),
  }));
  assert.deepEqual(m.teams.map((t) => [t.name, t.score]), [["Tổ 2", 70], ["Tổ 1", 50]]);
  const rows = reportRows(m);
  assert.ok(rows.some((r) => r[0] === "Tổ 2" && r[1] === 70));
});

test("bảng Excel: mỗi em một hàng, cột từng câu, bảng theo câu bên dưới", () => {
  const rows = reportRows(buildReport(input()));
  assert.deepEqual(rows[0].slice(0, 7), ["STT", "Họ tên", "Điểm", "Số câu đúng", "Số câu đã làm", "Tỉ lệ đúng (%)", "Nộp lúc"]);
  assert.deepEqual(rows[0].slice(7), ["Câu 1", "Câu 2", "Câu 3"]);
  assert.deepEqual(rows[1].slice(0, 6), [1, "An", 3, 3, 3, 100]);
  assert.equal(rows[1][7], "Đúng (B)");
  assert.equal(rows[3][8], "Sai (Đúng)");
  const header = rows.findIndex((r) => r[0] === "Câu" && r[1] === "Dạng");
  assert.ok(header > 0);
  assert.deepEqual(rows[header + 1].slice(0, 2), ["Câu 1", "mc"]);
  assert.equal(rows[header + 1][7], "A (2)");
});

test("số liệu gửi AI không có tên học sinh", () => {
  const { reportJson, itemsJson } = reviewPayload(buildReport(input()));
  assert.ok(!reportJson.includes("An") && !reportJson.includes("Bình"));
  assert.equal(JSON.parse(itemsJson).length, 3);
});

test("định dạng câu trả lời theo dạng câu", () => {
  assert.equal(formatAnswer("mc", ["A", "C"]), "A, C");
  assert.equal(formatAnswer("tf", false), "Sai");
  assert.equal(formatAnswer("tf4", { b: false, a: true }), "a) Đ, b) S");
  assert.equal(formatAnswer("tf4", { id: "c", value: true }), "c) Đ");
  assert.equal(formatAnswer("short", { accept: ["27", "27 cm"] }), "27");
  assert.equal(formatAnswer("words", { id: "w1", value: "nhiem sac the" }), "nhiem sac the");
  assert.equal(formatAnswer("pairs", [["a", "b"], ["c", "d"]]), "2 cặp");
  assert.equal(mdToPlain("```geometry\nA B\n```\nCho **tam giác** [[x]]"), "[hình] Cho tam giác ....");
});
