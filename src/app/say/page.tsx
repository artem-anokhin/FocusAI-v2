"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Mic, MoreHorizontal } from "lucide-react";
import { AiBadge, Card, Chip, Screen, TopBar } from "@/components/ui";
import { CrisisCard } from "@/components/CrisisCard";
import { addNote, db, hasConsent, saveCheckin, useLive } from "@/lib/db";
import { hasCrisisWording } from "@/lib/crisis";
import { hintFor, type DayDraft } from "@/lib/dayDraft";
import { dayDraft } from "@/lib/ai";
import { dayKey, fromKey } from "@/lib/dates";
import { useSpeech } from "@/lib/speech";
import { useAppData } from "@/lib/hooks";
import type { Note } from "@/lib/types";

const time = (at: number) => new Date(at).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
const startOfToday = () => fromKey(dayKey()).getTime();

export default function Say() {
  const app = useAppData();
  const name = app.profile?.plantName ?? "Фоку";
  const saved = useLive(() => db.notes.where("at").aboveOrEqual(startOfToday()).sortBy("at"));
  const [local, setLocal] = useState<Note[]>([]);
  const [text, setText] = useState("");
  const [draft, setDraft] = useState<DayDraft | null>(null);
  const [draftDone, setDraftDone] = useState(false);
  const [draftAt, setDraftAt] = useState(0);
  const end = useRef<HTMLDivElement>(null);
  const speech = useSpeech((t) => setText((x) => `${x}${x ? " " : ""}${t}`));
  const notes = [...(saved ?? []), ...local];
  const crisis = notes.some((n) => n.crisis);

  useEffect(() => {
    end.current?.scrollIntoView?.({ block: "end" });
  }, [notes.length, draft]);

  useEffect(() => {
    const texts = notes.filter((n) => !n.crisis).map((n) => n.text);
    if (!texts.length || draftDone) return;
    let alive = true;
    void dayDraft(texts).then((d) => {
      if (!alive) return;
      setDraft(d.chips.length ? d : null);
      setDraftAt(Date.now());
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notes.length, draftDone]);

  const send = async () => {
    const t = text.trim();
    if (!t) return;
    setText("");
    const note: Note = { at: Date.now(), text: t, crisis: hasCrisisWording(t) };
    if (await hasConsent()) await addNote(note);
    else setLocal((l) => [...l, note]);
  };

  const confirm = async () => {
    if (!draft) return;
    if (await hasConsent()) {
      const cur = (await db.checkins.get(dayKey())) ?? { date: dayKey(), tags: [], savedAt: 0 };
      await saveCheckin({ ...cur, ...draft.patch, tags: [...new Set([...cur.tags, ...(draft.patch.tags ?? [])])], savedAt: Date.now() });
    }
    setDraftDone(true);
    setDraft(null);
  };

  return (
    <Screen style={{ paddingBottom: 0 }}>
      <TopBar
        back="/today/"
        title={`Скажи ${name}`}
        right={
          <Link href="/me/notes/" className="ib" aria-label="Все заметки">
            <MoreHorizontal size={20} aria-hidden />
          </Link>
        }
      />
      <p className="kicker text-center text-[12px]">Сегодня</p>
      {notes.length === 0 && (
        <Card tint={1}>
          <h3>Что на уме?</h3>
          <p>Пиши как есть: как спал, что тревожит, что получилось. Вечером соберу из этого черновик дня.</p>
        </Card>
      )}
      {notes.map((n) => (
        <div key={`${n.at}`} className="contents">
          <div className="max-w-[78%] self-end text-[15px] leading-[1.4]" style={{ background: "var(--accent)", color: "var(--accent-ink)", borderRadius: "20px 20px 6px 20px", padding: "12px 16px" }}>
            {n.text}
            <div className="mt-1 text-right text-[10px] opacity-80">{time(n.at)}</div>
          </div>
          {n.crisis ? (
            <CrisisCard />
          ) : (
            <div className="card max-w-[84%]" style={{ borderRadius: "20px 20px 20px 6px", padding: "12px 16px" }}>
              <p className="eyebrow">Подсказка</p>
              <p className="mt-1 text-ink" style={{ fontSize: 15, color: "var(--ink)" }}>
                {hintFor(n.text).text}
              </p>
              <p className="mt-1.5" style={{ fontSize: 11 }}>
                <Link href={`/insights/library/?card=${hintFor(n.text).cardId}`} className="underline">
                  Источник: база знаний
                </Link>{" "}
                · не является медицинской консультацией
              </p>
            </div>
          )}
        </div>
      ))}
      {draft && !crisis && (
        <Card tint={1} style={{ marginTop: 6, padding: 18 }}>
          <div className="flex items-center justify-between">
            <p className="eyebrow">Черновик дня · {time(draftAt)}</p>
            {draft.ai && <AiBadge />}
          </div>
          <h3 style={{ fontSize: 18, margin: "8px 0 10px" }}>Я понял так:</h3>
          <div className="flex flex-wrap gap-1.5">
            {draft.chips.map((c) => (
              <Chip key={c}>{c}</Chip>
            ))}
          </div>
          <p className="my-3 font-bold" style={{ color: "var(--ink-head)" }}>
            Верно?
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn small" onClick={confirm}>
              Да, сохранить
            </button>
            <Link href="/minutka/" className="btn ghost small">
              Поправить
            </Link>
          </div>
        </Card>
      )}
      {crisis && <p className="note">Пока в разговоре есть тяжёлые слова, черновик и AI выключены. Помощь — выше.</p>}
      <div ref={end} className="h-[92px] flex-none" aria-hidden />
      <form
        className="card fixed bottom-5 left-1/2 z-10 flex w-[calc(100%-40px)] max-w-[350px] -translate-x-1/2 items-center gap-2.5"
        style={{ borderRadius: 999, padding: "8px 8px 8px 18px" }}
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <label htmlFor="say" className="sr-only">
          Напиши или скажи
        </label>
        <input id="say" className="min-h-11 flex-1 border-0 bg-transparent text-[15px] font-semibold text-ink outline-offset-4" style={{ fontFamily: "inherit" }} placeholder="Напиши или скажи…" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" />
        {text.trim() || !speech.supported ? (
          <button type="submit" className="orb flex cursor-pointer items-center justify-center" style={{ width: 46, height: 46 }} aria-label="Отправить">
            <ArrowUp size={20} color="var(--ink-head)" />
          </button>
        ) : (
          <button type="button" onClick={speech.toggle} className="orb flex cursor-pointer items-center justify-center" style={{ width: 46, height: 46 }} aria-label={speech.listening ? "Остановить" : "Сказать голосом"}>
            <Mic size={20} color="var(--ink-head)" />
          </button>
        )}
      </form>
    </Screen>
  );
}
