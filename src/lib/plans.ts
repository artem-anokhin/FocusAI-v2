import type { NeedId } from "./needs";

export type PlanStep = { title: string; text: string; cardId: string };
export type QuickTopic = "sleep" | "focus" | "stress" | "routine" | "procrastination" | "energy" | "move" | "food" | "exams" | "social";

export const QUICK_TOPICS: { id: QuickTopic; title: string; text: string; tint: string }[] = [
  { id: "sleep", title: "Сон", text: "Ложусь поздно, встаю разбитым", tint: "var(--t1)" },
  { id: "focus", title: "Фокус", text: "Отвлекаюсь, не могу сосредоточиться", tint: "var(--t5)" },
  { id: "stress", title: "Стресс", text: "Тревожно, много всего навалилось", tint: "var(--t4)" },
  { id: "routine", title: "Режим дня", text: "Всё сбито: еда, сон, пары", tint: "var(--t2)" },
  { id: "procrastination", title: "Откладываю дела", text: "Знаю, что надо, но не начинаю", tint: "var(--t3)" },
  { id: "energy", title: "Нет энергии", text: "Устаю, к вечеру нет сил", tint: "var(--t5)" },
  { id: "move", title: "Мало движения", text: "Целый день сижу", tint: "var(--t2)" },
  { id: "food", title: "Питание", text: "Пропускаю еду или ем на бегу", tint: "var(--t3)" },
  { id: "exams", title: "Сессия и экзамены", text: "Страшно, не знаю, как готовиться", tint: "var(--t1)" },
  { id: "social", title: "Одиноко", text: "Не с кем поговорить или позаниматься", tint: "var(--t4)" },
];
export const MAX_TOPICS = 3;

const SLEEP: PlanStep[] = [
  { title: "Ложиться в одно и то же время", text: "Плюс-минус 30 минут, даже в выходные.", cardId: "sleep-hours" },
  { title: "Без кофе за 6 часов до сна", text: "Источник: Drake et al., 2013", cardId: "caffeine-timing" },
  { title: "10 минут без телефона перед сном", text: "Можно заменить дыханием 4–6.", cardId: "phone" },
];

type Plan = { label: string; steps: PlanStep[] };
const CORE = {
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

const EXTRA = {
energy: {
  label: "энергия",
  steps: [
    { title: "Стакан воды утром", text: "Обезвоживание связано с усталостью и вниманием.", cardId: "water" },
    { title: "Кофе — до обеда", text: "Поздний кофе может сбивать сон, а без сна энергии нет.", cardId: "caffeine-timing" },
    { title: "Прогулка 10 минут на свету", text: "Лёгкая активность связана с бодростью.", cardId: "exercise" },
  ],
},
move: {
  label: "движение",
  steps: [
    { title: "10 минут пешком между парами", text: "Не тренировка, просто выйти и пройтись.", cardId: "exercise" },
    { title: "Вставать раз в 50 минут", text: "Короткая пауза с движением.", cardId: "micro-breaks" },
    { title: "Привязать движение к привычке", text: "«После обеда — 5 минут на ходу».", cardId: "habits" },
  ],
},
food: {
  label: "питание",
  steps: [
    { title: "Завтрак или перекус до пар", text: "Не идеально, просто регулярно.", cardId: "breakfast" },
    { title: "Бутылка воды в рюкзаке", text: "Так проще пить в течение дня.", cardId: "water" },
    { title: "Прикрепить еду к привычке", text: "«Пришёл на первую пару — достал перекус».", cardId: "habits" },
  ],
},
exams: {
  label: "сессия",
  steps: [
    { title: "Проверяй себя по памяти", text: "Закрой конспект и вспомни. Это работает лучше, чем перечитывание.", cardId: "study-techniques" },
    { title: "Не жертвуй сном перед экзаменом", text: "Для оценок важнее выспаться, чем доучить ночью.", cardId: "sleep-exams" },
    { title: "Выпиши тревогу перед экзаменом", text: "Несколько минут письма помогают собраться.", cardId: "exam-worries" },
  ],
},
social: {
  label: "поддержка",
  steps: [
    { title: "Написать одному человеку", text: "Просто «как ты?» — этого достаточно.", cardId: "social-support" },
    { title: "Позаниматься вместе", text: "Совместная учёба снимает часть одиночества.", cardId: "social-support" },
    { title: "Минутка вечером", text: "Замечай, что было за день, без оценок.", cardId: "stress" },
  ],
},
};

export const QUICK_PLANS: Record<QuickTopic, Plan> = { ...CORE, ...EXTRA };

const TOPIC_NEED: Record<QuickTopic, NeedId> = { sleep: "sleep", focus: "focus", stress: "calm", routine: "food", procrastination: "focus", energy: "energy", move: "move", food: "food", exams: "focus", social: "calm" };
export const needForTopic = (id: string): NeedId | undefined => TOPIC_NEED[id as QuickTopic];

/** Plan from up to three chosen topics: with one topic all its steps, with several the leading steps of each. */
export function quickPlan(ids: string[]): { label: string; steps: PlanStep[] } {
  const topics = ids.filter((i): i is QuickTopic => i in QUICK_PLANS).slice(0, MAX_TOPICS);
  if (!topics.length) return QUICK_PLANS.sleep;
  const per = topics.length === 1 ? 3 : topics.length === 2 ? 2 : 1;
  const steps = topics.flatMap((t) => QUICK_PLANS[t].steps.slice(0, per));
  const seen = new Set<string>();
  return { label: topics.map((t) => QUICK_PLANS[t].label).join(" · "), steps: steps.filter((s) => !seen.has(s.title) && !!seen.add(s.title)).slice(0, 4) };
}

const NEED_TO_TOPIC: Record<NeedId, QuickTopic> = { calm: "stress", sleep: "sleep", rest: "stress", move: "stress", food: "routine", focus: "focus", energy: "routine" };
export const NEED_LABEL: Record<NeedId, string> = { calm: "спокойствие", sleep: "сон", rest: "восстановление", move: "движение", food: "питание", focus: "фокус", energy: "энергия" };

/** Template plan (no-AI mode): first step is always "just notice", then two steps from the knowledge base. */
export function planForNeed(need: NeedId): PlanStep[] {
  const base = QUICK_PLANS[NEED_TO_TOPIC[need]].steps;
  return [{ title: "Неделю просто замечай, что происходит", text: "Минутка вечером, без оценок — это твоя стартовая точка.", cardId: "correlations" }, base[0]!, base[1]!];
}
