"use client";
import { Button, DrawCheck, Screen, TopBar, SphereIcon } from "@/components/ui";
import { useOnboarding } from "@/lib/onboarding";
import { MAX_TOPICS, QUICK_TOPICS } from "@/lib/plans";

export default function Question() {
  const { draft, update } = useOnboarding();
  return (
    <Screen>
      <TopBar back="/onboarding/welcome/" title={<span className="kicker">2 из 3</span>} />
      <h1 className="title mt-3" id="q">
        Что сейчас мешает?
      </h1>
      <p className="kicker text-[14px]">Выбери до трёх — остальное настроим потом.</p>
      <div role="group" aria-labelledby="q" className="mt-2 flex flex-col gap-2.5">
        {QUICK_TOPICS.map((t) => {
          const chosen = draft.quickTopics ?? [];
          const on = chosen.includes(t.id);
          const full = chosen.length >= MAX_TOPICS && !on;
          return (
            <button
              key={t.id}
              type="button"
              role="checkbox"
              aria-checked={on}
              disabled={full}
              onClick={() => update({ quickTopics: on ? chosen.filter((x) => x !== t.id) : [...chosen, t.id] })}
              className="card flex cursor-pointer items-center gap-3.5 text-left disabled:opacity-50"
              style={{ fontFamily: "inherit", ...(on ? { background: "var(--chip-on-bg)", color: "var(--chip-on-ink)" } : {}) }}
            >
              <SphereIcon id={t.id} size={44} on={on} />
              <span className="flex-1">
                <b className="text-[16px]">{t.title}</b>
                <br />
                <span className="text-[13px]" style={{ color: on ? "inherit" : "var(--muted-2)" }}>
                  {t.text}
                </span>
              </span>
              {on && <DrawCheck />}
            </button>
          );
        })}
      </div>
      <label htmlFor="own" className="eyebrow mt-1">
        Своими словами (по желанию)
      </label>
      <textarea id="own" className="field" rows={2} maxLength={300} placeholder="Например: после пар нет сил, а вечером не могу уснуть" value={draft.quickNote ?? ""} onChange={(e) => update({ quickNote: e.target.value })} />
      <div className="flex-1" />
      <Button href="/onboarding/quick-plan/" disabled={!draft.quickTopics?.length && !draft.quickNote?.trim()}>
        Дальше
      </Button>
    </Screen>
  );
}
