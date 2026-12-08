"use client";
import Link from "next/link";
import { useState } from "react";
import { Card, Screen, TopBar } from "@/components/ui";
import { cloudEnabled } from "@/lib/cloud";
import { isDemo, useLive } from "@/lib/db";
import { days } from "@/lib/dates";
import { useAppData } from "@/lib/hooks";
import { END_AFTER_DAYS, endDue, finishPilot, getPilot, joinPilot, leavePilot, pilotDay } from "@/lib/pilot";
import { who5Score, WHO5_ITEMS, WHO5_OPTIONS } from "@/lib/scales";

export default function PilotPage() {
  const app = useAppData();
  const data = useLive(async () => ({ pilot: await getPilot() }));
  const pilot = data?.pilot;
  const [answers, setAnswers] = useState<number[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const score = who5Score(answers);
  const asking = !pilot || endDue(pilot);

  const run = async (action: () => Promise<void>, done: string) => {
    setBusy(true);
    setMsg("");
    try {
      await action();
      setAnswers([]);
      setMsg(done);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Не получилось");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen gap={10} loading={!app.ready || !data}>
      <TopBar back="/me/settings/" title="Пилот" />
      {!cloudEnabled() || isDemo() ? (
        <Card>
          <p>Пилот здесь недоступен.</p>
        </Card>
      ) : !app.consent ? (
        <Card>
          <p>
            Сначала включи хранение на телефоне в{" "}
            <Link href="/me/settings/" className="underline">
              настройках
            </Link>
            .
          </p>
        </Card>
      ) : (
        <>
          <Card>
            <h2>Помоги проверить, полезен ли FocusAI</h2>
            <p>Если согласишься, мы получим только: в какие дни ты открывал приложение и один общий балл самочувствия — сейчас и через две недели. Без имени, заметок и отдельных ответов. Выйти и стереть это можно в любой момент.</p>
          </Card>
          {asking ? (
            <>
              <p className="note text-left">{pilot ? "Прошло две недели. Ответь ещё раз." : "За последние две недели…"}</p>
              {WHO5_ITEMS.map((item, i) => (
                <fieldset key={item} className="card m-0 border-0" style={{ padding: 14 }}>
                  <legend className="sr-only">{item}</legend>
                  <p className="font-bold" style={{ color: "var(--ink-head)" }}>
                    …{item}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {WHO5_OPTIONS.map((o, v) => (
                      <button key={o} type="button" aria-pressed={answers[i] === v} className={`chip ${answers[i] === v ? "on" : ""}`} onClick={() => setAnswers((a) => Object.assign([...a], { [i]: v }))}>
                        {o}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ))}
              <button type="button" className="btn" disabled={busy || score == null || answers.filter((a) => a != null).length < 5} onClick={() => void run(() => (pilot ? finishPilot(pilot, score!) : joinPilot(score!)), pilot ? "Спасибо! Замер сохранён." : "Ты в пилоте. Спасибо!")}>
                {pilot ? "Отправить второй замер" : "Согласен, участвую"}
              </button>
            </>
          ) : (
            <Card>
              <h2>Ты участвуешь</h2>
              <p>{pilot.endDone ? "Оба замера есть. Спасибо!" : `Второй замер через ${days(Math.max(0, END_AFTER_DAYS - pilotDay(pilot)))}.`}</p>
            </Card>
          )}
          {pilot && (
            <button type="button" className="btn ghost small" disabled={busy} onClick={() => void run(() => leavePilot(pilot), "Ты вышел из пилота, записи стёрты.")}>
              Выйти и стереть
            </button>
          )}
          <p className="note text-left">Это не диагноз и не медицинская консультация.</p>
        </>
      )}
      {msg && (
        <p className="note" role="status">
          {msg}
        </p>
      )}
    </Screen>
  );
}
