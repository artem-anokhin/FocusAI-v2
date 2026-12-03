import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { gzipSync } from "node:zlib";

const root = join(process.cwd(), "out");
const port = Number(process.env.PORT ?? 4173);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".txt": "text/plain" };

async function resolve(path) {
  const file = normalize(join(root, decodeURIComponent(path.split("?")[0])));
  if (!file.startsWith(root)) return null;
  try {
    const s = await stat(file);
    return s.isDirectory() ? join(file, "index.html") : file;
  } catch {
    return null;
  }
}

createServer(async (req, res) => {
  const file = (await resolve(req.url ?? "/")) ?? join(root, "404.html");
  try {
    let body = await readFile(file);
    const type = types[extname(file)] ?? "application/octet-stream";
    const headers = { "content-type": type };
    // Like any real static host: compress text, cache hashed assets.
    if (/text|javascript|json|svg/.test(type) && /gzip/.test(req.headers["accept-encoding"] ?? "")) {
      body = gzipSync(body);
      headers["content-encoding"] = "gzip";
    }
    if (req.url?.startsWith("/_next/static/")) headers["cache-control"] = "public, max-age=31536000, immutable";
    res.writeHead(file.endsWith("404.html") && !req.url?.includes("404") ? 404 : 200, headers);
    res.end(body);
  } catch {
    res.writeHead(404).end("not found");
  }
}).listen(port, () => console.log(`http://localhost:${port}`));
