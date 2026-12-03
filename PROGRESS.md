# Progress
All stages of the main prompt are done; CHECKLIST.md has no open items (TODOs below are waiting for the team).
Last full run: typecheck, lint, 42 unit tests, build, 13 e2e (flow, focus, demo, export/delete, PWA offline, axe light+dark, crawl, clicks) — green.
Lighthouse mobile: performance 90–98, accessibility 100 on main screens.

TODO (team decisions):
- WHO-5 / PSS-4 item texts and thresholds (src/lib/scales.ts) — check with the psychologist and the licence.
- Character and plant/background graphics — placeholders: <Orb/>, PLANTS/BACKGROUNDS in src/lib/unlocks.ts.
- Knowledge base: 19 of 24 records; sample/limitations fields to fill from sources (src/lib/library.ts, KB_TARGET).
- AI savings before the 50-person pilot (limits, batching, cache) and proxy deploy (ai-proxy/README.md).
- Tree counter source: set NEXT_PUBLIC_TREES_URL when partners are found.
