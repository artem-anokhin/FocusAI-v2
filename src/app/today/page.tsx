"use client";
import Link from "next/link";
import { Circle, Lightbulb, Mic, Play } from "lucide-react";
import { Card, DrawCheck, Foku, Screen } from "@/components/ui";
import { db, useLive, write } from "@/lib/db";
import { tipOfDay } from "@/lib/library";
import { getActiveFocus } from "@/lib/focus";
import { haptic } from "@/lib/haptics";
import { useActiveExperiment, useAppData } from "@/lib/hooks";
import { dayKey, days, lastDays, longDate, WEEKDAYS } from "@/lib/dates";
import { stageFor } from "@/lib/unlocks";
import { daysUntilCheck } from "@/lib/discoveries";
import { daysLeft, examPlan } from "@/lib/exam";
import { endDue, getPilot } from "@/lib/pilot";

export default function Today() {
  const app = useAppData();
  const ex = useActiveExperiment();
  const today = new Date();
  const marked = new Set(app.checkins.map((c) => c.date));
  const doneToday = marked.has(dayKey(today));
  const disc = app.unlocked("discoveries") ? app.discoveries()[0] : undefined;
  const exDay = ex ? Math.min(7, Math.floor((today.getTime() - new Date(ex.startDate).getTime()) / 864e5) + 1) : 0;
  const exYes = ex ? Object.values(ex.days).filter(Boolean).length : 0;
  const habits = useLive(() => db.habits.toArray())?.filter((h) => !h.archived) ?? [];
  const paused = useLive(() => getActiveFocus());
  const tip = tipOfDay(today);
  const exam = useLive(async () => (await db.meta.get("exam"))?.value);
  const upcoming = exam && "subject" in exam && daysLeft(exam, today) >= 0 ? exam : undefined;
  const step = upcoming ? examPlan(upcoming).find((s) => s.date === dayKey(today)) : undefined;
  const pilot = useLive(() => getPilot());
  const key = dayKey(today);
  const toggleHabit = (id: number, log: string[]) => {
    haptic();
    void write(() => db.habits.update(id, { log: log.includes(key) ? log.filter((d) => d !== key) : [...log, key] }));
  };

  return (
    <Screen tab="today" loading={!app.ready} gap={16} skel="today">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="kicker">{longDate(today)}</p>
          <h1 className="title mt-0.5">{greeting(today, app.profile?.name)}</h1>
        </div>
        <Link href="/growth/" className="chip t2 min-h-11 shrink-0 whitespace-nowrap">
          {stageFor(app.days).label} · {app.days} дн.
        </Link>
      </div>

      {app.ready && !app.consent && (
        <Card>
          <h2>Отметки пока не сохраняются</h2>
          <p>
            Ты не включил хранение на телефоне.{" "}
            <Link href="/me/settings/" className="underline">
              Включить
            </Link>
          </p>
        </Card>
      )}

      <ol className="card m-0 grid list-none grid-cols-7 gap-1 p-2" aria-label="Последние 7 дней">
        {lastDays(7, today).map((d) => {
          const isToday = dayKey(d) === dayKey(today);
          const on = marked.has(dayKey(d));
          return (
            <li key={dayKey(d)} className={`text-center ${isToday ? "dark" : ""}`} style={{ padding: "8px 0", borderRadius: 14, ...(isToday ? { background: "var(--dark-bg)", color: "var(--dark-ink)" } : {}) }} aria-label={`${WEEKDAYS[d.getDay()]} ${d.getDate()}${on ? ", отмечен" : ""}`}>
              <div className={isToday ? "text-[10px] font-bold" : "kicker text-[10px]"} style={isToday ? { color: "var(--dark-muted)" } : undefined}>
                {WEEKDAYS[d.getDay()]}
              </div>
              <b>{d.getDate()}</b>
              <div className="mx-auto mt-[3px] h-1.5 w-1.5 rounded-full" style={{ background: on ? "var(--good)" : "transparent" }} />
            </li>
          );
        })}
      </ol>

      {paused && (
        <Card href="/focus/run/?resume=1" className="flex items-center gap-3">
          <span className="ib flex-none" style={{ background: "var(--chip-on-bg)", color: "var(--chip-on-ink)" }} aria-hidden>
            <Play size={18} />
          </span>
          <div className="flex-1">
            <h2>Вернуться к прерванной задаче</h2>
            <p>
              {paused.task || "Тихий заход"} · осталось {Math.ceil(paused.leftSec / 60)} мин
            </p>
          </div>
        </Card>
      )}

      {doneToday ? (
        <Card className="flex items-center gap-3" style={{ padding: 14 }}>
          <span className="ib flex-none" style={{ background: "var(--good)", color: "#0f2d1d" }} aria-hidden>
            <DrawCheck />
          </span>
          <div className="flex-1">
            <h2>День отмечен. Спасибо!</h2>
          </div>
          <Link href="/minutka/" className="note inline-flex min-h-11 items-center underline">
            Поправить
          </Link>
        </Card>
      ) : (
      <Card dark style={{ padding: 20 }}>
        <p className="eyebrow" style={{ color: "var(--dark-muted)" }}>
          Минутка · 1 мин
        </p>
        <h2 style={{ fontSize: 20, margin: "6px 0 14px" }}>Как прошёл день?</h2>
        <Link href="/minutka/" className="btn" style={{ background: "var(--on-dark-bg)", color: "var(--on-dark-ink)", padding: 13, boxShadow: "none" }}>
          Отметить
        </Link>
      </Card>

      )}

      {upcoming && (
        <Card href="/exam/" dark={doneToday} tint={doneToday ? undefined : 1}>
          <p className="eyebrow" style={doneToday ? { color: "var(--dark-muted)" } : undefined}>
            {upcoming.subject} · {daysLeft(upcoming, today) === 0 ? "сегодня" : `через ${days(daysLeft(upcoming, today))}`}
          </p>
          <h2 className="mt-1.5">{step?.title ?? "План подготовки"}</h2>
          {step && <p>{step.text}</p>}
        </Card>
      )}

      {pilot && endDue(pilot, today) && (
        <Card href="/me/pilot/">
          <h2>Прошло две недели</h2>
          <p>Ответь ещё раз на 5 вопросов — так мы узнаем, помогает ли приложение.</p>
        </Card>
      )}

      <Link href="/say/" className="card flex items-center gap-2.5" style={{ borderRadius: 999, padding: "8px 8px 8px 10px", color: "var(--muted-2)" }}>
        <Foku size={34} />
        <span className="flex-1 text-[14px] font-semibold">Скажи, что на уме…</span>
        <span className="chip on" style={{ padding: "8px 10px" }} aria-hidden>
          <Mic size={18} strokeWidth={2.2} />
        </span>
      </Link>

      {disc ? (
        <Card href={`/insights/item/?id=${disc.id}`} tint={5} className="glow">
          <p className="eyebrow">Новое открытие</p>
          <h2 className="mt-1.5">{disc.text}</h2>
          <p>по {disc.days} дням · смотреть →</p>
        </Card>
      ) : (
        <Card tint={5}>
          <p className="eyebrow">Открытия</p>
          <h2 className="mt-1.5">{app.unlocked("discoveries") ? "Пока связей не видно" : "Первые открытия — с 7-го дня"}</h2>
          <p>{app.unlocked("discoveries") ? "Нужно больше дней с отметкой сна и энергии." : `Ещё ${Math.max(0, daysUntilCheck(app.checkins, "sleep"))} дн. с отметкой сна.`}</p>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <Card href="/focus/">
          <h2>Тихий заход</h2>
          <p>5–50 минут</p>
        </Card>
        <Card href="/breathe/">
          <h2>Дыхание 4–6</h2>
          <p>1–5 минут</p>
        </Card>
      </div>

      {ex ? (
        <Card href="/experiment/" className="flex items-center gap-3">
          <div className="flex-1">
            <h2>Эксперимент: {ex.title.toLowerCase()}</h2>
            <p>день {exDay} из 7</p>
          </div>
          <div className="track w-[90px]" role="progressbar" aria-label="Эксперимент" aria-valuenow={exYes} aria-valuemax={7}>
            <span style={{ width: `${(exDay / 7) * 100}%` }} />
          </div>
        </Card>
      ) : app.unlocked("experiment") ? (
        <Card href="/experiment/" className="flex items-center gap-3">
          <div className="flex-1">
            <h2>Эксперимент недели</h2>
            <p>Проверь открытие на себе за 7 дней</p>
          </div>
        </Card>
      ) : null}

      {app.consent && app.unlocked("habits") && habits.length > 0 && (
        <section className="card" aria-labelledby="habits-today">
          <div className="flex items-center justify-between">
            <h2 id="habits-today">Привычки на сегодня</h2>
            <Link href="/me/habits/" className="note inline-flex min-h-11 items-center underline">
              все
            </Link>
          </div>
          <div className="mt-1.5 flex flex-col gap-1.5">
            {habits.map((h) => {
              const on = h.log.includes(key);
              return (
                <button key={h.id} type="button" role="checkbox" aria-checked={on} className="chip justify-start gap-2" style={on ? { background: "var(--good)", color: "#0f2d1d" } : undefined} onClick={() => toggleHabit(h.id!, h.log)}>
                  {on ? <DrawCheck /> : <Circle size={16} aria-hidden />} {h.title}
                </button>
              );
            })}
          </div>
        </section>
      )}

      <Card>
        <div className="flex items-center gap-2">
          <Lightbulb size={16} aria-hidden className="text-eyebrow" />
          <p className="eyebrow m-0">Совет дня</p>
        </div>
        <h2 className="mt-1.5">{tip.title}</h2>
        <p>{tip.tryThis ?? tip.summary}</p>
        <p className="mt-1.5 text-[11px]">
          {tip.sources[0] && (
            <a href={tip.sources[0].url} target="_blank" rel="noreferrer" className="underline">
              {tip.sources[0].name}
            </a>
          )}{" "}
          · Общий совет. Не является медицинской консультацией.
        </p>
      </Card>

      {!upcoming && (
        <Link href="/exam/" className="note underline">
          Скоро экзамен? Режим сессии
        </Link>
      )}

      {app.unlocked("badDay") && (
        <Link href="/bad-day/" className="note underline">
          Тяжёлый день? Рецепт плохого дня
        </Link>
      )}
    </Screen>
  );
}

function greeting(now: Date, name?: string) {
  const h = now.getHours();
  const hello = h < 5 ? "Доброй ночи" : h < 12 ? "Доброе утро" : h < 18 ? "Добрый день" : "Добрый вечер";
  return name ? `${hello}, ${name}` : hello;
}
