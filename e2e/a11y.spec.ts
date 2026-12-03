import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const PAGES = ["/onboarding/welcome/", "/onboarding/wheel/?demo=1", "/onboarding/map/?demo=1", "/today/", "/minutka/", "/say/", "/focus/", "/breathe/", "/experiment/", "/bad-day/", "/insights/", "/insights/week/", "/insights/stats/", "/insights/library/", "/growth/", "/me/", "/me/theme/", "/me/habits/", "/me/goals/", "/me/tests/", "/me/settings/", "/me/privacy/", "/me/help/"];

for (const mode of ["light", "dark"] as const)
  test(`axe: no violations (${mode})`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto("/dev/seed/");
    await page.waitForSelector("[data-seeded]");
    const problems: string[] = [];
    for (const p of PAGES) {
      await page.goto(`${p}${p.includes("?") ? "&" : "?"}mode=${mode}`);
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(150);
      const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      for (const v of r.violations) problems.push(`${p} ${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
    }
    expect(problems).toEqual([]);
  });
