"use client";
import { useState } from "react";
import { Circle, Plus, X } from "lucide-react";
import { Button, Card, Chip, DrawCheck, Screen, TopBar } from "@/components/ui";
import { haptic } from "@/lib/haptics";
import { Locked } from "@/components/Locked";
import { useAppData } from "@/lib/hooks";
import { db, useLive, write } from "@/lib/db";
import { dayKey, lastDays } from "@/lib/dates";

const MAX = 5;
const IDEAS = ["Прогулка 15 минут", "Без кофе после 18:00", "Стакан воды утром", "Лечь до 00:30", "10 минут без телефона перед сном"];

export default function Habits() {
  const app = useAppData();
  const habits = useLive(() => db.habits.filter((h) => !h.archived).toArray()) ?? [];
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const today = dayKey();
  const week = lastDays(7).map((d) => dayKey(d));
  const add = (t: string) => t.trim() && habits.length < MAX && write(() => db.habits.add({ title: t.trim(), createdAt: Date.now(), log: [] }));
  const toggle = (id: number, log: string[]) => {
    haptic();
    return write(() => db.habits.update(id, { log: log.includes(today) ? log.filter((d) => d !== today) : [...log, today] }));
  };

  return (
    <Screen gap={10}>
      <TopBar
        back="/me/"
        title="Привычки"
        right={
          <button type="button" className="ib" aria-label="Добавить" aria-expanded={adding} onClick={() => setAdding(!adding)} disabled={!app.unlocked("habits")}>
            <Plus size={20} aria-hidden />
          </button>
        }
      />
      {app.ready && !app.unlocked("habits") ? (
        <Locked feature="habits" days={app.days} />
      ) : (
        <>
          <p className="kicker mt-1">До {MAX} маленьких привычек. Считаем «N из 7», без серий и без вины.</p>
          {adding && (
            <Card>
              <form
                className="flex gap-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  await add(title);
                  setTitle("");
                }}
              >
                <label htmlFor="habit" className="sr-only">
                  Новая привычка
                </label>
                <input id="habit" className="field" placeholder="Новая привычка" value={title} onChange={(e) => setTitle(e.target.value)} disabled={habits.length >= MAX} />
                <Button type="submit" small className="!w-auto" disabled={habits.length >= MAX || !title.trim()}>
                  Добавить
                </Button>
              </form>
              {habits.length >= MAX && <p className="mt-2">Уже {MAX} — убери одну, чтобы добавить новую.</p>}
              <ul className="m-0 mt-2 list-none p-0">
                {habits.map((h) => (
                  <li key={h.id} className="flex items-center justify-between">
                    <span className="text-[14px]">{h.title}</span>
                    <button type="button" className="kicker flex h-11 w-11 cursor-pointer items-center justify-center border-0 bg-transparent" aria-label={`Убрать: ${h.title}`} onClick={() => write(() => db.habits.update(h.id!, { archived: true }))}>
                      <X size={16} aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {habits.map((h) => {
            const n = week.filter((d) => h.log.includes(d)).length;
            return (
              <Card key={h.id}>
                <div className="flex justify-between gap-2">
                  <h3 style={{ margin: 0 }}>{h.title}</h3>
                  <b aria-label={`${n} из 7`}>{n}/7</b>
                </div>
                <div className="mt-2.5 grid grid-cols-7 gap-[5px]" aria-hidden>
                  {week.map((d) => (
                    <span key={d} className="h-2.5 rounded-[5px]" style={d === today && !h.log.includes(d) ? { border: "2px dashed var(--accent)", boxSizing: "border-box" } : { background: h.log.includes(d) ? "var(--good)" : "var(--track)" }} />
                  ))}
                </div>
              </Card>
            );
          })}
          {habits.length > 0 && (
            <Card dark style={{ padding: 18 }}>
              <h3>Сегодня</h3>
              <div className="mt-2.5 flex flex-col gap-2">
                {habits.map((h) => {
                  const on = h.log.includes(today);
                  return (
                    <button key={h.id} type="button" role="checkbox" aria-checked={on} className="chip justify-start gap-2" style={on ? { background: "var(--good)", color: "#0f2d1d" } : undefined} onClick={() => toggle(h.id!, h.log)}>
                      {on ? <DrawCheck size={16} /> : <Circle size={16} aria-hidden />} {h.title}
                    </button>
                  );
                })}
              </div>
            </Card>
          )}
          <p className="eyebrow mt-1">Идеи из полки знаний</p>
          <div className="flex flex-wrap gap-1.5">
            {IDEAS.filter((i) => !habits.some((h) => h.title === i))
              .slice(0, 3)
              .map((i) => (
                <Chip key={i} onClick={() => void add(i)} disabled={habits.length >= MAX}>
                  + {i}
                </Chip>
              ))}
          </div>
          {!app.consent && <p className="note">Включи хранение в настройках, чтобы сохранять привычки.</p>}
        </>
      )}
    </Screen>
  );
}
