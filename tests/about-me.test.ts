import { describe, expect, test } from "vitest";
import { aboutMe, personalContext } from "@/lib/situation";
import { emptyWheel } from "@/lib/spheres";
import type { Profile } from "@/lib/types";

const profile: Profile = { name: "Аня", status: "учусь", story: "Аня плохо спит перед парами", facts: [], goals: ["высыпаться"], wheel: { ...emptyWheel(), sleep: 2, study: 4 }, need: "sleep", plan: [], createdAt: 0 };
const clean = (s: string) => s.replaceAll("Аня", "[имя]");

describe("what the AI knows on day one", () => {
  test("own words, weakest areas first, no name", () => {
    const a = aboutMe(profile, clean);
    expect(a.inTheirWords).toBe("[имя] плохо спит перед парами");
    expect(a.weakestAreasByOwnRating).toEqual(["Сон 2/10", "Учёба 4/10"]);
    expect(a.mainNeed).toBe("сон");
    expect(JSON.stringify(a)).not.toContain("Аня");
  });
  test("is part of the personal context together with the day count", () => {
    const c = personalContext([], [], [], "2026-12-09", clean, profile, 1);
    expect(c.daysWithApp).toBe(1);
    expect(c.aboutMe?.wants).toEqual(["высыпаться"]);
    expect(c.patterns).toEqual([]);
  });
});
