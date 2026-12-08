/** Evening reminder by web push. The server learns only the delivery address and the hour. */
import { API_URL } from "./cloud";

export const pushSupported = () => typeof window !== "undefined" && !!API_URL && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
/** On iPhone push works only for a site added to the Home Screen. */
export const needsInstall = () => typeof window !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent) && !matchMedia("(display-mode: standalone)").matches;

export function toUtcHour(localHour: number, today: Date = new Date()) {
  const d = new Date(today);
  d.setHours(localHour, 0, 0, 0);
  return d.getUTCHours();
}

const keyBytes = (key: string) => Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(key.length / 4) * 4, "=")), (c) => c.charCodeAt(0));

async function post(path: string, body: unknown) {
  const res = await fetch(`${API_URL}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error("Не получилось, попробуй позже");
}

export async function currentSubscription() {
  return (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()) ?? null;
}

export async function enableReminder(localHour: number) {
  if ((await Notification.requestPermission()) !== "granted") throw new Error("Уведомления запрещены в настройках браузера");
  const res = await fetch(`${API_URL}/push/key`);
  if (!res.ok) throw new Error("Напоминания пока не настроены");
  const { public_key } = (await res.json()) as { public_key: string };
  const registration = await navigator.serviceWorker.ready;
  const sub = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(public_key) }).catch(() => {
    // The browser's own message is English and technical.
    throw new Error("Этот браузер не дал включить уведомления. Попробуй Chrome или добавь сайт на экран «Домой».");
  });
  const { endpoint, keys } = sub.toJSON();
  await post("/push/subscribe", { endpoint, keys, hour_utc: toUtcHour(localHour) });
}

export async function disableReminder() {
  const sub = await currentSubscription();
  if (!sub) return;
  await post("/push/unsubscribe", { endpoint: sub.endpoint });
  await sub.unsubscribe();
}
