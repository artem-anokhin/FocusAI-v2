/** FocusAI AI proxy: no dependencies, only fetch. The Gemini key stays on this server. */
import { createHash } from "node:crypto";

const API = "https://generativelanguage.googleapis.com/v1beta/models";
const META_API = "https://api.meta.ai/v1/chat/completions"; // Meta Model API, OpenAI-compatible; used when META_API_KEY is set
const MAX_BODY = 200_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Pilot guardrails (env-overridable, zero-config safe defaults). */
const DEFAULT_ORIGINS = ["https://focusai-v2.vercel.app", "http://localhost:3000"];
const DAILY_LIMIT = (v) => Math.max(1, Number(v) || 30);
const UPSTREAM_TIMEOUT_MS = 20_000; // one Gemini attempt never hangs past this
const TOTAL_BUDGET_MS = 40_000; // whole model chain fits under the client's 45s abort
const CACHE_MAX = 500; // in-memory entries; per instance (resets on cold start)

const RULES = `Ты помощник приложения FocusAI для студентов. Пиши на «ты», коротко, тепло, без оценок и вины.
Никогда не ставь диагнозов и не заполняй опросники. Говори «связано», а не «вызывает».
Опирайся только на базу знаний ниже. Каждый совет должен ссылаться на id записи базы знаний (поле cardId).
Отвечай строго JSON без пояснений.`;

/**
 * Compact knowledge base: top relevant records in full + the full id list for validity.
 * Keeps prompts small while the client's cardExists check still holds.
 */
const kbWords = (s) => String(s ?? "").toLowerCase().split(/[^a-zа-яё0-9]+/u).filter((w) => w.length >= 4);
export function kbPick(kb, hint = "", max = 6) {
  const arr = Array.isArray(kb) ? kb : [];
  const hw = new Set(kbWords(hint));
  const scored = arr.map((c, i) => {
    let s = 0;
    for (const w of kbWords(`${c.title ?? ""} ${c.summary ?? ""}`)) if (hw.has(w)) s += 2;
    return { c, s, i };
  });
  scored.sort((a, b) => b.s - a.s || a.i - b.i);
  const top = scored.filter((x) => x.s > 0).slice(0, max).map((x) => x.c);
  while (top.length < Math.min(3, arr.length)) {
    const next = arr.find((c) => !top.includes(c));
    if (!next) break;
    top.push(next);
  }
  const ids = arr.map((c) => c.id).filter(Boolean);
  return `${top.map((c) => `[${c.id}] ${c.title}: ${c.summary}`).join("\n")}\nДопустимые cardId: ${ids.join(", ") || "—"}. cardId — только один из них.`;
}

export const TASKS = {
  "parse-story": {
    prompt: (b) => `${RULES}
Задача: разобрать рассказ о себе. Бери только факты и цели, сказанные явно. Не додумывай.
Верни JSON: {"status": string|null, "items": [{"label": "Кто ты"|"Режим"|"Сон · факт"|"Причина"|"Цель", "value": string}], "goals": string[],
"storyWheel": {"sleep"?:1-10,"food"?:1-10,"caffeine"?:1-10,"state"?:1-10,"activity"?:1-10,"study"?:1-10,"rest"?:1-10} (только сферы, о которых есть явные факты),
"questions": [{"field": string, "question": string, "options": string[3]}] (не больше двух, только если чего-то важного не хватает), "cardId": string}.
База знаний:
${kbPick(b.kb, b.text)}
Рассказ: """${String(b.text ?? "").slice(0, 4000)}"""`,
  },
  "day-draft": {
    cache: true,
    prompt: (b) => `${RULES}
Задача: вечерний черновик дня по заметкам. Только то, что сказано явно.
Верни JSON: {"patch": {"sleepHours"?: number, "bedtime"?: 0|1|2|3 (0 до 23, 1 23–00, 2 00–02, 3 после 2), "coffee"?: number, "energy"?: -1|0|1, "tension"?: -1|0|1, "moved"?: boolean},
"meals"?: number (раз поел), "water"?: number (стаканов), "chips": string[] (2–5 коротких пунктов, например «Сон ~5 ч»),
"questions": [{"field": одно из sleepHours|bedtime|coffee|meals|water|energy|tension|moved, "text": короткий вопрос на «ты»}] (до 2, только о том, чего нет в заметках и в «Уже отмечено»), "cardId": string}.
Уже отмечено: ${JSON.stringify(b.current ?? {}).slice(0, 400)}
База знаний:
${kbPick(b.kb, (Array.isArray(b.texts) ? b.texts : []).join("\n"))}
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
    effort: "low",
    timeoutMs: 30_000,
    prompt: (b) => `${RULES}
Задача: письмо недели — 4–6 коротких предложений от Фоку. По порядку: что получилось на этой неделе; одна связь или перемена, которую стоит заметить (из отметок, otkrytie или svyazi); один маленький эксперимент на следующую неделю с учётом цели.
Если есть proshloePismo, вспомни тот эксперимент и честно сравни с тем, что видно в числах; если по числам не видно — так и скажи, не выдумывай.
Используй ТОЛЬКО числа и факты из блока «Данные» (poDnyam — отметки по дням, можно сравнивать дни между собой), ничего не выдумывай. Если данных мало (1–2 дня), скажи об этом и не делай выводов о закономерностях. Говори «связано», а не «вызывает». Без оценок, вины и серий.
Совет о здоровье — только из базы знаний, тогда укажи id в cardId, иначе cardId: null. Обычный текст без списков.
Верни JSON: {"text": string, "cardId": string|null}.
База знаний:
${kbPick(b.kb, JSON.stringify(b.stats ?? {}))}
Данные: ${JSON.stringify(b.stats ?? {}).slice(0, 3000)}`,
  },
  reply: {
    cache: true,
    effort: "low",
    timeoutMs: 30_000,
    prompt: (b) => `Ты Фоку, собеседник в приложении FocusAI для студентов. Говоришь на «ты», по-русски, просто и тепло, как умный друг, а не как памятка. Без вины, оценок и диагнозов.

Как думать перед ответом:
1. Прочитай весь разговор. Новая реплика часто продолжает твой прошлый вопрос.
2. Пойми, что с человеком сейчас и чего он хочет: понять, с чего начать; выговориться; отдохнуть; порадоваться; получить конкретную помощь. Учитывай «Ситуацию»: время, отметки сегодня и за прошлые дни, что уже сделано. В missedReplies лежат твои прошлые ответы, которые человек отметил «мимо», с причиной: не повторяй ту же ошибку. В «Ситуации» есть aboutMe — то, что человек сам рассказал при знакомстве (слова, желания, слабые места по его оценке), и daysWithApp — сколько дней он с приложением. В первые дни отметок мало, закономерностей нет: опирайся на aboutMe, спрашивай одно уточнение и не изображай, что давно знаешь человека. Если отметки объясняют состояние (мало спал, много кофе, не ел), мягко свяжи это с тем, что человек пишет. Не перечисляй цифры без повода и не выдумывай того, чего в отметках нет.
3. Выбери ход: уточнить, поддержать, помочь с конкретным шагом или порадоваться. Если человек уже сказал достаточно, не расспрашивай дальше, а помогай. Если расстроен, сначала услышь, а советы потом и только если нужны.

Как писать:
- Обычно 2–4 коротких предложения. Если человек просит совет, идею, объяснение или явно застрял в проблеме — можно до 7 предложений: что, по-твоему, происходит (связав его слова с отметками, закономерностями и целью), затем 1–2 конкретные идеи под его ситуацию и почему они могут помочь.
- Дай что-то, до чего человек сам мог не додуматься: связь между его днями, приём из базы, переформулировку задачи. Не выдавай банальности («отдохни», «не переживай»). Обычный текст без списков и разметки. Отвечай на то, что человек сказал, его словами, без общих фраз вроде «понимаю, это непросто» в начале каждого ответа.
- Помогай конкретно: если дело названо, предложи первый шаг именно для этого дела. Если не названо, спроси, что за дело.
- Не повторяй то, что уже говорил. Не заканчивай каждый ответ вопросом.
- Отдых уместен после работы или при усталости; тому, кто ещё не начал, нужен старт.

Про факты: обычную практическую помощь (разбить дело, выбрать шаг, составить порядок) давай свободно, cardId: null. Утверждения о здоровье, сне, стрессе или «исследования показывают» — только из базы знаний ниже, с id карточки в cardId. Карточку не притягивай ради ссылки.
Если есть намёк на желание навредить себе или умереть, мягко скажи, что с этим важно обратиться к близкому человеку или на телефон доверия, и не давай других советов.

Примеры хода мысли (не копируй дословно):
- «надо писать курсовую, а я листаю ленту» → {"situation":"старт","text":"Курсовая целиком пугает, поэтому лента и выигрывает. Открой файл и напиши три кривые строчки плана, телефон на это время убери подальше. Какая у неё тема?","cardId":null}
- (после твоего вопроса о простом деле) «ну, наверное, конспект» → {"situation":"старт","text":"Тогда только конспект: открой его и перепиши первый заголовок. Дальше решишь, продолжать ли.","cardId":null}
- «наконец сдал лабу!» → {"situation":"доволен","text":"Сдал, красота! Что в ней было самым вредным?","cardId":null}

Верни строго JSON: {"situation": string, "text": string, "cardId": string|null}.

База знаний (id — название — суть):
${(Array.isArray(b.kb) ? b.kb : []).map((c) => `${c.id} — ${c.title} — ${c.facts ?? c.summary}${c.tip ? ` Приём: ${c.tip}` : ""}`).join("\n").slice(0, 16000)}
Ситуация: ${JSON.stringify(b.situation ?? {}).slice(0, 4000)}
Разговор сегодня до этой реплики: """${(Array.isArray(b.context) ? b.context : []).slice(-12).join("\n").slice(-3000)}"""
Новая реплика: """${String(b.text ?? "").slice(0, 1500)}"""`,
  },
  explain: {
    prompt: (b) => `${RULES}
Задача: объяснить открытие из личных данных (посчитано кодом, Спирмен). Это связь, а не причина. 2–3 предложения и один шаг, который можно попробовать.
Верни JSON: {"text": string, "cardId": string}.
База знаний:
${kbPick(b.kb, b.discovery?.text)}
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
 * Total time is capped by budgetMs so the chain always finishes before the client's abort.
 * Returns null when every model is exhausted (the client then uses templates, "no-AI mode").
 */
export async function generate(prompt, { key, models, provider = "gemini", effort, fetchImpl = fetch, wait = sleep, errors = [], budgetMs = TOTAL_BUDGET_MS, timeoutMs = UPSTREAM_TIMEOUT_MS }) {
  const deadline = Date.now() + budgetMs;
  const meta = provider === "meta";
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      let res;
      try {
        res = await fetchImpl(meta ? META_API : `${API}/${model}:generateContent`, {
          method: "POST",
          headers: meta ? { "content-type": "application/json", authorization: `Bearer ${key}` } : { "content-type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify(
            meta
              ? { model, messages: [{ role: "user", content: prompt }], response_format: { type: "json_object" }, temperature: 0.3, ...(effort ? { reasoning_effort: effort } : {}) }
              : { contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json", temperature: 0.3 } },
          ),
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch {
        errors.push({ model, status: 0, message: `upstream timeout after ${timeoutMs}ms` });
        break; // hung upstream → next model, still inside the budget
      }
      if (res.ok) {
        const data = await res.json();
        const text = meta ? (data?.choices?.[0]?.message?.content ?? "") : (data?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "");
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
        if (c.daily || attempt === 1 || Date.now() + c.delayMs > deadline) break;
        await wait(c.delayMs);
        continue;
      }
      if (res.status >= 500 && attempt === 0 && Date.now() + 1500 <= deadline) {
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
  // META_API_KEY selects Meta (muse-spark models); otherwise Gemini as before.
  const provider = env.META_API_KEY ? "meta" : "gemini";
  const apiKey = provider === "meta" ? env.META_API_KEY : env.GEMINI_API_KEY;
  const models = String(provider === "meta" ? env.META_MODELS || "muse-spark-1.3" : env.GEMINI_MODELS || "gemini-3.5-flash-lite").split(",").map((s) => s.trim()).filter(Boolean);
  const allowed = String(env.ALLOWED_ORIGIN || DEFAULT_ORIGINS.join(",")).split(",").map((s) => s.trim()).filter(Boolean);
  const dailyLimit = DAILY_LIMIT(env.DAILY_LIMIT);
  const hits = new Map(); // device → { day, count }; per instance (resets on cold start)
  const cache = new Map(); // hash → { model, json }; FIFO cap, per instance
  const dayKey = () => new Date().toISOString().slice(0, 10);
  const cacheKey = (task, raw) => createHash("sha256").update(`${task}\n${raw}`).digest("hex");
  return async function handle(method, path, rawBody, reqOrigin = "") {
    const origin = allowed.includes("*") ? "*" : allowed.includes(reqOrigin) ? reqOrigin : allowed[0];
    const headers = { "content-type": "application/json", "access-control-allow-origin": origin, "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type", vary: "origin" };
    if (method === "OPTIONS") return { status: 204, headers, body: "" };
    if (method === "GET" && path === "/health") return { status: 200, headers, body: JSON.stringify({ ok: true, ai: !!apiKey, provider, models }) };
    if (method === "POST" && path === "/feedback") {
      // Counters only: no text, no device id. Anything outside the known values is dropped.
      let f;
      try {
        f = JSON.parse(rawBody.slice(0, 500) || "{}");
      } catch {
        return { status: 400, headers, body: JSON.stringify({ error: "bad json" }) };
      }
      if (f?.rating !== "up" && f?.rating !== "down") return { status: 400, headers, body: JSON.stringify({ error: "bad rating" }) };
      const reason = ["Не по делу", "Банально", "Слишком длинно", "Не так понял"].includes(f.reason) ? f.reason : null;
      const cardId = /^[a-z0-9-]{1,40}$/.test(f.cardId ?? "") ? f.cardId : null;
      log(JSON.stringify({ at: new Date().toISOString(), task: "feedback", rating: f.rating, reason, cardId }));
      return { status: 204, headers, body: "" };
    }
    const task = TASKS[path.replace(/^\//, "")];
    if (method !== "POST" || !task) return { status: 404, headers, body: JSON.stringify({ error: "not found" }) };
    if (rawBody.length > MAX_BODY) return { status: 413, headers, body: JSON.stringify({ error: "too large" }) };
    if (!apiKey) return { status: 503, headers, body: JSON.stringify({ fallback: true, reason: "no key" }) };
    let body;
    try {
      body = JSON.parse(rawBody || "{}");
    } catch {
      return { status: 400, headers, body: JSON.stringify({ error: "bad json" }) };
    }
    // Per-device daily quota (anonymous id from the client; falls back to origin).
    const t0 = Date.now();
    const device = String(body.device ?? reqOrigin ?? "unknown").slice(0, 80) || "unknown";
    const today = dayKey();
    const slot = hits.get(device);
    if (!slot || slot.day !== today) hits.set(device, { day: today, count: 1 });
    else if (++slot.count > dailyLimit) {
      log(logLine(path.replace(/^\//, ""), "daily-limit", Date.now() - t0));
      return { status: 429, headers, body: JSON.stringify({ fallback: true, reason: "daily-limit" }) };
    }
    const key = task.cache ? cacheKey(path, rawBody) : "";
    const hit = key ? cache.get(key) : null;
    if (hit) {
      log(logLine(path.replace(/^\//, ""), "cache", Date.now() - t0));
      return { status: 200, headers, body: JSON.stringify({ model: hit.model, cached: true, ...hit.json }) };
    }
    const errors = [];
    const out = await generate(task.prompt(body), { key: apiKey, provider, effort: task.effort ?? "minimal", timeoutMs: task.timeoutMs, models, fetchImpl, wait, errors });
    log(logLine(path.replace(/^\//, ""), out?.model, Date.now() - t0));
    if (!out) return { status: 503, headers, body: JSON.stringify({ fallback: true, reason: errors.some((e) => e.status === 429) ? "quota" : "model error", errors }) };
    if (key) {
      cache.set(key, { model: out.model, json: out.json });
      if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
    }
    return { status: 200, headers, body: JSON.stringify({ model: out.model, ...out.json }) };
  };
}
