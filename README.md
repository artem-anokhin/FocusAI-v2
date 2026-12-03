# FocusAI v2

Next.js (static export, PWA) · TypeScript · Tailwind v4 · Dexie. Data stays on the device.

```bash
npm install
npm run dev                      # http://localhost:3000 (no-AI mode)
npm run build && npm run serve   # static build at http://localhost:4173
npm run typecheck && npm run lint && npm test && npm run e2e
npm run shots                    # screenshots of every screen → shots/
```
Demo data: open `/dev/seed/`. Theme kit: `/dev/kit/`.

AI: start the proxy (see `ai-proxy/README.md`), then run `NEXT_PUBLIC_AI_PROXY_URL=http://localhost:8787 npm run dev`. If that variable is empty, the app uses templates.
