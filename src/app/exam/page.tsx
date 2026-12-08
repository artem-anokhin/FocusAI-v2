"use client";
import Link from "next/link";
import { useState } from "react";
import { Circle } from "lucide-react";
import { Card, DrawCheck, Screen, TopBar } from "@/components/ui";
import { db, setMeta, useLive, write } from "@/lib/db";
import { dayKey, days, fromKey, shortDate } from "@/lib/dates";
import { daysLeft, examPlan } from "@/lib/exam";
import { useAppData } from "@/lib/hooks";

export default function ExamMode() {
  const app = useAppData();
  const data = useLive(async () => ({ exam: (await db.meta.get("exam"))?.value }));
  const exam = data?.exam && "subject" in data.exam ? data.exam : undefined;
  const [subject, setSubject] = useState("");
  const [date, setDate] = useState("");
  const today = dayKey();
  const left = exam ? daysLeft(exam) : 0;

  const toggle = (d: string) => exam && void setMeta("exam", { ...exam, done: exam.done.includes(d) ? exam.done.filter((x) => x !== d) : [...exam.done, d] });
  const remove = () => void write(() => db.meta.delete("exam"));

  return (
    <Screen gap={10} loading={!app.ready || !data}>
      <TopBar back="/today/" title="Режим сессии" />
      {!app.consent ? (
        <Card>
          <p>
            Чтобы план сохранялся, включи хранение на телефоне в{" "}
            <Link href="/me/settings/" className="underline">
              настройках
            </Link>
            .
          </p>
        </Card>
      ) : !exam ? (
        <form
          className="card flex flex-col gap-2.5"
          style={{ padding: 16 }}
          onSubmit={(e) => {
            e.preventDefault();
            if (subject.trim() && date >= today) void setMeta("exam", { subject: subject.trim(), date, createdOn: today, done: [] });
          }}
        >
          <p>Напиши, что сдаёшь и когда. Соберу план по дням: как учить, когда выровнять сон и что сделать перед самым экзаменом.</p>
          <label htmlFor="subject" className="text-[13px] font-bold text-head">
            Предмет
          </label>
          <input id="subject" className="field" value={subject} maxLength={60} placeholder="Например, матан" onChange={(e) => setSubject(e.target.value)} />
          <label htmlFor="date" className="text-[13px] font-bold text-head">
            Дата экзамена
          </label>
          <input id="date" className="field" type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
          <button type="submit" className="btn" disabled={!subject.trim() || !date || date < today}>
            Собрать план
          </button>
        </form>
      ) : (
        <>
          <Card dark style={{ padding: 20 }}>
            <p className="eyebrow" style={{ color: "var(--dark-muted)" }}>
              {exam.subject} · {shortDate(fromKey(exam.date))}
            </p>
            <h2 style={{ fontSize: 22, margin: "6px 0 0" }}>{left > 0 ? `Осталось ${days(left)}` : left === 0 ? "Сегодня. Удачи!" : "Экзамен прошёл"}</h2>
          </Card>
          {examPlan(exam).map((s) => {
            const done = exam.done.includes(s.date);
            return (
              <Card key={s.date} tint={s.date === today ? 1 : undefined}>
                <div className="flex items-start gap-3">
                  <button type="button" role="checkbox" aria-checked={done} aria-label={`Сделано: ${s.title}, ${shortDate(fromKey(s.date))}`} className="ib flex-none" onClick={() => toggle(s.date)}>
                    {done ? <DrawCheck /> : <Circle size={18} aria-hidden />}
                  </button>
                  <div className="flex-1">
                    <p className="eyebrow">{s.date === today ? "Сегодня" : shortDate(fromKey(s.date))}</p>
                    <h2 className="mt-1">{s.title}</h2>
                    <p>{s.text}</p>
                    {s.cardId && (
                      <Link href={`/insights/library/?card=${s.cardId}`} className="note inline-flex min-h-11 items-center underline">
                        источник
                      </Link>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
          <button type="button" className="btn ghost small" onClick={remove}>
            {left < 0 ? "Убрать и добавить новый" : "Убрать этот экзамен"}
          </button>
        </>
      )}
    </Screen>
  );
}
