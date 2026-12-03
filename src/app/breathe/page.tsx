"use client";
import Link from "next/link";
import { ChevronLeft, Volume2, VolumeX , Wind } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, Card, Chip, Orb, Screen } from "@/components/ui";
import { mmss } from "@/components/Timer";
import { chime } from "@/lib/sound";

const IN = 4;
const OUT = 6;
const DURATIONS = [1, 3, 5];

export default function Breathe() {
  const [total, setTotal] = useState(180);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [sound, setSound] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setElapsed((e) => Math.min(total, e + 1)), 1000);
    return () => clearInterval(id);
  }, [running, total]);

  useEffect(() => {
    if (elapsed >= total && running) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- session finished
      setRunning(false);
      if (sound) chime();
    } else if (running && sound && elapsed % (IN + OUT) === 0) chime();
  }, [elapsed, total, running, sound]);

  const phase = elapsed % (IN + OUT);
  const inhale = phase < IN;
  const done = elapsed >= total;
  const scale = !running && elapsed === 0 ? 0.85 : inhale ? 1.12 : 0.8;

  return (
    <Screen className="items-center text-center">
      <div className="flex w-full items-center justify-between">
        <Link href="/today/" className="ib" aria-label="Назад">
          <ChevronLeft size={22} aria-hidden />
        </Link>
        <h1 className="m-0 text-[17px] font-bold text-head">Дыхание</h1>
        <button type="button" className="ib" aria-label={sound ? "Выключить звук" : "Включить звук"} aria-pressed={sound} onClick={() => setSound(!sound)}>
          {sound ? <Volume2 size={20} aria-hidden /> : <VolumeX size={20} aria-hidden />}
        </button>
      </div>
      <span className="chip t1 mt-1">
        Вдох {IN} · выдох {OUT}
      </span>
      <div className="relative mt-[18px] h-[300px] w-[300px]" aria-hidden>
        <div className="absolute inset-0 rounded-full" style={{ background: "radial-gradient(circle, rgba(255,211,184,.7), rgba(251,216,232,.35) 60%, transparent 72%)" }} />
        <div className="absolute inset-9 rounded-full" style={{ border: "2px solid rgba(255,255,255,.95)", background: "rgba(255,255,255,.25)" }} />
        <div className="absolute inset-[78px]" style={{ transform: `scale(${scale})`, transition: `transform ${inhale ? IN : OUT}s ease-in-out` }}>
          <Orb size={144} />
        </div>
        <div className="absolute inset-x-2.5 top-[186px] h-[34px] rounded-[50%]" style={{ border: "3px solid rgba(255,255,255,.9)" }} />
      </div>
      <p className="m-0 mt-4 text-[17px] font-semibold text-muted-2" aria-live="polite">
        {done ? "Готово. Как ты?" : !running && elapsed === 0 ? "Найди удобное положение" : inhale ? "Медленный вдох…" : "Долгий выдох…"}
      </p>
      <div className="text-[54px] font-extrabold leading-[1.05] tracking-[-0.05em] text-head" role="timer">
        {mmss(elapsed === 0 && !running ? total : elapsed)}
      </div>
      {elapsed === 0 && !running ? (
        <div className="flex gap-1.5" role="radiogroup" aria-label="Длительность">
          {DURATIONS.map((m) => (
            <Chip key={m} on={total === m * 60} onClick={() => setTotal(m * 60)}>
              {m} мин
            </Chip>
          ))}
        </div>
      ) : (
        <p className="kicker">из {mmss(total)}</p>
      )}
      <Card className="mt-1.5 flex w-full items-center gap-3 text-left">
        <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl" style={{ background: "var(--t1)", color: "var(--ink-head)" }} aria-hidden><Wind size={18} /></span>
        <div>
          <h2 style={{ fontSize: 14 }}>Опусти плечи</h2>
          <p style={{ fontSize: 12 }}>Найди ритм, в котором легко. Если кружится голова — дыши как обычно.</p>
        </div>
      </Card>
      <div className="flex-1" />
      <div className="grid w-full grid-cols-2 gap-2.5">
        <Button onClick={() => (done ? (setElapsed(0), setRunning(true)) : setRunning(!running))}>{done ? "Ещё раз" : running ? "Пауза" : elapsed ? "Продолжить" : "Начать"}</Button>
        <Button ghost href="/today/">
          Завершить
        </Button>
      </div>
    </Screen>
  );
}
