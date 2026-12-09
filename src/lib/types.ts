import type { Wheel } from "./spheres";
import type { ThemeId, Mode } from "./theme";

export type Delta = -1 | 0 | 1;
export const BEDTIMES = ["до 23", "23–00", "00–02", "после 2"] as const;
export const STATES = ["спокойно", "мотивирован", "тревожно", "рассеянно", "вымотан", "перегружен"] as const;
export const DEFAULT_TAGS = ["#недосып", "#контрольная", "#много пар", "#спорт", "#прогулка", "#кофе после 18"] as const;

/** One Minutka per day. Optional fields mean "skipped". */
export type Checkin = {
  date: string;
  energy?: Delta;
  tension?: Delta;
  bedtime?: 0 | 1 | 2 | 3;
  tags: string[];
  sleepHours?: number;
  meals?: number;
  coffee?: number;
  water?: number;
  states?: string[];
  moved?: boolean;
  studyLoad?: Delta;
  rest?: Delta;
  savedAt: number;
};

export const MISS_REASONS = ["Не по делу", "Банально", "Слишком длинно", "Не так понял"] as const;
export type Reply = { text: string; cardId?: string; ai: boolean; rating?: "up" | "down"; reason?: string };
export type Note = { id?: number; at: number; text: string; crisis?: boolean; aiDraft?: string; reply?: Reply };
export type Experiment = { id?: number; title: string; question: string; discoveryId?: string; startDate: string; days: Record<string, boolean>; status: "active" | "done" | "stopped" };
export type Habit = { id?: number; title: string; createdAt: number; log: string[]; archived?: boolean };
export type Goal = { id?: number; wish: string; outcome: string; obstacle: string; plan: string; steps?: { text: string; done: boolean }[]; createdAt: number; done?: boolean };
export type TestKind = "reaction" | "stroop" | "sequence";
export type TestResult = { id?: number; kind: TestKind; at: number; score: number };
export type Flow = { focus?: number; interest?: number; difficulty?: number };
export type FocusSession = { id?: number; at: number; minutes: number; done: boolean; flow?: Flow };
/** An unfinished quiet-focus session, so it can be resumed from Today. */
export type ActiveFocus = { task: string; steps: string[]; min: number; amb: string; aside: boolean; leftSec: number; at: number };

export type Profile = {
  name?: string;
  status?: string;
  story?: string;
  facts: string[];
  goals: string[];
  wheel: Wheel;
  who5?: number;
  pss4?: number;
  readiness?: number;
  need?: string;
  /** Topics picked on the quick start (labels), shown to the AI. */
  topics?: string[];
  plan: string[];
  plantName?: string;
  createdAt: number;
};
export type StartMap = { wheel: Wheel; who5?: number; pss4?: number; readiness?: number; at: number };
export type Consent = { at: number; version: number; ai: boolean };
export type Settings = { theme: ThemeId; mode: Mode; plant: string; background: string; showAll: boolean; psychologist?: string };
export const DEFAULT_SETTINGS: Settings = { theme: "a", mode: "system", plant: "sprout", background: "sky", showAll: false };

/** «Режим сессии»: one upcoming exam and the plan steps already done (by date). */
export type Exam = { subject: string; date: string; createdOn: string; done: string[] };
/** Anonymous pilot participation, only after an explicit yes. */
export type PilotState = { pid: string; joined: string; lastPing?: string; endDone?: boolean };
/** The last «письмо недели», kept so the next one can look back at it. */
export type Letter = { date: string; text: string; cardId?: string };
/** Membership in a small study group: an invite code and a secret token, nothing about the person. */
export type Buddy = { token: string; code: string; lastMark?: string };
