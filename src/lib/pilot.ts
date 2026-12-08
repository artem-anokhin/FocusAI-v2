/** Anonymous pilot measurements, only after an explicit yes: which days the app was opened and the
 *  WHO-5 total at the start and two weeks later. A random id, no name, no notes. */
import { API_URL } from "./cloud";
import { db, setMeta, write } from "./db";
import { dayKey, fromKey } from "./dates";
import type { PilotState } from "./types";

export const END_AFTER_DAYS = 14;

export const getPilot = async () => (await db.meta.get("pilot"))?.value as PilotState | undefined;
export const pilotDay = (p: PilotState, today: Date = new Date()) => Math.round((fromKey(dayKey(today)).getTime() - fromKey(p.joined).getTime()) / 864e5);
export const endDue = (p: PilotState, today: Date = new Date()) => !p.endDone && pilotDay(p, today) >= END_AFTER_DAYS;

async function send(path: string, body?: unknown, method = "POST") {
  const res = await fetch(`${API_URL}${path}`, { method, headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  if (!res.ok) throw new Error("Не получилось отправить, попробуй позже");
}

export async function joinPilot(score: number) {
  const pid = crypto.randomUUID();
  await send("/pilot/join", { pid });
  await send("/pilot/score", { pid, phase: "start", score });
  await setMeta("pilot", { pid, joined: dayKey() });
}

export async function finishPilot(p: PilotState, score: number) {
  await send("/pilot/score", { pid: p.pid, phase: "end", score });
  await setMeta("pilot", { ...p, endDone: true });
}

export async function leavePilot(p: PilotState) {
  await send(`/pilot/${p.pid}`, undefined, "DELETE");
  await write(() => db.meta.delete("pilot"));
}

/** Once a day when the app opens. Silent: a missed ping must never bother anyone. */
export async function pingPilot() {
  if (!API_URL) return;
  try {
    const p = await getPilot();
    if (!p || p.lastPing === dayKey()) return;
    await send("/pilot/day", { pid: p.pid });
    await setMeta("pilot", { ...p, lastPing: dayKey() });
  } catch {
    // offline or server asleep: try again next time
  }
}
