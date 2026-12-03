"use client";
import { Pencil } from "lucide-react";
import { useState } from "react";
import { AiBadge, Button, Card, Orb, Screen, Segmented, TopBar } from "@/components/ui";
import { useDemoDraft, useOnboarding } from "@/lib/onboarding";
import { demoDraft } from "@/lib/demo";

export default function Parsed() {
  useDemoDraft(demoDraft);
  const { draft, update } = useOnboarding();
  const [editing, setEditing] = useState<number | null>(null);
  const q = draft.questions[0];

  const setItem = (i: number, value: string) => update((d) => ({ items: d.items.map((it, k) => (k === i ? { ...it, value } : it)) }));

  return (
    <Screen gap={10}>
      <TopBar back="/onboarding/intro/" title={<span className="kicker">3 из 8</span>} />
      <div className="mt-1.5 flex items-center justify-between">
        <h1 className="title">Я понял так</h1>
        {draft.ai && <AiBadge />}
      </div>
      <p className="kicker -mt-1">Факты и цели из рассказа. Оценки сфер — на следующем шаге.</p>
      <div className="card" style={{ padding: "2px 16px" }}>
        {draft.items.length === 0 && <p className="py-3 text-[14px]">Пока ничего не понял. Поправь рассказ или выбери из списка.</p>}
        {draft.items.map((it, i) => (
          <div key={it.label} className={`flex items-start justify-between gap-2 py-3 ${i < draft.items.length - 1 ? "border-b border-line" : ""}`}>
            <div className="min-w-0 flex-1">
              <p className="kicker text-[11px] uppercase">{it.label}</p>
              {editing === i ? (
                <input
                  autoFocus
                  aria-label={it.label}
                  className="field mt-1"
                  value={it.value}
                  onChange={(e) => setItem(i, e.target.value)}
                  onBlur={() => setEditing(null)}
                  onKeyDown={(e) => e.key === "Enter" && setEditing(null)}
                />
              ) : (
                <b className="text-[14px] text-head">{it.value}</b>
              )}
            </div>
            <button type="button" className="kicker -my-2 -mr-3 flex h-11 w-11 flex-none cursor-pointer items-center justify-center border-0 bg-transparent" aria-label={`Изменить: ${it.label}`} onClick={() => setEditing(i)}>
              <Pencil size={16} aria-hidden />
            </button>
          </div>
        ))}
      </div>
      {q && (
        <Card tint={1} style={{ padding: 18 }}>
          <div className="flex items-center gap-2.5">
            <Orb size={32} />
            <p className="eyebrow">Уточню одно</p>
          </div>
          <h3 style={{ fontSize: 17, margin: "10px 0 12px" }}>{q.question}</h3>
          <Segmented
            label={q.question}
            value={draft.answers[q.field]}
            onChange={(v) => update((d) => ({ answers: { ...d.answers, [q.field]: v } }))}
            options={q.options.map((o) => ({ value: o, label: o }))}
          />
          <input
            aria-label="Ответить своими словами"
            className="field mt-2.5"
            style={{ background: "transparent", border: 0, paddingLeft: 0, fontSize: 13 }}
            placeholder="или ответить своими словами"
            value={q.options.includes(draft.answers[q.field] ?? "") ? "" : (draft.answers[q.field] ?? "")}
            onChange={(e) => update((d) => ({ answers: { ...d.answers, [q.field]: e.target.value } }))}
          />
        </Card>
      )}
      <p className="note text-left">Если чего-то не хватает, AI переспросит — не больше двух вопросов. Можно пропустить.</p>
      <div className="flex-1" />
      <div className="grid grid-cols-2 gap-2">
        <Button href="/onboarding/wheel/">Верно, дальше</Button>
        <Button ghost href="/onboarding/intro/">
          Поправить
        </Button>
      </div>
    </Screen>
  );
}
