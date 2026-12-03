"use client";
import Link from "next/link";
import { Mic } from "lucide-react";
import { Card, Orb, Screen } from "@/components/ui";
import { useActiveExperiment, useAppData } from "@/lib/hooks";
import { dayKey, lastDays, longDate, WEEKDAYS } from "@/lib/dates";
import { stageFor } from "@/lib/unlocks";
import { daysUntilCheck } from "@/lib/discoveries";

export default function Today() {
  const app = useAppData();
  const ex = useActiveExperiment();
  const today = new Date();
  const marked = new Set(app.checkins.map((c) => c.date));
  const doneToday = marked.has(dayKey(today));
  const disc = app.unlocked("discoveries") ? app.discoveries()[0] : undefined;
  const exDay = ex ? Math.min(7, Math.floor((today.getTime() - new Date(ex.startDate).getTime()) / 864e5) + 1) : 0;
  const exYes = ex ? Object.values(ex.days).filter(Boolean).length : 0;

  return (
    <Screen tab="today">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="kicker">{longDate(today)}</p>
          <h1 className="title mt-0.5">Привет!</h1>
        </div>
        <Link href="/growth/" className="chip t2 min-h-11">
          {stageFor(app.days).label} · {app.days} дн.
        </Link>
      </div>

      {app.ready && !app.consent && (
        <Card tint={3}>
          <h3>Отметки пока не сохраняются</h3>
          <p>
            Ты не включил хранение на телефоне.{" "}
            <Link href="/me/settings/" className="underline">
              Включить
            </Link>
          </p>
        </Card>
      )}

      <ol className="m-0 grid list-none grid-cols-7 gap-[5px] p-0" aria-label="Последние 7 дней">
        {lastDays(7, today).map((d) => {
          const isToday = dayKey(d) === dayKey(today);
          const on = marked.has(dayKey(d));
          return (
            <li key={dayKey(d)} className={`card text-center ${isToday ? "dark" : ""}`} style={{ padding: "8px 0", borderRadius: 16 }} aria-label={`${WEEKDAYS[d.getDay()]} ${d.getDate()}${on ? ", отмечен" : ""}`}>
              <div className={isToday ? "text-[10px] font-bold" : "kicker text-[10px]"} style={isToday ? { color: "var(--dark-muted)" } : undefined}>
                {WEEKDAYS[d.getDay()]}
              </div>
              <b>{d.getDate()}</b>
              <div className="mx-auto mt-[3px] h-1.5 w-1.5 rounded-full" style={{ background: on ? "var(--good)" : "transparent" }} />
            </li>
          );
        })}
      </ol>

      <Card dark style={{ padding: 20 }}>
        <p className="eyebrow" style={{ color: "var(--dark-muted)" }}>
          Минутка · 1 мин
        </p>
        <h3 style={{ fontSize: 20, margin: "6px 0 14px" }}>{doneToday ? "День отмечен. Спасибо!" : "Как прошёл день?"}</h3>
        <Link href="/minutka/" className="btn" style={{ background: "var(--on-dark-bg)", color: "var(--on-dark-ink)", padding: 13, boxShadow: "none" }}>
          {doneToday ? "Поправить" : "Отметить"}
        </Link>
      </Card>

      <Link href="/say/" className="card flex items-center gap-2.5" style={{ borderRadius: 999, padding: "8px 8px 8px 10px", color: "var(--muted-2)" }}>
        <Orb size={34} />
        <span className="flex-1 text-[14px] font-semibold">Скажи, что на уме…</span>
        <span className="chip on" style={{ padding: "8px 10px" }} aria-hidden>
          <Mic size={18} strokeWidth={2.2} />
        </span>
      </Link>

      {disc ? (
        <Card href={`/insights/item/?id=${disc.id}`} tint={5}>
          <p className="eyebrow">Новое открытие</p>
          <h3 className="mt-1.5">{disc.text}</h3>
          <p>по {disc.days} дням · смотреть →</p>
        </Card>
      ) : (
        <Card tint={5}>
          <p className="eyebrow">Открытия</p>
          <h3 className="mt-1.5">{app.unlocked("discoveries") ? "Пока связей не видно" : "Первые открытия — с 7-го дня"}</h3>
          <p>{app.unlocked("discoveries") ? "Нужно больше дней с отметкой сна и энергии." : `Ещё ${Math.max(0, daysUntilCheck(app.checkins, "sleep"))} дн. с отметкой сна.`}</p>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <Card href="/focus/" tint={1}>
          <h3>Тихий заход</h3>
          <p>5–50 минут</p>
        </Card>
        <Card href="/breathe/" tint={2}>
          <h3>Дыхание 4–6</h3>
          <p>1–5 минут</p>
        </Card>
      </div>

      {ex ? (
        <Card href="/experiment/" className="flex items-center gap-3">
          <div className="flex-1">
            <h3>Эксперимент: {ex.title.toLowerCase()}</h3>
            <p>день {exDay} из 7</p>
          </div>
          <div className="track w-[90px]" role="progressbar" aria-label="Эксперимент" aria-valuenow={exYes} aria-valuemax={7}>
            <span style={{ width: `${(exDay / 7) * 100}%` }} />
          </div>
        </Card>
      ) : app.unlocked("experiment") ? (
        <Card href="/experiment/" className="flex items-center gap-3">
          <div className="flex-1">
            <h3>Эксперимент недели</h3>
            <p>Проверь открытие на себе за 7 дней</p>
          </div>
        </Card>
      ) : null}

      {app.unlocked("badDay") && (
        <Link href="/bad-day/" className="note underline">
          Тяжёлый день? Рецепт плохого дня
        </Link>
      )}
    </Screen>
  );
}
