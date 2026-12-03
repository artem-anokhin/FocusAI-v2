/** FocusAI AI proxy: no dependencies, only fetch. The Gemini key stays on this server. */

const API = "https://generativelanguage.googleapis.com/v1beta/models";
const MAX_BODY = 200_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const RULES = `Ты помощник приложения FocusAI для студентов. Пиши на «ты», коротко, тепло, без оценок и вины.
Никогда не ставь диагнозов и не заполняй опросники. Говори «связано», а не «вызывает».
Опирайся только на базу знаний ниже. Каждый совет должен ссылаться на id записи базы знаний (поле cardId).
Отвечай строго JSON без пояснений.`;

const kbText = (kb) => (Array.isArray(kb) ? kb : []).map((c) => `[${c.id}] ${c.title}: ${c.summary}`).join("\n");

export const TASKS = {
  "parse-story": {
    prompt: (b) => `${RULES}
Задача: разобрать рассказ о себе. Бери только факты и цели, сказанные явно. Не додумывай.
Верни JSON: {"status": string|null, "items": [{"label": "Кто ты"|"Режим"|"Сон · факт"|"Причина"|"Цель", "value": string}], "goals": string[],
"storyWheel": {"sleep"?:1-10,"food"?:1-10,"caffeine"?:1-10,"state"?:1-10,"activity"?:1-10,"study"?:1-10,"rest"?:1-10} (только сферы, о которых есть явные факты),
"questions": [{"field": string, "question": string, "options": string[3]}] (не больше двух, только если чего-то важного не хватает), "cardId": string}.
База знаний:
${kbText(b.kb)}
Рассказ: """${String(b.text ?? "").slice(0, 4000)}"""`,
  },
  "day-draft": {
    prompt: (b) => `${RULES}
Задача: вечерний черновик дня по заметкам. Только то, что сказано явно.
Верни JSON: {"patch": {"sleepHours"?: number, "bedtime"?: 0|1|2|3 (0 до 23, 1 23–00, 2 00–02, 3 после 2), "coffee"?: number, "energy"?: -1|0|1, "tension"?: -1|0|1, "moved"?: boolean},
"meals"?: number (раз поел), "water"?: number (стаканов), "chips": string[] (2–5 коротких пунктов, например «Сон ~5 ч»),
"questions": [{"field": одно из sleepHours|bedtime|coffee|meals|water|energy|tension|moved, "text": короткий вопрос на «ты»}] (до 2, только о том, чего нет в заметках и в «Уже отмечено»), "cardId": string}.
Уже отмечено: ${JSON.stringify(b.current ?? {}).slice(0, 400)}
База знаний:
${kbText(b.kb)}
Заметки: """${(Array.isArray(b.texts) ? b.texts : []).join("\n").slice(0, 4000)}"""`,
  },
  checkin: {
    prompt: (b) => `${RULES}
Задача: человек рассказал словами о своём дне вместо кнопок чекина. Заполни только то, что сказано явно, ничего не додумывай.
Поля patch: sleepHours (число часов), bedtime (0 до 23, 1 23–00, 2 00–02, 3 после 2), coffee (чашек), meals (раз), water (стаканов),
energy и tension (-1 меньше, 0 так же, 1 больше, чем вчера; только если человек сравнил или это очевидно), moved (true/false).
Уже отмечено: ${JSON.stringify(b.current ?? {}).slice(0, 400)}
Если для чёткой отметки не хватает важного, верни до 2 коротких вопросов в questions: [{"field": одно из sleepHours|bedtime|coffee|meals|water|energy|tension|moved, "text": вопрос на «ты»}].
Спрашивай только о полях, которых нет ни в тексте, ни в «Уже отмечено». Не спрашивай про настроение по шкалам, тесты и здоровье.
Верни JSON: {"patch": {...}, "chips": string[] (до 5 коротких пунктов, например «Сон ~5 ч»), "questions": [...], "cardId": null}.
Рассказ: """${String(b.text ?? "").slice(0, 2000)}"""`,
  },
  week: {
    prompt: (b) => `${RULES}
Задача: тёплый вывод недели в 2–3 предложениях. Используй ТОЛЬКО числа и факты из блока «Данные» ниже, ничего не добавляй и не пересчитывай.
Говори «связано», а не «вызывает». Без оценок и вины, без серий («N из 7»). Совет — только если он прямо есть в базе знаний, тогда укажи id в cardId, иначе cardId: null.
Верни JSON: {"text": string, "cardId": string|null}.
База знаний:
${kbText(b.kb)}
Данные: ${JSON.stringify(b.stats ?? {}).slice(0, 1200)}`,
  },
  reply: {
    prompt: (b) => `${RULES}
Задача: короткий тёплый отклик на мысль, которую человек записал в течение дня. 1–2 предложения, на «ты», без оценок и диагнозов.
Можно просто поддержать или задать один мягкий вопрос. Совет давай только если он прямо есть в базе знаний — тогда укажи её id в cardId; если совета нет, cardId: null.
Не обещай эффект на здоровье. Верни JSON: {"text": string, "cardId": string|null}.
База знаний:
${kbText(b.kb)}
Ранее сегодня: """${(Array.isArray(b.context) ? b.context : []).slice(-4).join("\n").slice(0, 1500)}"""
Мысль: """${String(b.text ?? "").slice(0, 1500)}"""`,
  },
  explain: {
    prompt: (b) => `${RULES}
Задача: объяснить открытие из личных данных (посчитано кодом, Спирмен). Это связь, а не причина. 2–3 предложения и один шаг, который можно попробовать.
Верни JSON: {"text": string, "cardId": string}.
База знаний:
${kbText(b.kb)}
Открытие: ${String(b.discovery?.text ?? "")} (по ${Number(b.discovery?.days) || 0} дням).`,
  },
};

/** Classify a 429: daily quota → next model; per-minute → pause and retry once. */
export function classify429(body) {
  const s = typeof body === "string" ? body : JSON.stringify(body ?? {});
  if (/PerDay|per day|daily/i.test(s)) return { daily: true, delayMs: 0 };
  const m = s.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/);
  return { daily: false, delayMs: Math.min(30_000, m ? Number(m[1]) * 1000 : 15_000) };
}

/**
 * Model chain from env: each model is tried in order. 429 per-minute → wait and retry once; 429 daily → next model.
 * Returns null when every model is exhausted (the client then uses templates, "no-AI mode").
 */
export async function generate(prompt, { key, models, fetchImpl = fetch, wait = sleep, errors = [] }) {
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const res = await fetchImpl(`${API}/${model}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json", temperature: 0.3 } }),
      });
      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
        try {
          return { model, json: JSON.parse(text) };
        } catch {
          break; // malformed answer → next model
        }
      }
      const errText = res.ok ? "" : await res.text().catch(() => "");
      if (!res.ok) errors.push({ model, status: res.status, message: (errText.match(/"message"\s*:\s*"([^"]{0,160})/)?.[1] ?? "").replace(key, "***") });
      if (res.status === 429) {
        const c = classify429(errText);
        if (c.daily || attempt === 1) break;
        await wait(c.delayMs);
        continue;
      }
      if (res.status >= 500 && attempt === 0) {
        await wait(1500); // overloaded → one short pause and retry
        continue;
      }
      break; // other errors → next model
    }
  }
  return null;
}

/** Model log: which model answered, how fast, or that templates were used. Never the person's text. */
export const logLine = (task, model, ms) => JSON.stringify({ at: new Date().toISOString(), task, model: model ?? "no-ai (templates)", ms });

export function createHandler(env, fetchImpl = fetch, wait = sleep, log = console.log) {
  const models = String(env.GEMINI_MODELS || "gemini-3.5-flash-lite").split(",").map((s) => s.trim()).filter(Boolean);
  const allowed = String(env.ALLOWED_ORIGIN || "*").split(",").map((s) => s.trim()).filter(Boolean);
  return async function handle(method, path, rawBody, reqOrigin = "") {
    const origin = allowed.includes("*") ? "*" : allowed.includes(reqOrigin) ? reqOrigin : allowed[0];
    const headers = { "content-type": "application/json", "access-control-allow-origin": origin, "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type", vary: "origin" };
    if (method === "OPTIONS") return { status: 204, headers, body: "" };
    if (method === "GET" && path === "/health") return { status: 200, headers, body: JSON.stringify({ ok: true, ai: !!env.GEMINI_API_KEY, models }) };
    const task = TASKS[path.replace(/^\//, "")];
    if (method !== "POST" || !task) return { status: 404, headers, body: JSON.stringify({ error: "not found" }) };
    if (rawBody.length > MAX_BODY) return { status: 413, headers, body: JSON.stringify({ error: "too large" }) };
    if (!env.GEMINI_API_KEY) return { status: 503, headers, body: JSON.stringify({ fallback: true, reason: "no key" }) };
    let body;
    try {
      body = JSON.parse(rawBody || "{}");
    } catch {
      return { status: 400, headers, body: JSON.stringify({ error: "bad json" }) };
    }
    const t0 = Date.now();
    const errors = [];
    const out = await generate(task.prompt(body), { key: env.GEMINI_API_KEY, models, fetchImpl, wait, errors });
    log(logLine(path.replace(/^\//, ""), out?.model, Date.now() - t0));
    if (!out) return { status: 503, headers, body: JSON.stringify({ fallback: true, reason: errors.some((e) => e.status === 429) ? "quota" : "model error", errors }) };
    return { status: 200, headers, body: JSON.stringify({ model: out.model, ...out.json }) };
  };
}
