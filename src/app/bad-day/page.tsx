"use client";
import Link from "next/link";
import { Card, Screen, TopBar } from "@/components/ui";
import { useAppData } from "@/lib/hooks";

const FALLBACK = [
  { title: "Прогулка 10–15 минут", text: "движение связано с более спокойным состоянием · база знаний" },
  { title: "Лечь пораньше сегодня", text: "недосып связан с тяжёлыми днями · база знаний" },
];

export default function BadDay() {
  const app = useAppData();
  const mine = app
    .discoveries()
    .filter((d) => d.positive)
    .slice(0, 2)
    .map((d) => ({ title: d.text.split(" связан")[0]!, text: `${d.text.slice(d.text.indexOf("связан"))} · по ${d.days} дням` }));
  const items = mine.length ? mine : FALLBACK;

  return (
    <Screen style={{ background: "linear-gradient(170deg, var(--t4) 0%, var(--t3) 55%, var(--t1) 100%)" }}>
      <TopBar back="/today/" title={<span className="kicker">Рецепт плохого дня</span>} />
      {app.ready && !app.unlocked("badDay") && (
        <Card>
          <p>Полный рецепт откроется на 14-й день — пока он собран из базы знаний. Помощь (шаг 3) доступна всегда.</p>
        </Card>
      )}
      <h1 className="title mt-2">Тяжёлый день? Давай мягко.</h1>
      <p className="kicker text-[14px]">Три шага. Можно остановиться на любом.</p>
      <Link href="/breathe/" className="card flex items-center gap-3">
        <b className="w-6 text-[22px] text-head">1</b>
        <div className="flex-1">
          <h3>Подыши минуту</h3>
          <p>Вдох 4, выдох 6</p>
        </div>
        <span className="chip on">Начать</span>
      </Link>
      <Card>
        <div className="flex gap-3">
          <b className="w-6 text-[22px] text-head">2</b>
          <div>
            <h3>Что помогало именно тебе</h3>
            <p>{mine.length ? "Из твоих лучших дней" : "Пока из базы знаний — твоё появится после открытий"}</p>
          </div>
        </div>
        <div className="mt-3 flex flex-col gap-1.5">
          {items.map((i) => (
            <div key={i.title} className="rounded-2xl px-3.5 py-3" style={{ background: "var(--bg-solid)" }}>
              <b className="text-[14px] text-head">{i.title}</b>
              <p style={{ fontSize: 12 }}>{i.text}</p>
            </div>
          ))}
        </div>
      </Card>
      <Card dark style={{ padding: 18 }}>
        <div className="flex gap-3">
          <b className="w-6 text-[22px]">3</b>
          <div>
            <h3>Если совсем тяжело</h3>
            <p>Ты не один. Позвони или напиши.</p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {["111", "150"].map((n) => (
            <a key={n} href={`tel:${n}`} className="btn small" style={{ background: "var(--on-dark-bg)", color: "var(--on-dark-ink)", boxShadow: "none", border: 0 }}>
              {n}
            </a>
          ))}
        </div>
        <Link href="/me/help/" className="btn small mt-2" style={{ background: "rgba(255,255,255,.12)", color: "var(--dark-ink)", boxShadow: "none", border: 0 }}>
          Психолог вуза
        </Link>
      </Card>
      <div className="flex-1" />
      <p className="note">Не является медицинской консультацией</p>
    </Screen>
  );
}
