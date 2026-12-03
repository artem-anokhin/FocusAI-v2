import { FACTORS, OUTCOMES, type Discovery } from "./discoveries";
import type { Checkin } from "./types";

export const FACTOR_CARD: Record<string, string> = { sleep: "sleep-hours", bedtime: "sleep-hours", coffee: "caffeine-timing", cups: "caffeine-dose", walk: "exercise", sport: "exercise", rest: "micro-breaks", study: "stress" };
export const FACTOR_SHORT: Record<string, [string, string]> = {
  sleep: ["сон 7+ ч", "меньше"],
  bedtime: ["лёг раньше", "позже"],
  coffee: ["кофе после 18", "без него"],
  cups: ["больше кофе", "меньше"],
  walk: ["с прогулкой", "без"],
  sport: ["со спортом", "без"],
  rest: ["больше отдыха", "меньше"],
  study: ["нагрузка выше", "ниже"],
};

/** Outcome on a 1–5 scale (Minutka deltas −1/0/1 → 1/3/5), split by factor high vs low. */
export function splitByFactor(d: Pick<Discovery, "factor" | "outcome">, checkins: Checkin[]) {
  const f = FACTORS.find((x) => x.id === d.factor)!;
  const o = OUTCOMES.find((x) => x.id === d.outcome)!;
  const pairs = checkins.map((c) => [f.get(c), o.get(c)] as const).filter((p): p is readonly [number, number] => p[0] != null && p[1] != null);
  const xs = pairs.map((p) => p[0]).sort((a, b) => a - b);
  const median = xs[Math.floor(xs.length / 2)] ?? 0;
  const binary = xs.every((x) => x === 0 || x === 1);
  const isHigh = (x: number) => (binary ? x === 1 : x > median || (x === median && x === xs[xs.length - 1]));
  const hi = pairs.filter((p) => isHigh(p[0])).map((p) => p[1] * 2 + 3);
  const lo = pairs.filter((p) => !isHigh(p[0])).map((p) => p[1] * 2 + 3);
  const mean = (a: number[]) => (a.length ? Math.round((a.reduce((s, v) => s + v, 0) / a.length) * 10) / 10 : 0);
  return { hi: { mean: mean(hi), n: hi.length }, lo: { mean: mean(lo), n: lo.length }, outcomeLabel: o.label };
}

export const fmt = (n: number) => n.toLocaleString("ru-RU", { maximumFractionDigits: 1 });
