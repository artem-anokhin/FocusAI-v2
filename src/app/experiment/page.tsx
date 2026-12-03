"use client";
import { Button, Card, Screen, TopBar } from "@/components/ui";
import { Locked } from "@/components/Locked";
import { useActiveExperiment, useAppData } from "@/lib/hooks";
import { db, hasConsent, write } from "@/lib/db";
import { dayKey, WEEKDAYS, fromKey } from "@/lib/dates";
import { compareExperiment, expDays, TEMPLATES } from "@/lib/experiments";

export default function ExperimentPage() {
  const app = useAppData();
  const ex = useActiveExperiment();
  const today = dayKey();

  if (app.ready && !app.unlocked("experiment"))
    return (
      <Screen>
        <TopBar back="/today/" title="Эксперимент" />
        <Locked feature="experiment" days={app.days} />
      </Screen>
    );

  if (!ex)
    return (
      <Screen>
        <TopBar back="/today/" title="Эксперимент" />
        <p className="eyebrow mt-1.5">Эксперимент недели</p>
        <h1 className="title">Что проверим на тебе?</h1>
        <p className="kicker text-[14px]">7 дней, один вопрос в день. Пропуск — это тоже данные.</p>
        {TEMPLATES.map((t, i) => (
          <button
            key={t.title}
            type="button"
            className={`card t${i + 1} cursor-pointer text-left`}
            style={{ fontFamily: "inherit" }}
            onClick={async () => {
              if (!(await hasConsent())) return;
              await write(() => db.experiments.add({ title: t.title, question: t.question, discoveryId: t.discoveryId, startDate: today, days: {}, status: "active" }));
            }}
          >
            <h3>{t.title}</h3>
            <p>{t.why}</p>
          </button>
        ))}
        {!app.consent && <p className="note">Включи хранение в настройках, чтобы начать.</p>}
      </Screen>
    );

  const days = expDays(ex);
  const idx = Math.max(0, days.indexOf(today));
  const dayN = days.includes(today) ? idx + 1 : 7;
  const over = today > days[6]!;
  const answered = ex.days[today];
  const cmp = compareExperiment(ex, app.checkins);
  const left = 7 - dayN;
  const setDay = (v: boolean) => write(() => db.experiments.update(ex.id!, { days: { ...ex.days, [today]: v } }));
  const stop = (status: "done" | "stopped") => write(() => db.experiments.update(ex.id!, { status }));

  return (
    <Screen>
      <TopBar back="/today/" title={<span className="kicker">День {dayN} из 7</span>} />
      <p className="eyebrow mt-1.5">Эксперимент недели</p>
      <h1 className="title">{ex.title}</h1>
      <p className="kicker text-[14px]">{TEMPLATES.find((t) => t.title === ex.title)?.why ?? "Проверяем открытие на тебе."}</p>
      <Card>
        <ol className="m-0 grid list-none grid-cols-7 gap-1.5 p-0">
          {days.map((d) => {
            const v = ex.days[d];
            const future = d > today;
            const isToday = d === today;
            return (
              <li key={d} className="text-center" aria-label={`${WEEKDAYS[fromKey(d).getDay()]}: ${v === true ? "да" : v === false ? "нет" : future ? "впереди" : "без ответа"}`}>
                <div
                  className="h-11 rounded-xl"
                  style={
                    future
                      ? { border: "2px dashed var(--accent)", boxSizing: "border-box" }
                      : { background: v === true ? "var(--good)" : isToday && v == null ? "var(--accent)" : "var(--track)" }
                  }
                />
                <span className="kicker text-[10px]">{WEEKDAYS[fromKey(d).getDay()]}</span>
              </li>
            );
          })}
        </ol>
        <p className="mt-2.5">Зелёный — получилось, серый — нет. Пропуск — это тоже данные, без вины.</p>
      </Card>
      {!over && (
        <Card dark style={{ padding: 20 }}>
          <h3 style={{ fontSize: 18 }}>{ex.question}</h3>
          <div className="mt-3 grid grid-cols-2 gap-2" role="radiogroup" aria-label={ex.question}>
            <button type="button" role="radio" aria-checked={answered === true} className="btn small" style={{ background: answered === true ? "#fff" : "rgba(255,255,255,.85)", color: "#1B2B4B", boxShadow: "none", border: 0 }} onClick={() => setDay(true)}>
              Да{answered === true ? " ✓" : ""}
            </button>
            <button type="button" role="radio" aria-checked={answered === false} className="btn small" style={{ background: answered === false ? "rgba(255,255,255,.35)" : "rgba(255,255,255,.12)", color: "var(--dark-ink)", boxShadow: "none", border: 0 }} onClick={() => setDay(false)}>
              Нет{answered === false ? " ✓" : ""}
            </button>
          </div>
        </Card>
      )}
      {over || left === 0 ? (
        <Card tint={2}>
          <h3>Итог эксперимента</h3>
          <p>
            {cmp.diff == null
              ? "Мало дней с отметкой энергии, чтобы сравнить. Это тоже результат — можно повторить."
              : `В дни «да» (${cmp.yes}) энергия в среднем ${cmp.diff > 0 ? "выше" : cmp.diff < 0 ? "ниже" : "такая же"}, чем в дни «нет» (${cmp.no}). Это связь, а не причина.`}
          </p>
          <Button small className="mt-3" onClick={() => stop("done")}>
            Завершить и записать в инструкцию
          </Button>
        </Card>
      ) : (
        <Card tint={2}>
          <h3>Через {left} дн. сравним</h3>
          <p>Энергию в дни «да» и «нет». Если связь подтвердится — открытие попадёт в инструкцию.</p>
        </Card>
      )}
      <div className="flex-1" />
      {!(over || left === 0) && (
        <Button ghost onClick={() => stop("stopped")}>
          Остановить эксперимент
        </Button>
      )}
    </Screen>
  );
}
