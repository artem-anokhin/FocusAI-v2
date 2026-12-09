"use client";
import Link from "next/link";
import { Settings } from "lucide-react";
import { Card, Chip, List, ListRow, Foku, Radar, Screen } from "@/components/ui";
import { useAppData } from "@/lib/hooks";
import { db, useLive } from "@/lib/db";
import { stageFor } from "@/lib/unlocks";
import { SPHERES } from "@/lib/spheres";
import { dayKey } from "@/lib/dates";
import { cloudEnabled } from "@/lib/cloud";
import { isDemo } from "@/lib/db";

export default function Me() {
  const app = useAppData();
  const habits = useLive(() => db.habits.filter((h) => !h.archived).toArray()) ?? [];
  const goal = useLive(() => db.goals.filter((g) => !g.done).first());
  const notes = useLive(() => db.notes.count()) ?? 0;
  const habitDone = habits.filter((h) => h.log.includes(dayKey())).length;
  const p = app.profile;
  const wheel = app.startMap?.wheel;

  return (
    <Screen tab="me" loading={!app.ready} gap={16}>
      <div className="flex items-center justify-between">
        <h1 className="title">Профиль</h1>
        <Link href="/me/settings/" className="ib" aria-label="Настройки">
          <Settings size={20} aria-hidden />
        </Link>
      </div>
      <Card dark className="flex items-center gap-3.5" style={{ padding: 18 }}>
        <Foku size={64} />
        <div className="flex-1">
          <h2 style={{ fontSize: 18 }}>{p?.name ?? "Привет!"}</h2>
          <p>
            Росток «{p?.plantName ?? "Фоку"}» · {stageFor(app.days).label.toLowerCase()} · {app.days} дн.
          </p>
          {p?.status && (
            <div className="mt-2 flex gap-1.5">
              <Chip style={{ padding: "5px 10px", fontSize: 11, background: "var(--on-dark-bg)", color: "var(--on-dark-ink)" }}>{p.status}</Chip>
            </div>
          )}
        </div>
      </Card>
      <Card href="/me/map/" className="flex items-center gap-3.5">
        {wheel ? <Radar axes={SPHERES.map((s) => ({ label: s.label, value: wheel[s.id] }))} mini size={64} /> : <span className="h-16 w-16 rounded-2xl" style={{ background: "var(--t1)" }} />}
        <div className="flex-1">
          <h2>Моя карта</h2>
          <p>Стартовая точка · сравним «старт → сейчас» через 21 день</p>
        </div>
        <span className="kicker" aria-hidden>
          ›
        </span>
      </Card>
      <p className="eyebrow mt-1">Мои инструменты</p>
      <div className="grid grid-cols-2 gap-2.5">
        <Card href="/me/habits/">
          <h2>Привычки</h2>
          <p>{habits.length ? `${habitDone} из ${habits.length} сегодня · без серий` : app.unlocked("habits") ? "До 5 маленьких" : "с 14-го дня"}</p>
        </Card>
        <Card href="/me/goals/">
          <h2>Цели</h2>
          <p>{goal ? `${goal.wish.split(" ").slice(0, 3).join(" ")} · план «если…, то…»` : app.unlocked("goals") ? "WOOP за 4 шага" : "с 14-го дня"}</p>
        </Card>
        <Card href="/me/tests/">
          <h2>Мини-тесты</h2>
          <p>Реакция, внимание, память</p>
        </Card>
        <Card href="/me/notes/">
          <h2>Заметки</h2>
          <p>{notes ? `${notes} из «Скажи»` : "Мысли из «Скажи»"}</p>
        </Card>
        <Card href="/exam/">
          <h2>Режим сессии</h2>
          <p>План подготовки к экзамену</p>
        </Card>
        {cloudEnabled() && !isDemo() && (
          <Card href="/me/partner/">
            <h2>Напарник</h2>
            <p>Отмечаться вместе, без переписки</p>
          </Card>
        )}
      </div>
      <Card href="/me/theme/" className="flex items-center gap-3">
        <span className="flex flex-none" aria-hidden>
          <span className="h-9 w-[22px] rounded-lg" style={{ background: "linear-gradient(180deg, #9DBDF5, #CDEFE0)" }} />
          <span className="-ml-1.5 h-9 w-[22px] rounded-lg" style={{ background: "#FFF3D6", border: "2px solid #111" }} />
          <span className="-ml-1.5 h-9 w-[22px] rounded-lg" style={{ background: "linear-gradient(180deg, #CFE8FA, #EFE6D2)" }} />
        </span>
        <div className="flex-1">
          <h2>Оформление</h2>
          <p>Тема, растение и фон</p>
        </div>
        <span className="kicker" aria-hidden>
          ›
        </span>
      </Card>
      <List>
        {cloudEnabled() && !isDemo() && <ListRow title="Участвовать в пилоте" href="/me/pilot/" />}
        <ListRow title="Настройки и данные" href="/me/settings/" />
        <ListRow title="Помощь · 111 · 150 · психолог вуза" href="/me/help/" last />
      </List>
    </Screen>
  );
}
