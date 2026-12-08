import { describe, expect, test } from "vitest";
import { hintFor } from "@/lib/dayDraft";

describe("Say reply when the person has not started", () => {
  test("stuck at the start gets a first step, not a break", () => {
    const h = hintFor("пойдет но уже два часа дня и я ничего не сделал, не знаю как приступить");
    expect(h.cardId).toBe("if-then");
    expect(h.text).not.toMatch(/перерыв|отдых/i);
  });
});
