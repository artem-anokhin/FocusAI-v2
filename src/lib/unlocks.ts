import type { Checkin } from "./types";

export type Feature = "minutka" | "plan" | "focus" | "breathe" | "tests" | "stats" | "discoveries" | "experiment" | "habits" | "goals" | "badDay" | "chapter";
export const UNLOCK_DAY: Record<Feature, number> = {
  minutka: 1,
  plan: 1,
  focus: 1,
  breathe: 1,
  tests: 3,
  stats: 3,
  discoveries: 7,
  experiment: 7,
  habits: 14,
  goals: 14,
  badDay: 14,
  chapter: 30,
};
export const FEATURE_LABEL: Record<Feature, string> = {
  minutka: "Минутка",
  plan: "План",
  focus: "Тихий заход",
  breathe: "Дыхание",
  tests: "Мини-тесты",
  stats: "Статистика",
  discoveries: "Открытия",
  experiment: "Эксперимент",
  habits: "Привычки",
  goals: "Цели",
  badDay: "Рецепт плохого дня",
  chapter: "Итоги главы",
};

/** Days with a mark (not consecutive — skips cost nothing). */
export const markedDays = (checkins: readonly Pick<Checkin, "date">[]) => new Set(checkins.map((c) => c.date)).size;

export const isUnlocked = (f: Feature, days: number, showAll = false) => showAll || Math.max(days, 1) >= UNLOCK_DAY[f];

export function nextUnlock(days: number): { day: number; features: Feature[] } | null {
  const next = Object.values(UNLOCK_DAY)
    .filter((d) => d > days)
    .sort((a, b) => a - b)[0];
  if (next == null) return null;
  return { day: next, features: (Object.keys(UNLOCK_DAY) as Feature[]).filter((f) => UNLOCK_DAY[f] === next) };
}

/** Growth stage and unlockable cosmetics. */
export const PLANTS = [
  { id: "sprout", label: "Росток", day: 0, experiment: false },
  { id: "tulip", label: "Тюльпан", day: 14, experiment: false },
  { id: "apple", label: "Яблоня", day: 30, experiment: false },
  { id: "saxaul", label: "Саксаул", day: 0, experiment: true },
] as const;
export const BACKGROUNDS = [
  { id: "sky", label: "Небо", day: 0 },
  { id: "steppe", label: "Степь", day: 0 },
  { id: "mountains", label: "Горы", day: 21 },
  { id: "city", label: "Город", day: 30 },
] as const;
export const STAGES = [
  { label: "Семя", day: 1 },
  { label: "Росток", day: 3 },
  { label: "Саженец", day: 7 },
  { label: "Дерево", day: 14 },
  { label: "Цветёт", day: 30 },
] as const;
export const stageFor = (days: number) => [...STAGES].reverse().find((s) => Math.max(days, 1) >= s.day)!;
export const featuresOn = (day: number) => (Object.keys(UNLOCK_DAY) as Feature[]).filter((f) => UNLOCK_DAY[f] === day);

export const FEATURE_HREF: Record<Feature, string> = {
  minutka: "/minutka/", plan: "/today/", focus: "/focus/", breathe: "/breathe/", tests: "/me/tests/", stats: "/insights/stats/",
  discoveries: "/insights/", experiment: "/experiment/", habits: "/me/habits/", goals: "/me/goals/", badDay: "/bad-day/", chapter: "/insights/chapter/",
};
/** Features that open exactly on this day (day 1 is the start, no gift). */
export const giftFor = (days: number) => (days > 1 ? featuresOn(days) : []);
