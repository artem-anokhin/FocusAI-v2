"use client";
import { Card, Chip, Screen, Segmented, TopBar } from "@/components/ui";
import { useTheme, type Mode, type ThemeId } from "@/lib/theme";
import { useAppData } from "@/lib/hooks";
import { db, hasConsent, saveSettings, useLive } from "@/lib/db";
import { BACKGROUNDS, PLANTS } from "@/lib/unlocks";

const PREVIEW: Record<ThemeId, { name: string; bg: string; bar: string; border?: string; radius: number }> = {
  d: { name: "Голубой", bg: "linear-gradient(180deg, #9DBDF5 0%, #CDEFE0 50%, #F3F6FA 100%)", bar: "#2F6FE0", radius: 6 },
  a: { name: "Мягкая", bg: "linear-gradient(170deg, #ECE6FF, #FBEAF2 50%, #FFF1E6)", bar: "#1A1531", radius: 9 },
  b: { name: "Мультяшная", bg: "#FFF3D6", bar: "#FF5FA2", border: "2px solid #111", radius: 6 },
  c: { name: "Сад и небо", bg: "linear-gradient(180deg, #CFE8FA, #F4F7EC 60%, #EFE6D2)", bar: "#2F6B3F", radius: 6 },
};

export default function ThemePage() {
  const { theme, mode, set } = useTheme();
  const app = useAppData();
  const expDone = (useLive(() => db.experiments.where("status").equals("done").count()) ?? 0) > 0;
  const save = async (p: { plant?: string; background?: string }) => {
    if (await hasConsent()) await saveSettings(p);
  };

  return (
    <Screen gap={10}>
      <TopBar back="/me/" title="Оформление" />
      <h2 className="eyebrow mt-1">Тема</h2>
      <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Тема">
        {(Object.keys(PREVIEW) as ThemeId[]).map((id) => {
          const p = PREVIEW[id];
          const on = theme === id;
          return (
            <button key={id} type="button" role="radio" aria-checked={on} onClick={() => set({ theme: id })} className="card cursor-pointer text-left" style={{ padding: 10, fontFamily: "inherit", ...(on ? { outline: "2px solid var(--ink-head)", outlineOffset: -2 } : {}) }}>
              <div className="flex h-[74px] items-end rounded-xl p-2" style={{ background: p.bg, border: p.border, boxSizing: "border-box" }}>
                <span className="block h-[18px] w-full" style={{ background: p.bar, borderRadius: p.radius, border: p.border }} />
              </div>
              <div className="mt-2 flex items-center justify-between">
                <b className="text-[13px] text-head">{p.name}</b>
                {on && <Chip on style={{ padding: "3px 8px", fontSize: 10 }}>выбрана</Chip>}
              </div>
            </button>
          );
        })}
      </div>
      <Card className="flex items-center justify-between gap-2" style={{ padding: "12px 16px" }}>
        <b className="w-[70px] flex-none text-[14px] leading-tight text-head">Тёмная тема</b>
        <Segmented<Mode>
          label="Тёмная тема"
          value={mode}
          onChange={(m) => set({ mode: m })}
          options={[
            { value: "light", label: "Светлая" },
            { value: "dark", label: "Тёмная" },
            { value: "system", label: "Как в системе" },
          ]}
          compact
          className="flex-nowrap [&>button]:px-2 [&>button]:text-[12px]"
        />
      </Card>
      <h2 className="eyebrow mt-1">Растение</h2>
      <div className="grid grid-cols-4 gap-2 text-center" role="radiogroup" aria-label="Растение">
        {PLANTS.map((p) => {
          const open = app.settings.showAll || (p.experiment ? expDone : app.days >= p.day);
          const on = app.settings.plant === p.id;
          return (
            <button key={p.id} type="button" role="radio" aria-checked={on} disabled={!open} onClick={() => save({ plant: p.id })} className="card cursor-pointer disabled:cursor-default" style={{ padding: "10px 4px", fontFamily: "inherit", ...(on ? { outline: "2px solid var(--ink-head)", outlineOffset: -2 } : {}) }}>
              {open ? (
                <span className="mx-auto block h-[34px] w-[34px] -rotate-45 bg-good" style={{ borderRadius: "50% 50% 50% 0" }} aria-hidden />
              ) : (
                <span className="mx-auto block h-[34px] w-[34px] rounded-full" style={{ border: "2px dashed var(--accent)", boxSizing: "border-box" }} aria-hidden />
              )}
              <b className="mt-1.5 block text-[12px] text-head">{p.label}</b>
              {!open && <span className="note block">{p.experiment ? "эксперимент" : `день ${p.day}`}</span>}
            </button>
          );
        })}
      </div>
      <h2 className="eyebrow mt-1">Фон роста</h2>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Фон роста">
        {BACKGROUNDS.map((b) => {
          const open = app.settings.showAll || app.days >= b.day;
          return (
            <button key={b.id} type="button" role="radio" aria-checked={app.settings.background === b.id} disabled={!open} className="chip disabled:opacity-60" onClick={() => save({ background: b.id })}>
              {b.label}
              {!open && ` · день ${b.day}`}
            </button>
          );
        })}
      </div>
      <p className="note text-left">Растения и фоны открываются за регулярность — не за деньги. Пропуски ничего не отнимают. Графика — скоро.</p>
    </Screen>
  );
}
