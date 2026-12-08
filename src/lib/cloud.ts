/** Optional account and encrypted backup. The password never leaves the device: two different keys are
 *  derived from it, one to sign in and one to encrypt, so the server cannot read a backup. */
import { exportAll, importAll } from "./db";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");
export const cloudEnabled = () => !!API_URL;

const SESSION = "focusai-cloud";
const ITERATIONS = 310_000;
export type Session = { email: string; token: string; key: string };

export const getSession = (): Session | null => {
  try {
    return JSON.parse(localStorage.getItem(SESSION) ?? "null");
  } catch {
    return null;
  }
};
export const signOut = () => localStorage.removeItem(SESSION);

const utf8 = (s: string) => new TextEncoder().encode(s);
function toBase64(bytes: Uint8Array) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
const fromBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function deriveKeys(email: string, password: string) {
  const material = await crypto.subtle.importKey("raw", utf8(password), "PBKDF2", false, ["deriveBits"]);
  const bits = async (purpose: string) =>
    new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", iterations: ITERATIONS, salt: utf8(`focusai:${purpose}:${email.trim().toLowerCase()}`) }, material, 256));
  return { authKey: [...(await bits("auth"))].map((b) => b.toString(16).padStart(2, "0")).join(""), key: toBase64(await bits("enc")) };
}

const aes = (key: string) => crypto.subtle.importKey("raw", fromBase64(key), "AES-GCM", false, ["encrypt", "decrypt"]);

export async function encrypt(key: string, data: unknown) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const out = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aes(key), utf8(JSON.stringify(data)));
  return { iv: toBase64(iv), ciphertext: toBase64(new Uint8Array(out)) };
}

export async function decrypt(key: string, box: { iv: string; ciphertext: string }): Promise<unknown> {
  const out = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(box.iv) }, await aes(key), fromBase64(box.ciphertext));
  return JSON.parse(new TextDecoder().decode(out));
}

const MESSAGES: Record<number, string> = {
  401: "Неверный email или пароль",
  404: "Копий пока нет",
  409: "Такой email уже зарегистрирован — войди",
  413: "Копия слишком большая",
  422: "Проверь email",
  429: "Слишком много попыток, подожди немного",
};

async function call<T>(path: string, init: { method?: string; body?: unknown; token?: string } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: init.method ?? "GET",
      headers: { ...(init.body ? { "content-type": "application/json" } : {}), ...(init.token ? { authorization: `Bearer ${init.token}` } : {}) },
      body: init.body ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new Error("Нет связи с сервером");
  }
  if (res.status === 401 && init.token) {
    signOut();
    throw new Error("Сессия закончилась — войди заново");
  }
  if (!res.ok) throw new Error(MESSAGES[res.status] ?? "Сервер не ответил, попробуй позже");
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export async function signIn(email: string, password: string, create: boolean): Promise<Session> {
  const { authKey, key } = await deriveKeys(email, password);
  const body = { email: email.trim(), auth_key: authKey, ...(create ? { accept_privacy: true } : {}) };
  const { access_token } = await call<{ access_token: string }>(create ? "/auth/register" : "/auth/login", { method: "POST", body });
  const session = { email: email.trim().toLowerCase(), token: access_token, key };
  localStorage.setItem(SESSION, JSON.stringify(session));
  return session;
}

export async function saveBackup(s: Session) {
  return call<{ created_at: string }>("/backups", { method: "POST", token: s.token, body: await encrypt(s.key, await exportAll()) });
}

export const listBackups = (s: Session) => call<{ id: number; created_at: string }[]>("/backups", { token: s.token });

export async function restoreBackup(s: Session) {
  const box = await call<{ iv: string; ciphertext: string }>("/backups/latest", { token: s.token });
  await importAll(await decrypt(s.key, box));
}

export async function deleteAccount(s: Session) {
  await call<void>("/auth/me", { method: "DELETE", token: s.token });
  signOut();
}
