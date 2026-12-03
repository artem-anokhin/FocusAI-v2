"use client";
import { Button, Screen, TopBar } from "@/components/ui";
import { useOnboarding } from "@/lib/onboarding";
import { QUICK_TOPICS } from "@/lib/plans";

export default function Question() {
  const { draft, update } = useOnboarding();
  return (
    <Screen>
      <TopBar back="/onboarding/welcome/" title={<span className="kicker">2 из 3</span>} />
      <h1 className="title mt-3" id="q">
        Что сейчас мешает больше всего?
      </h1>
      <p className="kicker text-[14px]">Выбери одно — остальное настроим потом.</p>
      <div role="radiogroup" aria-labelledby="q" className="mt-2 flex flex-col gap-2.5">
        {QUICK_TOPICS.map((t) => {
          const on = draft.quickTopic === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => update({ quickTopic: t.id })}
              className="card flex cursor-pointer items-center gap-3.5 text-left"
              style={{ fontFamily: "inherit", ...(on ? { background: "var(--chip-on-bg)", color: "var(--chip-on-ink)" } : {}) }}
            >
              <span className="h-11 w-11 flex-none rounded-[14px]" style={{ background: on ? "rgba(255,255,255,.25)" : t.tint }} aria-hidden />
              <span>
                <b className="text-[16px]">{t.title}</b>
                <br />
                <span className="text-[13px]" style={{ color: on ? "inherit" : "var(--muted-2)" }}>
                  {t.text}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex-1" />
      <Button href="/onboarding/quick-plan/" disabled={!draft.quickTopic}>
        Дальше
      </Button>
    </Screen>
  );
}
