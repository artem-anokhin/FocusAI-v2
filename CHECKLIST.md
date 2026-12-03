# Checklist

☐ not done · ◐ partly · ☑ done and checked. "Checked by": unit = Vitest, e2e = Playwright, cmp = compare.mjs vs mockup, axe = a11y.

## 2.1 Features

| # | Feature | Status | Checked by / note |
|---|---|---|---|
| 1 | Name and plant name (default «Фоку»), change in settings | ☑ | unit (merge), cmp 01/31 |
| 2 | Warmup «Цвет и слово», saved as first mini-test result | ☑ | kept in memory, saved after consent (finishOnboarding) |
| 3 | «Расскажи о себе» text/voice, hints | ☑ | cmp 02 |
| 4 | «Я понял так»: facts/goals, editable, ≤2 questions, manual in no-AI mode | ☑ | unit (parseStory, ai), cmp 03 |
| 5 | Fallback path: one question | ☑ | e2e onboarding, cmp 09 |
| 6 | Wheel 7 spheres, prefill, one soft clarification | ☑ | unit (merge), cmp 04 |
| 7 | WHO-5, PSS-4, readiness, skippable | ☑ | unit (scales), cmp 05 |
| 8 | Map: radar, weak spot, 3 numbers; repeat in 30 days with overlay | ☑ | cmp 06/33 |
| 9 | Main and next need + why; «не совсем» → wheel | ☑ | unit (needs), cmp 07 |
| 10 | 3-step plan with sources, «общий совет», consent, help numbers | ☑ | e2e, cmp 08/10 |
| 11 | Today: date, week, stage, Minutka, Say, discovery, focus, breathe, experiment, tip of the day, habits today | ☑ | unit (tipOfDay), e2e, screenshot |
| 12 | Say: notes, reply, evening draft → yes saves / fix opens Minutka | ☑ | cmp 12 |
| 13 | Notes: by day, search, delete | ☑ | search + delete |
| 14 | Minutka step 1 | ☑ | e2e flow, cmp 13 |
| 15 | Minutka step 2, «+1 лист» | ☑ | e2e flow, screenshot |
| 16 | Focus setup: task, 2–4 micro-steps, durations, sound, phone away, «Старт за 30 секунд» | ☑ | e2e (focus), screenshot |
| 17 | Focus session: ring, pause, finish; resume on Today | ☑ | e2e (pause → resume → finish) |
| 18 | After session: 3 flow questions 1–5 | ☑ | saved with the session; build + click crawl |
| 19 | Breathe 4–6: 1/3/5 min, animation, hints, sound | ☑ | cmp 23 |
| 20 | Experiment: 7 days yes/no, compare, confirmed → instruction | ☑ | unit (experiments), cmp 17 |
| 21 | Bad day recipe | ☑ | cmp 25 |
| 22 | My instruction: list, statuses, sphere filter | ☑ | «Скоро … нужно ещё N дней» card; robust crawl |
| 23 | Discovery screen: chart, «связано · N», AI with ID, source, experiment | ☑ | unit (ai), cmp 16 |
| 24 | Week: type, 4 numbers, best day, start→now; stories + share card | ☑ | stories (5 cards, swipe/keys), share picture without personal data; screenshot |
| 25 | Chapter summary on day 30 | ☑ | unit (chapterSummary), /insights/chapter/ |
| 26 | Stats: 14/30 days charts, calendar → Minutka | ☑ | BarChart 14/30, axes, today; screenshot |
| 27 | Library: search, topics, cards with source; record format; TODO up to 24 | ☑ | 19 records in 10 topics + format fields; TODO: 5 records to 24 only with checked sources |
| 28 | Growth: 5 stages, what's open, no loss | ☑ | unit (unlocks), cmp 24 |
| 29 | Unlock by days with a gift screen; «показать всё» | ☑ | unit (giftFor), screenshot /unlocked |
| 30 | Tree mission, counter from config (stub) | ☑ | NEXT_PUBLIC_TREES_URL; empty → «партнёров ищем» |
| 31 | Me hub | ☑ | cmp 26 |
| 32 | Appearance: themes, mode, plants/backgrounds by regularity | ☑ | e2e flow (theme), cmp 27 |
| 33 | Habits: ≤5, ideas, N of 7, mark on Today | ☑ | screenshot Today |
| 34 | Goals WOOP | ☑ | cmp 29 |
| 35 | Mini-tests, trend, link with data | ☑ | unit (minitests), cmp 30 |
| 36 | «Учиться вместе» link, «Побей мой результат» | ☑ | share links in Focus and Mini-tests, prefill from URL |
| 37 | Settings incl. demo mode, about | ☑ | demo mode, «О проекте» with team |
| 38 | Demo mode: 14 days, banner, one button off and erase | ☑ | e2e (own DB, banner, exit erases it, real data kept) |
| 39 | Privacy | ☑ | cmp 32 |
| 40 | AI proxy: chain, no-AI, ID check, «Ответ AI», model log | ☑ | unit (proxy log line without text) |
| 41 | Crisis rules on device; low scores → help card | ☑ | unit (crisis, ai) |
| 42 | PWA: install, offline, update without data loss | ☑ | e2e pwa (offline reload); data in IndexedDB survives SW updates |

## Screens (cmp = compare.mjs light; dark where a mockup exists)

| Screen | Status | Note |
|---|---|---|
| 00 TabBar | ☑ | cmp |
| 01 Welcome | ☑ | |
| 02 Intro | ☑ | |
| 03 Parsed | ☑ | |
| 04 Wheel | ☑ | sphere icons |
| 05 Survey | ☑ | |
| 06 Map | ☑ | |
| 07 Needs | ☑ | |
| 08 Plan | ☑ | |
| 09 Question | ☑ | icons |
| 10 Quick plan | ☑ | |
| 11 Today | ☑ | dark ☑ |
| 12 Say | ☑ | |
| 13 Minutka | ☑ | |
| 14 Minutka 2 | ☑ | icons |
| 15 Insights | ☑ | dark ☑ |
| 16 Insight | ☑ | axes, grid, bars grow |
| 17 Experiment | ☑ | |
| 18 Week | ☑ | |
| 19 Stats | ☑ | |
| 20 Library | ☑ | |
| 21 Focus | ☑ | dark ☑ |
| 22 Focus run | ☑ | |
| 23 Breathe | ☑ | |
| 24 Growth | ☑ | |
| 25 Bad day | ☑ | |
| 26 Me | ☑ | dark ☑ |
| 27 Theme | ☑ | |
| 28 Habits | ☑ | |
| 29 Goals | ☑ | |
| 30 Tests | ☑ | |
| 31 Settings | ☑ | |
