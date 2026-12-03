import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
const [out, ...imgs] = process.argv.slice(2);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 400 * imgs.length, height: 850 } });
await p.setContent(`<body style="margin:0;display:flex;gap:10px;background:#888">${imgs.map((i) => `<img src="data:image/png;base64,${readFileSync(i).toString("base64")}" style="width:390px;height:844px">`).join("")}</body>`);
await p.screenshot({ path: out });
await b.close();
