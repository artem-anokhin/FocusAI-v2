import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";

const base = process.env.BASE_URL ?? "http://localhost:4173";
const only = process.argv.slice(2);
const routes = [
  ["01-welcome", "/onboarding/welcome/"], ["02-intro", "/onboarding/intro/"], ["03-parsed", "/onboarding/parsed/?demo=1"],
  ["04-wheel", "/onboarding/wheel/?demo=1"], ["05-survey", "/onboarding/survey/?demo=1"], ["06-map", "/onboarding/map/?demo=1"],
  ["07-needs", "/onboarding/needs/?demo=1"], ["08-plan", "/onboarding/plan/?demo=1"], ["09-question", "/onboarding/question/"],
  ["10-quick-plan", "/onboarding/quick-plan/?demo=1"], ["11-today", "/today/"], ["12-say", "/say/"], ["13-minutka", "/minutka/"],
  ["14-minutka2", "/minutka/?step=2"], ["15-insights", "/insights/"], ["16-insight", "/insights/item/?id=sleep-energy"],
  ["17-experiment", "/experiment/"], ["18-week", "/insights/week/"], ["19-stats", "/insights/stats/"], ["20-library", "/insights/library/"],
  ["21-focus", "/focus/"], ["22-focus-run", "/focus/run/?min=25&amb=rain&task=Конспект по статистике&demo=1"], ["23-breathe", "/breathe/"], ["24-growth", "/growth/"],
  ["25-bad-day", "/bad-day/"], ["26-me", "/me/"], ["27-theme", "/me/theme/"], ["28-habits", "/me/habits/"], ["29-goals", "/me/goals/"],
  ["30-tests", "/me/tests/"], ["31-settings", "/me/settings/"], ["32-privacy", "/me/privacy/"], ["33-map", "/me/map/"], ["kit", "/dev/kit/"],
];

let server;
try {
  await fetch(base);
} catch {
  server = spawn("node", ["scripts/serve.mjs"], { stdio: "ignore" });
  await new Promise((r) => setTimeout(r, 800));
}
await mkdir("shots", { recursive: true });
const browser = await chromium.launch();
for (const mode of ["light", "dark"]) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, colorScheme: mode });
  const page = await ctx.newPage();
  await page.goto(`${base}/dev/seed/`);
  await page.waitForSelector("[data-seeded]");
  for (const [name, path] of routes) {
    if (only.length && !only.some((o) => name.includes(o))) continue;
    const sep = path.includes("?") ? "&" : "?";
    await page.goto(`${base}${path}${sep}mode=${mode}`);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(300);
    await page.screenshot({ path: `shots/${name}-${mode}.png` });
  }
  await ctx.close();
}
await browser.close();
server?.kill();
console.log("shots/ done");
