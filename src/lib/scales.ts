/**
 * WHO-5, PSS-4 and readiness. Item texts and thresholds are placeholders.
 * TODO: verify wording and thresholds with a psychologist and the scale licences before the pilot.
 * AI never fills these in.
 */
export const WHO5_ITEMS = [
  "Я чувствовал(а) себя бодро и в хорошем настроении",
  "Я чувствовал(а) себя спокойно и расслабленно",
  "Я чувствовал(а) себя активно и энергично",
  "Я просыпался(ась) свежим(ей) и отдохнувшим(ей)",
  "Мой день был наполнен тем, что мне интересно",
] as const; // TODO: licensed Russian wording
export const WHO5_OPTIONS = ["Никогда", "Иногда", "Меньше половины", "Больше половины", "Часто", "Всё время"] as const;

export const PSS4_ITEMS = [
  "Как часто ты чувствовал(а), что не можешь контролировать важные вещи?",
  "Как часто ты чувствовал(а) уверенность, что справишься с личными проблемами?",
  "Как часто ты чувствовал(а), что всё идёт так, как ты хочешь?",
  "Как часто трудности накапливались так, что ты не мог(ла) с ними справиться?",
] as const; // TODO: licensed Russian wording
export const PSS4_OPTIONS = ["Никогда", "Почти никогда", "Иногда", "Довольно часто", "Очень часто"] as const;
const PSS4_REVERSED = new Set([1, 2]);

/** TODO: thresholds to be confirmed with a psychologist. */
export const THRESHOLDS = { who5Low: 50, who5Help: 28, pss4High: 10, readinessLow: 3 } as const;

export function who5Score(answers: readonly number[]): number | null {
  if (answers.length !== 5 || answers.some((a) => !Number.isInteger(a) || a < 0 || a > 5)) return null;
  return answers.reduce((s, a) => s + a, 0) * 4;
}

export function pss4Score(answers: readonly number[]): number | null {
  if (answers.length !== 4 || answers.some((a) => !Number.isInteger(a) || a < 0 || a > 4)) return null;
  return answers.reduce((s, a, i) => s + (PSS4_REVERSED.has(i) ? 4 - a : a), 0);
}

export type Scales = { who5?: number | null; pss4?: number | null; readiness?: number | null };

export const stressLabel = (pss4: number) => (pss4 >= THRESHOLDS.pss4High ? "выше среднего" : pss4 >= 6 ? "средний" : "ниже среднего");

/** Rule: low results show the help card. */
export function needsHelpCard(s: Scales): boolean {
  return (s.who5 != null && s.who5 <= THRESHOLDS.who5Help) || (s.pss4 != null && s.pss4 >= THRESHOLDS.pss4High);
}
