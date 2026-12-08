"use client";
import { useEffect, useState } from "react";
import { TreePine } from "lucide-react";
import { plantedTrees } from "@/lib/mission";
import { Card, Chip, PlantIcon, Screen } from "@/components/ui";
import { useAppData } from "@/lib/hooks";
import { saveSettings, hasConsent } from "@/lib/db";
import { BACKGROUNDS, FEATURE_LABEL, featuresOn, PLANTS, STAGES, stageFor } from "@/lib/unlocks";
import { days as daysWord } from "@/lib/dates";

/** Growth glyph: 5 hand-drawn stages, only theme tokens (adapts to D/A/B/C × light/dark). */
function StageGlyph({ stage, size = 88 }: { stage: string; size?: number }) {
  const stroke = "var(--accent)";
  const soft = "color-mix(in srgb, var(--accent) 20%, transparent)";
  const leaf = "var(--good)";
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" fill="none" aria-hidden="true" className="flex-none">
      <path d="M18 86 H78" stroke={stroke} strokeWidth="5" strokeLinecap="round" opacity=".45" />
      {stage === "Семя" && <ellipse cx="48" cy="60" rx="14" ry="17" fill={soft} stroke={stroke} strokeWidth="5" />}
      {stage === "Росток" && (
        <>
          <path d="M48 86 V44" stroke={stroke} strokeWidth="5" strokeLinecap="round" />
          <path d="M48 62 C36 60 30 50 32 40 C44 40 50 48 48 62Z" fill={leaf} opacity=".9" />
          <path d="M48 54 C60 52 66 42 64 32 C52 32 46 40 48 54Z" fill={leaf} opacity=".65" />
        </>
      )}
      {stage === "Саженец" && (
        <>
          <path d="M48 86 V30" stroke={stroke} strokeWidth="5" strokeLinecap="round" />
          <path d="M48 66 C36 64 30 54 32 44 C44 44 50 52 48 66Z" fill={leaf} opacity=".9" />
          <path d="M48 56 C60 54 66 44 64 34 C52 34 46 42 48 56Z" fill={leaf} opacity=".65" />
          <path d="M48 44 C40 42 36 36 37 28 C45 28 49 34 48 44Z" fill={leaf} opacity=".8" />
        </>
      )}
      {(stage === "Дерево" || stage === "Цветёт") && (
        <>
          <path d="M48 86 V48" stroke={stroke} strokeWidth="6" strokeLinecap="round" />
          <circle cx="48" cy="34" r="20" fill={soft} stroke={stroke} strokeWidth="5" />
          <circle cx="32" cy="46" r="12" fill={soft} stroke={stroke} strokeWidth="4" />
          <circle cx="64" cy="46" r="12" fill={soft} stroke={stroke} strokeWidth="4" />
          {stage === "Цветёт" && (
            <>
              <circle cx="48" cy="28" r="4" fill={stroke} />
              <circle cx="38" cy="38" r="3.2" fill={stroke} />
              <circle cx="58" cy="38" r="3.2" fill={stroke} />
              <circle cx="32" cy="46" r="2.6" fill={leaf} />
              <circle cx="64" cy="46" r="2.6" fill={leaf} />
            </>
          )}
        </>
      )}
    </svg>
  );
}

export default function Growth() {
  const app = useAppData();
  const cur = stageFor(app.days);
  const nextStage = STAGES.find((s) => s.day > Math.max(app.days, 1)) ?? null;
  const [trees, setTrees] = useState<number | null>(null);
  useEffect(() => void plantedTrees().then(setTrees), []);
  const pct = Math.min(1, app.days / 30);
  const cosmetics = [
    ...PLANTS.filter((p) => p.day > 0).map((p) => ({ label: p.label, day: p.day })),
    ...BACKGROUNDS.filter((b) => b.day > 0).map((b) => ({ label: b.label, day: b.day })),
  ].sort((a, b) => a.day - b.day);
  return (
    <Screen tab="growth" loading={!app.ready} gap={16}>
      <h1 className="sr-only">Рост</h1>
      <p className="kicker">Рост</p>
      <Card
        className="glow relative overflow-hidden"
        style={{
          padding: 20,
          background: "linear-gradient(160deg, color-mix(in srgb, var(--accent) 26%, var(--card-bg)), var(--card-bg) 72%)",
        }}
      >
        <svg className="pointer-events-none absolute inset-x-0 bottom-0 w-full" height="54" viewBox="0 0 390 54" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 30 C70 12 140 22 210 30 S330 18 390 26 V54 H0Z" fill="color-mix(in srgb, var(--good) 16%, transparent)" />
          <path d="M0 42 C80 28 170 36 250 40 S350 32 390 38 V54 H0Z" fill="color-mix(in srgb, var(--accent) 12%, transparent)" />
        </svg>
        <div className="relative flex items-center gap-4">
          {app.settings.plant && app.settings.plant !== "sprout" && app.days >= 7 ? <PlantIcon id={app.settings.plant} size={104} /> : <StageGlyph stage={cur.label} size={104} />}
          <div className="flex-1">
            <p className="eyebrow">Рост · {app.days} из 30 дней</p>
            <h2 style={{ fontSize: 27, margin: "4px 0 6px" }}>{cur.label}</h2>
            <p>{nextStage ? `Дальше — ${nextStage.label.toLowerCase()} · через ${daysWord(nextStage.day - app.days)} с отметкой` : "Максимум — цветёшь!"}</p>
          </div>
        </div>
        <div className="track relative mt-3" role="progressbar" aria-valuenow={app.days} aria-valuemin={0} aria-valuemax={30} aria-label="Прогресс роста">
          <span style={{ width: `${pct * 100}%` }} />
        </div>
      </Card>
      <p className="kicker -mt-1.5">Дни с отметкой. Пропуск ничего не отнимает.</p>
      <ol
        className="card relative m-0 list-none before:absolute before:bottom-5 before:left-[32px] before:top-5 before:w-0.5 before:rounded before:bg-[var(--line)] before:content-['']"
        style={{ padding: "4px 16px 4px 12px" }}
      >
        {STAGES.map((s, i) => {
          const reached = Math.max(app.days, 1) >= s.day;
          const isCur = s.label === cur.label;
          const feats = featuresOn(s.day).map((f) => FEATURE_LABEL[f]);
          const left = s.day - app.days;
          return (
            <li key={s.label} className={`flex gap-3 py-3 ${i < STAGES.length - 1 ? "border-b border-line" : ""}`}>
              <span
                className="relative z-10 h-[34px] w-[34px] flex-none rounded-full"
                style={
                  reached
                    ? { background: isCur ? "var(--accent)" : "var(--good)", ...(isCur ? { boxShadow: "0 0 0 5px color-mix(in srgb, var(--accent) 25%, transparent)" } : {}) }
                    : { border: `2px dashed ${s.day >= 30 ? "var(--blossom)" : "var(--accent)"}`, boxSizing: "border-box", background: "var(--card-bg)" }
                }
                aria-hidden
              />
              <div>
                <h2 style={{ fontSize: 15 }}>
                  {s.label} · день {s.day}{" "}
                  {isCur && (
                    <Chip className="t2" style={{ padding: "3px 8px", fontSize: 10 }}>
                      сейчас
                    </Chip>
                  )}
                </h2>
                <p>
                  {feats.join(", ")}
                  {!reached && ` · через ${daysWord(left)} с отметкой`}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
      <Card tint={1}>
        <h2 style={{ fontSize: 15 }}>Оформление за регулярность</h2>
        {cosmetics.map((c) => (
          <p key={c.label}>
            {c.label} · {app.settings.showAll || app.days >= c.day ? "открыто" : `день ${c.day}`}
          </p>
        ))}
      </Card>
      <Card tint={2} className="flex items-center gap-3">
        <span className="ib flex-none" style={{ background: "var(--good)", color: "#0f2d1d" }} aria-hidden>
          <TreePine size={20} />
        </span>
        <div>
          <h2 style={{ fontSize: 15 }}>Зацветёт — партнёры посадят настоящее дерево</h2>
          <p>{trees == null ? "Партнёров ищем — здесь появится счётчик посаженных деревьев." : `Уже посажено: ${trees}`}</p>
        </div>
      </Card>
      {!app.settings.showAll && (
        <button
          type="button"
          className="kicker min-h-11 cursor-pointer border-0 bg-transparent underline"
          onClick={async () => {
            if (await hasConsent()) await saveSettings({ showAll: true });
          }}
        >
          Показать все функции сразу
        </button>
      )}
    </Screen>
  );
}
