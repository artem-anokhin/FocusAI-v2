import { anonymize } from "@/lib/ai";

test("name is removed before sending", () => {
  expect(anonymize("Меня зовут Артём, Артём устал", "Артём")).toBe("Меня зовут [имя], [имя] устал");
});

describe("with proxy", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_AI_PROXY_URL", "http://proxy");
  });
  afterEach(() => vi.unstubAllEnvs());

  test("AI answer with an unknown knowledge id is rejected → template", async () => {
    const { dayDraft } = await import("@/lib/ai");
    const f = vi.fn(async () => new Response(JSON.stringify({ patch: { coffee: 3 }, chips: ["Кофе ×3"], cardId: "made-up" })));
    const d = await dayDraft(["выпил три кофе"], {}, f as unknown as typeof fetch);
    expect(d.ai).toBe(false);
  });

  test("valid AI answer is marked as AI and sanitized", async () => {
    const { dayDraft } = await import("@/lib/ai");
    const f = vi.fn(async () => new Response(JSON.stringify({ patch: { coffee: 3, energy: 7 }, chips: ["Кофе ×3"], cardId: "caffeine-timing" })));
    const d = await dayDraft(["выпил три кофе"], {}, f as unknown as typeof fetch);
    expect(d).toEqual({ patch: { coffee: 3 }, chips: ["Кофе ×3"], ai: true, questions: [] });
  });

  test("crisis words never reach the network", async () => {
    const { parseStory } = await import("@/lib/ai");
    const f = vi.fn();
    const p = await parseStory("не хочу больше жить", f as unknown as typeof fetch);
    expect(f).not.toHaveBeenCalled();
    expect(p.ai).toBe(false);
  });

  test("story: name stays on device, at most two questions", async () => {
    const { parseStory } = await import("@/lib/ai");
    const f = vi.fn(async (_u: string, init: RequestInit) => {
      expect(String(init.body)).not.toContain("Артём");
      return new Response(JSON.stringify({ status: "учёба", items: [{ label: "Кто ты", value: "2 курс" }], goals: [], storyWheel: { sleep: 14 }, questions: [1, 2, 3].map((i) => ({ field: `f${i}`, question: `q${i}?`, options: ["a"] })), cardId: "sleep-hours" }));
    });
    const p = await parseStory("Меня зовут Артём, учусь", f as unknown as typeof fetch);
    expect(p.ai).toBe(true);
    expect(p.items[0]!.value).toBe("Артём · 2 курс");
    expect(p.storyWheel.sleep).toBe(10);
    expect(p.questions).toHaveLength(2);
  });
});

describe("follow-up questions", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_AI_PROXY_URL", "http://proxy"));
  afterEach(() => vi.unstubAllEnvs());

  test("keeps at most two questions, only for known empty fields", async () => {
    const { dayDraft } = await import("@/lib/ai");
    const q = [
      { field: "meals", text: "Сколько раз ел?" },
      { field: "coffee", text: "Сколько кофе?" },
      { field: "sleepHours", text: "Сколько спал?" },
      { field: "wheel", text: "Чужое поле" },
    ];
    const f = vi.fn(async () => new Response(JSON.stringify({ patch: { coffee: 3 }, chips: ["Кофе ×3"], questions: q, cardId: "caffeine-timing" })));
    const d = await dayDraft(["выпил три кофе"], {}, f as unknown as typeof fetch);
    expect(d.questions?.map((x) => x.field)).toEqual(["meals", "sleepHours"]);
  });
});
