import { spearman } from "./discoveries";
import type { Checkin, TestKind, TestResult } from "./types";

export const TESTS: { kind: TestKind; title: string; sub: string; unit: string; better: "lower" | "higher"; card: string }[] = [
  { kind: "reaction", title: "Реакция", sub: "5 нажатий · 30 секунд", unit: "мс", better: "lower", card: "focus-test" },
  { kind: "stroop", title: "Цвет и слово", sub: "Внимание · 1 минута", unit: "%", better: "higher", card: "stroop" },
  { kind: "sequence", title: "Запомни порядок", sub: "Рабочая память · 1 минута", unit: "", better: "higher", card: "memory-span" },
];

export const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : Math.round((s[m - 1]! + s[m]!) / 2);
};

export const COLORS = [
  { name: "красный", hex: "#D93636" },
  { name: "синий", hex: "#2F6FE0" },
  { name: "зелёный", hex: "#2E9E5B" },
  { name: "жёлтый", hex: "#C99400" },
] as const;

/** Stroop trial: word and ink differ in ~2/3 of trials. */
export function stroopTrial(rand = Math.random) {
  const word = Math.floor(rand() * 4);
  const congruent = rand() < 1 / 3;
  const ink = congruent ? word : (word + 1 + Math.floor(rand() * 3)) % 4;
  return { word, ink };
}

export const randomSequence = (len: number, rand = Math.random) => Array.from({ length: len }, () => Math.floor(rand() * 9));

/** Personal trend: last vs average of previous results (own baseline, not a norm). */
export function trend(results: TestResult[], better: "lower" | "higher") {
  if (results.length < 2) return null;
  const last = results[results.length - 1]!.score;
  const prev = results.slice(0, -1).map((r) => r.score);
  const avg = prev.reduce((s, v) => s + v, 0) / prev.length;
  const delta = last - avg;
  const good = better === "lower" ? delta < 0 : delta > 0;
  return { last, avg: Math.round(avg), good, delta: Math.round(delta) };
}

/** Link between reaction time and sleep 7+ on the same day (≥7 days). */
export function reactionSleepLink(results: TestResult[], checkins: Checkin[]) {
  const by = new Map(checkins.map((c) => [c.date, c]));
  const pairs = results
    .filter((r) => r.kind === "reaction")
    .map((r) => {
      const d = new Date(r.at);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const s = by.get(k)?.sleepHours;
      return s == null ? null : ([s >= 7 ? 1 : 0, r.score] as const);
    })
    .filter((p): p is readonly [0 | 1, number] => p != null);
  if (pairs.length < 7) return null;
  const rho = spearman(pairs.map((p) => p[0]), pairs.map((p) => p[1]));
  return rho != null && Math.abs(rho) >= 0.4 ? { faster: rho < 0, days: pairs.length } : null;
}
