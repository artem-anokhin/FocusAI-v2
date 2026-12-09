import { parseStoryLocal, type ParsedStory } from "./parseStory";
import { ASKABLE, dayDraftLocal, type CheckinAsk, type DayDraft } from "./dayDraft";
import { hasCrisisWording } from "./crisis";
import { hintFor } from "./dayDraft";
import { API_URL } from "./cloud";
export type { CheckinAsk };
import type { Reply } from "./types";
import { CARDS, cardExists, type KnowledgeCard } from "./library";
import type { Discovery } from "./discoveries";
import type { Checkin } from "./types";
import { SPHERES } from "./spheres";

/** Empty → no-AI mode (templates and rules only). */
export const PROXY_URL = (process.env.NEXT_PUBLIC_AI_PROXY_URL ?? "").replace(/\/$/, "");
export const aiEnabled = () => !!PROXY_URL;

const KB = CARDS.map((c) => ({ id: c.id, title: c.title, summary: c.summary, facts: c.body.join(" "), tip: c.tryThis }));

/** Anonymous per-install id for the proxy's daily quota. No personal data, resettable by clearing site data. */
function deviceId(): string {
  try {
    const k = "focusai-device";
    let id = localStorage.getItem(k);
    if (!id) {
      id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `d-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;
      localStorage.setItem(k, id);
    }
    return id;
  } catch {
    return "unknown";
  }
}

async function post<T>(path: string, body: unknown, fetchImpl: typeof fetch = fetch, cardOptional = false): Promise<T | null> {
  if (!PROXY_URL) return null;
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 45_000);
  try {
    const res = await fetchImpl(`${PROXY_URL}/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...(body as object), kb: KB, device: deviceId() }), signal: ctl.signal });
    if (!res.ok) return null;
    const json = (await res.json()) as T & { cardId?: string };
    // The answer must reference an existing knowledge-base entry.
    if (json.cardId ? !cardExists(json.cardId) : !cardOptional) return null;
    return json;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

/** Counts how replies land: the rating, the reason and the card id. Never any text. */
export async function sendFeedback(reply: Pick<Reply, "rating" | "reason" | "cardId">, fetchImpl: typeof fetch = fetch) {
  const url = API_URL || PROXY_URL; // the API stores the counters; the proxy only logs them
  if (!url) return;
  try {
    const card = API_URL ? { card_id: reply.cardId } : { cardId: reply.cardId };
    await fetchImpl(`${url}/feedback`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ rating: reply.rating, reason: reply.reason, ...card }), keepalive: true });
  } catch {
    // a lost counter is fine
  }
}

/** Remove the person's name before anything leaves the device. */
export function anonymize(text: string, name?: string) {
  let t = text.replace(/([Мм]еня зовут)\s+[А-ЯЁA-Z][а-яёa-z]+/g, "$1 [имя]");
  if (name) t = t.replace(new RegExp(`(?<!\\p{L})${name}(?!\\p{L})`, "gu"), "[имя]");
  return t;
}

const clamp = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? Math.max(1, Math.min(10, Math.round(n))) : undefined);
const str = (s: unknown, max = 120) => (typeof s === "string" ? s.trim().slice(0, max) : "");

type StoryAnswer = { status?: string | null; items?: { label: string; value: string }[]; goals?: string[]; storyWheel?: Record<string, number>; questions?: { field: string; question: string; options: string[] }[]; cardId: string };

export async function parseStory(text: string, fetchImpl?: typeof fetch): Promise<ParsedStory> {
  const local = parseStoryLocal(text);
  if (hasCrisisWording(text)) return local; // crisis rules run before any request
  const r = await post<StoryAnswer>("parse-story", { text: anonymize(text, local.name) }, fetchImpl);
  if (!r) return local;
  const storyWheel: ParsedStory["storyWheel"] = {};
  for (const s of SPHERES) {
    const v = clamp(r.storyWheel?.[s.id]);
    if (v) storyWheel[s.id] = v;
  }
  const items = (r.items ?? []).map((i) => ({ label: str(i.label, 30), value: str(i.value).replace(/\[имя\]/g, local.name ?? "") })).filter((i) => i.label && i.value);
  if (local.name && items[0]?.label === "Кто ты" && !items[0].value.includes(local.name)) items[0].value = `${local.name} · ${items[0].value}`;
  return {
    name: local.name,
    status: str(r.status) || local.status,
    items: items.length ? items : local.items,
    goals: (r.goals ?? []).map((g) => str(g)).filter(Boolean),
    storyWheel,
    questions: (r.questions ?? []).slice(0, 2).map((q) => ({ field: str(q.field, 30), question: str(q.question, 160), options: (q.options ?? []).slice(0, 3).map((o) => str(o, 40)) })),
    ai: true,
  };
}

type DraftAnswer = { patch?: Partial<Checkin>; chips?: string[]; questions?: { field?: string; text?: string }[]; cardId: string };

export async function dayDraft(texts: string[], current: Partial<Checkin> = {}, fetchImpl?: typeof fetch): Promise<DayDraft> {
  const local = dayDraftLocal(texts);
  if (texts.some(hasCrisisWording)) return { patch: {}, chips: [], ai: false };
  const filled = Object.fromEntries(Object.entries(current).filter(([k, v]) => v !== undefined && !["date", "savedAt", "tags", "states"].includes(k)));
  const r = await post<DraftAnswer>("day-draft", { texts: texts.map((t) => anonymize(t)), current: filled }, fetchImpl);
  if (!r?.chips?.length) return local;
  const patch = cleanPatch(r.patch);
  return { patch, chips: r.chips.slice(0, 5).map((c) => str(c, 40)), ai: true, questions: cleanQuestions(r.questions, patch, current) };
}

/** Only known fields with sane values pass; the model never writes anything else. */
function cleanPatch(p: Partial<Checkin> = {}): Partial<Checkin> {
  const d = (v: unknown) => (v === -1 || v === 0 || v === 1 ? v : undefined);
  const n = (v: unknown, lo: number, hi: number) => (typeof v === "number" && v >= lo && v < hi ? Math.round(v * 2) / 2 : undefined);
  const patch: Partial<Checkin> = {
    sleepHours: n(p.sleepHours, 1, 16),
    bedtime: [0, 1, 2, 3].includes(p.bedtime as number) ? p.bedtime : undefined,
    coffee: n(p.coffee, 0, 15),
    meals: n(p.meals, 0, 10),
    water: n(p.water, 0, 20),
    energy: d(p.energy),
    tension: d(p.tension),
    moved: typeof p.moved === "boolean" ? p.moved : undefined,
  };
  for (const k of Object.keys(patch) as (keyof Checkin)[]) if (patch[k] === undefined) delete patch[k];
  return patch;
}

/** Up to two follow-up questions, only about fields that are still empty. */
function cleanQuestions(raw: { field?: string; text?: string }[] | undefined, patch: Partial<Checkin>, current: Partial<Checkin>): CheckinAsk[] {
  return (raw ?? [])
    .filter((q): q is CheckinAsk => ASKABLE.includes(q?.field as CheckinAsk["field"]) && !!str(q?.text, 140))
    .filter((q) => patch[q.field] === undefined && current[q.field] === undefined)
    .slice(0, 2)
    .map((q) => ({ field: q.field, text: str(q.text, 140) }));
}
export type CheckinParse = { patch: Partial<Checkin>; chips: string[]; questions: CheckinAsk[]; ai: boolean };

/** Free-form «tell me instead of buttons»: a draft patch plus up to two follow-up questions. Nothing is saved here. */
export async function parseCheckin(text: string, current: Partial<Checkin>, name?: string, fetchImpl?: typeof fetch): Promise<CheckinParse> {
  const local = dayDraftLocal([text]);
  const rule: CheckinParse = { patch: local.patch, chips: local.chips, questions: [], ai: false };
  if (hasCrisisWording(text)) return { patch: {}, chips: [], questions: [], ai: false };
  const filled = Object.fromEntries(Object.entries(current).filter(([k, v]) => v !== undefined && k !== "date" && k !== "savedAt" && k !== "tags" && k !== "states"));
  const r = await post<{ patch?: Partial<Checkin>; chips?: string[]; questions?: { field?: string; text?: string }[] }>("checkin", { text: anonymize(text, name), current: filled }, fetchImpl, true);
  if (!r) return rule;
  const patch = cleanPatch(r.patch);
  const questions = cleanQuestions(r.questions, patch, current);
  const chips = (r.chips ?? []).slice(0, 5).map((c) => str(c, 40)).filter(Boolean);
  if (!Object.keys(patch).length && !questions.length) return rule;
  return { patch, chips, questions, ai: true };
}

export async function explainDiscovery(d: Discovery, card: KnowledgeCard, fetchImpl?: typeof fetch): Promise<{ text: string; ai: boolean }> {
  const fallback = { text: `В твои дни так и было: ${d.text.toLowerCase()} (${d.days} дн.). Это связь, а не доказанная причина. ${card.summary}`, ai: false };
  const r = await post<{ text: string; cardId: string }>("explain", { discovery: { text: d.text, days: d.days } }, fetchImpl);
  return r?.text ? { text: str(r.text, 600), ai: true } : fallback;
}

/** Short supportive reply in «Скажи». Advice only with an existing knowledge card; otherwise just support. */
export async function replyTo(text: string, context: string[], name?: string, fetchImpl?: typeof fetch, situation?: Record<string, unknown>): Promise<Reply> {
  const rule = { ...hintFor(text), ai: false };
  if (hasCrisisWording(text)) return rule;
  const r = await post<{ text: string; cardId?: string | null }>("reply", { text: anonymize(text, name), context: context.map((c) => anonymize(c, name)), situation: situation ?? {} }, fetchImpl, true);
  if (!r?.text) return rule;
  return { text: str(r.text, 900).replace(/\[имя\]/g, name ?? ""), cardId: r.cardId ?? undefined, ai: true };
}

export type WeekFacts = { dniSOtmetkoy: number; spalVSrednem?: string; dvigalsyaDney?: number; tihihZahodov?: number; tihihMinut?: number; luchshiyDen?: string; tipNedeli: string; otkrytie?: string; svyazi?: string[]; cel?: string; proshloePismo?: string; poDnyam?: Record<string, unknown>[] };

/** Warm weekly conclusion. Only numbers already computed by code are sent; no free text. */
export async function weekNarrative(f: WeekFacts, fetchImpl?: typeof fetch): Promise<{ text: string; cardId?: string } | null> {
  const r = await post<{ text?: string; cardId?: string | null }>("week", { stats: f }, fetchImpl, true);
  return r?.text ? { text: str(r.text, 900), cardId: r.cardId ?? undefined } : null;
}
