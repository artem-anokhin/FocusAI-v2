import { test, expect } from "@playwright/test";

const WIDTHS = [360, 768, 1280];

for (const width of WIDTHS) {
  test(`library has no horizontal scroll at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/insights/library/");
    await expect(page.getByRole("region", { name: "Статьи базы знаний" })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test("article cards use one column on a phone and two on a tablet", async ({ page }) => {
  const columns = async () => {
    const xs = await page.locator("section[aria-label='Статьи базы знаний'] > a").evaluateAll((els) => els.slice(0, 4).map((e) => Math.round(e.getBoundingClientRect().x)));
    return new Set(xs).size;
  };
  await page.setViewportSize({ width: 360, height: 900 });
  await page.goto("/insights/library/");
  expect(await columns()).toBe(1);
  await page.setViewportSize({ width: 768, height: 900 });
  await expect.poll(columns).toBe(2);
});

test("the about page links to the source code in the footer", async ({ page }) => {
  await page.goto("/me/about/");
  await expect(page.locator("footer").getByRole("link", { name: "Исходный код на GitHub" })).toHaveAttribute("href", /github\.com\/artem-anokhin\/FocusAI-v2/);
});
