import { addDays, dayKey, fromKey } from "./dates";
import type { Checkin, Experiment } from "./types";

export const TEMPLATES: { title: string; question: string; discoveryId: string; why: string }[] = [
  { title: "Ложиться до 00:30", question: "Вчера лёг до 00:30?", discoveryId: "sleep-energy", why: "Проверяем «сон 7+ ч и фокус» на тебе." },
  { title: "Кофе только до 16:00", question: "Сегодня кофе был только до 16:00?", discoveryId: "coffee-tension", why: "Проверяем «поздний кофе и тревожный вечер»." },
  { title: "Прогулка 15 минут", question: "Сегодня была прогулка 15+ минут?", discoveryId: "walk-tension", why: "Проверяем «прогулка и настроение»." },
];

export const expDays = (e: Experiment) => Array.from({ length: 7 }, (_, i) => dayKey(addDays(fromKey(e.startDate), i)));

/** Compare energy on "yes" vs "no" days. Linked, not caused. */
export function compareExperiment(e: Experiment, checkins: Checkin[]) {
  const by = new Map(checkins.map((c) => [c.date, c]));
  const vals = (ans: boolean) =>
    Object.entries(e.days)
      .filter(([, v]) => v === ans)
      .map(([d]) => by.get(d)?.energy)
      .filter((x): x is -1 | 0 | 1 => x != null);
  const yes = vals(true);
  const no = vals(false);
  const mean = (a: number[]) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : null);
  const my = mean(yes);
  const mn = mean(no);
  return { yes: yes.length, no: no.length, diff: my != null && mn != null ? my - mn : null };
}
