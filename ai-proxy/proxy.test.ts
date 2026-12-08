// @ts-expect-error plain JS module without types
import { classify429, createHandler, generate, kbPick } from "./proxy.mjs";

const ok = (json: unknown) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(json) }] } }] }), { status: 200 });
const r429 = (body: string) => new Response(body, { status: 429 });

test("classifies 429", () => {
  expect(classify429('{"quotaId":"GenerateRequestsPerDayPerProjectPerModel"}').daily).toBe(true);
  expect(classify429('{"retryDelay":"7s"}')).toEqual({ daily: false, delayMs: 7000 });
});

test("per-minute 429 → pause and one retry on the same model", async () => {
  const calls: string[] = [];
  const f = vi.fn(async (url: string) => {
    calls.push(url);
    return calls.length === 1 ? r429('{"retryDelay":"1s"}') : ok({ text: "hi", cardId: "x" });
  });
  const wait = vi.fn(async () => {});
  const out = await generate("p", { key: "k", models: ["a", "b"], fetchImpl: f, wait });
  expect(out).toEqual({ model: "a", json: { text: "hi", cardId: "x" } });
  expect(wait).toHaveBeenCalledWith(1000);
});

test("daily 429 → next model; all exhausted → null", async () => {
  const f = vi.fn(async (url: string) => (url.includes("/a:") ? r429("PerDay") : ok({ ok: 1 })));
  expect((await generate("p", { key: "k", models: ["a", "b"], fetchImpl: f, wait: async () => {} }))?.model).toBe("b");
  const all = vi.fn(async () => r429("PerDay"));
  expect(await generate("p", { key: "k", models: ["a", "b"], fetchImpl: all, wait: async () => {} })).toBeNull();
});

test("handler: no key → fallback, unknown path → 404", async () => {
  const h = createHandler({});
  expect((await h("POST", "/explain", "{}")).status).toBe(503);
  expect((await h("POST", "/nope", "{}")).status).toBe(404);
  const lines: string[] = [];
  const h2 = createHandler({ GEMINI_API_KEY: "k" }, async () => ok({ text: "t", cardId: "sleep-hours" }), async () => {}, (l: string) => lines.push(l));
  const res = await h2("POST", "/explain", JSON.stringify({ discovery: { text: "секрет", days: 9 }, kb: [] }));
  expect(JSON.parse(res.body)).toMatchObject({ text: "t", cardId: "sleep-hours" });
  expect(JSON.parse(lines[0]!)).toMatchObject({ task: "explain", model: "gemini-3.5-flash-lite" });
  expect(lines[0]).not.toContain("секрет"); // the discovery text is not logged
});

test("daily quota per device → 429 with daily-limit fallback", async () => {
  const h = createHandler({ GEMINI_API_KEY: "k", DAILY_LIMIT: "2" }, async () => ok({ text: "t", cardId: null }), async () => {}, () => {});
  const b = JSON.stringify({ text: "hi", kb: [], device: "d1" });
  expect((await h("POST", "/explain", b)).status).toBe(200);
  expect((await h("POST", "/explain", b)).status).toBe(200);
  const limited = await h("POST", "/explain", b);
  expect(limited.status).toBe(429);
  expect(JSON.parse(limited.body)).toMatchObject({ fallback: true, reason: "daily-limit" });
});

test("CORS default is closed, not *", async () => {
  const h = createHandler({ GEMINI_API_KEY: "k" }, async () => ok({}), async () => {}, () => {});
  const res = await h("OPTIONS", "/reply", "", "https://evil.example");
  expect(res.headers["access-control-allow-origin"]).toBe("https://focusai-v2.vercel.app");
});

test("identical /reply calls hit upstream once (cache)", async () => {
  const f = vi.fn(async () => ok({ text: "t", cardId: null }));
  const h = createHandler({ GEMINI_API_KEY: "k" }, f, async () => {}, () => {});
  const b = JSON.stringify({ text: "same", kb: [], device: "d2" });
  const r1 = await h("POST", "/reply", b);
  const r2 = await h("POST", "/reply", b);
  expect(f).toHaveBeenCalledTimes(1);
  expect(JSON.parse(r2.body)).toMatchObject({ cached: true, text: "t" });
  expect(JSON.parse(r1.body).cached).toBeUndefined();
});

test("kbPick keeps relevant records full and all ids valid", () => {
  const kb = [
    { id: "sleep-hours", title: "Часы сна", summary: "взрослым нужно 7-9 часов сна" },
    { id: "caffeine-timing", title: "Кофеин и время", summary: "кофе после обеда мешает сну" },
  ];
  const out = kbPick(kb, "сплю всего пять часов, не высыпаюсь");
  expect(out).toContain("[sleep-hours] Часы сна: взрослым нужно 7-9 часов сна");
  expect(out).toContain("Допустимые cardId: sleep-hours, caffeine-timing");
});

test("feedback logs counters only: no text, no device", async () => {
  const lines: string[] = [];
  const h = createHandler({}, async () => new Response("{}"), async () => {}, (l: string) => lines.push(l));
  const r = await h("POST", "/feedback", JSON.stringify({ rating: "down", reason: "Банально", cardId: "habits", text: "секрет", device: "d1" }), "");
  expect(r.status).toBe(204);
  expect(JSON.parse(lines[0])).toMatchObject({ task: "feedback", rating: "down", reason: "Банально", cardId: "habits" });
  expect(lines[0]).not.toMatch(/секрет|d1/);
  expect((await h("POST", "/feedback", JSON.stringify({ rating: "x" }), "")).status).toBe(400);
});
