import type { Checkin } from "./types";

export const MIN_DAYS = 7;
export const MIN_RHO = 0.4;

/** Average ranks (ties share the mean rank). */
export function ranks(xs: readonly number[]): number[] {
  const idx = xs.map((v, i) => [v, i] as const).sort((a, b) => a[0] - b[0]);
  const r = new Array<number>(xs.length);
  for (let i = 0; i < idx.length; ) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1]![0] === idx[i]![0]) j++;
    const avg = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) r[idx[k]![1]] = avg;
    i = j + 1;
  }
  return r;
}

/** Spearman rank correlation (Pearson on ranks). Returns null if undefined (n<2 or no variance). */
export function spearman(x: readonly number[], y: readonly number[]): number | null {
  if (x.length !== y.length || x.length < 2) return null;
  const rx = ranks(x);
  const ry = ranks(y);
  const n = x.length;
  const mx = rx.reduce((s, v) => s + v, 0) / n;
  const my = ry.reduce((s, v) => s + v, 0) / n;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    const a = rx[i]! - mx;
    const b = ry[i]! - my;
    num += a * b;
    dx += a * a;
    dy += b * b;
  }
  if (dx === 0 || dy === 0) return null;
  return num / Math.sqrt(dx * dy);
}

type Metric = { id: string; label: string; get: (c: Checkin) => number | undefined; group: string; verb?: string };
const tag = (t: string) => (c: Checkin) => ((c.tags ?? []).includes(t) ? 1 : 0);

export const FACTORS: Metric[] = [
  { id: "sleep", label: "Сон 7+ часов", get: (c) => (c.sleepHours == null ? undefined : c.sleepHours >= 7 ? 1 : 0), group: "Сон" },
  { id: "bedtime", label: "Раннее засыпание", get: (c) => (c.bedtime == null ? undefined : 3 - c.bedtime), group: "Сон", verb: "связано" },
  { id: "coffee", label: "Кофе после 18:00", get: tag("#кофе после 18"), group: "Кофеин" },
  { id: "cups", label: "Больше чашек кофе", get: (c) => c.coffee, group: "Кофеин", verb: "связано" },
  { id: "walk", label: "Дни с прогулкой", get: (c) => (c.moved == null ? ((c.tags ?? []).includes("#прогулка") ? 1 : undefined) : c.moved || (c.tags ?? []).includes("#прогулка") ? 1 : 0), group: "Настроение", verb: "связаны" },
  { id: "sport", label: "Спорт", get: tag("#спорт"), group: "Настроение" },
  { id: "rest", label: "Больше отдыха", get: (c) => c.rest, group: "Отдых", verb: "связано" },
  { id: "study", label: "Высокая учебная нагрузка", get: (c) => c.studyLoad, group: "Учёба", verb: "связана" },
];
export const OUTCOMES: Metric[] = [
  { id: "energy", label: "энергия и фокус", get: (c) => c.energy, group: "" },
  { id: "tension", label: "напряжение", get: (c) => c.tension, group: "" },
];

export type Discovery = { id: string; factor: string; outcome: string; group: string; rho: number; days: number; text: string; positive: boolean };

function phrase(f: Metric, o: Metric, rho: number) {
  const up = rho > 0;
  const v = f.verb ?? "связан";
  if (o.id === "energy") return `${f.label} ${v} с ${up ? "большей" : "меньшей"} энергией и фокусом`;
  return `${f.label} ${v} с ${up ? "более напряжённым" : "более спокойным"} днём`;
}

/** Discoveries: |rho| ≥ MIN_RHO over ≥ MIN_DAYS days where both values were marked. Always "связано", never "вызывает". */
export function findDiscoveries(checkins: readonly Checkin[], minDays = MIN_DAYS): Discovery[] {
  const out: Discovery[] = [];
  for (const f of FACTORS)
    for (const o of OUTCOMES) {
      const pairs = checkins.map((c) => [f.get(c), o.get(c)] as const).filter((p): p is readonly [number, number] => p[0] != null && p[1] != null);
      if (pairs.length < minDays) continue;
      const rho = spearman(pairs.map((p) => p[0]), pairs.map((p) => p[1]));
      if (rho == null || Math.abs(rho) < MIN_RHO) continue;
      out.push({
        id: `${f.id}-${o.id}`,
        factor: f.id,
        outcome: o.id,
        group: f.group,
        rho: Math.round(rho * 100) / 100,
        days: pairs.length,
        text: phrase(f, o, rho),
        positive: (o.id === "energy") === rho > 0,
      });
    }
  return out.sort((a, b) => Math.abs(b.rho) - Math.abs(a.rho));
}

/** How many more paired days are needed for a factor to be checked. */
export function daysUntilCheck(checkins: readonly Checkin[], factorId: string, minDays = MIN_DAYS): number {
  const f = FACTORS.find((x) => x.id === factorId);
  if (!f) return minDays;
  const n = checkins.filter((c) => f.get(c) != null && c.energy != null).length;
  return Math.max(0, minDays - n);
}
