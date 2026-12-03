// @ts-expect-error plain JS module without types
import { classify429, createHandler, generate } from "./proxy.mjs";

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
