"use client";
import Link from "next/link";
import { useState } from "react";
import { Card, Chip, InsightsTabs, Screen } from "@/components/ui";
import { Locked } from "@/components/Locked";
import { useAppData } from "@/lib/hooks";
import { addDays, dayKey, lastDays, WEEKDAYS } from "@/lib/dates";
import type { Checkin } from "@/lib/types";

const METRICS = {
  sleep: { label: "Сон", title: "Сон, часы", get: (c: Checkin) => c.sleepHours, max: 10, good: (v: number) => v >= 7, legend: "Зелёным — 7 часов и больше" },
  mood: { label: "Настроение", title: "Спокойствие", get: (c: Checkin) => (c.tension == null ? undefined : 2 - c.tension), max: 3, good: (v: number) => v >= 2, legend: "Зелёным — спокойнее обычного" },
  focus: { label: "Фокус", title: "Энергия и фокус", get: (c: Checkin) => (c.energy == null ? undefined : c.energy + 2), max: 3, good: (v: number) => v >= 3, legend: "Зелёным — лучше, чем вчера" },
  coffee: { label: "Кофеин", title: "Кофе, чашки", get: (c: Checkin) => c.coffee, max: 5, good: (v: number) => v <= 2, legend: "Зелёным — до 2 чашек" },
} as const;
type M = keyof typeof METRICS;
const MONTHS = ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"];

export default function Stats() {
  const app = useAppData();
  const [m, setM] = useState<M>("sleep");
  const [page, setPage] = useState(0);
  const metric = METRICS[m];
  const by = new Map(app.checkins.map((c) => [c.date, c]));
  const days14 = lastDays(14);
  const hist = lastDays(14, addDays(new Date(), -14 * page));

  return (
    <Screen tab="insights" gap={10}>
      <h1 className="title">Инструкция</h1>
      <InsightsTabs active="stats" />
      {app.ready && !app.unlocked("stats") ? (
        <Locked feature="stats" days={app.days} />
      ) : (
        <>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Показатель">
            {(Object.keys(METRICS) as M[]).map((k) => (
              <Chip key={k} on={m === k} onClick={() => setM(k)}>
                {METRICS[k].label}
              </Chip>
            ))}
          </div>
          <Card>
            <div className="flex items-center justify-between">
              <h3 style={{ margin: 0 }}>{metric.title}</h3>
              <span className="kicker">14 дней</span>
            </div>
            <div className="mt-3 flex h-[110px] items-end gap-[5px]" role="img" aria-label={`${metric.title} за 14 дней: ${days14.map((d) => metric.get(by.get(dayKey(d)) ?? { date: "", tags: [], savedAt: 0 }) ?? "нет").join(", ")}`}>
              {days14.map((d) => {
                const v = by.get(dayKey(d)) ? metric.get(by.get(dayKey(d))!) : undefined;
                return <span key={dayKey(d)} className="flex-1 rounded-md" style={{ height: v == null ? "35%" : `${Math.max(8, (v / metric.max) * 100)}%`, background: v == null ? "var(--track)" : metric.good(v) ? "#4CC38A" : "#5B8DEF" }} />;
              })}
            </div>
            <p className="mt-2">{metric.legend}. Серым — нет отметки.</p>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <h3 style={{ margin: 0 }}>История дней</h3>
              <span className="flex items-center gap-1">
                <button type="button" className="kicker h-11 w-11 cursor-pointer border-0 bg-transparent" aria-label="Раньше" onClick={() => setPage(page + 1)}>
                  ‹
                </button>
                <span className="kicker">{MONTHS[hist[13]!.getMonth()]}</span>
                <button type="button" className="kicker h-11 w-11 cursor-pointer border-0 bg-transparent disabled:opacity-30" aria-label="Позже" disabled={page === 0} onClick={() => setPage(page - 1)}>
                  ›
                </button>
              </span>
            </div>
            <div className="mt-2 grid grid-cols-7 gap-[5px]">
              {hist.map((d) => {
                const k = dayKey(d);
                const c = by.get(k);
                const good = c && (c.energy ?? 0) > 0;
                return (
                  <Link
                    key={k}
                    href={`/minutka/?date=${k}`}
                    className="flex aspect-square items-center justify-center rounded-lg text-[11px] font-bold"
                    style={{ background: c ? (good ? "#4CC38A" : "#5B8DEF") : "var(--track)", color: c ? "#14213d" : "var(--muted-2)" }}
                    aria-label={`${d.getDate()}, ${WEEKDAYS[d.getDay()]}: ${c ? "есть Минутка" : "без отметки"}`}
                  >
                    {d.getDate()}
                  </Link>
                );
              })}
            </div>
            <p className="mt-2">Зелёным — день с хорошей энергией, синим — остальные. Нажми на день — откроется его Минутка</p>
          </Card>
        </>
      )}
    </Screen>
  );
}
