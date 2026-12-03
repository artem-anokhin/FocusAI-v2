"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Orb } from "@/components/ui";
import { mmss, useCountdown } from "@/components/Timer";
import { AMBIENTS, chime, playAmbient, type Ambient } from "@/lib/sound";
import { db, hasConsent, write } from "@/lib/db";

type P = { min: number; amb: Ambient; aside: boolean; task: string };

export default function FocusRun() {
  const router = useRouter();
  const [p, setP] = useState<P>({ min: 25, amb: "silence", aside: false, task: "" });
  const [running, setRunning] = useState(false);
  const [left, setLeft] = useCountdown(p.min * 60, running);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const min = Number(q.get("min")) || 25;
    const next = { min, amb: (q.get("amb") as Ambient) || "silence", aside: q.get("aside") === "1", task: q.get("task") ?? "" };
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read URL once
    setP(next);
    setLeft(min * 60);
    setRunning(!q.has("demo"));
    if (q.has("demo")) setLeft(18 * 60 + 42);
  }, [setLeft]);

  useEffect(() => (running ? playAmbient(p.amb) : undefined), [running, p.amb]);

  useEffect(() => {
    if (!running) return;
    let lock: { release: () => Promise<void> } | undefined;
    const nav = navigator as unknown as { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    void nav.wakeLock?.request("screen").then((l) => (lock = l)).catch(() => {});
    return () => void lock?.release();
  }, [running]);

  const finish = async (done: boolean) => {
    setRunning(false);
    const minutes = Math.round((p.min * 60 - left) / 60);
    if (minutes > 0 && (await hasConsent())) await write(() => db.focus.add({ at: Date.now(), minutes, done }));
    router.push("/today/");
  };

  useEffect(() => {
    if (left === 0 && running) {
      chime();
      // eslint-disable-next-line react-hooks/set-state-in-effect -- timer reached zero
      setRunning(false);
      setFinished(true);
    }
  }, [left, running]);

  const total = p.min * 60;
  const C = 2 * Math.PI * 128;
  const offset = C * (left / total);
  const bg = p.aside ? "#05070d" : "radial-gradient(circle at 50% 38%, #5B9BEA 0%, #1B2B4B 55%, #2F5FD0 100%)";

  return (
    <main className="screen no-tabs items-center text-center" style={{ background: bg, color: "#fff" }} aria-label="Тихий заход">
      <div className="flex w-full justify-between">
        <span className="chip" style={{ background: "rgba(255,255,255,.1)", color: "#E4EEFF" }}>
          {AMBIENTS.find((a) => a.id === p.amb)?.label}
        </span>
        <span className="chip" style={{ background: "rgba(255,255,255,.1)", color: "#E4EEFF" }}>
          {p.min} мин
        </span>
      </div>
      <h1 className="m-0 mt-7 text-[15px] font-semibold" style={{ color: "#E4EEFF" }}>
        {p.task || "Тихий заход"}
      </h1>
      <svg viewBox="0 0 300 300" width={p.aside ? 320 : 300} height={p.aside ? 320 : 300} role="timer" aria-label={`Осталось ${mmss(left)}`} className="mt-3">
        <defs>
          <linearGradient id="fr" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#5B8DEF" />
            <stop offset="1" stopColor="#4CC38A" />
          </linearGradient>
        </defs>
        <circle cx="150" cy="150" r="128" fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="16" />
        <circle cx="150" cy="150" r="128" fill="none" stroke="url(#fr)" strokeWidth="16" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={offset} transform="rotate(-90 150 150)" />
        <circle cx="150" cy="150" r="96" fill="rgba(255,255,255,.04)" />
        <text x="150" y="160" textAnchor="middle" fill="#fff" fontFamily="inherit" fontWeight="800" fontSize={p.aside ? 64 : 56} letterSpacing="-2">
          {mmss(left)}
        </text>
        <text x="150" y="192" textAnchor="middle" fill="#C9D7F2" fontFamily="inherit" fontWeight="600" fontSize="14">
          {finished ? "готово" : "осталось"}
        </text>
      </svg>
      {!p.aside && (
        <>
          <Orb size={56} className="mt-2 opacity-90" />
          <p className="m-0 mt-1.5 text-[11px]" style={{ color: "#C9D7F2" }}>
            здесь будет персонаж с чаем
          </p>
        </>
      )}
      {finished && <p className="m-0 text-[15px] font-semibold">Получилось. Отдохни пару минут.</p>}
      <div className="flex-1" />
      <div className="grid w-full grid-cols-2 gap-2.5">
        {finished ? (
          <button type="button" className="btn col-span-2" style={{ background: "#fff", color: "#1B2B4B", boxShadow: "none", border: 0 }} onClick={() => finish(true)}>
            Сохранить и выйти
          </button>
        ) : (
          <>
            <button type="button" className="btn" style={{ background: "#fff", color: "#1B2B4B", boxShadow: "none", border: 0 }} onClick={() => setRunning(!running)}>
              {running ? "Пауза" : "Продолжить"}
            </button>
            <button type="button" className="btn" style={{ background: "rgba(255,255,255,.1)", color: "#fff", boxShadow: "none", border: 0 }} onClick={() => finish(false)}>
              Завершить
            </button>
          </>
        )}
      </div>
    </main>
  );
}
