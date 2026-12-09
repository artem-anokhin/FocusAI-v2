"use client";
import Link from "next/link";
import { useState } from "react";
import { Play } from "lucide-react";
import { AiBadge, Button, Card, CountUp, InsightsTabs, Screen } from "@/components/ui";
import { aiEnabled, weekNarrative } from "@/lib/ai";
import { WeekStories } from "@/components/WeekStories";
import { useAppData } from "@/lib/hooks";
import { db, setMeta, useLive } from "@/lib/db";
import { anonymize } from "@/lib/ai";
import { hoursText, weekSummary } from "@/lib/week";
import { dayKey, lastDays, shortDate, WEEKDAYS } from "@/lib/dates";
import { facts } from "@/lib/situation";

export default function Week() {
  const app = useAppData();
  const focus = useLive(() => db.focus.toArray()) ?? [];
  const w = weekSummary(app.checkins, focus);
  const range = lastDays(7);
  const start = app.startMap;
  const [stories, setStories] = useState(false);
  const disc = app.unlocked("discoveries") ? app.discoveries()[0] : undefined;
  const [state, setState] = useState<{ text: string; cardId?: string } | "busy" | "none" | null>(null);
  const stored = useLive(async () => (await db.meta.get("letter"))?.value);
  const previous = stored && "text" in stored && "date" in stored ? stored : undefined;
  const goals = useLive(() => db.goals.toArray()) ?? [];
  // A letter stays on screen for a week, then the next one can be asked for.
  const fresh = previous && previous.date >= dayKey(range[0]!) ? previous : undefined;
  const wk = state ?? fresh ?? null;
  const writeWeek = async () => {
    setState("busy");
    const sleep = w.sleepAvg != null ? hoursText(Math.round(w.sleepAvg * 6) / 6) : undefined;
    const r = await weekNarrative({ dniSOtmetkoy: w.count, spalVSrednem: sleep, tihihZahodov: w.focusCount || undefined, tihihMinut: w.focusMinutes || undefined, luchshiyDen: w.bestDay ?? undefined, tipNedeli: `${w.type.name}: ${w.type.text}`, otkrytie: disc ? `${disc.text} (${disc.days} дн.)` : undefined, svyazi: app.discoveries().slice(0, 3).map((d) => `${d.text} (${d.days} дн.)`), cel: goals.filter((g) => !g.done).map((g) => anonymize(g.wish, app.profile?.name)).at(-1), proshloePismo: previous?.text, poDnyam: app.checkins.filter((c) => w.keys.includes(c.date)).map((c) => ({ den: WEEKDAYS[new Date(c.date + "T12:00").getDay()], ...facts(c) })) });
    setState(r ?? "none");
    if (r && app.consent) await setMeta("letter", { date: dayKey(), ...r });
  };
  const startSleep = app.profile?.facts.find((f) => f.startsWith("Сон"))?.split(": ")[1];
  return (
    <Screen tab="insights" loading={!app.ready} gap={16}>
      <h1 className="title">Инструкция</h1>
      <InsightsTabs active="week" />
      <p className="kicker">
        {shortDate(range[0]!)} — {shortDate(range[6]!)}
      </p>
      <Card dark style={{ padding: 20 }}>
        <p className="eyebrow">Тип недели · игровой, не диагноз</p>
        <h2 style={{ fontSize: 24, marginTop: 8 }}>{w.count ? w.type.name : "Неделя только началась"}</h2>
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
      {w.count >= 2 && aiEnabled() && (
        <Card>
          <div className="flex items-center justify-between gap-2">
            <h2>Письмо недели</h2>
            {typeof wk === "object" && wk && <AiBadge />}
          </div>
          {typeof wk === "object" && wk ? (
            <>
              <p className="mt-1.5" style={{ color: "var(--ink)" }}>{wk.text}</p>
              <p className="mt-1.5" style={{ fontSize: 11 }}>
                {wk.cardId && (
                  <>
                    <Link href={`/insights/library/?card=${wk.cardId}`} className="underline">
                      Источник: база знаний
                    </Link>{" "}
                    ·{" "}
                  </>
                )}
                не является медицинской консультацией
              </p>
            </>
          ) : (
            <>
              <p className="mt-1">Что получилось, что стоит заметить и что попробовать дальше. Уходят числа, найденные связи, твоя цель и прошлое письмо — без заметок.</p>
              {wk === "none" && <p className="note mt-2" role="status">Сейчас не получилось. Попробуй ещё раз чуть позже.</p>}
              <div className="mt-2.5">
                <Button small onClick={writeWeek} disabled={wk === "busy"}>
                  {wk === "busy" ? "Пишу…" : "Получить письмо"}
                </Button>
              </div>
            </>
          )}
        </Card>
      )}
      {start && (
        <Card tint={2}>
          <h2>Старт → сейчас</h2>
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
        <Card href="/insights/chapter/">
          <h2>Итоги главы</h2>
          <p>30 дней: старт → сейчас, лучшие открытия</p>
        </Card>
      )}
      <p className="note">Без серий и штрафов: считаем дни с отметкой, а не подряд.</p>
    </Screen>
  );
}
