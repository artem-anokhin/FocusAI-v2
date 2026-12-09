import { test, expect } from "@playwright/test";

test("nothing is stored until consent, then onboarding lands on Today", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/onboarding\/welcome/);
  await page.getByLabel("Как назовём росток?").fill("Фоку");
  await page.getByRole("link", { name: /Рассказать о себе подробнее/ }).click();
  await page.getByLabel("Твой рассказ").fill("Меня зовут Артём, учусь на втором курсе. Сплю часов 5–6. Хочу ходить в зал, но руки не доходят.");
  await page.getByRole("button", { name: "Готово" }).click();
  await expect(page.getByRole("heading", { name: "Я понял так" })).toBeVisible();
  await expect(page.getByText("Артём · 2 курс · учёба")).toBeVisible();
  await page.getByRole("link", { name: "Верно, дальше" }).click();
  await page.getByRole("slider", { name: "Отдых" }).fill("2");
  await page.getByRole("link", { name: "Дальше" }).click();
  for (let i = 0; i < 5; i++) await page.getByRole("radio", { name: "Иногда" }).click();
  for (let i = 0; i < 4; i++) await page.getByRole("radio", { name: "Иногда" }).click();
  await page.getByRole("radio", { name: "7" }).click();
  const dbs = await page.evaluate(async () => {
    const r = indexedDB.open("focusai");
    return new Promise<number>((ok) => (r.onsuccess = () => r.result.transaction("meta").objectStore("meta").count().onsuccess = (e) => ok((e.target as IDBRequest<number>).result)));
  });
  expect(dbs).toBe(0);
  await page.getByRole("link", { name: "Дальше" }).click();
  await expect(page.getByRole("img", { name: /Радар/ })).toBeVisible();
  await page.getByRole("link", { name: "Что мне сейчас нужно?" }).click();
  await page.getByRole("link", { name: "Да, собрать план" }).click();
  await page.getByRole("button", { name: "Посадить росток" }).click();
  await expect(page).toHaveURL(/\/today\/$/);
});
