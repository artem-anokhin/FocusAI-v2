"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Share2, X } from "lucide-react";
import { CountUp, Orb } from "@/components/ui";
import { shareOrDownload, weekCardBlob } from "@/lib/shareCard";

export type StoryData = { range: string; count: number; type: { name: string; text: string }; sleepAvg?: string; bestDay?: string | null; focusCount: number; focusMinutes: number; discovery?: { text: string; days: number } };

/** Week summary as stories: tap or swipe; the last card makes a share picture. */
export function WeekStories({ d, onClose }: { d: StoryData; onClose: () => void }) {
  const [i, setI] = useState(0);
  const [msg, setMsg] = useState("");
  const startX = useRef<number | null>(null);
  const slides: { tint: string; body: ReactNode }[] = [
    { tint: "linear-gradient(160deg,#3f72e5,#5fb3e6)", body: <><p className="st-k">Твоя неделя · {d.range}</p><p className="st-big"><CountUp to={d.count} /> из 7</p><p className="st-t">дней с Минуткой. Пропуски ничего не отнимают — считаем отметки, не серии.</p></> },
    { tint: "linear-gradient(160deg,#6a5ae0,#9a7ff0)", body: <><p className="st-k">Тип недели · игровой, не диагноз</p><p className="st-big">{d.type.name}</p><p className="st-t">{d.type.text}</p></> },
    { tint: "linear-gradient(160deg,#2f8f5b,#5ccf91)", body: <><p className="st-k">Сон и лучший день</p><p className="st-big">{d.sleepAvg ?? "—"}</p><p className="st-t">сон в среднем{d.bestDay ? `. Лучший день по энергии — ${d.bestDay}.` : "."}</p></> },
    d.discovery
      ? { tint: "linear-gradient(160deg,#d9822b,#f0b45c)", body: <><p className="st-k">Открытие · по {d.discovery.days} дням</p><p className="st-mid">{d.discovery.text}</p><p className="st-t">Это связь в твоих днях, а не доказанная причина.</p></> }
      : { tint: "linear-gradient(160deg,#d9822b,#f0b45c)", body: <><p className="st-k">Тихий заход</p><p className="st-big"><CountUp to={d.focusMinutes} /> мин</p><p className="st-t">{d.focusCount ? `${d.focusCount} заходов за неделю.` : "Попробуй один заход на 10 минут — это уже шаг."}</p></> },
    { tint: "linear-gradient(160deg,#14274a,#2f5fd0)", body: <><p className="st-k">Поделиться</p><Orb size={80} className="my-2" /><p className="st-mid">Картинка без имени и заметок: только тип недели и числа.</p></> },
  ];
  const last = slides.length - 1;
  const go = (n: number) => setI(Math.max(0, Math.min(last, n)));
  useEffect(() => {
    const k = (e: KeyboardEvent) => (e.key === "Escape" ? onClose() : e.key === "ArrowRight" ? setI((x) => Math.min(last, x + 1)) : e.key === "ArrowLeft" ? setI((x) => Math.max(0, x - 1)) : undefined);
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [onClose, last]);
  const share = async () => {
    const blob = await weekCardBlob({ type: d.type.name, count: d.count, focusMinutes: d.focusMinutes });
    if (blob) setMsg((await shareOrDownload(blob, "focusai-week.png")) === "shared" ? "Отправлено" : "Картинка сохранена");
  };
  return (
    <div
      className="stories fixed inset-0 z-50 mx-auto flex max-w-[430px] flex-col p-4 text-white"
      style={{ background: slides[i]!.tint }}
      role="dialog"
      aria-modal="true"
      aria-label={`Итоги недели, карточка ${i + 1} из ${slides.length}`}
      onPointerDown={(e) => (startX.current = e.clientX)}
      onPointerUp={(e) => {
        if (startX.current == null) return;
        const dx = e.clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1));
      }}
    >
      <div className="flex gap-1 pt-2" aria-hidden>
        {slides.map((_, j) => (
          <span key={j} className="h-1 flex-1 overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,.3)" }}>
            <span className="block h-full origin-left rounded-full bg-white" style={{ transform: `scaleX(${j <= i ? 1 : 0})`, transition: "transform 320ms var(--ease-out)" }} />
          </span>
        ))}
      </div>
      <div className="mt-2 flex justify-end">
        <button type="button" className="ib" style={{ background: "rgba(255,255,255,.15)", color: "#fff" }} aria-label="Закрыть" onClick={onClose}>
          <X size={20} aria-hidden />
        </button>
      </div>
      <div key={i} className="story-slide flex flex-1 flex-col justify-center gap-2" aria-live="polite">
        {slides[i]!.body}
      </div>
      {i === last && (
        <button type="button" className="btn mb-2" style={{ background: "#fff", color: "#14213d", boxShadow: "none", border: 0 }} onClick={share}>
          <Share2 size={18} aria-hidden /> Поделиться картинкой
        </button>
      )}
      {msg && <p className="m-0 mb-2 text-center text-[13px]" role="status">{msg}</p>}
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" className="btn" style={{ background: "rgba(255,255,255,.15)", color: "#fff", boxShadow: "none", border: 0 }} disabled={i === 0} onClick={() => go(i - 1)}>
          <ChevronLeft size={18} aria-hidden /> Назад
        </button>
        <button type="button" className="btn" style={{ background: "rgba(255,255,255,.15)", color: "#fff", boxShadow: "none", border: 0 }} onClick={() => (i === last ? onClose() : go(i + 1))}>
          {i === last ? "Готово" : "Дальше"} <ChevronRight size={18} aria-hidden />
        </button>
      </div>
    </div>
  );
}
