"use client";
import { useState } from "react";
import { Button, Chip, ProgressTop, Screen } from "@/components/ui";
import { useDemoDraft, useOnboarding } from "@/lib/onboarding";
import { demoDraft } from "@/lib/demo";
import { PSS4_ITEMS, PSS4_OPTIONS, WHO5_ITEMS, WHO5_OPTIONS } from "@/lib/scales";

type Part = "who5" | "pss4" | "ready";

function Option({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onClick}
      className="card cursor-pointer text-left text-[15px] font-bold"
      style={{ padding: "14px 16px", minHeight: 48, fontFamily: "inherit", fontWeight: 700, ...(on ? { background: "var(--chip-on-bg)", color: "var(--chip-on-ink)" } : {}) }}
    >
      {label}
    </button>
  );
}

export default function Survey() {
  useDemoDraft(demoDraft);
  const { draft, update } = useOnboarding();
  const [part, setPart] = useState<Part>("who5");
  const [i, setI] = useState(0);
  const who5Done = draft.who5.filter((v) => v != null).length;
  const pssDone = draft.pss4.filter((v) => v != null).length;

  const answer = (v: number) => {
    if (part === "who5") {
      update((d) => ({ who5: d.who5.map((x, k) => (k === i ? v : x)) }));
      if (i < 4) setI(i + 1);
      else go("pss4");
    } else if (part === "pss4") {
      update((d) => ({ pss4: d.pss4.map((x, k) => (k === i ? v : x)) }));
      if (i < 3) setI(i + 1);
      else go("ready");
    } else update({ readiness: v });
  };
  function go(p: Part) {
    setPart(p);
    setI(0);
  }

  const lead = part === "who5" ? "За последние две недели…" : part === "pss4" ? "За последний месяц…" : "Насколько ты готов что-то менять?";
  const question = part === "who5" ? WHO5_ITEMS[i] : part === "pss4" ? PSS4_ITEMS[i] : "От 0 — «не сейчас» до 10 — «готов начать сегодня»";
  const options = part === "who5" ? [...WHO5_OPTIONS].map((l, v) => ({ l, v })).reverse() : part === "pss4" ? PSS4_OPTIONS.map((l, v) => ({ l, v })) : [];
  const current = part === "who5" ? draft.who5[i] : part === "pss4" ? draft.pss4[i] : draft.readiness;

  return (
    <Screen>
      <ProgressTop back="/onboarding/wheel/" value={0.62} label="5 из 8" />
      <p className="eyebrow mt-1.5">Стартовая карта · 2/3</p>
      <div className="flex gap-1.5" role="group" aria-label="Части опроса">
        <Chip on={part === "who5"} onClick={() => go("who5")}>Самочувствие {who5Done}/5</Chip>
        <Chip on={part === "pss4"} onClick={() => go("pss4")}>Стресс {pssDone}/4</Chip>
        <Chip on={part === "ready"} onClick={() => go("ready")}>Готовность</Chip>
      </div>
      <p className="kicker mt-2">{lead}</p>
      <h1 className="title" style={{ fontSize: part === "ready" ? 22 : 27 }} id="q">
        {question}
      </h1>
      {part === "ready" ? (
        <div role="radiogroup" aria-labelledby="q" className="grid grid-cols-6 gap-1.5">
          {Array.from({ length: 11 }, (_, v) => (
            <button key={v} type="button" role="radio" aria-checked={draft.readiness === v} className="chip" onClick={() => answer(v)}>
              {v}
            </button>
          ))}
        </div>
      ) : (
        <div role="radiogroup" aria-labelledby="q" className="mt-1 flex flex-col gap-2">
          {options.map((o) => (
            <Option key={o.l} label={o.l} on={current === o.v} onClick={() => answer(o.v)} />
          ))}
        </div>
      )}
      <div className="flex-1" />
      <p className="note">{part === "pss4" ? "Шкала стресса PSS-4" : part === "who5" ? "Опросник благополучия WHO-5" : "Готовность 0–10"} · не диагноз · можно пропустить</p>
      <Button href="/onboarding/map/">Дальше</Button>
    </Screen>
  );
}
