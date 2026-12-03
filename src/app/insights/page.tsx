"use client";
import { useState } from "react";
import { Card, Chip, InsightsTabs, Screen, EmptyState } from "@/components/ui";
import { Locked } from "@/components/Locked";
import { useAppData } from "@/lib/hooks";
import { db, useLive } from "@/lib/db";
import { daysUntilCheck, FACTORS } from "@/lib/discoveries";
import { days as daysWord } from "@/lib/dates";
import type { Tint } from "@/components/ui";

export default function Insights() {
  const app = useAppData();
  const done = useLive(() => db.experiments.where("status").equals("done").toArray());
  const [group, setGroup] = useState("Все");
  const list = app.discoveries();
  const groups = ["Все", ...new Set(list.map((d) => d.group))];
  const shown = list.filter((d) => group === "Все" || d.group === group);
  const confirmed = new Set((done ?? []).map((e) => e.discoveryId));
  const pending = FACTORS.filter((f) => !list.some((d) => d.factor === f.id) && daysUntilCheck(app.checkins, f.id) > 0).slice(0, 1);
  const tints: Tint[] = [3, 2, 5, 1, 4];

  return (
    <Screen tab="insights" loading={!app.ready}>
      <p className="kicker">Открытия</p>
      <h1 className="title">Моя инструкция</h1>
      <InsightsTabs active="discoveries" />
      {app.ready && !app.unlocked("discoveries") ? (
        <Locked feature="discoveries" days={app.days} />
      ) : (
        <>
          <p className="kicker text-[14px]">
            {list.length} {list.length === 1 ? "открытие" : list.length < 5 && list.length > 0 ? "открытия" : "открытий"} по {daysWord(app.days)} отметок
          </p>
          {groups.length > 1 && (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Тема">
              {groups.map((g) => (
                <Chip key={g} on={group === g} onClick={() => setGroup(g)}>
                  {g}
                </Chip>
              ))}
            </div>
          )}
          {shown.map((d, i) =>
            confirmed.has(d.id) ? (
              <Card key={d.id} href={`/insights/item/?id=${d.id}`} dark style={{ padding: 18 }}>
                <div className="flex justify-between">
                  <p className="eyebrow">Подтверждено экспериментом</p>
                  <span className="kicker" style={{ color: "var(--dark-muted)" }}>
                    {d.days} дн.
                  </span>
                </div>
                <h2 style={{ fontSize: 18, marginTop: 8 }}>{d.text}</h2>
                <p>Проверено за 7 дней</p>
              </Card>
            ) : (
              <Card key={d.id} href={`/insights/item/?id=${d.id}`} tint={tints[i % tints.length]} className={i === 0 ? "glow" : ""}>
                <div className="flex justify-between">
                  <p className="eyebrow">Новое</p>
                  <span className="kicker">{d.days} дн.</span>
                </div>
                <h2 className="mt-2">{d.text}</h2>
                <p>{i === 0 ? "Проверишь экспериментом?" : "Связано, не «вызывает»"}</p>
              </Card>
            ),
          )}
          {list.length === 0 && (
            <EmptyState title="Здесь появятся твои открытия">
              <p>Пока связей не видно — это нормально: иногда дни просто разные. Продолжай отмечать, проверю снова.</p>
            </EmptyState>
          )}
          {pending.map((f) => (
            <div key={f.id} className="card" style={{ border: "2px dashed var(--accent)", background: "color-mix(in srgb, var(--card-bg) 40%, transparent)" }}>
              <h2>Скоро: {f.group.toLowerCase()}</h2>
              <p>Нужно ещё {daysWord(daysUntilCheck(app.checkins, f.id))} с отметкой этой сферы</p>
            </div>
          ))}
        </>
      )}
    </Screen>
  );
}
