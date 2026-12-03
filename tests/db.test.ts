import { db, write, giveConsent, saveCheckin, exportAll, importAll, deleteAll, ConsentRequired, hasConsent } from "@/lib/db";

beforeEach(async () => {
  await deleteAll();
});

test("nothing is written before consent", async () => {
  await expect(saveCheckin({ date: "2026-12-01", tags: [], savedAt: 1 })).rejects.toBeInstanceOf(ConsentRequired);
  expect(await db.checkins.count()).toBe(0);
  await expect(write(() => db.notes.add({ at: 1, text: "x" }))).rejects.toBeInstanceOf(ConsentRequired);
});

test("export → delete → import round trip", async () => {
  await giveConsent({ version: 1, ai: false });
  await saveCheckin({ date: "2026-12-01", tags: ["#спорт"], energy: 1, savedAt: 1 });
  const file = await exportAll();
  await deleteAll();
  expect(await hasConsent()).toBe(false);
  expect(await db.checkins.count()).toBe(0);
  await importAll(JSON.parse(JSON.stringify(file)));
  expect(await db.checkins.get("2026-12-01")).toMatchObject({ energy: 1 });
  await expect(importAll({ app: "other" })).rejects.toThrow();
});

test("old or broken records are read in the current shape", async () => {
  const { db, getMeta } = await import("@/lib/db");
  await db.checkins.put({ date: "2026-01-01", tags: "x", energy: 5, sleepHours: "7" } as never);
  await db.goals.put({ id: 77, steps: null } as never);
  await db.meta.put({ key: "settings", value: { theme: "zzz" } } as never);
  expect(await db.checkins.get("2026-01-01")).toEqual({ date: "2026-01-01", tags: ["x"], sleepHours: 7, savedAt: 0 });
  expect((await db.goals.get(77))?.steps).toEqual([]);
  expect((await getMeta("settings"))?.theme).toBe("d");
});
