"use client";
import Link from "next/link";
import { Button, Chip, ProgressTop, Range, Screen , SphereIcon } from "@/components/ui";
import { useDemoDraft, useOnboarding } from "@/lib/onboarding";
import { demoDraft } from "@/lib/demo";
import { SPHERES, type SphereId } from "@/lib/spheres";

const LABELS: Partial<Record<SphereId, string>> = { study: "Учёба и работа" };

export default function WheelStep() {
  useDemoDraft(demoDraft);
  const { draft, update } = useOnboarding();
  const set = (id: SphereId, v: number) => update((d) => ({ wheel: { ...d.wheel, [id]: v }, touched: d.touched.includes(id) ? d.touched : [...d.touched, id] }));
  // One soft clarification: the first sphere where the person's value differs from the story by ≥3.
  const conflict = SPHERES.map((s) => s.id).find((id) => {
    const story = draft.storyWheel[id];
    return story != null && draft.touched.includes(id) && Math.abs(draft.wheel[id] - story) >= 3 && draft.answers[`wheel-${id}`] == null;
  });
  const resolved = (id: SphereId) => draft.answers[`wheel-${id}`];

  return (
    <Screen gap={10}>
      <ProgressTop back="/onboarding/parsed/" value={0.5} label="4 из 8" />
      <p className="eyebrow mt-1.5">Стартовая карта · 1/3</p>
      <h1 className="title">Как у тебя сейчас в каждой сфере?</h1>
      <p className="kicker">От 1 до 10. Часть заполнена по рассказу — твой ответ всегда главнее.</p>
      <div className="card" style={{ padding: "6px 16px" }}>
        {SPHERES.map((s, i) => {
          const v = draft.wheel[s.id];
          const fromStory = draft.storyWheel[s.id] != null && !draft.touched.includes(s.id);
          const story = draft.storyWheel[s.id];
          const label = LABELS[s.id] ?? s.label;
          return (
            <div key={s.id} className={`py-[7px] ${i < SPHERES.length - 1 ? "border-b border-line" : ""}`}>
              <div className="slider-row relative min-h-11">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2"><SphereIcon id={s.id} size={24} /><b className="text-[14px] text-head">{label}</b></span>
                <span className="flex items-center gap-1.5">
                  {fromStory && <Chip className="t1" style={{ padding: "3px 8px", fontSize: 10 }}>из рассказа</Chip>}
                  {resolved(s.id) === "story" && story != null && <Chip style={{ padding: "3px 8px", fontSize: 10 }}>ты: {draft.answers[`wheel-${s.id}-was`]} → {v}</Chip>}
                  <b>{v}</b>
                </span>
              </div>
              <Range value={v} onChange={(n) => set(s.id, n)} label={label} />
              </div>
              {conflict === s.id && story != null && (
                <div className="mt-2 rounded-[14px] px-3 py-2.5" style={{ background: "var(--t1)" }}>
                  <p className="m-0 text-[12px] font-semibold text-ink">
                    {s.id === "sleep" ? `Из рассказа сон выходит примерно на ${story}, а ты оценил его на ${v}. Тебе хватает или уже привык?` : `По рассказу похоже на ${story}, а ты поставил ${v}. Как точнее?`}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Chip onClick={() => update((d) => ({ answers: { ...d.answers, [`wheel-${s.id}`]: "keep" } }))} style={{ fontSize: 12, padding: "6px 10px" }}>
                      {s.id === "sleep" ? `Хватает, оставить ${v}` : `Оставить ${v}`}
                    </Chip>
                    <Chip
                      onClick={() => update((d) => ({ wheel: { ...d.wheel, [s.id]: story }, answers: { ...d.answers, [`wheel-${s.id}`]: "story", [`wheel-${s.id}-was`]: String(v) } }))}
                      style={{ fontSize: 12, padding: "6px 10px" }}
                    >
                      {s.id === "sleep" ? `Привык — поставлю ${story}` : `Поставить ${story}`}
                    </Chip>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="card" style={{ padding: 16 }}>
        <h2 id="prio">Что улучшить в первую очередь?</h2>
        <p className="mt-1">Выбери до трёх, по желанию. Подсказки начнутся с них.</p>
        <div role="group" aria-labelledby="prio" className="mt-2 flex flex-wrap gap-1.5">
          {SPHERES.map((s) => {
            const chosen = draft.priorities ?? [];
            const on = chosen.includes(s.id);
            return (
              <Chip key={s.id} on={on} onClick={() => update({ priorities: on ? chosen.filter((x) => x !== s.id) : chosen.length < 3 ? [...chosen, s.id] : chosen })}>
                {s.label}
              </Chip>
            );
          })}
        </div>
      </div>
      <div className="flex-1" />
      <Button href="/onboarding/survey/">Дальше</Button>
      <Link href="/onboarding/plan/" className="kicker flex min-h-11 items-center justify-center underline">
        Пропустить карту
      </Link>
    </Screen>
  );
}
