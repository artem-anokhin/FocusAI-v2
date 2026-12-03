"use client";
import { useState } from "react";
import { Play } from "lucide-react";
import { Card, CountUp, InsightsTabs, Screen } from "@/components/ui";
import { WeekStories } from "@/components/WeekStories";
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
  const [stories, setStories] = useState(false);
  const disc = app.unlocked("discoveries") ? app.discoveries()[0] : undefined;
  const startSleep = app.profile?.facts.find((f) => f.startsWith("Сон"))?.split(": ")[1];
  return (
    <Screen tab="insights" loading={!app.ready} gap={10}>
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
          ["Минуток", <><CountUp to={w.count} /><span key="s" className="text-[14px] text-muted-2">/7</span></>],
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
      {w.count > 0 && (
        <button type="button" className="btn" onClick={() => setStories(true)}>
          <Play size={18} aria-hidden /> Итоги недели
        </button>
      )}
      {stories && (
        <WeekStories
          onClose={() => setStories(false)}
          d={{ range: `${shortDate(range[0]!)} — ${shortDate(range[6]!)}`, count: w.count, type: w.type, sleepAvg: w.sleepAvg != null ? hoursText(Math.round(w.sleepAvg * 6) / 6) : undefined, bestDay: w.bestDay, focusCount: w.focusCount, focusMinutes: w.focusMinutes, discovery: disc && { text: disc.text, days: disc.days } }}
        />
      )}
      {app.unlocked("chapter") && (
        <Card href="/insights/chapter/" tint={3}>
          <h3>Итоги главы</h3>
          <p>30 дней: старт → сейчас, лучшие открытия</p>
        </Card>
      )}
      <p className="note">Без серий и штрафов: считаем дни с отметкой, а не подряд.</p>
    </Screen>
  );
}
