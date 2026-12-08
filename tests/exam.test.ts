import { describe, expect, test } from "vitest";
import { daysLeft, examPlan } from "@/lib/exam";

describe("exam plan", () => {
  test("one step a day up to the exam, with sleep a week before and worries on the day", () => {
    const plan = examPlan({ createdOn: "2026-12-09", date: "2026-12-19" });
    expect(plan).toHaveLength(11);
    expect(plan[0]).toMatchObject({ date: "2026-12-09", title: "Разложи по кусочкам" });
    expect(plan.find((s) => s.date === "2026-12-12")?.title).toBe("Выровняй сон");
    expect(plan.at(-2)?.title).toBe("Без ночной зубрёжки");
    expect(plan.at(-1)).toMatchObject({ date: "2026-12-19", cardId: "exam-worries" });
  });
  test("short, long and past dates", () => {
    expect(examPlan({ createdOn: "2026-12-09", date: "2026-12-09" })).toHaveLength(1);
    expect(examPlan({ createdOn: "2026-12-09", date: "2027-03-01" })).toHaveLength(22);
    expect(examPlan({ createdOn: "2026-12-09", date: "2026-12-01" })).toEqual([]);
    expect(daysLeft({ date: "2026-12-12" }, new Date(2026, 11, 9, 23, 50))).toBe(3);
  });
});
