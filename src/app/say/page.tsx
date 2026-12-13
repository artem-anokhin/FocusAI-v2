"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Mic, MoreHorizontal } from "lucide-react";
import { AiBadge, Card, Chip, Screen, TopBar } from "@/components/ui";
import { CrisisCard } from "@/components/CrisisCard";
import { addNote, checkinHasData, db, hasConsent, saveCheckin, useLive, write } from "@/lib/db";
import { hasCrisisWording } from "@/lib/crisis";
import { hintFor, type DayDraft } from "@/lib/dayDraft";
import { anonymize, dayDraft, replyTo, sendFeedback } from "@/lib/ai";
import { AskPicks, type Answers } from "@/components/AskPicks";
import { dayKey, fromKey } from "@/lib/dates";
import { useSpeech } from "@/lib/speech";
import { useAppData } from "@/lib/hooks";
import { daySituation, personalContext } from "@/lib/situation";
import { daysLeft } from "@/lib/exam";
import { MISS_REASONS, type Checkin, type Note, type Reply } from "@/lib/types";

const time = (at: number) => new Date(at).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
const startOfToday = () => fromKey(dayKey()).getTime();

export default function Say() {
  const app = useAppData();
  const name = app.profile?.plantName ?? "Фоку";
  const saved = useLive(() => db.notes.where("at").aboveOrEqual(startOfToday()).sortBy("at"));
  const [local, setLocal] = useState<Note[]>([]);
  const [text, setText] = useState("");
  const [pending, setPending] = useState<number[]>([]);
  const [draft, setDraft] = useState<DayDraft | null>(null);
  const [draftDone, setDraftDone] = useState(false);
  const [draftAt, setDraftAt] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const end = useRef<HTMLDivElement>(null);
  const speech = useSpeech((t) => setText((x) => `${x}${x ? " " : ""}${t}`));
  const notes = [...(saved ?? []), ...local];
  const crisis = notes.some((n) => n.crisis);
  const replies = notes.filter((n) => n.reply).length;

  // Keep the newest message, the typing dots and a freshly arrived reply above the input.
  useEffect(() => {
    end.current?.scrollIntoView?.({ block: "end" });
  }, [notes.length, replies, pending.length, draft]);

  useEffect(() => {
    const texts = notes.filter((n) => !n.crisis).map((n) => n.text);
    if (texts.length < 2) {
      if (!draftDone && draft) {
        const t = setTimeout(() => setDraft(null)); // notes deleted → the old draft is stale
        return () => clearTimeout(t);
      }
      return;
    }
    if (draftDone) return;
    let alive = true;
    const t = setTimeout(() => {
      void dayDraft(texts, app.checkins.find((x) => x.date === dayKey()) ?? {}).then((d) => {
        if (!alive) return;
        setDraft(d.chips.length || d.questions?.length ? d : null);
        setAnswers({});
        setDraftAt(Date.now());
      });
    }, 3000);
    return () => {
      alive = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the draft is rebuilt only when the notes change
  }, [notes.length, draftDone]);

  const send = async () => {
    const t = text.trim();
    if (!t) return;
    setText("");
    setDraft(null);
    setDraftDone(false); // fresh note → the previous draft is stale
    const note: Note = { at: Date.now(), text: t, crisis: hasCrisisWording(t) };
    const stored = await hasConsent();
    const id = stored ? await addNote(note) : undefined;
    if (!stored) setLocal((l) => [...l, note]);
    if (note.crisis) return; // crisis rules answer on the device, nothing is sent
    setPending((p) => [...p, note.at]);
    const today = await db.checkins.get(dayKey());
    const focus = await db.focus.where("at").aboveOrEqual(startOfToday()).toArray();
    const previous = await db.checkins.where("date").below(dayKey()).reverse().limit(3).toArray();
    const personal = personalContext(await db.checkins.toArray(), await db.goals.toArray(), await db.habits.toArray(), dayKey(), (s) => anonymize(s, app.profile?.name), app.profile, app.days);
    const exam = (await db.meta.get("exam"))?.value;
    const rated = [...(await db.notes.orderBy("at").toArray()), ...local];
    const missedReplies = rated
      .flatMap((n) => (n.reply?.rating === "down" ? [{ reply: anonymize(n.reply.text.slice(0, 200), app.profile?.name), reason: n.reply.reason ?? "без причины" }] : []))
      .slice(-3);
    const situation = { ...daySituation(new Date(), today, focus, notes.filter((n) => !n.crisis), previous.reverse()), ...personal, missedReplies, ...(exam && "subject" in exam && daysLeft(exam) >= 0 ? { exam: { subject: anonymize(exam.subject, app.profile?.name), daysLeft: daysLeft(exam) } } : {}) };
    const history = notes.filter((n) => !n.crisis).slice(-6).flatMap((n) => [`Человек: ${n.text}`, ...(n.reply ? [`Фоку: ${n.reply.text}`] : [])]);
    const reply: Reply = await replyTo(t, history, app.profile?.name, undefined, situation);
    if (stored && id != null) await write(() => db.notes.update(id as number, { reply }));
    else setLocal((l) => l.map((n) => (n.at === note.at ? { ...n, reply } : n)));
    setPending((p) => p.filter((x) => x !== note.at));
  };

  const rate = async (note: Note, patch: Pick<Reply, "rating" | "reason">) => {
    if (!note.reply) return;
    const reply: Reply = { ...note.reply, ...patch };
    if (note.id != null) await write(() => db.notes.update(note.id as number, { reply }));
    else setLocal((l) => l.map((n) => (n.at === note.at ? { ...n, reply } : n)));
    // "Мимо" is counted once the reason is picked.
    if (reply.rating === "up" || reply.reason) void sendFeedback(reply);
    else if (note.at === notes.at(-1)?.at) setTimeout(() => end.current?.scrollIntoView?.({ block: "end", behavior: "smooth" }), 80); // reasons must not hide under the input
  };

  const confirm = async () => {
    if (!draft) return;
    if (notes.some((n) => n.crisis || hasCrisisWording(n.text))) return; // crisis since the draft → don't save
    if (await hasConsent()) {
      const cur = (await db.checkins.get(dayKey())) ?? { date: dayKey(), tags: [], savedAt: 0 };
      const merged = { ...cur, ...draft.patch, ...(answers as Partial<Checkin>), tags: [...new Set([...(cur.tags ?? []), ...(draft.patch.tags ?? [])])], savedAt: Date.now() };
      if (checkinHasData(merged) || cur.savedAt) await saveCheckin(merged);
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
          <h2>Что на уме?</h2>
          <p>Пиши как есть: как спал, что тревожит, что получилось. Вечером соберу из этого черновик дня.</p>
        </Card>
      )}
      {notes.map((n) => (
        <div key={`${n.at}`} className="contents">
          <div className="max-w-[78%] self-end text-[15px] leading-[1.4]" style={{ background: "var(--accent)", color: "var(--accent-ink)", borderRadius: "20px 20px 6px 20px", padding: "12px 16px" }}>
            {n.text}
            <div className="mt-1 text-right text-[10px]">{time(n.at)}</div>
          </div>
          {n.crisis ? (
            <CrisisCard />
          ) : (
            <ReplyBubble reply={n.reply ?? (pending.includes(n.at) ? null : { ...hintFor(n.text), ai: false })} onRate={(patch) => void rate(n, patch)} />
          )}
        </div>
      ))}
      {draft && !crisis && (
        <Card tint={1} style={{ marginTop: 6, padding: 18 }}>
          <div className="flex items-center justify-between">
            <p className="eyebrow">Черновик дня · {time(draftAt)}</p>
            {draft.ai && <AiBadge />}
          </div>
          <h2 style={{ fontSize: 18, margin: "8px 0 10px" }}>Я понял так:</h2>
          <div className="flex flex-wrap gap-1.5">
            {draft.chips.map((c) => (
              <Chip key={c}>{c}</Chip>
            ))}
          </div>
          <p className="my-3 font-bold" style={{ color: "var(--ink-head)" }}>
            Верно?
          </p>
          {draft.questions && draft.questions.length > 0 && <AskPicks questions={draft.questions} answers={answers} onChange={setAnswers} />}
          <div className="mt-3 grid grid-cols-2 gap-2">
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
        <input id="say" className="min-h-11 flex-1 border-0 bg-transparent text-[15px] font-semibold text-ink outline-none" style={{ fontFamily: "inherit" }} placeholder="Напиши или скажи…" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" />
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

function ReplyBubble({ reply, onRate }: { reply: Reply | null; onRate: (patch: Pick<Reply, "rating" | "reason">) => void }) {
  const bubble = { borderRadius: "20px 20px 20px 6px", padding: "12px 16px" } as const;
  if (!reply)
    return (
      <div className="card typing max-w-[84%] self-start" style={bubble} role="status" aria-label="Фоку думает">
        <span />
        <span />
        <span />
      </div>
    );
  return (
    <div className="card reply max-w-[84%]" style={bubble}>
      <div className="flex items-center justify-between gap-2">
        <p className="eyebrow">{reply.ai ? "Фоку" : "Подсказка"}</p>
        {reply.ai && <AiBadge />}
      </div>
      <p className="mt-1" style={{ fontSize: 15, color: "var(--ink)" }}>
        {reply.text}
      </p>
      {reply.cardId && (
        <p className="mt-1.5" style={{ fontSize: 11 }}>
          <Link href={`/insights/library/?card=${reply.cardId}`} className="underline">
            Источник: база знаний
          </Link>{" "}
          · не является медицинской консультацией
        </p>
      )}
      {reply.ai && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5" role="group" aria-label="Оценить ответ">
          <Chip on={reply.rating === "up"} onClick={() => onRate({ rating: "up", reason: undefined })}>
            Полезно
          </Chip>
          <Chip on={reply.rating === "down"} onClick={() => onRate({ rating: "down", reason: undefined })}>
            Мимо
          </Chip>
          {reply.rating === "down" &&
            !reply.reason &&
            MISS_REASONS.map((r) => (
              <Chip key={r} onClick={() => onRate({ rating: "down", reason: r })}>
                {r}
              </Chip>
            ))}
          {reply.rating && (reply.rating === "up" || reply.reason) && (
            <span className="text-[11px] text-muted" role="status">
              Спасибо, учту
            </span>
          )}
        </div>
      )}
    </div>
  );
}
