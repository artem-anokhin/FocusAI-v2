"use client";
import { useEffect, useState } from "react";
import { TreePine } from "lucide-react";
import { plantedTrees } from "@/lib/mission";
import { Card, Chip, Screen } from "@/components/ui";
import { useAppData } from "@/lib/hooks";
import { saveSettings, hasConsent } from "@/lib/db";
import { FEATURE_LABEL, featuresOn, STAGES, stageFor } from "@/lib/unlocks";
import { days as daysWord } from "@/lib/dates";

export default function Growth() {
  const app = useAppData();
  const cur = stageFor(app.days);
  const [trees, setTrees] = useState<number | null>(null);
  useEffect(() => void plantedTrees().then(setTrees), []);
  const C = 2 * Math.PI * 32;
  const pct = Math.min(1, app.days / 30);
  return (
    <Screen tab="growth" loading={!app.ready}>
      <p className="kicker">Рост</p>
      <div className="flex items-center justify-between">
        <h1 className="title">Твой росток</h1>
        <svg viewBox="0 0 80 80" width="72" height="72" role="img" aria-label={`${app.days} из 30 дней с отметкой`}>
          <defs>
            <linearGradient id="gg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#4CC38A" />
              <stop offset="1" stopColor="#F08FA8" />
            </linearGradient>
          </defs>
          <circle cx="40" cy="40" r="32" fill="none" stroke="var(--card-bg)" strokeWidth="8" />
          <circle cx="40" cy="40" r="32" fill="none" stroke="url(#gg)" strokeWidth="8" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} transform="rotate(-90 40 40)" />
          <text x="40" y="38" textAnchor="middle" fontWeight="800" fontSize="18" fill="var(--ink-head)">
            {app.days}
          </text>
          <text x="40" y="52" textAnchor="middle" fontWeight="600" fontSize="9" fill="var(--muted-2)">
            из 30
          </text>
        </svg>
      </div>
      <p className="kicker -mt-1.5">Дни с отметкой. Пропуск ничего не отнимает.</p>
      <ol className="card m-0 list-none" style={{ padding: "4px 16px" }}>
        {STAGES.map((s, i) => {
          const reached = Math.max(app.days, 1) >= s.day;
          const isCur = s.label === cur.label;
          const feats = featuresOn(s.day).map((f) => FEATURE_LABEL[f]);
          const left = s.day - app.days;
          return (
            <li key={s.label} className={`flex gap-3 py-3 ${i < STAGES.length - 1 ? "border-b border-line" : ""}`}>
              <span
                className="h-[34px] w-[34px] flex-none rounded-full"
                style={reached ? { background: isCur ? "var(--accent)" : "var(--good)" } : { border: `2px dashed ${s.day >= 30 ? "#F08FA8" : "var(--accent)"}`, boxSizing: "border-box" }}
                aria-hidden
              />
              <div>
                <h3 style={{ fontSize: 15 }}>
                  {s.label} · день {s.day}{" "}
                  {isCur && (
                    <Chip className="t2" style={{ padding: "3px 8px", fontSize: 10 }}>
                      сейчас
                    </Chip>
                  )}
                </h3>
                <p>
                  {feats.join(", ")}
                  {!reached && ` · через ${daysWord(left)} с отметкой`}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
      <Card tint={2} className="flex items-center gap-3">
        <span className="ib flex-none" style={{ background: "var(--good)", color: "#0f2d1d" }} aria-hidden>
          <TreePine size={20} />
        </span>
        <div>
          <h3 style={{ fontSize: 15 }}>Зацветёт — партнёры посадят настоящее дерево</h3>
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
