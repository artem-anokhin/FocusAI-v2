import { dayDraftLocal, hintFor } from "@/lib/dayDraft";
import { compareExperiment } from "@/lib/experiments";

test("evening draft takes only clear mentions", () => {
  const d = dayDraftLocal(["опять лёг в три, весь день как варёный", "выпил три кофе, чтобы досидеть пары"]);
  expect(d.patch).toMatchObject({ bedtime: 3, coffee: 3, energy: -1 });
  expect(d.ai).toBe(false);
  expect(dayDraftLocal(["просто день"]).chips).toEqual([]);
});

test("hint links to a knowledge card", () => {
  expect(hintFor("опять лёг в три").cardId).toBe("sleep-debt");
});

test("experiment compares energy on yes vs no days", () => {
  const e = { title: "x", question: "q", startDate: "2026-12-01", days: { "2026-12-01": true, "2026-12-02": false }, status: "active" as const };
  const r = compareExperiment(e, [
    { date: "2026-12-01", energy: 1, tags: [], savedAt: 0 },
    { date: "2026-12-02", energy: -1, tags: [], savedAt: 0 },
  ]);
  expect(r).toEqual({ yes: 1, no: 1, diff: 2 });
});

import { median, stroopTrial, trend } from "@/lib/minitests";
import { reminderIcs } from "@/lib/ics";
import { weekSummary } from "@/lib/week";

test("mini-test helpers", () => {
  expect(median([300, 200, 250])).toBe(250);
  const t = stroopTrial(() => 0.9);
  expect(t.word).not.toBe(t.ink);
  expect(trend([{ kind: "reaction", at: 1, score: 300 }, { kind: "reaction", at: 2, score: 250 }], "lower")).toMatchObject({ good: true, avg: 300 });
});

test("reminder ics repeats daily", () => {
  const ics = reminderIcs("21:30", "https://x", new Date(2026, 11, 3));
  expect(ics).toContain("DTSTART:20261203T213000");
  expect(ics).toContain("RRULE:FREQ=DAILY");
});

test("week summary counts marked days out of 7", () => {
  const end = new Date(2026, 11, 3);
  const w = weekSummary([{ date: "2026-12-03", tags: [], savedAt: 0, sleepHours: 6, bedtime: 3 }, { date: "2026-12-01", tags: [], savedAt: 0, bedtime: 3 }], [], end);
  expect(w.count).toBe(2);
  expect(w.type.name).toBe("Ночная сова");
});

import { giftFor } from "@/lib/unlocks";
import { tipOfDay } from "@/lib/library";
test("gift only on unlock days, tip stable within a day", () => {
  expect(giftFor(7)).toContain("discoveries");
  expect(giftFor(8)).toEqual([]);
  expect(giftFor(1)).toEqual([]);
  expect(tipOfDay(new Date(2026, 0, 5, 9)).id).toBe(tipOfDay(new Date(2026, 0, 5, 22)).id);
  expect(tipOfDay(new Date(2026, 0, 5)).id).not.toBe(tipOfDay(new Date(2026, 0, 6)).id);
});

import { chapterSummary } from "@/lib/chapter";
test("chapter compares first and last 7 marked days", () => {
  const rows = Array.from({ length: 14 }, (_, i) => ({ date: `2026-01-${String(i + 1).padStart(2, "0")}`, tags: [], savedAt: 0, sleepHours: i < 7 ? 5 : 7, energy: (i < 7 ? 0 : 1) as 0 | 1 }));
  const s = chapterSummary(rows);
  expect(s.sleep).toEqual({ start: 5, now: 7 });
  expect(s.energy).toEqual({ start: 0, now: 1 });
  expect(chapterSummary(rows.slice(0, 10)).sleep.now).toBeUndefined();
});
