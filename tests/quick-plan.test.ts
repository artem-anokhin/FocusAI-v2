import { describe, expect, test } from "vitest";
import { cardExists } from "@/lib/library";
import { MAX_TOPICS, QUICK_PLANS, QUICK_TOPICS, needForTopic, quickPlan } from "@/lib/plans";

describe("quick start plan", () => {
  test("every topic has a plan whose steps point to real cards", () => {
    for (const t of QUICK_TOPICS) {
      expect(QUICK_PLANS[t.id].steps).toHaveLength(3);
      for (const s of QUICK_PLANS[t.id].steps) expect(cardExists(s.cardId), `${t.id}: ${s.cardId}`).toBe(true);
      expect(needForTopic(t.id)).toBeDefined();
    }
  });
  test("one topic gives three steps, several mix without repeats", () => {
    expect(quickPlan(["sleep"]).steps).toHaveLength(3);
    const mixed = quickPlan(["sleep", "exams", "social"]);
    expect(mixed.steps.map((s) => s.title)).toEqual([QUICK_PLANS.sleep.steps[0]!.title, QUICK_PLANS.exams.steps[0]!.title, QUICK_PLANS.social.steps[0]!.title]);
    expect(mixed.label).toBe("сон · сессия · поддержка");
  });
  test("limit and fallback", () => {
    expect(MAX_TOPICS).toBe(3);
    expect(quickPlan(["sleep", "focus", "stress", "move"]).label).toBe("сон · фокус · стресс");
    expect(quickPlan([]).label).toBe("сон");
  });
});
