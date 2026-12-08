# FocusAI AI proxy

Small Node server (no dependencies, only `fetch`) between the app and Gemini. The `GEMINI_API_KEY` lives only here.

## Endpoints
- `POST /parse-story` `{ text, kb }` → facts and goals from the story (JSON), ≤ 2 clarifying questions.
- `POST /day-draft` `{ texts, kb }` → evening draft of the day.
- `POST /explain` `{ discovery, kb }` → explanation of a discovery.
- `GET /health`.

Each request writes one log line to stdout: time, endpoint, model (or "no-ai (templates)"), milliseconds — never the text.

Every answer must contain `cardId` from the knowledge base sent in `kb`; the app checks that the card exists and otherwise uses templates.
The app removes the name and runs the crisis rules before any request.

Model chain: `GEMINI_MODELS` (comma-separated). On `429`: per-minute limit → pause and one retry; daily limit → next model.
When every model is exhausted the proxy answers `503 {"fallback": true}` and the app switches to no-AI mode (templates).
Upstream calls time out after 20 s; the whole chain fits into 40 s (client aborts at 45 s).
Pilot guardrails: `DAILY_LIMIT` (default 30) AI requests per anonymous device id per UTC day → `429 {"fallback": true, "reason": "daily-limit"}`;
`ALLOWED_ORIGIN` default is the app + local dev (no open `*`); identical `/reply` and `/day-draft` bodies are cached in memory;
the prompt carries only the top relevant KB records in full plus the full id list (client still rejects unknown `cardId`).
Limits and cache are per instance and reset on cold start — fine for the pilot, revisit with shared storage if scaled.

## Run locally
```bash
cd ai-proxy
cp .env.example .env      # put GEMINI_API_KEY there; .env is git-ignored
node server.mjs           # http://localhost:8787
```
In the app: `NEXT_PUBLIC_AI_PROXY_URL=http://localhost:8787 npm run dev` (empty → no-AI mode).

## Deployed
- Proxy: https://focusai-ai-proxy.vercel.app (Vercel project `focusai-ai-proxy`, runs `server.mjs`). Env: `GEMINI_API_KEY` (secret, set in the Vercel dashboard), `GEMINI_MODELS=gemini-3.5-flash-lite,gemini-3.5-flash` (gemini-2.5 is closed for new keys), `ALLOWED_ORIGIN=https://focusai-v2.vercel.app`.
- App: https://focusai-v2.vercel.app with `NEXT_PUBLIC_AI_PROXY_URL=https://focusai-ai-proxy.vercel.app`.
- Redeploy: `npx vercel deploy --prod` in `ai-proxy/` (proxy) or the project root (app).

## Deploy elsewhere
Any Node 20+ host works (Render, Railway, Fly.io, a VPS):
1. Deploy this folder; start command `node server.mjs`.
2. Set env: `GEMINI_API_KEY`, `GEMINI_MODELS`, `ALLOWED_ORIGIN` (the app's URL), `PORT` if the host requires it.
3. Build the app with `NEXT_PUBLIC_AI_PROXY_URL=https://<proxy-host>`.
