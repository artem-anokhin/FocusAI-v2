"use client";
import { shareLink, shareMsg } from "@/lib/share";
import { useOnboarding } from "@/lib/onboarding";
import { useCallback, useEffect, useState } from "react";
import { Button, Card, Screen, TopBar, type Tint } from "@/components/ui";
import { Locked } from "@/components/Locked";
import { ReactionTest, SequenceTest, StroopTest } from "@/components/MiniTests";
import { useAppData } from "@/lib/hooks";
import { db, hasConsent, useLive, write } from "@/lib/db";
import { reactionSleepLink, TESTS, trend } from "@/lib/minitests";
import type { TestKind, TestResult } from "@/lib/types";

function Spark({ data }: { data: number[] }) {
  if (data.length < 2) return <span className="h-8 w-[70px]" />;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 66 + 2},${30 - ((v - min) / (max - min || 1)) * 26}`).join(" ");
  return (
    <svg viewBox="0 0 70 32" width="70" height="32" aria-hidden>
      <polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Tests() {
  const app = useAppData();
  const results = useLive(() => db.tests.orderBy("at").toArray()) ?? [];
  const [run, setRun] = useState<TestKind | null>(null);
  const [last, setLast] = useState<{ kind: TestKind; score: number } | null>(null);
  const [warmup, setWarmup] = useState(false);
  const [challenge, setChallenge] = useState<{ kind: TestKind; score: number } | null>(null);
  const [msg, setMsg] = useState("");
  const { update } = useOnboarding();

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const r = q.get("run") as TestKind | null;
    if (r && TESTS.some((t) => t.kind === r)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- start from URL
      setRun(r);
      setWarmup(true);
    }
    const c = q.get("challenge") as TestKind | null;
    const sc = Number(q.get("score"));
    if (c && TESTS.some((t) => t.kind === c) && sc > 0) {
      setChallenge({ kind: c, score: sc });
      setWarmup(true);
    }
  }, []);
  const challengeLink = (kind: TestKind, score: number) => void shareLink(`${location.origin}/me/tests/?challenge=${kind}&score=${score}`, "Побей мой результат").then((r) => setMsg(shareMsg[r]));

  const done = useCallback(
    async (score: number) => {
      const kind = run!;
      setRun(null);
      setLast({ kind, score });
      if (await hasConsent()) await write(() => db.tests.add({ kind, at: Date.now(), score }));
      else if (warmup) update({ warmup: { kind, score, at: Date.now() } });
    },
    [run, warmup, update],
  );

  const by = (k: TestKind) => results.filter((r) => r.kind === k);
  const fmt = (k: TestKind, v: number) => `${v}${TESTS.find((t) => t.kind === k)!.unit ? ` ${TESTS.find((t) => t.kind === k)!.unit}` : ""}`;

  if (run) {
    const t = TESTS.find((x) => x.kind === run)!;
    return (
      <Screen>
        <TopBar back={warmup ? "/onboarding/welcome/" : "/me/tests/"} title={t.title} />
        {run === "reaction" && <ReactionTest onDone={done} />}
        {run === "stroop" && <StroopTest onDone={done} />}
        {run === "sequence" && <SequenceTest onDone={done} />}
        <p className="note">Результат — твой личный тренд, а не диагноз.</p>
      </Screen>
    );
  }

  if (app.ready && !app.unlocked("tests") && !warmup)
    return (
      <Screen>
        <TopBar back="/me/" title="Мини-тесты" />
        <Locked feature="tests" days={app.days} />
      </Screen>
    );

  const link = reactionSleepLink(results as TestResult[], app.checkins);
  const tints: Tint[] = [1, 2, 3];
  return (
    <Screen gap={10}>
      <TopBar back={warmup ? "/onboarding/welcome/" : "/me/"} title="Мини-тесты" />
      <p className="kicker mt-1">Короткие задания. Результат — твой личный тренд, а не диагноз.</p>
      {last && (
        <Card dark>
          <h3>
            {TESTS.find((t) => t.kind === last.kind)!.title}: {fmt(last.kind, last.score)}
          </h3>
          <p>{(() => {
            const tr = trend(by(last.kind), TESTS.find((t) => t.kind === last.kind)!.better);
            return tr ? `Твоё среднее раньше — ${fmt(last.kind, tr.avg)}. ${tr.good ? "Сегодня лучше обычного." : "Сегодня чуть иначе — это нормально."}` : "Это первая точка твоего тренда.";
          })()}</p>
          {challenge?.kind === last.kind && (
            <p style={{ color: "var(--dark-ink)" }}>
              {(TESTS.find((t) => t.kind === last.kind)!.better === "lower" ? last.score < challenge.score : last.score > challenge.score) ? "Ты побил результат друга." : `Результат друга — ${fmt(challenge.kind, challenge.score)}. Можно попробовать ещё раз.`}
            </p>
          )}
          <button type="button" className="btn small mt-2.5" style={{ background: "var(--on-dark-bg)", color: "var(--on-dark-ink)", boxShadow: "none" }} onClick={() => challengeLink(last.kind, last.score)}>
            Побей мой результат · ссылка
          </button>
          {msg && <p role="status">{msg}</p>}
        </Card>
      )}
      {challenge && !last && (
        <Card tint={3}>
          <p className="eyebrow">Тебя вызвали</p>
          <h3 className="mt-1">
            {TESTS.find((t) => t.kind === challenge.kind)!.title}: {fmt(challenge.kind, challenge.score)}
          </h3>
          <p>Побей результат друга. Без аккаунтов: всё в ссылке, результат останется у тебя.</p>
          <button type="button" className="btn small mt-2.5" onClick={() => setRun(challenge.kind)}>
            Попробовать
          </button>
        </Card>
      )}
      {TESTS.map((t, i) => {
        const rs = by(t.kind);
        const lastR = rs[rs.length - 1];
        return (
          <button key={t.kind} type="button" className={`card t${tints[i]} flex cursor-pointer items-center gap-3.5 text-left`} style={{ fontFamily: "inherit" }} onClick={() => setRun(t.kind)} aria-label={`${t.title}: начать`}>
            <div className="flex-1">
              <h3>{t.title}</h3>
              <p>
                {t.sub}
                {lastR ? ` · последний ${fmt(t.kind, lastR.score)}` : ""}
              </p>
            </div>
            <Spark data={rs.slice(-8).map((r) => r.score)} />
          </button>
        );
      })}
      <Card>
        <h3>{link ? (link.faster ? "Лучше после сна" : "Сон и реакция") : "Что связано с результатом"}</h3>
        <p>{link ? `Реакция ${link.faster ? "быстрее" : "медленнее"} в дни, когда ты спал 7+ часов · связано · по ${link.days} дням` : "Пройди тест реакции 7 дней с отметкой сна — покажу, с чем связана скорость."}</p>
      </Card>
      <div className="flex-1" />
      <Button onClick={() => setRun("reaction")}>Пройти тест реакции</Button>
      <p className="note">Не является медицинской консультацией</p>
    </Screen>
  );
}
