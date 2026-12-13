# FocusAI v2

A mobile-first web app (PWA) that helps students notice what affects their sleep, energy and study, and try small experiments to improve it. The student spends about a minute a day, the app finds patterns, and an AI helper named Foku answers in plain words. All personal records stay on the device.

- Live site: https://focusai-v2.vercel.app
- Source code: https://github.com/artem-anokhin/FocusAI-v2
- Author: Artem Anokhin

## Purpose

Students often feel tired and overloaded but cannot tell why. FocusAI turns a short daily check-in into clear observations (for example, "on days with less than 6 hours of sleep, focus drops") and suggests one small, safe experiment at a time.

## Features

- First start: the student tells their story in free words; the AI turns it into a map of life areas and a first weekly plan.
- Daily one-minute check-in: energy, tension, sleep time, short tags.
- Chat with Foku: replies use the day's context and a built-in knowledge base with sources.
- Experiments, focus timer with ambient sound, and breathing exercises.
- Discoveries, weekly summary and statistics built from the student's own data.
- Growth: a plant that grows with regular care.
- Short validated scales (WHO-5, PSS-4) and a crisis mode that works on the device without any AI.
- Works offline, installs on a phone, light and dark themes.

## Technologies

Next.js (App Router, static export), React, TypeScript, Tailwind CSS v4, Dexie (IndexedDB), Vitest, Playwright, ESLint. The AI proxy is a small Node server, the optional encrypted backup service uses FastAPI and PostgreSQL (`backend/`).

## Project structure

```
src/app          pages (one folder per route)
src/components   reusable components; src/components/ui holds the basic kit
src/lib          data layer, AI client, rules, calculations
tests            unit tests (Vitest)
e2e              browser tests (Playwright)
ai-proxy         server between the app and the language model
backend          encrypted backup service
docs             product notes
```

## Local installation

```bash
npm install
npm run dev                      # http://localhost:3000 (no-AI mode)
npm run build && npm run serve   # static build at http://localhost:4173
npm run typecheck && npm run lint && npm test && npm run e2e
npm run shots                    # screenshots of every screen into shots/
```

Demo data: open `/dev/seed/` (or Settings, Demo mode). Theme kit: `/dev/kit/`.

## AI

Start the proxy (see `ai-proxy/README.md`), then run `NEXT_PUBLIC_AI_PROXY_URL=http://localhost:8787 npm run dev`. If the variable is empty, the app answers with templates and keeps working.

## Deployment

The `main` branch is deployed to Vercel. Redeploy with `npx vercel deploy --prod` in the project root; the AI proxy is deployed separately from `ai-proxy/`.
