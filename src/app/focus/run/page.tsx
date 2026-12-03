"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Orb } from "@/components/ui";
import { mmss, useCountdown } from "@/components/Timer";
import { AMBIENTS, chime, playAmbient, type Ambient } from "@/lib/sound";
import { db, hasConsent, write } from "@/lib/db";
import { DrawCheck, Segmented } from "@/components/ui";
import { clearActiveFocus, FLOW_QUESTIONS, getActiveFocus, saveActiveFocus } from "@/lib/focus";
import { haptic } from "@/lib/haptics";
import type { Flow } from "@/lib/types";

type P = { min: number; amb: Ambient; aside: boolean; task: string; steps: string[] };
const light = { background: "#fff", color: "#1B2B4B", boxShadow: "none", border: 0 } as const;
const glass = { background: "rgba(255,255,255,.1)", color: "#fff", boxShadow: "none", border: 0 } as const;

export default function FocusRun() {
  const router = useRouter();
  const [p, setP] = useState<P>({ min: 25, amb: "silence", aside: false, task: "", steps: [] });
  const [running, setRunning] = useState(false);
  const [left, setLeft] = useCountdown(p.min * 60, running);
  const [finished, setFinished] = useState(false);
  const [warm, setWarm] = useState(false);
  const [doneSteps, setDoneSteps] = useState<number[]>([]);
  const [flow, setFlow] = useState<Flow | null>(null);
  const [spent, setSpent] = useState(0);
  const [ended, setEnded] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.has("resume")) {
      void getActiveFocus().then((a) => {
        if (!a) return router.replace("/focus/");
        setP({ min: a.min, amb: a.amb as Ambient, aside: a.aside, task: a.task, steps: a.steps });
        setLeft(a.leftSec);
        setRunning(true);
      });
      return;
    }
    const min = Number(q.get("min")) || 25;
    const steps = (q.get("steps") ?? "").split("\n").filter(Boolean).slice(0, 4);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read URL once
    setP({ min, amb: (q.get("amb") as Ambient) || "silence", aside: q.get("aside") === "1", task: q.get("task") ?? "", steps });
    const sec = Number(q.get("sec"));
    setWarm(sec > 0);
    setLeft(sec > 0 ? sec : min * 60);
    setRunning(!q.has("demo"));
    if (q.has("demo")) setLeft(18 * 60 + 42);
  }, [setLeft, router]);

  // A paused or closed session can be resumed from Today.
  useEffect(() => {
    if (warm || finished || flow || ended) return;
    const save = () => left > 0 && left < p.min * 60 && void saveActiveFocus({ task: p.task, steps: p.steps, min: p.min, amb: p.amb, aside: p.aside, leftSec: left, at: Date.now() });
    if (!running) {
      save();
      return;
    }
    const id = setInterval(save, 15000);
    return () => clearInterval(id);
  }, [running, warm, finished, flow, ended, left, p]);

  useEffect(() => (running ? playAmbient(p.amb) : undefined), [running, p.amb]);

  useEffect(() => {
    if (!running) return;
    let lock: { release: () => Promise<void> } | undefined;
    const nav = navigator as unknown as { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    void nav.wakeLock?.request("screen").then((l) => (lock = l)).catch(() => {});
    return () => void lock?.release();
  }, [running]);

  const finish = (done: boolean) => {
    setEnded(true);
    setRunning(false);
    const minutes = Math.round((p.min * 60 - left) / 60);
    if (minutes < 1) {
      void clearActiveFocus();
      return router.push("/today/");
    }
    setSpent(minutes);
    setFinished(done);
    setFlow({});
  };
  const saveSession = async (withFlow: boolean) => {
    haptic();
    if (await hasConsent()) await write(() => db.focus.add({ at: Date.now(), minutes: spent, done: finished, ...(withFlow && flow && Object.keys(flow).length ? { flow } : {}) }));
    await clearActiveFocus();
    router.push("/today/");
  };

  useEffect(() => {
    if (left === 0 && running) {
      chime();
      haptic([20, 60, 20]);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- timer reached zero
      setRunning(false);
      setFinished(true);
    }
  }, [left, running]);

  if (flow)
    return (
      <main className="screen no-tabs" aria-label="После захода">
        <p className="eyebrow mt-4">Тихий заход · {spent} мин</p>
        <h1 className="title">Как прошло?</h1>
        <p className="note">Три коротких вопроса, по желанию. Помогут увидеть, что связано с твоим фокусом.</p>
        {FLOW_QUESTIONS.map((f) => (
          <div key={f.key} className="card">
            <h3>{f.q}</h3>
            <div className="mt-2.5">
              <Segmented label={f.q} columns={5} value={flow[f.key] ? String(flow[f.key]) : null} onChange={(v) => setFlow({ ...flow, [f.key]: Number(v) })} options={["1", "2", "3", "4", "5"].map((v) => ({ value: v, label: v }))} />
            </div>
            <div className="mt-1 flex justify-between text-[11px] text-muted">
              <span>{f.low}</span>
              <span>{f.high}</span>
            </div>
          </div>
        ))}
        <div className="flex-1" />
        <button type="button" className="btn" onClick={() => saveSession(true)}>
          Сохранить
        </button>
        <button type="button" className="btn ghost" onClick={() => saveSession(false)}>
          Пропустить
        </button>
      </main>
    );

  const total = warm ? 30 : p.min * 60;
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
          {warm ? "30 сек" : `${p.min} мин`}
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
      {p.steps.length > 0 && (
        <ul className="m-0 mt-2 flex w-full list-none flex-col gap-1.5 p-0 text-left" aria-label="Микрошаги">
          {p.steps.map((s, i) => {
            const on = doneSteps.includes(i);
            return (
              <li key={i}>
                <button type="button" role="checkbox" aria-checked={on} className="chip w-full justify-start gap-2" style={on ? { background: "var(--good)", color: "#0f2d1d" } : glass} onClick={() => setDoneSteps(on ? doneSteps.filter((x) => x !== i) : [...doneSteps, i])}>
                  {on ? <DrawCheck /> : <span className="h-4 w-4 flex-none rounded-full border-2 border-current opacity-70" aria-hidden />}
                  {s}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {warm && left === 0 && <p className="m-0 text-[15px] font-semibold">Начало положено. Это самое трудное.</p>}
      {finished && !warm && <p className="m-0 text-[15px] font-semibold">Получилось. Отдохни пару минут.</p>}
      <div className="flex-1" />
      <div className="grid w-full grid-cols-2 gap-2.5">
        {warm && finished ? (
          <>
            <button type="button" className="btn col-span-2" style={light} onClick={() => { setWarm(false); setFinished(false); setLeft(p.min * 60); setRunning(true); }}>
              Продолжить · {p.min} минут
            </button>
            <button type="button" className="btn col-span-2" style={glass} onClick={() => router.push("/today/")}>
              Хватит на сейчас
            </button>
          </>
        ) : finished ? (
          <button type="button" className="btn col-span-2" style={light} onClick={() => finish(true)}>
            Дальше
          </button>
        ) : (
          <>
            <button type="button" className="btn" style={light} onClick={() => setRunning(!running)}>
              {running ? "Пауза" : "Продолжить"}
            </button>
            <button type="button" className="btn" style={glass} onClick={() => finish(false)}>
              Завершить
            </button>
          </>
        )}
      </div>
    </main>
  );
}
