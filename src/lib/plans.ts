import type { NeedId } from "./needs";

export type PlanStep = { title: string; text: string; cardId: string };
export type QuickTopic = "sleep" | "focus" | "stress" | "routine" | "procrastination";

export const QUICK_TOPICS: { id: QuickTopic; title: string; text: string; tint: string }[] = [
  { id: "sleep", title: "Сон", text: "Ложусь поздно, встаю разбитым", tint: "var(--t1)" },
  { id: "focus", title: "Фокус", text: "Отвлекаюсь, не могу сосредоточиться", tint: "var(--t5)" },
  { id: "stress", title: "Стресс", text: "Тревожно, много всего навалилось", tint: "var(--t4)" },
  { id: "routine", title: "Режим дня", text: "Всё сбито: еда, сон, пары", tint: "var(--t2)" },
  { id: "procrastination", title: "Откладываю дела", text: "Знаю, что надо, но не начинаю", tint: "var(--t3)" },
];

const SLEEP: PlanStep[] = [
  { title: "Ложиться в одно и то же время", text: "Плюс-минус 30 минут, даже в выходные.", cardId: "sleep-hours" },
  { title: "Без кофе за 6 часов до сна", text: "Источник: Drake et al., 2013", cardId: "caffeine-timing" },
  { title: "10 минут без телефона перед сном", text: "Можно заменить дыханием 4–6.", cardId: "phone" },
];

export const QUICK_PLANS: Record<QuickTopic, { label: string; steps: PlanStep[] }> = {
  sleep: { label: "сон", steps: SLEEP },
  focus: {
    label: "фокус",
    steps: [
      { title: "Телефон в другую комнату на 25 минут", text: "Даже лежащий рядом телефон связан с худшим вниманием.", cardId: "phone" },
      { title: "Короткие перерывы до 10 минут", text: "Между блоками учёбы — встать, пройтись.", cardId: "micro-breaks" },
      { title: "Один Тихий заход в день", text: "Начни с 5 минут.", cardId: "micro-breaks" },
    ],
  },
  stress: {
    label: "стресс",
    steps: [
      { title: "Дыхание 4–6 два раза в день", text: "1–5 минут, когда накрывает.", cardId: "breathing" },
      { title: "Прогулка 10 минут", text: "Движение связано с более спокойным состоянием.", cardId: "exercise" },
      { title: "Минутка вечером", text: "Замечай, что было за день — без оценок.", cardId: "stress" },
    ],
  },
  routine: {
    label: "режим",
    steps: [
      { title: "Завтрак или перекус до пар", text: "Не идеально — просто регулярно.", cardId: "breakfast" },
      { title: "Стакан воды утром", text: "Обезвоживание связано с хуже вниманием.", cardId: "water" },
      { title: "Одно время отбоя", text: "Плюс-минус 30 минут.", cardId: "sleep-hours" },
    ],
  },
  procrastination: {
    label: "дела",
    steps: [
      { title: "План «если…, то…» на одно дело", text: "«Если 18:00, то открываю конспект на 10 минут».", cardId: "if-then" },
      { title: "Тихий заход на 5 минут", text: "Начать проще, чем закончить.", cardId: "micro-breaks" },
      { title: "Цель по WOOP", text: "Желание, результат, препятствие, план.", cardId: "woop" },
    ],
  },
};

const NEED_TO_TOPIC: Record<NeedId, QuickTopic> = { calm: "stress", sleep: "sleep", rest: "stress", move: "stress", food: "routine", focus: "focus", energy: "routine" };
export const NEED_LABEL: Record<NeedId, string> = { calm: "спокойствие", sleep: "сон", rest: "восстановление", move: "движение", food: "питание", focus: "фокус", energy: "энергия" };

/** Template plan (no-AI mode): first step is always "just notice", then two steps from the knowledge base. */
export function planForNeed(need: NeedId): PlanStep[] {
  const base = QUICK_PLANS[NEED_TO_TOPIC[need]].steps;
  return [{ title: "Неделю просто замечай, что происходит", text: "Минутка вечером, без оценок — это твоя стартовая точка.", cardId: "correlations" }, base[0]!, base[1]!];
}
