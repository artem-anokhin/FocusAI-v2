"use client";
import { Button, Card, CountUp, Screen, TopBar } from "@/components/ui";
import { Locked } from "@/components/Locked";
import { useAppData } from "@/lib/hooks";
import { chapterSummary } from "@/lib/chapter";
import { hoursText } from "@/lib/week";

const pct = (v?: number) => (v == null ? "—" : `${Math.round(v * 100)}%`);
const hrs = (v?: number) => (v == null ? "—" : hoursText(Math.round(v * 6) / 6));

export default function Chapter() {
  const app = useAppData();
  const s = chapterSummary(app.checkins);
  const top = app.discoveries().slice(0, 3);
  const rows = [
    ["Сон в среднем", hrs(s.sleep.start), hrs(s.sleep.now)],
    ["Дни с энергией «лучше»", pct(s.energy.start), pct(s.energy.now)],
    ["Дни спокойнее обычного", pct(s.calm.start), pct(s.calm.now)],
  ];
  return (
    <Screen gap={16}>
      <TopBar back="/insights/week/" title="Итоги главы" />
      {app.ready && !app.unlocked("chapter") ? (
        <Locked feature="chapter" days={app.days} />
      ) : (
        <>
          <Card dark style={{ padding: 20 }}>
            <p className="eyebrow" style={{ color: "var(--dark-muted)" }}>
              Глава 1
            </p>
            <h1 className="m-0 mt-1 text-[40px] leading-none font-extrabold">
              <CountUp to={s.days} /> дн.
            </h1>
            <p>с отметкой. Это твоя первая глава — и она написана твоими словами.</p>
          </Card>
          <Card>
            <h2>Старт → сейчас</h2>
            <p className="mb-2">Первые 7 дней с отметкой и последние 7.</p>
            {rows.map(([k, a, b]) => (
              <div key={k} className="flex items-center justify-between border-t py-2.5 text-[14px]" style={{ borderColor: "var(--line)" }}>
                <span className="font-semibold text-head">{k}</span>
                <span className="font-bold text-head">
                  {a} → {b}
                </span>
              </div>
            ))}
          </Card>
          <Card tint={5}>
            <h2>Лучшие открытия</h2>
            {top.length ? (
              <ul className="m-0 mt-1.5 flex list-none flex-col gap-1.5 p-0">
                {top.map((d) => (
                  <li key={d.id} className="text-[14px] text-head">
                    {d.text} <span className="text-muted">· по {d.days} дням</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>Пока связей не видно — это тоже результат: значит, нужно больше разных дней.</p>
            )}
          </Card>
          <p className="note">Связи — не причины. Не является медицинской консультацией.</p>
          <div className="flex-1" />
          <Button href="/me/map/">Повторить стартовую карту</Button>
        </>
      )}
    </Screen>
  );
}
