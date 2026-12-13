import { test, expect } from "@playwright/test";

test("the newest reply stays visible above the input in a long chat", async ({ page }) => {
  await page.goto("/say/");
  const input = page.getByLabel("Напиши или скажи");
  for (let i = 1; i <= 6; i++) {
    await input.fill(`Сегодня плохо спал, заметка номер ${i}`);
    await input.press("Enter");
    await expect(page.locator(".reply")).toHaveCount(i);
  }
  await expect
    .poll(async () => {
      const reply = await page.locator(".reply").last().boundingBox();
      const form = await page.locator("form.card").boundingBox();
      return !!reply && !!form && reply.y >= 0 && reply.y + reply.height <= form.y + 1;
    })
    .toBe(true);
});
