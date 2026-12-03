import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { createHandler } from "./proxy.mjs";

// Minimal .env loader (no dependencies).
const envFile = new URL("./.env", import.meta.url);
if (existsSync(envFile))
  for (const line of readFileSync(envFile, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
  }

const handle = createHandler(process.env);
const port = Number(process.env.PORT || 8787);

createServer(async (req, res) => {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 250_000) break;
  }
  try {
    const out = await handle(req.method ?? "GET", (req.url ?? "/").split("?")[0], raw, req.headers.origin ?? "");
    res.writeHead(out.status, out.headers).end(out.body);
  } catch {
    res.writeHead(500, { "content-type": "application/json" }).end('{"error":"internal"}');
  }
}).listen(port, () => console.log(`FocusAI AI proxy on http://localhost:${port}`));
