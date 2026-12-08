import type { Checkin, FocusSession, Note } from "./types";

const CHECKIN_FIELDS = ["energy", "tension", "sleepHours", "meals", "coffee", "water", "moved", "states", "bedtime", "studyLoad", "rest"] as const;

/** Facts about the person's day that the reply model reasons from: time, what is already done today.
 *  Numbers and labels only; no names. The note text itself is sent separately. */
export function daySituation(now: Date, checkin: Checkin | undefined, focus: FocusSession[], notes: Note[]) {
  const h = now.getHours();
  const partOfDay = h < 6 ? "ночь" : h < 12 ? "утро" : h < 17 ? "день" : h < 22 ? "вечер" : "поздний вечер";
  const filled = checkin
    ? CHECKIN_FIELDS.filter((k) => {
        const v = checkin[k];
        return Array.isArray(v) ? v.length > 0 : v != null;
      })
    : [];
  const finished = focus.filter((f) => f.done);
  return {
    time: `${String(h).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
    partOfDay,
    checkinToday: filled.length ? { filledFields: filled } : "ещё не заполнен",
    focusToday: { started: focus.length, finished: finished.length, minutesFinished: finished.reduce((s, f) => s + f.minutes, 0) },
    notesToday: notes.length,
  };
}
