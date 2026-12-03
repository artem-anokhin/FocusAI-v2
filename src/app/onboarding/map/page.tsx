"use client";
import { Button, ProgressTop, Screen } from "@/components/ui";
import { MapView } from "@/components/MapView";
import { CrisisCard } from "@/components/CrisisCard";
import { useDemoDraft, useOnboarding } from "@/lib/onboarding";
import { demoDraft } from "@/lib/demo";
import { draftScores } from "@/lib/draftScores";
import { needsHelpCard } from "@/lib/scales";

export default function MapStep() {
  useDemoDraft(demoDraft);
  const { draft } = useOnboarding();
  const s = draftScores(draft);
  return (
    <Screen gap={10}>
      <ProgressTop back="/onboarding/survey/" value={0.75} label="6 из 8" />
      <p className="eyebrow mt-1.5">Стартовая карта · 3/3</p>
      <h1 className="title">Твоя карта сейчас</h1>
      <MapView wheel={draft.wheel} {...s} />
      {needsHelpCard(s) && <CrisisCard line />}
      <p className="note">Это твоя стартовая точка. Через 30 дней нарисуем карту заново и сравним.</p>
      <div className="flex-1" />
      <Button href="/onboarding/needs/">Что мне сейчас нужно?</Button>
    </Screen>
  );
}
