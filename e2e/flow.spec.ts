import { test, expect, type Page } from "@playwright/test";

async function onboard(page: Page) {
  await page.goto("/onboarding/question/");
  await page.getByRole("checkbox", { name: /Сон/ }).click();
  await page.getByRole("link", { name: "Дальше" }).click();
  await page.getByRole("button", { name: "Посадить росток" }).click();
  await expect(page).toHaveURL(/\/today\/$/);
}

/** Past days as if marked earlier (sleep 7+ goes with better energy). */
async function seedPast(page: Page) {
  await page.evaluate(async () => {
    const open = indexedDB.open("focusai");
    const db: IDBDatabase = await new Promise((ok) => (open.onsuccess = () => ok(open.result)));
    const tx = db.transaction("checkins", "readwrite");
    for (let i = 1; i <= 9; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const good = i % 2 === 0;
      tx.objectStore("checkins").put({ date: key, tags: [], sleepHours: good ? 8 : 5, energy: good ? 1 : -1, savedAt: d.getTime() });
    }
    await new Promise((ok) => (tx.oncomplete = ok));
  });
  await page.reload(); // Dexie's live-query cache only sees writes made through Dexie
}

test("onboarding → Minutka → discovery → experiment → theme", async ({ page }) => {
  await onboard(page);
  await seedPast(page);

  await page.getByRole("link", { name: "Отметить" }).click();
  await page.getByRole("radio", { name: "Лучше" }).click();
  await page.getByRole("button", { name: "Дальше: 7 сфер" }).click();
  await page.getByRole("button", { name: /Сон/ }).click();
  await page.getByRole("radio", { name: "8" }).click();
  await page.getByRole("button", { name: "Сохранить день · +1 лист" }).click();
  await expect(page.getByText("День отмечен. Спасибо!")).toBeVisible();

  await page.getByRole("link", { name: /Новое открытие/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("связан");
  await expect(page.getByText(/не является медицинской консультацией/)).toBeVisible();

  await page.getByRole("link", { name: "Проверить экспериментом" }).click();
  await page.locator("main button.card, main button").filter({ hasText: /до 00:30|Ложиться/i }).first().click();
  await page.getByRole("radio", { name: /^Да/ }).click();
  await expect(page.getByRole("radio", { name: /^Да/ })).toHaveAttribute("aria-checked", "true");

  await page.goto("/me/theme/");
  await page.getByRole("radio", { name: /Сад и небо/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "c");
  await page.getByRole("radio", { name: "Тёмная" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("focusai-theme") ?? "{}").mode === "dark"); // saved
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "c");
  await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
});

test("quiet focus: 30-second start, pause, resume from Today, flow questions", async ({ page }) => {
  await onboard(page);
  await page.goto("/focus/");
  await page.getByLabel("Что делаешь?").fill("Конспект");
  await page.getByRole("link", { name: "Начать · 25 минут" }).click();
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: "Пауза" }).click();
  await page.waitForTimeout(300);
  await page.goto("/today/");
  await page.getByRole("link", { name: /Вернуться к прерванной задаче/ }).click();
  await expect(page.getByRole("heading", { name: "Конспект" })).toBeVisible();
  await page.getByRole("button", { name: "Завершить" }).click();
  await expect(page).toHaveURL(/\/today\/$/);
  await expect(page.getByRole("link", { name: /Вернуться к прерванной задаче/ })).toHaveCount(0);
});

test("demo mode uses its own data and erases it on exit; real data stays", async ({ page }) => {
  await onboard(page);
  await page.goto("/me/settings/");
  await page.getByRole("switch", { name: "Демо-режим" }).click();
  await expect(page.getByRole("button", { name: "Выйти и стереть" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Новое открытие|Сон 7\+/ }).first()).toBeVisible({ timeout: 15000 });
  await page.getByRole("button", { name: "Выйти и стереть" }).click();
  await expect(page).toHaveURL(/\/me\/settings\/$/);
  await expect(page.getByRole("button", { name: "Выйти и стереть" })).toHaveCount(0);
  const dbs = await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name));
  expect(dbs).not.toContain("focusai-demo");
  await page.goto("/today/");
  await expect(page.getByText("Первые открытия — с 7-го дня")).toBeVisible();
});

test("export and delete everything", async ({ page }) => {
  await onboard(page);
  await page.goto("/me/settings/");
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: /Экспорт в файл/ }).click();
  expect((await dl).suggestedFilename()).toMatch(/\.json$/);
  page.on("dialog", (d) => void d.accept());
  await page.getByRole("button", { name: "Удалить всё" }).click();
  await expect(page).toHaveURL(/onboarding|\/$/);
});
