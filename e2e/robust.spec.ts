import { test, expect, type Page } from "@playwright/test";

const ROUTES = ["/today/", "/minutka/", "/minutka/?step=2", "/say/", "/focus/", "/focus/run/?min=5&amb=rain&task=x", "/breathe/", "/experiment/", "/bad-day/",
  "/insights/", "/insights/item/?id=sleep-energy", "/insights/item/?id=nope", "/insights/week/", "/insights/stats/", "/insights/library/",
  "/growth/", "/me/", "/me/map/", "/me/theme/", "/me/habits/", "/me/goals/", "/me/tests/", "/me/notes/", "/me/settings/", "/me/privacy/", "/me/help/",
  "/onboarding/welcome/", "/onboarding/intro/", "/onboarding/parsed/", "/onboarding/wheel/", "/onboarding/survey/", "/onboarding/map/", "/onboarding/needs/", "/onboarding/plan/", "/onboarding/question/", "/onboarding/quick-plan/", "/"];

async function crawl(page: Page) {
  const errors: string[] = [];
  let at = "";
  page.on("pageerror", (e) => errors.push(`${at} ${e.message}`));
  page.on("console", (m) => m.type() === "error" && !/favicon|Failed to load resource/.test(m.text()) && errors.push(`${at} console: ${m.text().slice(0, 160)}`));
  for (const r of ROUTES) {
    at = r;
    await page.goto(r);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(200);
    if (await page.getByText(/Application error|Unhandled Runtime Error/).count()) errors.push(`${r} error screen`);
  }
  return errors;
}

/** Records shaped like old versions: most fields missing or of the wrong type. */
async function seedLegacy(page: Page) {
  await page.goto("/dev/seed/");
  await page.waitForSelector("[data-seeded]");
  await page.evaluate(async () => {
    const open = indexedDB.open("focusai");
    const db: IDBDatabase = await new Promise((ok) => (open.onsuccess = () => ok(open.result)));
    const day = (i: number) => { const d = new Date(); d.setDate(d.getDate() - i); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
    const put = (store: string, rows: unknown[]) => { const tx = db.transaction(store, "readwrite"); for (const r of rows) tx.objectStore(store).put(r); return new Promise((ok) => (tx.oncomplete = ok)); };
    await put("checkins", [{ date: day(0) }, { date: day(1), energy: 5, tags: "x" }, { date: day(2), savedAt: 1, states: null, sleepHours: "7" }, { date: day(40), tags: null }]);
    await put("notes", [{ id: 99901, text: null }, { id: 99902 }]);
    await put("experiments", [{ id: 99901, status: "active" }, { id: 99902, status: "done", startDate: day(9) }]);
    await put("habits", [{ id: 99901 }, { id: 99902, title: "x", done: null }]);
    await put("goals", [{ id: 99901 }, { id: 99902, wish: "x", steps: null }]);
    await put("tests", [{ id: 99901 }, { id: 99902, kind: "reaction" }]);
    await put("focus", [{ id: 99901 }]);
    await put("meta", [{ key: "profile", value: { name: 5 } }, { key: "startMap", value: {} }, { key: "settings", value: { theme: "zzz" } }]);
  });
}

test.describe.configure({ timeout: 180_000 });

test("every screen opens with an empty database", async ({ page }) => {
  expect(await crawl(page)).toEqual([]);
});

test("every screen opens with demo data", async ({ page }) => {
  await page.goto("/dev/seed/");
  await page.waitForSelector("[data-seeded]");
  expect(await crawl(page)).toEqual([]);
});

test("every screen survives old or broken records", async ({ page }) => {
  await seedLegacy(page);
  expect(await crawl(page)).toEqual([]);
});
