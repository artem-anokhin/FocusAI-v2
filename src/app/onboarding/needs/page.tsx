"use client";
import { Gauge } from "lucide-react";
import { Button, Card, ProgressTop, Screen } from "@/components/ui";
import { useDemoDraft, useOnboarding } from "@/lib/onboarding";
import { demoDraft } from "@/lib/demo";
import { draftScores } from "@/lib/draftScores";
import { mainNeed, NEEDS } from "@/lib/needs";
import { NEED_LABEL } from "@/lib/plans";
import { SPHERES, weakSpheres } from "@/lib/spheres";
import { stressLabel } from "@/lib/scales";

export default function Needs() {
  useDemoDraft(demoDraft);
  const { draft } = useOnboarding();
  const s = draftScores(draft);
  const need = mainNeed(draft.wheel, s);
  const weak = weakSpheres(draft.wheel);
  const next = weak.find((id) => (need === "calm" ? true : id !== weak[0]));
  const rows = [
    ...weak.slice(0, 2).map((id) => ({ k: SPHERES.find((x) => x.id === id)!.label, v: `${draft.wheel[id]} из 10` })),
    ...(s.pss4 != null ? [{ k: "Стресс", v: stressLabel(s.pss4) }] : []),
    ...(s.who5 != null ? [{ k: "Самочувствие", v: `${s.who5} из 100` }] : []),
  ];
  return (
    <Screen gap={10}>
      <ProgressTop back="/onboarding/map/" value={0.88} label="7 из 8" />
      <p className="eyebrow mt-1.5">Главная потребность</p>
      <h1 className="title">Похоже, тебе сейчас больше всего нужно: {NEED_LABEL[need]}</h1>
      <Card dark style={{ padding: 18 }}>
        <h2>Почему я так думаю</h2>
        <div className="mt-2.5 flex flex-col gap-2 text-[14px]">
          {rows.map((r) => (
            <div key={r.k} className="flex justify-between">
              <span style={{ color: "var(--dark-muted)" }}>{r.k}</span>
              <b>{r.v}</b>
            </div>
          ))}
        </div>
        <p className="mt-3">{NEEDS[need].why}. Это гипотеза, а не диагноз — поправь, если не так.</p>
      </Card>
      {next && (
        <Card tint={2} className="flex items-center gap-3">
          <span className="h-9 w-9 flex-none rounded-xl bg-good" aria-hidden />
          <div>
            <h2 style={{ fontSize: 15 }}>Следом: {SPHERES.find((x) => x.id === next)!.label.toLowerCase()}</h2>
            <p>{draft.wheel[next]} из 10 — вернёмся к этому через неделю.</p>
          </div>
        </Card>
      )}
      {draft.readiness != null && (
        <Card className="flex items-center gap-3">
          <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl" style={{ background: "var(--t1)", color: "var(--ink-head)" }} aria-hidden><Gauge size={18} /></span>
          <div>
            <h2 style={{ fontSize: 15 }}>Готовность {draft.readiness} из 10</h2>
            <p>{draft.readiness >= 6 ? "Ты настроен менять — начнём с малого, чтобы не перегореть." : "Начнём совсем с малого — без давления."}</p>
          </div>
        </Card>
      )}
      <div className="flex-1" />
      <div className="grid grid-cols-2 gap-2">
        <Button href="/onboarding/plan/">Да, собрать план</Button>
        <Button ghost href="/onboarding/wheel/">
          Не совсем
        </Button>
      </div>
    </Screen>
  );
}
