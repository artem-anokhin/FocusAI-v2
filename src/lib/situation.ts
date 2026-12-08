import { findDiscoveries } from "./discoveries";
import type { Checkin, FocusSession, Goal, Habit, Note } from "./types";

const REL = { "-1": "ниже обычного", "0": "как обычно", "1": "выше обычного" } as const;
const BEDTIME = ["до 23", "23–00", "00–02", "после 2"] as const;

/** One check-in in plain words; empty fields are left out. */
function facts(c: Checkin) {
  const out: Record<string, string | number | boolean | string[]> = {};
  if (c.sleepHours != null) out["сон, часов"] = c.sleepHours;
  if (c.bedtime != null) out["лёг"] = BEDTIME[c.bedtime];
  if (c.energy != null) out["энергия"] = REL[c.energy];
  if (c.tension != null) out["напряжение"] = REL[c.tension];
  if (c.meals != null) out["приёмов пищи"] = c.meals;
  if (c.coffee != null) out["кофе, чашек"] = c.coffee;
  if (c.water != null) out["вода"] = c.water;
  if (c.moved != null) out["двигался"] = c.moved;
  if (c.studyLoad != null) out["учебная нагрузка"] = REL[c.studyLoad];
  if (c.rest != null) out["отдых"] = REL[c.rest];
  if (c.states?.length) out["состояние"] = c.states;
  return out;
}

/** Facts about the person's days that the reply model reasons from: time, today's marks, the last few days.
 *  Check-in values and labels only; no names. The note text itself is sent separately. */
export function daySituation(now: Date, checkin: Checkin | undefined, focus: FocusSession[], notes: Note[], previous: Checkin[] = []) {
  const h = now.getHours();
  const partOfDay = h < 6 ? "ночь" : h < 12 ? "утро" : h < 17 ? "день" : h < 22 ? "вечер" : "поздний вечер";
  const today = checkin ? facts(checkin) : {};
  const finished = focus.filter((f) => f.done);
  return {
    time: `${String(h).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
    partOfDay,
    checkinToday: Object.keys(today).length ? today : "ещё не заполнен",
    focusToday: { started: focus.length, finished: finished.length, minutesFinished: finished.reduce((s, f) => s + f.minutes, 0) },
    notesToday: notes.length,
    previousDays: previous.slice(-3).map((c) => ({ date: c.date, ...facts(c) })),
  };
}

/** What the app already knows about this person: patterns computed by code, the current goal, habits.
 *  `clean` strips the name from the person's own words before they leave the device. */
export function personalContext(history: Checkin[], goals: Goal[], habits: Habit[], today: string, clean: (s: string) => string) {
  const goal = goals.filter((g) => !g.done).at(-1);
  return {
    patterns: findDiscoveries(history)
      .sort((a, b) => Math.abs(b.rho) - Math.abs(a.rho))
      .slice(0, 4)
      .map((d) => `${d.text} (по ${d.days} дням, связь, не причина)`),
    ...(goal ? { goal: { wish: clean(goal.wish), obstacle: clean(goal.obstacle), plan: clean(goal.plan) } } : {}),
    habits: habits.filter((h) => !h.archived).map((h) => ({ title: clean(h.title), doneToday: h.log.includes(today) })),
  };
}
