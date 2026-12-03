import { test, expect } from "@playwright/test";

const SCREENS = ["/today/", "/minutka/", "/minutka/?step=2", "/say/", "/focus/", "/breathe/", "/experiment/", "/bad-day/", "/insights/", "/insights/item/?id=sleep-energy", "/insights/week/", "/insights/stats/", "/insights/library/",
  "/growth/", "/me/", "/me/theme/", "/me/habits/", "/me/goals/", "/me/tests/", "/me/notes/", "/me/settings/", "/me/help/", "/onboarding/question/", "/onboarding/wheel/?demo=1", "/onboarding/survey/?demo=1", "/onboarding/needs/?demo=1"];
const SKIP = /Удалить|Стереть|Импорт|Перенести|Экспорт|календар|Пройти|Начать|Старт/i;

test("pressing every button on every screen causes no errors", async ({ page }) => {
  test.setTimeout(600_000);
  await page.goto("/dev/seed/");
  await page.waitForSelector("[data-seeded]");
  const errors: string[] = [];
  let at = "";
  page.on("pageerror", (e) => errors.push(`${at} ${e.message}`));
  page.on("dialog", (d) => void d.dismiss());
  for (const s of SCREENS) {
    await page.goto(s);
    await page.waitForLoadState("networkidle");
    const n = await page.locator("button:visible, [role=radio]:visible, [role=switch]:visible").count();
    for (let i = 0; i < n; i++) {
      if (!page.url().includes(s.split("?")[0]!)) {
        await page.goto(s);
        await page.waitForLoadState("networkidle");
      }
      const el = page.locator("button:visible, [role=radio]:visible, [role=switch]:visible").nth(i);
      if (!(await el.count())) break;
      const name = ((await el.getAttribute("aria-label")) ?? "") + (await el.innerText().catch(() => ""));
      if (SKIP.test(name) || (await el.isDisabled())) continue;
      at = `${s} [${name.trim().slice(0, 30)}]`;
      await el.click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(120);
    }
  }
  expect(errors).toEqual([]);
});
