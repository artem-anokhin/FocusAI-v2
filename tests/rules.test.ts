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
