"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, Chip, Screen, Toggle, TopBar } from "@/components/ui";
import { PlanSteps } from "@/components/PlanSteps";
import { CrisisCard } from "@/components/CrisisCard";
import { useDemoDraft, useOnboarding } from "@/lib/onboarding";
import { demoDraft } from "@/lib/demo";
import { draftScores } from "@/lib/draftScores";
import { mainNeed } from "@/lib/needs";
import { NEED_LABEL, planForNeed } from "@/lib/plans";
import { weakSpheres, sphereLabel } from "@/lib/spheres";
import { finishOnboarding } from "@/lib/finish";
import { setGuest } from "@/lib/session";
import { useTheme } from "@/lib/theme";

export default function PlanStep() {
  useDemoDraft(demoDraft);
  const { draft } = useOnboarding();
  const router = useRouter();
  const { theme, mode } = useTheme();
  const [store, setStore] = useState(true);
  const [busy, setBusy] = useState(false);
  const need = mainNeed(draft.wheel, draftScores(draft));
  const steps = planForNeed(need);
  const also = weakSpheres(draft.wheel).map(sphereLabel).find((l) => l.toLowerCase() !== NEED_LABEL[need]);

  const plant = async () => {
    setBusy(true);
    await finishOnboarding(draft, steps, store, { theme, mode });
    if (!store) setGuest(true); // in-memory session: works now, nothing on disk
    router.push("/today/");
  };

  return (
    <Screen gap={10}>
      <TopBar back="/onboarding/needs/" title={<span className="kicker">8 из 8</span>} />
      <h1 className="title mt-1.5">Твой план на неделю</h1>
      <div className="flex items-center gap-1.5">
        <Chip on className="whitespace-nowrap">Главное сейчас: {NEED_LABEL[need]}</Chip>
        {also && <span className="kicker">ещё: {also.toLowerCase()}</span>}
      </div>
      <PlanSteps steps={steps} tinted />
      <p className="note text-left">Общий совет · шаги из базы знаний с источниками · не является медицинской консультацией</p>
      <Card className="flex items-center justify-between gap-2">
        <div>
          <h2 style={{ fontSize: 14 }}>Хранить на этом телефоне</h2>
          <p style={{ fontSize: 12 }}>Без аккаунта. Удалить можно в любой момент.</p>
        </div>
        <Toggle on={store} onChange={setStore} label="Хранить на этом телефоне" />
      </Card>
      <CrisisCard line />
      <div className="flex-1" />
      <Button onClick={plant} disabled={busy}>
        {store ? "Посадить росток" : "Дальше без сохранения"}
      </Button>
    </Screen>
  );
}
