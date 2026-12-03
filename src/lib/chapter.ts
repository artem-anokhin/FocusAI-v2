import type { Checkin } from "./types";

const avg = (xs: (number | undefined)[]) => {
  const v = xs.filter((x): x is number => typeof x === "number");
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : undefined;
};
const share = (xs: Checkin[], f: (c: Checkin) => boolean | undefined) => {
  const v = xs.filter((c) => f(c) !== undefined);
  return v.length ? v.filter((c) => f(c)).length / v.length : undefined;
};

/** Chapter summary: the first 7 marked days against the last 7. Only real data; missing → undefined. */
export function chapterSummary(checkins: Checkin[]) {
  const sorted = [...checkins].sort((a, b) => a.date.localeCompare(b.date));
  const first = sorted.slice(0, 7);
  const last = sorted.length >= 14 ? sorted.slice(-7) : [];
  const better = (c: Checkin) => (c.energy == null ? undefined : c.energy === 1);
  const calm = (c: Checkin) => (c.tension == null ? undefined : c.tension === -1);
  return {
    days: sorted.length,
    sleep: { start: avg(first.map((c) => c.sleepHours)), now: avg(last.map((c) => c.sleepHours)) },
    energy: { start: share(first, better), now: share(last, better) },
    calm: { start: share(first, calm), now: share(last, calm) },
  };
}
