// Mockup ↔ app, side by side: compare/<screen>[-dark].png. Usage: node scripts/compare.mjs [filter...] [--dark]
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { routes } from "./routes.mjs";

const MOCKS = process.env.MOCKS ?? `${homedir()}/Downloads/FocusAI-site/design-v2/screens`;
const base = process.env.BASE_URL ?? "http://localhost:4173";
const args = process.argv.slice(2);
const dark = args.includes("--dark");
const only = args.filter((a) => !a.startsWith("--"));
const mode = dark ? "dark" : "light";
const files = readdirSync(`${MOCKS}/${mode}`).filter((f) => f.endsWith(".html"));

let server;
try {
  await fetch(base);
} catch {
  server = spawn("node", ["scripts/serve.mjs"], { stdio: "ignore" });
  await new Promise((r) => setTimeout(r, 800));
}
mkdirSync("compare", { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: mode });
const page = await ctx.newPage();
await page.goto(`${base}/dev/seed/`);
await page.waitForSelector("[data-seeded]");
const sheet = await browser.newPage({ viewport: { width: 800, height: 870 } });

for (const [name, path] of routes) {
  const num = name.slice(0, 2);
  const DARK = { "11-today": "Today.html", "15-insights": "Insights.html", "21-focus": "Focus.html", "26-me": "Me.html" };
  const mock = dark ? DARK[name] : files.find((f) => f.startsWith(num + "-"));
  if (!mock || (only.length && !only.some((o) => name.includes(o)))) continue;
  const m = await page.context().newPage();
  await m.goto(`file://${MOCKS}/${mode}/${mock}`);
  await m.waitForTimeout(400);
  const a = (await m.screenshot()).toString("base64");
  await m.close();
  await page.goto(`${base}${path}${path.includes("?") ? "&" : "?"}mode=${mode}`);
  await page.waitForTimeout(700);
  const b = (await page.screenshot()).toString("base64");
  await sheet.setContent(`<body style="margin:0;display:flex;gap:20px;background:#777;font:12px sans-serif;color:#fff"><div>макет<img src="data:image/png;base64,${a}" style="display:block;width:390px"></div><div>приложение<img src="data:image/png;base64,${b}" style="display:block;width:390px"></div></body>`);
  const out = `compare/${name}${dark ? "-dark" : ""}.png`;
  await sheet.screenshot({ path: out });
  console.log(out);
}
await browser.close();
server?.kill();
if (!existsSync("compare")) process.exit(1);
