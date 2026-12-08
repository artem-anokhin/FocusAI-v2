"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, Screen, Toggle, TopBar } from "@/components/ui";
import { PlanSteps } from "@/components/PlanSteps";
import { CrisisCard } from "@/components/CrisisCard";
import { useOnboarding } from "@/lib/onboarding";
import { QUICK_PLANS, type QuickTopic } from "@/lib/plans";
import { finishOnboarding } from "@/lib/finish";
import { setGuest } from "@/lib/session";
import { useTheme } from "@/lib/theme";

export default function QuickPlan() {
  const { draft } = useOnboarding();
  const router = useRouter();
  const { theme, mode } = useTheme();
  const [store, setStore] = useState(true);
  const plan = QUICK_PLANS[(draft.quickTopic as QuickTopic) ?? "sleep"] ?? QUICK_PLANS.sleep;

  const plant = async () => {
    await finishOnboarding(draft, plan.steps, store, { theme, mode });
    if (!store) setGuest(true); // in-memory session: works now, nothing on disk
    router.push("/today/");
  };

  return (
    <Screen>
      <TopBar back="/onboarding/question/" title={<span className="kicker">3 из 3</span>} />
      <h1 className="title mt-2">Твой план на неделю: {plan.label}</h1>
      <PlanSteps steps={plan.steps} />
      <p className="note text-left">Общий совет · у каждого шага есть источник в базе знаний · не является медицинской консультацией</p>
      <Card tint={1} className="mt-1">
        <div className="flex items-center justify-between gap-2">
          <h2 style={{ margin: 0 }}>Хранить отметки на этом телефоне</h2>
          <Toggle on={store} onChange={setStore} label="Хранить отметки на этом телефоне" />
        </div>
        <p className="mt-1.5">Только на устройстве, без аккаунта. Можно выгрузить или удалить в любой момент.</p>
      </Card>
      <CrisisCard compact />
      <div className="flex-1" />
      <Button onClick={plant}>{store ? "Посадить росток" : "Дальше без сохранения"}</Button>
    </Screen>
  );
}
