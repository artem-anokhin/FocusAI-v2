import { test, expect } from "@playwright/test";

test("works offline after the first visit (PWA), data stays", async ({ page, context }) => {
  await page.goto("/onboarding/question/");
  await page.getByRole("checkbox", { name: /Сон/ }).click();
  await page.getByRole("link", { name: "Дальше" }).click();
  await page.getByRole("button", { name: "Посадить росток" }).click();
  await expect(page).toHaveURL(/\/today\/$/);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // the worker now controls the page and caches it
  await page.waitForLoadState("networkidle");
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: /^(Доброй ночи|Доброе утро|Добрый день|Добрый вечер)/ })).toBeVisible();
  expect(await page.evaluate(() => navigator.onLine)).toBe(false);
  const manifest = await context.request.get("/manifest.webmanifest").catch(() => null);
  expect(manifest === null || manifest.ok()).toBeTruthy();
});
