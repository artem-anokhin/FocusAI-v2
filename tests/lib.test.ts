import { spearman, ranks, findDiscoveries, MIN_DAYS } from "@/lib/discoveries";
import { isUnlocked, markedDays, nextUnlock } from "@/lib/unlocks";
import { who5Score, pss4Score, needsHelpCard } from "@/lib/scales";
import { mainNeed } from "@/lib/needs";
import { mergeOnboarding, clarifyingQuestions, toSaved } from "@/lib/merge";
import { hasCrisisWording } from "@/lib/crisis";
import { emptyWheel } from "@/lib/spheres";
import type { Checkin } from "@/lib/types";

describe("spearman", () => {
  test("ranks with ties", () => expect(ranks([10, 20, 20, 30])).toEqual([1, 2.5, 2.5, 4]));
  test("perfect monotonic", () => expect(spearman([1, 2, 3, 4], [10, 20, 30, 100])).toBeCloseTo(1));
  test("inverse", () => expect(spearman([1, 2, 3, 4], [4, 3, 2, 1])).toBeCloseTo(-1));
  test("no variance → null", () => expect(spearman([1, 1, 1], [1, 2, 3])).toBeNull());
});

const day = (i: number, sleep: number, energy: -1 | 0 | 1): Checkin => ({ date: `2026-11-${String(i + 1).padStart(2, "0")}`, tags: [], sleepHours: sleep, energy, savedAt: 0 });

describe("discoveries", () => {
  test("need at least 7 days", () => {
    const six = Array.from({ length: 6 }, (_, i) => day(i, i % 2 ? 8 : 5, i % 2 ? 1 : -1));
    expect(findDiscoveries(six)).toEqual([]);
  });
  test("finds linked factor with day count and 'связан' wording", () => {
    const data = Array.from({ length: 10 }, (_, i) => day(i, i % 2 ? 8 : 5, i % 2 ? 1 : -1));
    const d = findDiscoveries(data);
    expect(d[0]).toMatchObject({ id: "sleep-energy", days: 10, positive: true });
    expect(d[0]!.text).toMatch(/связан/);
    expect(d[0]!.text).not.toMatch(/вызыва/);
    expect(MIN_DAYS).toBe(7);
  });
});

describe("unlocks", () => {
  test("by marked days", () => {
    expect(isUnlocked("minutka", 0)).toBe(true);
    expect(isUnlocked("tests", 2)).toBe(false);
    expect(isUnlocked("tests", 3)).toBe(true);
    expect(isUnlocked("discoveries", 7)).toBe(true);
    expect(isUnlocked("habits", 13)).toBe(false);
    expect(isUnlocked("chapter", 1, true)).toBe(true);
    expect(nextUnlock(3)).toEqual({ day: 7, features: ["discoveries", "experiment"] });
  });
  test("counts unique days, not streaks", () => expect(markedDays([{ date: "a" }, { date: "a" }, { date: "c" }])).toBe(2));
});

describe("scales", () => {
  test("WHO-5 0–100", () => {
    expect(who5Score([5, 5, 5, 5, 5])).toBe(100);
    expect(who5Score([2, 2, 2, 2, 3])).toBe(44);
    expect(who5Score([1, 2])).toBeNull();
  });
  test("PSS-4 0–16 with reversed items 2 and 3", () => {
    expect(pss4Score([4, 0, 0, 4])).toBe(16);
    expect(pss4Score([0, 4, 4, 0])).toBe(0);
  });
  test("help card rule", () => {
    expect(needsHelpCard({ who5: 20 })).toBe(true);
    expect(needsHelpCard({ who5: 60, pss4: 5 })).toBe(false);
  });
});

describe("main need", () => {
  test("high stress wins", () => expect(mainNeed(emptyWheel(), { pss4: 12 })).toBe("calm"));
  test("weakest sphere, ties by order", () => expect(mainNeed({ ...emptyWheel(), rest: 3, activity: 3, sleep: 4 })).toBe("rest"));
});

describe("merge", () => {
  test("user > story, ai never stored", () => {
    const m = mergeOnboarding({ story: { status: "учусь", sleep: 5 }, user: { sleep: 4 }, ai: { mood: "low" } });
    expect(m.sleep).toEqual({ value: 4, source: "user" });
    expect(m.status).toEqual({ value: "учусь", source: "story" });
    expect(m.mood).toBeUndefined();
    expect(toSaved(m, [])).toEqual({ sleep: 4 });
    expect(toSaved(m, ["status"])).toEqual({ sleep: 4, status: "учусь" });
  });
  test("at most two questions about unknown fields", () => {
    const q = clarifyingQuestions({ a: 1 }, [{ field: "a", question: "A?" }, { field: "b", question: "B?" }, { field: "c", question: "C?" }, { field: "d", question: "D?" }]);
    expect(q).toEqual(["B?", "C?"]);
  });
});

describe("crisis", () => {
  test("catches wording", () => {
    expect(hasCrisisWording("Я не хочу больше жить...")).toBe(true);
    expect(hasCrisisWording("Всё, хочу исчезнуть")).toBe(true);
    expect(hasCrisisWording("Устал, хочу спать")).toBe(false);
  });
});

import { parseStoryLocal } from "@/lib/parseStory";
test("local story parser takes only clear facts", () => {
  const p = parseStoryLocal("Меня зовут Артём, учусь на втором курсе и работаю. Сплю часов 5–6, засиживаемся до ночи. Хочу ходить в зал, но руки не доходят.");
  expect(p.name).toBe("Артём");
  expect(p.items.find((i) => i.label === "Кто ты")?.value).toBe("Артём · 2 курс · учёба + работа");
  expect(p.items.find((i) => i.label === "Сон · факт")?.value).toMatch(/5–6/);
  expect(p.goals[0]).toMatch(/ходить в зал/);
  expect(p.storyWheel.activity).toBe(3);
  expect(p.ai).toBe(false);
});

import { findDiscoveries as fd } from "@/lib/discoveries";
test("discoveries tolerate check-ins without tags", () => {
  const rows = Array.from({ length: 10 }, (_, i) => ({ date: `2026-11-${String(i + 10)}`, savedAt: 0, sleepHours: i % 2 ? 8 : 5, energy: (i % 2 ? 1 : -1) as -1 | 1 })) as unknown as Parameters<typeof fd>[0];
  expect(() => fd(rows)).not.toThrow();
});

import { checkinHasData } from "@/lib/db";
describe("checkinHasData", () => {
  test("empty checkin has no data", () => expect(checkinHasData({ date: "d", tags: [], savedAt: 0 })).toBe(false));
  test("single field counts", () => {
    expect(checkinHasData({ date: "d", tags: [], savedAt: 0, sleepHours: 5 })).toBe(true);
    expect(checkinHasData({ date: "d", tags: ["вечер"], savedAt: 0 })).toBe(true);
    expect(checkinHasData({ date: "d", tags: [], savedAt: 0, moved: false })).toBe(true);
  });
});
