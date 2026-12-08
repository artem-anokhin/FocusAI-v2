import { describe, expect, test } from "vitest";
import { daySituation, personalContext } from "@/lib/situation";

describe("daySituation", () => {
  test("empty day at 14:08 says nothing is done yet", () => {
    const s = daySituation(new Date(2026, 11, 8, 14, 8), undefined, [], []);
    expect(s.time).toBe("14:08");
    expect(s.partOfDay).toBe("день");
    expect(s.checkinToday).toBe("ещё не заполнен");
    expect(s.focusToday.finished).toBe(0);
  });
  test("counts only finished focus minutes and filled check-in fields", () => {
    const s = daySituation(new Date(2026, 11, 8, 20, 0), { date: "2026-12-08", tags: [], savedAt: 1, energy: -1, moved: true }, [
      { at: 1, minutes: 25, done: true },
      { at: 2, minutes: 10, done: false },
    ], []);
    expect(s.partOfDay).toBe("вечер");
    expect(s.checkinToday).toEqual({ энергия: "ниже обычного", двигался: true });
    expect(s.focusToday).toEqual({ started: 2, finished: 1, minutesFinished: 25 });
  });
  test("previous days carry real values", () => {
    const s = daySituation(new Date(2026, 11, 8, 9, 0), undefined, [], [], [{ date: "2026-12-07", tags: [], savedAt: 1, sleepHours: 4, coffee: 3 }]);
    expect(s.previousDays).toEqual([{ date: "2026-12-07", "сон, часов": 4, "кофе, чашек": 3 }]);
  });
  test("personal context: open goal and habits, with the name stripped", () => {
    const p = personalContext([], [{ wish: "Артём ходит в зал", outcome: "", obstacle: "лень", plan: "после пар", createdAt: 1 }], [{ title: "вода", createdAt: 1, log: ["2026-12-08"] }], "2026-12-08", (s) => s.replace("Артём", "[имя]"));
    expect(p.goal?.wish).toBe("[имя] ходит в зал");
    expect(p.habits).toEqual([{ title: "вода", doneToday: true }]);
    expect(p.patterns).toEqual([]);
  });
});
