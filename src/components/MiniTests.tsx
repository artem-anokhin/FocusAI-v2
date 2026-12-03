"use client";
import { useEffect, useRef, useState } from "react";
import { Button, Card } from "@/components/ui";
import { COLORS, median, randomSequence, stroopTrial } from "@/lib/minitests";

type Done = (score: number) => void;

export function ReactionTest({ onDone }: { onDone: Done }) {
  const [phase, setPhase] = useState<"wait" | "go" | "early">("wait");
  const [times, setTimes] = useState<number[]>([]);
  const shownAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (phase !== "wait") return;
    timer.current = setTimeout(() => {
      shownAt.current = performance.now();
      setPhase("go");
    }, 1000 + Math.random() * 2000);
    return () => clearTimeout(timer.current);
  }, [phase, times.length]);

  const tap = () => {
    if (phase === "wait") {
      clearTimeout(timer.current);
      setPhase("early");
      return;
    }
    if (phase === "early") return setPhase("wait");
    const t = [...times, Math.round(performance.now() - shownAt.current)];
    setTimes(t);
    if (t.length >= 5) onDone(median(t));
    else setPhase("wait");
  };

  return (
    <button
      type="button"
      onClick={tap}
      className="card flex h-[300px] w-full cursor-pointer flex-col items-center justify-center gap-2 text-center"
      style={{ fontFamily: "inherit", background: phase === "go" ? "var(--good)" : phase === "early" ? "var(--t4)" : "var(--card-bg)" }}
      aria-live="assertive"
    >
      <b className="text-[24px] text-head">{phase === "go" ? "Жми!" : phase === "early" ? "Рано — нажми, чтобы повторить" : "Жди зелёный…"}</b>
      <span className="kicker">{times.length} из 5</span>
    </button>
  );
}

export function StroopTest({ onDone }: { onDone: Done }) {
  const [trial, setTrial] = useState(stroopTrial);
  const [stats, setStats] = useState({ right: 0, total: 0 });
  const [left, setLeft] = useState(60);
  const done = useRef(false);
  useEffect(() => {
    const id = setInterval(() => setLeft((l) => l - 1), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (left <= 0 && !done.current) {
      done.current = true;
      onDone(stats.total ? Math.round((stats.right / stats.total) * 100) : 0);
    }
  }, [left, stats, onDone]);
  const answer = (i: number) => {
    setStats((s) => ({ right: s.right + (i === trial.ink ? 1 : 0), total: s.total + 1 }));
    setTrial(stroopTrial());
  };
  return (
    <>
      <Card className="text-center" style={{ padding: 32 }}>
        <p className="kicker">Нажми цвет букв, а не слово · {left} с</p>
        <b className="mt-4 block text-[40px] uppercase" style={{ color: COLORS[trial.ink]!.hex }} aria-label={`Слово ${COLORS[trial.word]!.name}, цвет ${COLORS[trial.ink]!.name}`}>
          {COLORS[trial.word]!.name}
        </b>
      </Card>
      <div className="grid grid-cols-2 gap-2">
        {COLORS.map((c, i) => (
          <button key={c.name} type="button" className="btn ghost" onClick={() => answer(i)}>
            <span className="h-4 w-4 rounded-full" style={{ background: c.hex }} aria-hidden /> {c.name}
          </button>
        ))}
      </div>
      <p className="kicker text-center">
        Верно: {stats.right} из {stats.total}
      </p>
    </>
  );
}

export function SequenceTest({ onDone }: { onDone: Done }) {
  const [len, setLen] = useState(3);
  const [seq, setSeq] = useState(() => randomSequence(3));
  const [show, setShow] = useState(true);
  const [input, setInput] = useState<number[]>([]);
  const [best, setBest] = useState(0);
  const [miss, setMiss] = useState(0);
  useEffect(() => {
    if (!show) return;
    const id = setTimeout(() => setShow(false), 800 * seq.length + 600);
    return () => clearTimeout(id);
  }, [show, seq]);
  const next = (l: number) => {
    setLen(l);
    setSeq(randomSequence(l));
    setInput([]);
    setShow(true);
  };
  const press = (d: number) => {
    const inp = [...input, d];
    if (seq[inp.length - 1] !== d) {
      if (miss + 1 >= 2) return onDone(best);
      setMiss(miss + 1);
      return next(len);
    }
    setInput(inp);
    if (inp.length === seq.length) {
      setBest(len);
      setMiss(0);
      next(len + 1);
    }
  };
  return (
    <>
      <Card className="text-center" style={{ padding: 28 }}>
        <p className="kicker">{show ? "Запомни цифры" : "Повтори по порядку"}</p>
        <b className="mt-3 block min-h-[48px] text-[36px] tracking-[0.2em] text-head" aria-live="polite">
          {show ? seq.join(" ") : input.map(() => "•").join(" ") || "…"}
        </b>
        <p className="kicker mt-2">Длина {len} · лучший {best}</p>
      </Card>
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 9 }, (_, d) => (
          <button key={d} type="button" className="btn ghost" disabled={show} onClick={() => press(d)}>
            {d + 1}
          </button>
        ))}
      </div>
      <Button ghost small onClick={() => onDone(best)}>
        Закончить
      </Button>
    </>
  );
}
