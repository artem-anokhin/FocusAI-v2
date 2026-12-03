"use client";
import { Card, InsightsTabs, Screen } from "@/components/ui";
import { useAppData } from "@/lib/hooks";
import { db, useLive } from "@/lib/db";
import { hoursText, weekSummary } from "@/lib/week";
import { lastDays, shortDate } from "@/lib/dates";

export default function Week() {
  const app = useAppData();
  const focus = useLive(() => db.focus.toArray()) ?? [];
  const w = weekSummary(app.checkins, focus);
  const range = lastDays(7);
  const start = app.startMap;
  const startSleep = app.profile?.facts.find((f) => f.startsWith("Сон"))?.split(": ")[1];
  return (
    <Screen tab="insights" gap={10}>
      <h1 className="title">Инструкция</h1>
      <InsightsTabs active="week" />
      <p className="kicker">
        {shortDate(range[0]!)} — {shortDate(range[6]!)}
      </p>
      <Card dark style={{ padding: 20 }}>
        <p className="eyebrow">Тип недели · игровой, не диагноз</p>
        <h3 style={{ fontSize: 24, marginTop: 8 }}>{w.count ? w.type.name : "Неделя только началась"}</h3>
        <p>{w.count ? w.type.text : "Отметь пару Минуток — и здесь появится итог."}</p>
      </Card>
      <div className="grid grid-cols-2 gap-2.5">
        {[
          ["Минуток", <>{w.count}<span key="s" className="text-[14px] text-muted-2">/7</span></>],
          ["Сон в среднем", w.sleepAvg != null ? hoursText(Math.round(w.sleepAvg * 6) / 6) : "—"],
          ["Тихий заход", w.focusCount ? `${w.focusCount} · ${w.focusMinutes} м` : "—"],
          ["Лучший день", w.bestDay ?? "—"],
        ].map(([k, v]) => (
          <Card key={String(k)}>
            <p className="kicker text-[11px]">{k}</p>
            <b className="text-[26px] tracking-[-0.03em] text-head">{v}</b>
          </Card>
        ))}
      </div>
      {start && (
        <Card tint={2}>
          <h3>Старт → сейчас</h3>
          <p style={{ color: "var(--ink)" }}>
            Сон: {startSleep ?? `${start.wheel.sleep}/10`} → {w.sleepAvg != null ? hoursText(Math.round(w.sleepAvg * 6) / 6) : "—"} · Минуток за неделю: {w.count} из 7
          </p>
        </Card>
      )}
      <p className="note">Без серий и штрафов: считаем дни с отметкой, а не подряд.</p>
    </Screen>
  );
}
