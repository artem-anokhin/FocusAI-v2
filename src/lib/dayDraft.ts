import type { Checkin, Delta } from "./types";

export const ASKABLE = ["sleepHours", "bedtime", "coffee", "meals", "water", "energy", "tension", "moved"] as const;
export type CheckinAsk = { field: (typeof ASKABLE)[number]; text: string };
export type DayDraft = { patch: Partial<Checkin>; chips: string[]; ai: boolean; questions?: CheckinAsk[] };

const NUM: Record<string, number> = { один: 1, одну: 1, одна: 1, два: 2, две: 2, три: 3, четыре: 4, пять: 5, шесть: 6, семь: 7, восемь: 8, девять: 9 };
const num = (s: string) => NUM[s] ?? Number(s);

/** Rule-based evening draft from today's notes (no-AI mode). Only clear mentions, never guesses. */
export function dayDraftLocal(texts: string[]): DayDraft {
  const t = texts.join(" ").toLowerCase().replace(/ё/g, "е");
  const patch: Partial<Checkin> = {};
  const chips: string[] = [];
  const bed = t.match(/лег\S*\s+(?:в\s+)?(\d{1,2}|один|два|три|четыре|пять)/);
  if (bed) {
    const h = num(bed[1]!);
    patch.bedtime = h >= 23 ? 1 : h <= 0 || h === 24 ? 2 : h <= 2 ? 2 : 3;
    if (h >= 1 && h <= 6) patch.bedtime = h <= 2 ? 2 : 3;
    chips.push(`Лёг ${bed[1]}`);
  }
  const sleep = t.match(/спал\S*\s+(?:часа?\s+)?(\d{1,2}|[а-я]+)\s+час/);
  if (sleep && num(sleep[1]!)) {
    patch.sleepHours = num(sleep[1]!);
    chips.push(`Сон ~${patch.sleepHours} ч`);
  }
  const coffee = t.match(/(\d|один|одну|два|две|три|четыре|пять)\s+(?:чаш\S*\s+)?(?:кофе|энергетик)/);
  if (coffee) {
    patch.coffee = num(coffee[1]!);
    chips.push(`Кофе ×${patch.coffee}${/вечер|после 18|ночью/.test(t) ? ", вечером" : ""}`);
    if (/вечер|после 18/.test(t)) patch.tags = ["#кофе после 18"];
  }
  let energy: Delta | undefined;
  if (/вар[её]н|разбит|нет сил|устал|вымот|сонн/.test(t)) energy = -1;
  else if (/бодр|энерги[яи] много|полон сил/.test(t)) energy = 1;
  if (energy != null) {
    patch.energy = energy;
    chips.push(energy < 0 ? "Энергия низкая" : "Энергия высокая");
  }
  if (/тревож|стресс|паник|нервн|завал/.test(t)) {
    patch.tension = 1;
    chips.push("Напряжение высокое");
  }
  if (/прогул|гулял|спорт|зал|трениров|пробежк/.test(t)) {
    patch.moved = true;
    chips.push("Было движение");
  }
  return { patch, chips, ai: false };
}

/** Short supportive hint from the knowledge base (rules, not AI). */
export function hintFor(text: string): { text: string; cardId?: string } {
  const t = text.toLowerCase().replace(/ё/g, "е");
  // Stuck at the start: suggest a tiny first step, never a break (nothing was done yet).
  if (/не могу начать|не знаю (как|с чего) (приступить|начать)|приступить|откладыв/.test(t)) return { text: "Начать часто труднее всего. Выбери одно маленькое дело на 2 минуты: открыть файл или прочитать первую страницу, без цели сделать много.", cardId: "if-then" };
  if (/сп(ал|ать|лю)|лег|сон|не выспал|варен/.test(t)) return { text: "Звучит тяжело. Короткий сон часто связан с вялостью днём. Если получится — короткая прогулка после пар.", cardId: "sleep-debt" };
  if (/кофе|энергетик/.test(t)) return { text: "Кофе помогает досидеть, но поздний кофе связан с более беспокойным сном. Попробуй последнюю чашку до 16:00.", cardId: "caffeine-timing" };
  if (/тревож|стресс|нерв|паник/.test(t)) return { text: "Похоже, напряжение высокое. Медленное дыхание 4–6 пару минут многим помогает выдохнуть.", cardId: "breathing" };
  if (/отвлека|телефон|фокус|не могу собраться/.test(t)) return { text: "Попробуй Тихий заход на 10 минут, телефон — в другую комнату.", cardId: "phone" };
  return { text: "Записал. Вечером соберу из этого черновик дня — проверишь и сохранишь." };
}
