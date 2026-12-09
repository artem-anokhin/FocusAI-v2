import { db, giveConsent, saveSettings } from "./db";
import { addDays, dayKey } from "./dates";
import type { Checkin } from "./types";
import type { Draft } from "./onboarding";
import { emptyWheel } from "./spheres";

/** Demo data for screenshots and team demos ("данные условные"). */
export async function seedDemo(days = 23) {
  await db.delete();
  await db.open();
  await giveConsent({ version: 1, ai: true });
  await saveSettings({ theme: "a", mode: "system" });
  const wheel = { sleep: 4, food: 6, caffeine: 5, state: 5, activity: 3, study: 7, rest: 3 };
  const now = Date.now();
  await db.meta.put({
    key: "profile",
    value: { name: "Артём", status: "учусь + работаю", facts: ["2 курс, IT", "работаю по вечерам"], goals: ["высыпаться", "сдать сессию"], wheel, who5: 44, pss4: 11, readiness: 7, need: "rest", plan: ["Минутка вечером", "Ложиться до 00:30", "Тихий заход перед парой"], createdAt: now - days * 864e5 },
  });
  await db.meta.put({ key: "startMap", value: { wheel, who5: 44, pss4: 11, readiness: 7, at: now - days * 864e5 } });
  const today = new Date();
  const rows: Checkin[] = [];
  for (let i = days; i >= 1; i--) {
    if (i === 5 || i === 12) continue;
    const d = addDays(today, -i);
    const good = (i * 7) % 3 !== 0;
    const sleepHours = good ? 7 + (i % 2) : 5 + (i % 2) * 0.5;
    const coffeeLate = i % 4 === 0;
    const walk = i % 3 !== 1;
    rows.push({
      date: dayKey(d),
      energy: good ? 1 : i % 2 ? 0 : -1,
      tension: coffeeLate ? 1 : walk ? -1 : 0,
      bedtime: good ? 1 : 3,
      tags: [...(good ? [] : ["#недосып"]), ...(coffeeLate ? ["#кофе после 18"] : []), ...(walk ? ["#прогулка"] : []), ...(i % 5 === 0 ? ["#контрольная"] : [])],
      sleepHours,
      meals: 2 + (i % 2),
      coffee: coffeeLate ? 3 : 1,
      water: 4 + (i % 3),
      moved: walk,
      studyLoad: i % 5 === 0 ? 1 : 0,
      rest: walk ? 1 : 0,
      states: good ? ["спокойно"] : ["тревожно", "рассеянно"],
      savedAt: d.getTime(),
    });
  }
  await db.checkins.bulkPut(rows);
  const exStart = addDays(today, -3);
  await db.experiments.add({
    title: "Ложиться до 00:30",
    question: "Вчера лёг до 00:30?",
    discoveryId: "sleep-energy",
    startDate: dayKey(exStart),
    days: { [dayKey(exStart)]: true, [dayKey(addDays(exStart, 1))]: true, [dayKey(addDays(exStart, 2))]: false },
    status: "active",
  });
  const recent = (n: number) => Array.from({ length: n }, (_, i) => dayKey(addDays(today, -i - 1)));
  await db.habits.bulkAdd([
    { title: "Лечь до 00:30", createdAt: now, log: recent(6).filter((_, i) => i % 3 !== 1) },
    { title: "10 минут без телефона перед сном", createdAt: now, log: recent(6).filter((_, i) => i % 2 === 0) },
    { title: "Вода утром", createdAt: now, log: [dayKey(today), ...recent(6).filter((_, i) => i !== 2)] },
  ]);
  await db.goals.add({
    wish: "Ходить в зал 2 раза в неделю",
    outcome: "Больше энергии и меньше стресса к сессии",
    obstacle: "После работы нет сил, откладываю",
    plan: "Если после пар нет сил — то иду хотя бы на 20 минут",
    steps: [
      { text: "Выбрать зал рядом с вузом", done: true },
      { text: "Выбрать один день — четверг", done: true },
      { text: "Сходить один раз на 20 минут", done: false },
    ],
    createdAt: now,
  });
  await db.notes.bulkAdd([
    { at: now - 864e5, text: "Прогулка после пар реально помогла" },
    { at: Math.max(new Date().setHours(0, 5), now - 4 * 3600e3), text: "опять лёг в три, весь день как варёный" },
    { at: now - 60e3, text: "выпил три кофе, чтобы досидеть пары" },
  ]);
  await db.tests.bulkAdd([
    ...[312, 298, 305, 287, 281].map((score, i) => ({ kind: "reaction" as const, at: now - (5 - i) * 864e5, score })),
    ...[78, 82, 85].map((score, i) => ({ kind: "stroop" as const, at: now - (3 - i) * 864e5, score })),
    ...[5, 6, 6].map((score, i) => ({ kind: "sequence" as const, at: now - (3 - i) * 864e5, score })),
  ]);
  await db.focus.bulkAdd([
    { at: now - 864e5, minutes: 25, done: true },
    { at: now - 2 * 864e5, minutes: 15, done: true },
  ]);
}

export const demoDraft = (): Partial<Draft> => ({
  story: "Я на втором курсе, учусь на IT и по вечерам работаю. Сплю часов по пять, ложусь после двух. Пью много кофе. Хочу высыпаться и нормально сдать сессию, и вернуться в зал.",
  status: "учусь + работаю",
  facts: ["2 курс, IT", "работаю по вечерам", "сплю ~5 ч, ложусь после 2"],
  goals: ["высыпаться", "сдать сессию", "вернуться в зал"],
  storyWheel: { sleep: 4, activity: 3, rest: 3 },
  wheel: { ...emptyWheel(), sleep: 8, food: 6, caffeine: 5, state: 5, activity: 3, study: 7, rest: 3 },
  touched: ["sleep", "food", "caffeine", "state", "study"],
  name: "Артём",
  plantName: "Фоку",
  ai: true,
  items: [
    { label: "Кто ты", value: "Артём · 2 курс · учёба + работа" },
    { label: "Режим", value: "Мало времени на личную жизнь" },
    { label: "Сон · факт", value: "~5–6 ч, ложишься поздно" },
    { label: "Причина", value: "Созвоны с подругой допоздна" },
    { label: "Цель", value: "Начать ходить в зал · откладываю месяц" },
  ],
  questions: [{ field: "calls", question: "Созвоны допоздна — это почти каждый день или пару раз в неделю?", options: ["Почти каждый день", "2–3 раза в неделю", "Редко"] }],
  answers: { calls: "2–3 раза в неделю" },
  who5: [2, 2, 2, 2, 3],
  pss4: [3, 1, 2, 3],
  readiness: 7,
});
