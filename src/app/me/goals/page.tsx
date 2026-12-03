"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Button, Card, Screen, TopBar } from "@/components/ui";
import { Locked } from "@/components/Locked";
import { useAppData } from "@/lib/hooks";
import { db, useLive, write } from "@/lib/db";
import type { Goal } from "@/lib/types";

const FIELDS = [
  { k: "wish", label: "Желание", hint: "Чего хочешь за 2–4 недели? Реально, но с вызовом." },
  { k: "outcome", label: "Результат", hint: "Что будет лучшим итогом? Представь его." },
  { k: "obstacle", label: "Препятствие", hint: "Что внутри тебя мешает больше всего?" },
  { k: "plan", label: "План «если…, то…»", hint: "Если случится препятствие, то я сделаю…" },
] as const;
type Form = Record<(typeof FIELDS)[number]["k"], string>;

export default function Goals() {
  const app = useAppData();
  const goals = useLive(() => db.goals.filter((g) => !g.done).toArray());
  const [form, setForm] = useState<Form | null>(null);
  const [step, setStep] = useState("");
  const g: Goal | undefined = goals?.[0];
  const steps = g?.steps ?? [];
  const doneN = steps.filter((s) => s.done).length;
  const setSteps = (s: Goal["steps"]) => write(() => db.goals.update(g!.id!, { steps: s }));

  const header = (
    <TopBar
      back="/me/"
      title="Цели"
      right={
        <button type="button" className="ib" aria-label="Новая цель" onClick={() => setForm({ wish: "", outcome: "", obstacle: "", plan: "" })} disabled={!app.unlocked("goals")}>
          <Plus size={20} aria-hidden />
        </button>
      }
    />
  );

  if (app.ready && !app.unlocked("goals"))
    return (
      <Screen>
        {header}
        <Locked feature="goals" days={app.days} />
      </Screen>
    );

  if (form || (goals && !g))
    return (
      <Screen gap={10}>
        {header}
        <h1 className="title mt-1.5">Цель по WOOP</h1>
        <p className="kicker">Четыре шага. Метод связан с лучшим достижением целей — эффект умеренный.</p>
        {FIELDS.map((f) => (
          <Card key={f.k}>
            <label htmlFor={f.k} className="eyebrow block">
              {f.label}
            </label>
            <p className="mt-1">{f.hint}</p>
            <textarea id={f.k} rows={2} className="field mt-2 resize-none" value={form?.[f.k] ?? ""} onChange={(e) => setForm({ ...(form ?? { wish: "", outcome: "", obstacle: "", plan: "" }), [f.k]: e.target.value })} />
          </Card>
        ))}
        <div className="flex-1" />
        <Button
          disabled={!form || FIELDS.some((f) => !form[f.k].trim())}
          onClick={async () => {
            await write(() => db.goals.add({ ...form!, steps: [], createdAt: Date.now() }));
            setForm(null);
          }}
        >
          Сохранить цель
        </Button>
      </Screen>
    );

  if (!g) return <Screen>{header}</Screen>;
  return (
    <Screen gap={10}>
      {header}
      <h1 className="title mt-1.5">{g.wish}</h1>
      <div className="card" style={{ padding: "2px 16px" }}>
        {FIELDS.map((f, i) => (
          <div key={f.k} className={`py-3 ${i < 3 ? "border-b border-line" : ""}`}>
            <p className="eyebrow">{f.label}</p>
            <b className="text-[14px] text-head">{g[f.k]}</b>
          </div>
        ))}
      </div>
      <Card tint={2}>
        <h2>Маленькие шаги</h2>
        <div className="mt-2.5 flex flex-col gap-1 text-[14px] font-semibold">
          {steps.map((s, i) => (
            <label key={i} className="flex min-h-11 cursor-pointer items-center gap-2" style={{ color: s.done ? "var(--ink)" : "var(--muted-2)" }}>
              <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={s.done} onChange={() => setSteps(steps.map((x, k) => (k === i ? { ...x, done: !x.done } : x)))} />
              {s.text}
            </label>
          ))}
          <form
            className="flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!step.trim()) return;
              await setSteps([...steps, { text: step.trim(), done: false }]);
              setStep("");
            }}
          >
            <label htmlFor="step" className="sr-only">
              Новый шаг
            </label>
            <input id="step" className="field" placeholder="+ маленький шаг" value={step} onChange={(e) => setStep(e.target.value)} />
          </form>
        </div>
      </Card>
      <Card>
        <div className="flex justify-between">
          <h2 style={{ margin: 0 }}>Прогресс</h2>
          <b>
            {doneN} из {steps.length} шагов
          </b>
        </div>
        <div className="track accent mt-2.5">
          <span style={{ width: `${steps.length ? (doneN / steps.length) * 100 : 0}%` }} />
        </div>
      </Card>
      <div className="flex-1" />
      {doneN < steps.length ? (
        <Button onClick={() => setSteps(steps.map((s, k) => (k === steps.findIndex((x) => !x.done) ? { ...s, done: true } : s)))}>Отметить шаг</Button>
      ) : (
        <Button onClick={() => write(() => db.goals.update(g.id!, { done: true }))} disabled={!steps.length}>
          Цель достигнута
        </Button>
      )}
    </Screen>
  );
}
