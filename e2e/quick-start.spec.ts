import { test, expect } from "@playwright/test";

test("quick start: three taps from the first screen to Today", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Быстрый старт/ }).click();
  await page.getByRole("checkbox", { name: /Фокус/ }).click();
  await page.getByRole("link", { name: "Дальше" }).click();
  await page.getByRole("button", { name: "Посадить росток" }).click();
  await expect(page).toHaveURL(/\/today\/$/);
});
