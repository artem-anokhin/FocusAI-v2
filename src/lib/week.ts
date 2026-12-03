import { dayKey, lastDays, WEEKDAYS } from "./dates";
import type { Checkin, FocusSession } from "./types";

const BED_MIN = [22 * 60 + 30, 23 * 60 + 30, 25 * 60, 27 * 60];
const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.round(m % 60)).padStart(2, "0")}`;
export const hoursText = (h: number) => `${Math.floor(h)} ч${h % 1 ? ` ${Math.round((h % 1) * 60)} м` : ""}`;

/** Weekly summary. The "type" is a playful label, not a diagnosis. */
export function weekSummary(checkins: Checkin[], focus: FocusSession[], end = new Date()) {
  const keys = lastDays(7, end).map((d) => dayKey(d));
  const week = checkins.filter((c) => keys.includes(c.date));
  const sleeps = week.map((c) => c.sleepHours).filter((x): x is number => x != null);
  const beds = week.map((c) => c.bedtime).filter((x): x is 0 | 1 | 2 | 3 => x != null);
  const bedAvg = beds.length ? beds.reduce((s: number, b) => s + BED_MIN[b]!, 0) / beds.length : null;
  const f = focus.filter((s) => keys.includes(dayKey(new Date(s.at))));
  const best = [...week].sort((a, b) => (b.energy ?? -2) - (a.energy ?? -2) || (a.tension ?? 2) - (b.tension ?? 2))[0];
  const moved = week.filter((c) => c.moved).length;
  let type = { name: "Ровный ритм", text: "Неделя без резких перепадов — хорошая база для открытий." };
  if (bedAvg != null && bedAvg >= 24 * 60 + 30) {
    const goodEarly = week.filter((c) => c.bedtime != null && c.bedtime <= 1 && (c.energy ?? 0) > 0).length;
    type = { name: "Ночная сова", text: `Ложился в среднем в ${hhmm(bedAvg)}${goodEarly ? ", а лучшие дни были, когда ложился до полуночи" : ""}.` };
  } else if (moved >= 4) type = { name: "Неутомимый шагомер", text: `Двигался ${moved} дней из 7 — и это заметно по энергии.` };
  else if (week.filter((c) => c.tension === 1).length >= 3) type = { name: "Неделя на взводе", text: "Напряжение часто было выше обычного. Дыхание 4–6 может помочь выдохнуть." };
  return {
    keys,
    count: week.length,
    sleepAvg: sleeps.length ? sleeps.reduce((s, x) => s + x, 0) / sleeps.length : null,
    focusCount: f.length,
    focusMinutes: f.reduce((s, x) => s + x.minutes, 0),
    bestDay: best?.energy != null ? WEEKDAYS[new Date(best.date + "T12:00").getDay()] : null,
    type,
  };
}
