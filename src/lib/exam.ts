/** The study plan before an exam. Computed by code from the knowledge cards; no AI involved. */
import { addDays, dayKey, fromKey } from "./dates";
import type { Exam } from "./types";

export type Step = { date: string; title: string; text: string; cardId?: string };

export const daysLeft = (exam: Pick<Exam, "date">, today: Date = new Date()) => Math.round((fromKey(exam.date).getTime() - fromKey(dayKey(today)).getTime()) / 864e5);

export function examPlan(exam: Pick<Exam, "date" | "createdOn">): Step[] {
  const start = fromKey(exam.createdOn);
  const total = daysLeft(exam, start);
  if (total < 0) return [];
  // Long preparations show the last 21 days: earlier dates would be a wall of identical rows.
  const first = Math.max(0, total - 21);
  return Array.from({ length: total - first + 1 }, (_, i) => {
    const n = first + i;
    const left = total - n;
    const date = dayKey(addDays(start, n));
    if (left === 0) return { date, title: "День экзамена", text: "Перед началом несколько минут выпиши всё, что тревожит. Никому показывать не нужно.", cardId: "exam-worries" };
    if (left === 1) return { date, title: "Без ночной зубрёжки", text: "Проверь себя по главным вопросам и ложись в обычное время.", cardId: "sleep-exams" };
    if (i === 0) return { date, title: "Разложи по кусочкам", text: "Выпиши темы и раздели по дням. По первой сразу проверь себя по памяти.", cardId: "study-techniques" };
    if (left === 7) return { date, title: "Выровняй сон", text: "С этой недели ложись примерно в одно время: для оценок важна вся неделя, а не одна ночь.", cardId: "sleep-exams" };
    if (n % 3 === 0) return { date, title: "Повтори старое", text: "Без конспекта вспомни темы прошлых дней. Что не вспомнилось — в конец списка на завтра.", cardId: "study-techniques" };
    return { date, title: "Новая тема и проверка себя", text: "Прочитай кусок, закрой и выпиши три мысли по памяти.", cardId: "study-techniques" };
  });
}
