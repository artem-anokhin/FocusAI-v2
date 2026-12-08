"use client";
import Link from "next/link";
import { Button, Foku, Screen } from "@/components/ui";
import { useOnboarding } from "@/lib/onboarding";

export default function Welcome() {
  const { draft, update } = useOnboarding();
  return (
    <Screen>
      <div className="flex items-center justify-between">
        <span className="kicker">1 из 8</span>
        <Link href="/onboarding/question/" className="kicker -my-3 flex min-h-11 items-center">
          Пропустить
        </Link>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-[18px] text-center">
        <div className="relative h-[220px] w-[220px]">
          <span className="absolute inset-0 scale-[1.18] rounded-full" style={{ background: "radial-gradient(circle, color-mix(in srgb, var(--good) 28%, transparent), transparent 68%)" }} aria-hidden />
          <Foku size={220} className="absolute inset-0" />
        </div>
        <h1 className="title mt-4" style={{ fontSize: 34 }}>
          Привет! Давай вырастим твой росток
        </h1>
        <p className="kicker max-w-[300px] text-[15px] leading-normal">Минута в день — и ты начнёшь понимать, что помогает именно тебе.</p>
      </div>
      <div className="card">
        <label htmlFor="sprout" className="kicker mb-2 block">
          Как назовём росток?
        </label>
        <input id="sprout" className="field font-bold" style={{ fontSize: 16, border: 0, background: "var(--input-bg)", borderRadius: 14 }} placeholder="Фоку" value={draft.plantName} onChange={(e) => update({ plantName: e.target.value })} />
      </div>
      <Button href="/onboarding/intro/">Дальше</Button>
      <Button ghost small href="/me/tests/?run=stroop">
        Разминка «Цвет и слово» · 1 мин
      </Button>
    </Screen>
  );
}
