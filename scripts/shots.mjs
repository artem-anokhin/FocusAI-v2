import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { routes } from "./routes.mjs";

const base = process.env.BASE_URL ?? "http://localhost:4173";
const only = process.argv.slice(2);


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
