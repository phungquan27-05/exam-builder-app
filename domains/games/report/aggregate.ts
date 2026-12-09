import type { GameItemJSON, ItemKind } from "../items/model";
import { formatAnswer, itemAnswerText, mdToPlain } from "./format";

/** Các trường cần của `GetReportResponse` (proto-es, camelCase), để test dựng tay được. */
export type ReportInput = {
  items: { itemId: string; answered: number; correct: number; choiceCountsJson: string }[];
  players: {
    playerId: string;
    name: string;
    teamId: string;
    score: number;
    answered: number;
    correct: number;
    answersJson: string;
    finishedAt: string;
  }[];
  scoresJson: string;
  summaryJson: string;
  snapshotJson: string;
};

export type Snapshot = {
  items: GameItemJSON[];
  extras?: unknown;
  config?: Record<string, unknown>;
  skin?: unknown;
  template?: string;
  teams?: { id: string; name: string; color?: string }[];
};

export type ChoiceBar = { key: string; label: string; count: number; correct: boolean };

export type ReportItem = {
  id: string;
  no: number;
  kind: ItemKind;
  prompt: string;
  text: string;
  answered: number;
  correct: number;
  rate: number | null;
  choices: ChoiceBar[];
  topWrong: ChoiceBar | null;
  answerText: string;
  source: GameItemJSON | null;
};

export type PlayerAnswer = { correct: boolean; score: number; response?: unknown };

export type ReportPlayer = {
  id: string;
  name: string;
  teamId: string;
  score: number;
  answered: number;
  correct: number;
  wrong: number;
  rate: number | null;
  finishedAt: string;
  answers: Record<string, PlayerAnswer>;
};

export type ReportTeam = { id: string; name: string; score: number; color?: string };

export type ReportModel = {
  items: ReportItem[];
  players: ReportPlayer[];
  teams: ReportTeam[];
  avgRate: number | null;
  hardest: ReportItem | null;
  started: number;
  finished: number;
  needHelp: ReportPlayer[];
  summary: Record<string, unknown>;
};

function parse<T>(json: string | undefined | null, fallback: T): T {
  if (!json) return fallback;
  try {
    const v = JSON.parse(json) as T;
    return v ?? fallback;
  } catch {
    return fallback;
  }
}

export function readSnapshot(json: string | undefined | null): Snapshot {
  const raw = parse<Partial<Snapshot>>(json, {});
  return { ...raw, items: Array.isArray(raw.items) ? raw.items : [] };
}

const TF_KEYS: Record<string, string> = { true: "Đúng", false: "Sai", A: "Đúng", B: "Sai", "Đ": "Đúng", S: "Sai" };

function choiceBars(kind: ItemKind, source: GameItemJSON | null, counts: Record<string, number>): ChoiceBar[] {
  if (kind === "mc") {
    const n = Math.max(source?.choices?.length ?? 0, ...Object.keys(counts).map((k) => (/^[A-F]$/.test(k) ? k.charCodeAt(0) - 64 : 0)));
    const answer = source?.answer;
    const right = new Set(Array.isArray(answer) ? answer.map(String) : answer !== undefined ? [String(answer)] : []);
    return Array.from({ length: n }, (_, i) => {
      const key = String.fromCharCode(65 + i);
      return { key, label: mdToPlain(source?.choices?.[i]) || key, count: counts[key] ?? 0, correct: right.has(key) };
    });
  }
  if (kind === "tf") {
    const merged: Record<string, number> = { "Đúng": 0, Sai: 0 };
    for (const [k, v] of Object.entries(counts)) {
      const label = TF_KEYS[k];
      if (label) merged[label] += v;
    }
    if (!merged["Đúng"] && !merged.Sai) return [];
    const right = source?.answer === true ? "Đúng" : source?.answer === false ? "Sai" : "";
    return ["Đúng", "Sai"].map((label) => ({ key: label === "Đúng" ? "Đ" : "S", label, count: merged[label], correct: label === right }));
  }
  return Object.entries(counts).map(([key, count]) => ({ key, label: key, count, correct: false }));
}

function playerAnswers(json: string): Record<string, PlayerAnswer> {
  const raw = parse<Record<string, { correct?: boolean; score?: number; response?: unknown }>>(json, {});
  const out: Record<string, PlayerAnswer> = {};
  for (const [id, a] of Object.entries(raw)) {
    if (!a || typeof a !== "object") continue;
    const score = Number(a.score);
    out[id] = { correct: a.correct === true, score: Number.isFinite(score) ? score : a.correct ? 1 : 0, response: a.response };
  }
  return out;
}

/** Em cần giúp: đã làm ít nhất một nửa số câu (hoặc đã nộp) mà đúng dưới 50%. */
export function needsHelp(p: Pick<ReportPlayer, "answered" | "rate" | "finishedAt">, totalItems: number): boolean {
  if (p.rate === null || p.answered === 0) return false;
  const enough = !!p.finishedAt || totalItems === 0 || p.answered * 2 >= totalItems;
  return enough && p.rate < 0.5;
}

/** Gộp số liệu theo câu, theo em, theo đội từ `GetReport`. Thiếu số theo câu thì tự đếm từ câu trả lời của từng em. */
export function buildReport(input: ReportInput): ReportModel {
  const snapshot = readSnapshot(input.snapshotJson);
  const stats = new Map(input.items.map((s) => [s.itemId, s]));
  const players: ReportPlayer[] = input.players.map((p) => {
    const answers = playerAnswers(p.answersJson);
    const answeredFromMap = Object.keys(answers).length;
    const correctFromMap = Object.values(answers).filter((a) => a.correct).length;
    const answered = p.answered || answeredFromMap;
    const correct = p.answered ? p.correct : correctFromMap;
    return {
      id: p.playerId,
      name: p.name.trim() || "Chưa đặt tên",
      teamId: p.teamId,
      score: p.score,
      answered,
      correct,
      wrong: Math.max(0, answered - correct),
      rate: answered ? correct / answered : null,
      finishedAt: p.finishedAt,
      answers,
    };
  });

  const ids = snapshot.items.length ? snapshot.items.map((i) => i.id) : input.items.map((s) => s.itemId);
  const items: ReportItem[] = ids.map((id, index) => {
    const source = snapshot.items.find((i) => i.id === id) ?? null;
    const kind = (source?.kind ?? "mc") as ItemKind;
    const stat = stats.get(id);
    let answered = stat?.answered ?? 0;
    let correct = stat?.correct ?? 0;
    if (!stat) {
      for (const p of players) {
        const a = p.answers[id];
        if (!a) continue;
        answered += 1;
        if (a.correct) correct += 1;
      }
    }
    const counts = parse<Record<string, number>>(stat?.choiceCountsJson, {});
    const choices = choiceBars(kind, source, counts);
    const wrong = choices.filter((c) => !c.correct && c.count > 0).sort((a, b) => b.count - a.count);
    return {
      id,
      no: index + 1,
      kind,
      prompt: source?.prompt ?? "",
      text: mdToPlain(source?.prompt) || `Câu ${index + 1}`,
      answered,
      correct,
      rate: answered ? correct / answered : null,
      choices,
      topWrong: wrong[0] ?? null,
      answerText: source ? itemAnswerText(source) : "",
      source,
    };
  });

  const scores = parse<Record<string, number>>(input.scoresJson, {});
  const teamInfo = new Map((snapshot.teams ?? []).map((t) => [t.id, t]));
  const teamIds = new Set([...Object.keys(scores), ...(snapshot.teams ?? []).map((t) => t.id)]);
  for (const p of players) teamIds.delete(p.id);
  const teams: ReportTeam[] = [...teamIds]
    .filter((id) => teamInfo.has(id) || !players.length)
    .map((id) => ({ id, name: teamInfo.get(id)?.name ?? id, score: Number(scores[id]) || 0, color: teamInfo.get(id)?.color }))
    .sort((a, b) => b.score - a.score);

  const answeredItems = items.filter((i) => i.rate !== null);
  const totalAnswered = answeredItems.reduce((s, i) => s + i.answered, 0);
  const avgRate = totalAnswered ? answeredItems.reduce((s, i) => s + i.correct, 0) / totalAnswered : null;
  const hardest = answeredItems.length ? [...answeredItems].sort((a, b) => (a.rate ?? 1) - (b.rate ?? 1) || a.no - b.no)[0] : null;

  players.sort((a, b) => b.score - a.score || (b.rate ?? -1) - (a.rate ?? -1) || a.name.localeCompare(b.name, "vi"));
  const needHelp = players.filter((p) => needsHelp(p, items.length)).sort((a, b) => (a.rate ?? 0) - (b.rate ?? 0) || b.answered - a.answered);

  return {
    items,
    players,
    teams,
    avgRate,
    hardest,
    started: players.filter((p) => p.answered > 0 || p.finishedAt).length,
    finished: players.filter((p) => !!p.finishedAt).length,
    needHelp,
    summary: parse<Record<string, unknown>>(input.summaryJson, {}),
  };
}

/** Câu nên ôn lại: tỉ lệ đúng dưới ngưỡng, khó nhất trước; không câu nào dưới ngưỡng thì lấy vài câu thấp nhất chưa trọn điểm. */
export function reviewTargets(model: Pick<ReportModel, "items">, opts: { threshold?: number; max?: number } = {}): ReportItem[] {
  const threshold = opts.threshold ?? 0.7;
  const max = opts.max ?? 10;
  const answered = model.items.filter((i) => i.rate !== null && i.source);
  const sorted = [...answered].sort((a, b) => (a.rate ?? 1) - (b.rate ?? 1) || a.no - b.no);
  const below = sorted.filter((i) => (i.rate ?? 1) < threshold);
  if (below.length) return below.slice(0, max);
  return sorted.filter((i) => (i.rate ?? 1) < 1).slice(0, Math.min(3, max));
}

/** Bảng Excel: mỗi em một hàng (điểm, đúng, từng câu), dưới là bảng theo câu. */
type Cell = string | number | boolean | null;

export function reportRows(model: ReportModel): Cell[][] {
  const head: Cell[] = ["STT", "Họ tên", "Điểm", "Số câu đúng", "Số câu đã làm", "Tỉ lệ đúng (%)", "Nộp lúc"];
  const teamNames = new Map(model.teams.map((t) => [t.id, t.name]));
  const withTeams = model.players.some((p) => p.teamId);
  if (withTeams) head.splice(2, 0, "Đội");
  for (const item of model.items) head.push(`Câu ${item.no}`);
  const rows: Cell[][] = [head];
  model.players.forEach((p, i) => {
    const row: Cell[] = [i + 1, p.name, round(p.score), p.correct, p.answered, p.rate === null ? null : Math.round(p.rate * 100), p.finishedAt ? excelTime(p.finishedAt) : ""];
    if (withTeams) row.splice(2, 0, teamNames.get(p.teamId) ?? p.teamId);
    for (const item of model.items) {
      const a = p.answers[item.id];
      if (!a) row.push("");
      else {
        const shown = formatAnswer(item.kind, a.response);
        row.push(`${a.correct ? "Đúng" : a.score > 0 ? `${Math.round(a.score * 100)}%` : "Sai"}${shown ? ` (${shown})` : ""}`);
      }
    }
    rows.push(row);
  });
  if (!model.players.length && model.teams.length) {
    rows.push([]);
    rows.push(["Đội", "Điểm"]);
    for (const t of model.teams) rows.push([t.name, round(t.score)]);
  }
  rows.push([]);
  rows.push(["Câu", "Dạng", "Nội dung", "Đáp án", "Số lượt trả lời", "Số lượt đúng", "Tỉ lệ đúng (%)", "Chọn sai nhiều nhất"]);
  for (const item of model.items) {
    rows.push([
      `Câu ${item.no}`,
      item.kind,
      item.text,
      item.answerText,
      item.answered,
      item.correct,
      item.rate === null ? null : Math.round(item.rate * 100),
      item.topWrong ? `${item.topWrong.key} (${item.topWrong.count})` : "",
    ]);
  }
  return rows;
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

function excelTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** Số liệu gửi AI tổng kết: chỉ theo câu, không có tên học sinh. */
export function reviewPayload(model: ReportModel): { reportJson: string; itemsJson: string } {
  const report = {
    players: model.players.length,
    finished: model.finished,
    avgRate: model.avgRate,
    needHelp: model.needHelp.length,
    items: model.items.map((i) => ({
      id: i.id,
      no: i.no,
      kind: i.kind,
      answered: i.answered,
      correct: i.correct,
      rate: i.rate,
      choices: i.choices.map((c) => ({ key: c.key, count: c.count, correct: c.correct })),
    })),
  };
  return { reportJson: JSON.stringify(report), itemsJson: JSON.stringify(model.items.flatMap((i) => (i.source ? [i.source] : []))) };
}
