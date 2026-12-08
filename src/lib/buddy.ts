/** A small group by invite code: friends see only which days each one marked. No names, no messages. */
import { API_URL } from "./cloud";
import { checkinHasData, db, setMeta, write } from "./db";
import { dayKey } from "./dates";
import type { Buddy } from "./types";

export type Friend = { mascot: string; me: boolean; days: boolean[] };

export const getBuddy = async () => (await db.meta.get("buddy"))?.value as Buddy | undefined;

async function call<T>(path: string, init: { method?: string; body?: unknown; token?: string } = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: init.method ?? "GET",
    headers: { ...(init.body ? { "content-type": "application/json" } : {}), ...(init.token ? { "x-member-token": init.token } : {}) },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  if (res.status === 404) throw new Error("Приглашение не найдено");
  if (res.status === 409) throw new Error("В группе уже пять человек");
  if (res.status !== 401 || init.method !== "DELETE") if (!res.ok) throw new Error("Не получилось, попробуй позже");
  return (res.status === 204 || !res.ok ? undefined : await res.json()) as T;
}

async function enter(path: string, body?: unknown) {
  const r = await call<{ member_token: string; code: string }>(path, { method: "POST", body });
  await setMeta("buddy", { token: r.member_token, code: r.code });
}
export const createGroup = () => enter("/groups");
export const joinGroup = (code: string) => enter("/groups/join", { code });

export async function leaveGroup(b: Buddy) {
  await call("/groups/me", { method: "DELETE", token: b.token });
  await write(() => db.meta.delete("buddy"));
}

/** Tell the group that today is marked, once a day. Silent on failure. */
export async function shareToday() {
  if (!API_URL) return;
  try {
    const b = await getBuddy();
    const today = dayKey();
    if (!b || b.lastMark === today) return;
    const checkin = await db.checkins.get(today);
    if (!checkin || !checkinHasData(checkin)) return;
    await call("/groups/mark", { method: "POST", token: b.token, body: { day: today } });
    await setMeta("buddy", { ...b, lastMark: today });
  } catch {
    // offline: try again next time
  }
}

export const groupWeek = (b: Buddy) => call<Friend[]>(`/groups/me?day=${dayKey()}`, { token: b.token });
