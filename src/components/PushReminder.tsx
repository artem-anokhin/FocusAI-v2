"use client";
import { useEffect, useState } from "react";
import { currentSubscription, disableReminder, enableReminder, needsInstall, pushSupported } from "@/lib/push";

/** Push controls under the calendar reminder. Hidden when the server or the browser cannot do push. */
export function PushReminder({ time }: { time: string }) {
  const [state, setState] = useState<"hidden" | "install" | "off" | "on">("hidden");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser features are read on the client only
    if (needsInstall()) setState("install");
    else if (pushSupported()) void currentSubscription().then((s) => setState(s ? "on" : "off"));
  }, []);

  if (state === "hidden") return null;
  if (state === "install") return <p className="mt-2">Чтобы приходили уведомления на iPhone: «Поделиться» → «На экран „Домой“», и открой приложение оттуда.</p>;

  const run = async (action: () => Promise<void>, next: "on" | "off", done: string) => {
    setBusy(true);
    setMsg("");
    try {
      await action();
      setState(next);
      setMsg(done);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Не получилось");
    } finally {
      setBusy(false);
    }
  };
  const hour = Number(time.slice(0, 2));

  return (
    <div className="mt-2">
      <button type="button" className="btn ghost small" disabled={busy} onClick={() => void run(() => enableReminder(hour), "on", `Напомню около ${hour}:00.`)}>
        {state === "on" ? "Обновить время уведомления" : "Присылать уведомление"}
      </button>
      {state === "on" && (
        <button type="button" className="btn ghost small mt-2" disabled={busy} onClick={() => void run(disableReminder, "off", "Уведомления выключены.")}>
          Выключить уведомления
        </button>
      )}
      {msg && (
        <p className="note mt-1" role="status">
          {msg}
        </p>
      )}
    </div>
  );
}
