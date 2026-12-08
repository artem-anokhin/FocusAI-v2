"use client";
import Link from "next/link";
import { useState } from "react";
import { BarChart, Card, Chip, InsightsTabs, Screen, Segmented } from "@/components/ui";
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
  const [range, setRange] = useState<"14" | "30">("14");
  const span = lastDays(Number(range));
  const hist = lastDays(14, addDays(new Date(), -14 * page));

  return (
    <Screen tab="insights" loading={!app.ready} gap={16}>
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
            <div className="flex items-center justify-between gap-2">
              <h2 style={{ margin: 0 }}>{metric.title}</h2>
              <Segmented label="Период" compact value={range} onChange={setRange} options={[{ value: "14", label: "14 дн." }, { value: "30", label: "30 дн." }]} className="flex-nowrap [&>button]:px-2.5 [&>button]:text-[12px]" />
            </div>
            <div className="mt-3">
              <BarChart
                key={`${m}-${range}`}
                label={`${metric.title} за ${range} дней`}
                values={span.map((d) => {
                  const c = by.get(dayKey(d));
                  return c ? metric.get(c) : undefined;
                })}
                labels={span.map((d) => String(d.getDate()))}
                max={metric.max}
                good={metric.good}
                today={span.length - 1}
              />
            </div>
            <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
              <span>
                <span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: "var(--good)" }} />
                {metric.legend}
              </span>
              <span className="whitespace-nowrap">
                <span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: "var(--accent)" }} />
                остальные
              </span>
              <span className="whitespace-nowrap">пунктир — нет отметки</span>
            </p>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <h2 style={{ margin: 0 }}>История дней</h2>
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
                    style={{ background: c ? (good ? "var(--good)" : "var(--accent)") : "var(--track)", color: c ? "#14213d" : "var(--muted-2)" }}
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
