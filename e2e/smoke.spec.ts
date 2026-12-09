import { test, expect } from "@playwright/test";

test("tab bar navigates between sections", async ({ page }) => {
  await page.goto("/today/");
  const nav = page.getByRole("navigation", { name: "Главное меню" });
  await nav.getByRole("link", { name: "Инструкция" }).click();
  await expect(page).toHaveURL(/\/insights\/$/);
  await page.getByRole("navigation", { name: "Разделы инструкции" }).getByRole("link", { name: "Неделя" }).click();
  await expect(page).toHaveURL(/\/insights\/week\/$/);
  await nav.getByRole("link", { name: "Скажи" }).click();
  await expect(page).toHaveURL(/\/say\/$/);
  await page.getByRole("link", { name: "Назад" }).click();
  await nav.getByRole("link", { name: "Рост" }).click();
  await expect(page).toHaveURL(/\/growth\/$/);
  await nav.getByRole("link", { name: "Профиль", exact: true }).click();
  await expect(nav.getByRole("link", { name: "Профиль", exact: true })).toHaveAttribute("aria-current", "page");
});
