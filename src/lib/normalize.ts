/**
 * Records may come from older app versions or an imported file. Every read goes through these,
 * so screens always get the shape they expect.
 */
import type { Checkin, Delta, Experiment, FocusSession, Goal, Habit, Note, Profile, Settings, StartMap, TestResult } from "./types";
import { DEFAULT_SETTINGS } from "./types";
import { SPHERES, type Wheel } from "./spheres";
import { dayKey } from "./dates";

type Any = Record<string, unknown>;
const obj = (v: unknown): Any => (v && typeof v === "object" && !Array.isArray(v) ? (v as Any) : {});
const str = (v: unknown, d = "") => (typeof v === "string" ? v : typeof v === "number" ? String(v) : d);
const num = (v: unknown) => {
  const n = typeof v === "string" && v.trim() ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : undefined;
};
const strs = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : typeof v === "string" && v ? [v] : []);
const delta = (v: unknown): Delta | undefined => (v === -1 || v === 0 || v === 1 ? v : undefined);
const bool = (v: unknown) => (typeof v === "boolean" ? v : undefined);
const oneOf = <T extends string>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);
const clean = <T extends object>(o: T): T => {
  for (const k of Object.keys(o) as (keyof T)[]) if (o[k] === undefined) delete o[k];
  return o;
};

export function normCheckin(raw: unknown): Checkin {
  const c = obj(raw);
  const bt = num(c.bedtime);
  return clean({
    date: str(c.date),
    energy: delta(c.energy),
    tension: delta(c.tension),
    bedtime: bt === 0 || bt === 1 || bt === 2 || bt === 3 ? bt : undefined,
    tags: strs(c.tags),
    sleepHours: num(c.sleepHours),
    meals: num(c.meals),
    coffee: num(c.coffee),
    water: num(c.water),
    states: Array.isArray(c.states) ? strs(c.states) : undefined,
    moved: bool(c.moved),
    studyLoad: delta(c.studyLoad),
    rest: delta(c.rest),
    savedAt: num(c.savedAt) ?? 0,
  });
}

export const normNote = (raw: unknown): Note => {
  const n = obj(raw);
  const r = obj(n.reply);
  const reply = typeof r.text === "string" && r.text ? clean({ text: r.text, cardId: typeof r.cardId === "string" ? r.cardId : undefined, ai: r.ai === true, rating: r.rating === "up" || r.rating === "down" ? (r.rating as "up" | "down") : undefined, reason: typeof r.reason === "string" ? r.reason : undefined }) : undefined;
  return clean({ id: num(n.id), at: num(n.at) ?? 0, text: str(n.text), crisis: bool(n.crisis), aiDraft: typeof n.aiDraft === "string" ? n.aiDraft : undefined, reply });
};

export const normExperiment = (raw: unknown): Experiment => {
  const e = obj(raw);
  const days: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(obj(e.days))) if (typeof v === "boolean") days[k] = v;
  return clean({
    id: num(e.id),
    title: str(e.title, "Эксперимент"),
    question: str(e.question),
    discoveryId: typeof e.discoveryId === "string" ? e.discoveryId : undefined,
    startDate: /^\d{4}-\d{2}-\d{2}$/.test(str(e.startDate)) ? str(e.startDate) : dayKey(new Date()),
    days,
    status: oneOf(e.status, ["active", "done", "stopped"] as const, "stopped"),
  });
};

export const normHabit = (raw: unknown): Habit => {
  const h = obj(raw);
  return clean({ id: num(h.id), title: str(h.title, "Привычка"), createdAt: num(h.createdAt) ?? 0, log: strs(h.log), archived: bool(h.archived) });
};

export const normGoal = (raw: unknown): Goal => {
  const g = obj(raw);
  const steps = Array.isArray(g.steps) ? g.steps.map(obj).map((s) => ({ text: str(s.text), done: s.done === true })).filter((s) => s.text) : [];
  return clean({ id: num(g.id), wish: str(g.wish, "Цель"), outcome: str(g.outcome), obstacle: str(g.obstacle), plan: str(g.plan), steps, createdAt: num(g.createdAt) ?? 0, done: bool(g.done) });
};

export const normTest = (raw: unknown): TestResult => {
  const t = obj(raw);
  return clean({ id: num(t.id), kind: oneOf(t.kind, ["reaction", "stroop", "sequence"] as const, "reaction"), at: num(t.at) ?? 0, score: num(t.score) ?? 0 });
};

export const normFocus = (raw: unknown): FocusSession => {
  const f = obj(raw);
  const fl = obj(f.flow);
  const flow = clean({ focus: num(fl.focus), interest: num(fl.interest), difficulty: num(fl.difficulty) });
  return clean({ id: num(f.id), at: num(f.at) ?? 0, minutes: num(f.minutes) ?? 0, done: f.done === true, flow: Object.keys(flow).length ? flow : undefined });
};

export function normWheel(raw: unknown): Wheel {
  const w = obj(raw);
  const out = {} as Wheel;
  for (const s of SPHERES) out[s.id] = Math.max(1, Math.min(10, Math.round(num(w[s.id]) ?? 5)));
  return out;
}

const score = (v: unknown) => num(v);

export function normProfile(raw: unknown): Profile {
  const p = obj(raw);
  return clean({
    name: typeof p.name === "string" ? p.name : undefined,
    status: typeof p.status === "string" ? p.status : undefined,
    story: typeof p.story === "string" ? p.story : undefined,
    facts: strs(p.facts),
    goals: strs(p.goals),
    wheel: normWheel(p.wheel),
    who5: score(p.who5),
    pss4: score(p.pss4),
    readiness: score(p.readiness),
    need: typeof p.need === "string" ? p.need : undefined,
    plan: strs(p.plan),
    plantName: typeof p.plantName === "string" ? p.plantName : undefined,
    createdAt: num(p.createdAt) ?? 0,
  });
}

export const normStartMap = (raw: unknown): StartMap => {
  const m = obj(raw);
  return clean({ wheel: normWheel(m.wheel), who5: score(m.who5), pss4: score(m.pss4), readiness: score(m.readiness), at: num(m.at) ?? 0 });
};

export function normSettings(raw: unknown): Settings {
  const s = obj(raw);
  return clean({
    theme: oneOf(s.theme, ["d", "a", "b", "c"] as const, DEFAULT_SETTINGS.theme),
    mode: oneOf(s.mode, ["light", "dark", "system"] as const, DEFAULT_SETTINGS.mode),
    plant: str(s.plant, DEFAULT_SETTINGS.plant),
    background: str(s.background, DEFAULT_SETTINGS.background),
    showAll: s.showAll === true,
    psychologist: typeof s.psychologist === "string" ? s.psychologist : undefined,
  });
}

const normExam = (raw: unknown) => {
  const e = obj(raw);
  return { subject: str(e.subject), date: str(e.date), createdOn: str(e.createdOn) || str(e.date), done: Array.isArray(e.done) ? e.done.filter((d): d is string => typeof d === "string") : [] };
};

export const META_NORM: Record<string, ((v: unknown) => unknown) | undefined> = { profile: normProfile, startMap: normStartMap, settings: normSettings, exam: normExam };
