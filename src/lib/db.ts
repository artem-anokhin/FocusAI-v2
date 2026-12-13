import { META_NORM, normCheckin, normExperiment, normFocus, normGoal, normHabit, normNote, normTest } from "./normalize";
import Dexie, { liveQuery, type Table } from "dexie";
import { useEffect, useState } from "react";
import { THEME_CACHE_KEY } from "./theme";
import type { ActiveFocus, Checkin, Buddy, Consent, Exam, Letter, PilotState, Experiment, FocusSession, Goal, Habit, Note, Profile, Settings, StartMap, TestResult } from "./types";
import { DEFAULT_SETTINGS } from "./types";

type Meta = { key: "profile"; value: Profile } | { key: "consent"; value: Consent } | { key: "settings"; value: Settings } | { key: "startMap"; value: StartMap } | { key: "activeFocus"; value: ActiveFocus } | { key: "exam"; value: Exam } | { key: "pilot"; value: PilotState } | { key: "letter"; value: Letter } | { key: "buddy"; value: Buddy };
type MetaKey = Meta["key"];
type MetaValue<K extends MetaKey> = Extract<Meta, { key: K }>["value"];

/** Demo mode lives in its own database, so real data is never touched. */
export const DEMO_KEY = "focusai-demo";
export const isDemo = () => typeof localStorage !== "undefined" && localStorage.getItem(DEMO_KEY) === "1";

class FocusDB extends Dexie {
  meta!: Table<Meta, MetaKey>;
  checkins!: Table<Checkin, string>;
  notes!: Table<Note, number>;
  experiments!: Table<Experiment, number>;
  habits!: Table<Habit, number>;
  goals!: Table<Goal, number>;
  tests!: Table<TestResult, number>;
  focus!: Table<FocusSession, number>;
  constructor() {
    super(isDemo() ? "focusai-demo" : "focusai");
    this.version(1).stores({
      meta: "key",
      checkins: "date",
      notes: "++id, at",
      experiments: "++id, status, startDate",
      habits: "++id",
      goals: "++id",
      tests: "++id, kind, at",
      focus: "++id, at",
    });
    // Old or imported records are brought to the current shape on every read.
    const norms: [Table<never, never>, (v: unknown) => unknown][] = [
      [this.checkins as never, normCheckin],
      [this.notes as never, normNote],
      [this.experiments as never, normExperiment],
      [this.habits as never, normHabit],
      [this.goals as never, normGoal],
      [this.tests as never, normTest],
      [this.focus as never, normFocus],
    ];
    for (const [table, fn] of norms) table.hook("reading", fn as never);
    this.meta.hook("reading", (m) => (m && META_NORM[m.key] && m.value != null ? { ...m, value: META_NORM[m.key]!(m.value) } : m) as never);
  }
}

export const db = new FocusDB();
export const TABLES = ["meta", "checkins", "notes", "experiments", "habits", "goals", "tests", "focus"] as const;

export class ConsentRequired extends Error {
  constructor() {
    super("Nothing is stored before consent");
  }
}

export async function getMeta<K extends MetaKey>(key: K): Promise<MetaValue<K> | undefined> {
  return (await db.meta.get(key))?.value as MetaValue<K> | undefined;
}
export const hasConsent = async () => !!(await getMeta("consent"));

/** Every write goes through here: nothing is stored before consent. */
export async function write<T>(fn: () => Promise<T>): Promise<T> {
  if (!(await hasConsent())) throw new ConsentRequired();
  return fn();
}

export async function giveConsent(c: Omit<Consent, "at">) {
  await db.meta.put({ key: "consent", value: { ...c, at: Date.now() } });
}

export const setMeta = <K extends MetaKey>(key: K, value: MetaValue<K>) => write(() => db.meta.put({ key, value } as Meta));

/** Saves run one after another, so quick taps never overwrite each other. */
let settingsQueue: Promise<unknown> = Promise.resolve();
export function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const run = settingsQueue.then(() => saveSettingsNow(patch));
  settingsQueue = run.catch(() => {});
  return run;
}
async function saveSettingsNow(patch: Partial<Settings>) {
  const cur = (await getMeta("settings")) ?? DEFAULT_SETTINGS;
  const next = { ...cur, ...patch };
  await setMeta("settings", next);
  localStorage.setItem(THEME_CACHE_KEY, JSON.stringify({ theme: next.theme, mode: next.mode }));
  return next;
}

export const saveCheckin = (c: Checkin) => write(() => db.checkins.put({ ...c, tags: c.tags ?? [] }));

/** An empty checkin (nothing filled in) must not count as a marked day for unlocks. */
export const checkinHasData = (c: Checkin): boolean =>
  c.energy != null ||
  c.tension != null ||
  c.bedtime != null ||
  c.sleepHours != null ||
  c.meals != null ||
  c.coffee != null ||
  c.water != null ||
  c.moved != null ||
  c.studyLoad != null ||
  c.rest != null ||
  (c.states?.length ?? 0) > 0 ||
  (c.tags?.length ?? 0) > 0;
export const addNote = (n: Note) => write(() => db.notes.add(n));

const EXPORT_VERSION = 1;
export type ExportFile = { app: "focusai"; version: number; exportedAt: number; data: Record<(typeof TABLES)[number], unknown[]> };

export async function exportAll(): Promise<ExportFile> {
  const data = {} as ExportFile["data"];
  for (const t of TABLES) data[t] = await db.table(t).toArray();
  return { app: "focusai", version: EXPORT_VERSION, exportedAt: Date.now(), data };
}

export async function importAll(file: unknown) {
  const f = file as ExportFile;
  if (!f || f.app !== "focusai" || f.version !== EXPORT_VERSION || typeof f.data !== "object") throw new Error("Это не файл FocusAI");
  const meta = (f.data.meta ?? []) as Meta[];
  if (!meta.some((m) => m.key === "consent")) throw new Error("В файле нет согласия");
  await db.transaction("rw", TABLES.map((t) => db.table(t)), async () => {
    for (const t of TABLES) {
      await db.table(t).clear();
      const rows = f.data[t];
      if (Array.isArray(rows)) await db.table(t).bulkPut(rows);
    }
  });
}

export async function deleteAll() {
  await db.transaction("rw", TABLES.map((t) => db.table(t)), async () => {
    for (const t of TABLES) await db.table(t).clear();
  });
  localStorage.removeItem(THEME_CACHE_KEY);
}

/** Live query hook (no extra deps). `undefined` while loading. */
/** Last live-query error (temporary diagnostics for the loading hang). */
export let lastLiveError: string | null = null;
export function useLive<T>(query: () => Promise<T>, deps: unknown[] = []): T | undefined {
  const [value, setValue] = useState<T>();
  useEffect(() => {
    const sub = liveQuery(query).subscribe({
      next: setValue,
      error: (e) => {
        lastLiveError = String(e).slice(0, 300);
        console.error("[focusai] live query failed", e);
      },
    });
    return () => sub.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the caller passes the query dependencies
  }, deps);
  return value;
}
