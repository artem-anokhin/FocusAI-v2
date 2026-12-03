import { db, getMeta, hasConsent, write } from "./db";
import type { ActiveFocus } from "./types";

export const FOCUS_MINUTES = ["5", "10", "15", "25", "50"] as const;

export const FLOW_QUESTIONS = [
  { key: "focus", q: "Легко ли было сосредоточиться?", low: "трудно", high: "легко" },
  { key: "interest", q: "Было ли интересно?", low: "скучно", high: "очень" },
  { key: "difficulty", q: "Насколько сложно было?", low: "легко", high: "сложно" },
] as const;

/** Only saved after consent, like everything else. */
export async function saveActiveFocus(a: ActiveFocus) {
  if (await hasConsent()) await write(() => db.meta.put({ key: "activeFocus", value: a }));
}
export async function clearActiveFocus() {
  if (await hasConsent()) await write(() => db.meta.delete("activeFocus"));
}
/** Paused sessions are offered on Today for 12 hours. */
export async function getActiveFocus(now = Date.now()) {
  const a = await getMeta("activeFocus");
  return a && a.leftSec > 0 && now - a.at < 12 * 3600e3 ? a : undefined;
}
