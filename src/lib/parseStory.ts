import type { SphereId, Wheel } from "./spheres";

export type ParsedItem = { label: string; value: string };
export type ParsedStory = {
  name?: string;
  status?: string;
  items: ParsedItem[];
  goals: string[];
  storyWheel: Partial<Wheel>;
  questions: { field: string; question: string; options: string[] }[];
  ai: boolean;
};

const clamp = (n: number) => Math.max(1, Math.min(10, Math.round(n)));

/** Rule-based fallback when AI is off: only clear facts, never guesses. */
export function parseStoryLocal(text: string): ParsedStory {
  const t = text.replace(/\s+/g, " ").trim();
  const low = t.toLowerCase();
  const items: ParsedItem[] = [];
  const storyWheel: Partial<Record<SphereId, number>> = {};
  const name = t.match(/[Мм]еня зовут\s+([А-ЯЁA-Z][а-яёa-z]+)/)?.[1];
  const course = low.match(/(\d)\s*(-?м|-?ом)?\s*курс/)?.[1] ?? (low.includes("втором курсе") ? "2" : low.includes("первом курсе") ? "1" : low.includes("третьем курсе") ? "3" : undefined);
  const study = /уч(усь|ёба|еба)|университет|универ|колледж|курс/.test(low);
  const work = /работа(ю|ть)|работ/.test(low);
  const status = [study && "учёба", work && "работа"].filter(Boolean).join(" + ") || undefined;
  const who = [name, course && `${course} курс`, status].filter(Boolean).join(" · ");
  if (who) items.push({ label: "Кто ты", value: who });
  const hours = low.match(/(\d{1,2})(?:\s*[–-]\s*(\d{1,2}))?\s*час/) ?? low.match(/час\S*\s+(\d{1,2})(?:\s*[–-]\s*(\d{1,2}))?/);
  if (hours && /сп(лю|ать|ит)|сон|сна/.test(low)) {
    const a = Number(hours[1]);
    const b = hours[2] ? Number(hours[2]) : a;
    items.push({ label: "Сон · факт", value: `~${a === b ? a : `${a}–${b}`} ч${/поздно|до ночи|после/.test(low) ? ", ложишься поздно" : ""}` });
    storyWheel.sleep = clamp(((a + b) / 2 - 3) * 1.5);
  }
  if (/не хватает|нет времени|времени совсем/.test(low)) items.push({ label: "Режим", value: "Мало свободного времени" });
  if (/кофе/.test(low)) storyWheel.caffeine = 4;
  if (/не доход|откладыва|никак не/.test(low) && /зал|качалк|спорт|трениров/.test(low)) storyWheel.activity = 3;
  if (/не хватает|нет времени|устал|вымот/.test(low)) storyWheel.rest = 3;
  const goals: string[] = [];
  for (const m of t.matchAll(/(?:хочу|хочется|мечтаю)\s+([^.,!?]+)/gi)) goals.push(m[1]!.trim());
  if (goals.length) items.push({ label: "Цель", value: goals.slice(0, 2).join(" · ") });
  return { name, status, items, goals, storyWheel, questions: [], ai: false };
}
