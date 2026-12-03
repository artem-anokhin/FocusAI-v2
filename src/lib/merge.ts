/**
 * Onboarding data priority: person's input/confirmation > "from the story" (until confirmed) > AI guesses.
 * AI guesses are never stored — they only become clarifying questions (max two).
 */
export type Source = "user" | "story";
export type Sourced<T> = { value: T; source: Source };
export type Layer = Record<string, unknown>;

export function mergeOnboarding(layers: { user?: Layer; story?: Layer; ai?: Layer }): Record<string, Sourced<unknown>> {
  const out: Record<string, Sourced<unknown>> = {};
  for (const [k, v] of Object.entries(layers.story ?? {})) if (v !== undefined && v !== null && v !== "") out[k] = { value: v, source: "story" };
  for (const [k, v] of Object.entries(layers.user ?? {})) if (v !== undefined && v !== null) out[k] = { value: v, source: "user" };
  return out;
}

/** AI guesses that aren't already known become at most two clarifying questions. */
export function clarifyingQuestions(known: Record<string, unknown>, aiQuestions: { field: string; question: string }[], max = 2): string[] {
  return aiQuestions
    .filter((q) => known[q.field] === undefined)
    .slice(0, max)
    .map((q) => q.question);
}

/** Only the person's own values (or confirmed story values) are saved. */
export function toSaved(merged: Record<string, Sourced<unknown>>, confirmed: readonly string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(merged)) if (v.source === "user" || confirmed.includes(k)) out[k] = v.value;
  return out;
}
