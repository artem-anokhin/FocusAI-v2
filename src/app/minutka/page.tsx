"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AiBadge, Button, Card, Chip, ProgressTop, Screen, Segmented, SphereIcon } from "@/components/ui";
import { Mic, Square } from "lucide-react";
import { CrisisCard } from "@/components/CrisisCard";
import { hasCrisisWording } from "@/lib/crisis";
import { useSpeech } from "@/lib/speech";
import { parseCheckin, type CheckinAsk, type CheckinParse } from "@/lib/ai";
import { db, hasConsent, saveCheckin } from "@/lib/db";
import { dayKey } from "@/lib/dates";
import { BEDTIMES, DEFAULT_TAGS, STATES, type Checkin, type Delta } from "@/lib/types";
import { SPHERES, type SphereId } from "@/lib/spheres";
import { Celebrate } from "@/components/Celebrate";
import { useAppData } from "@/lib/hooks";
import { giftFor } from "@/lib/unlocks";

type Opt<T> = { v: T; l: string }[];
const DELTA: Opt<Delta> = [
  { v: -1, l: "Хуже" },
  { v: 0, l: "Так же" },
  { v: 1, l: "Лучше" },
];
const TENSION: Opt<Delta> = [
  { v: -1, l: "Меньше" },
  { v: 0, l: "Так же" },
  { v: 1, l: "Больше" },
];
const LOAD: Opt<Delta> = [
  { v: -1, l: "ниже" },
  { v: 0, l: "так же" },
  { v: 1, l: "выше" },
];
const REST: Opt<Delta> = [
  { v: -1, l: "меньше" },
  { v: 0, l: "так же" },
  { v: 1, l: "больше" },
];

function Pick<T extends string | number | boolean>({ label, opts, value, onChange, columns }: { label: string; opts: Opt<T>; value: T | undefined; onChange: (v: T | undefined) => void; columns?: number }) {
  return (
    <Segmented
      label={label}
      columns={columns ?? opts.length}
      value={value === undefined ? null : String(value)}
      onChange={(s) => {
        const o = opts.find((x) => String(x.v) === s)!;
        onChange(value === o.v ? undefined : o.v);
      }}
      options={opts.map((o) => ({ value: String(o.v), label: o.l }))}
      compact
    />
  );
}

/** Answers for the AI follow-up questions: the same buttons as in the check-in, so the model never invents values. */
const ASK_OPTS: Record<CheckinAsk["field"], Opt<number | boolean>> = {
  sleepHours: [4, 5, 6, 7, 8, 9].map((v) => ({ v, l: v === 4 ? "≤4" : v === 9 ? "9+" : String(v) })),
  bedtime: BEDTIMES.map((l, v) => ({ v, l })),
  coffee: [0, 1, 2, 3, 4].map((v) => ({ v, l: v === 4 ? "4+" : String(v) })),
  energy: DELTA,
  tension: TENSION,
  moved: [
    { v: true, l: "Да" },
    { v: false, l: "Почти нет" },
  ],
};

function TellInstead({ c, name, onApply }: { c: Checkin; name?: string; onApply: (p: Partial<Checkin>) => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<CheckinParse | null>(null);
  const [answers, setAnswers] = useState<Partial<Record<CheckinAsk["field"], number | boolean>>>({});
  const [crisis, setCrisis] = useState(false);
  const [empty, setEmpty] = useState(false);
  const speech = useSpeech((t) => setText((x) => `${x}${x ? " " : ""}${t}`));

  const go = async () => {
    const t = text.trim();
    if (!t || busy) return;
    setEmpty(false);
    if (hasCrisisWording(t)) {
      setCrisis(true);
      setRes(null);
      return;
    }
    setCrisis(false);
    setBusy(true);
    const r = await parseCheckin(t, c, name);
    setBusy(false);
    setAnswers({});
    if (!r.chips.length && !r.questions.length) setEmpty(true);
    setRes(r.chips.length || r.questions.length ? r : null);
  };
  const apply = () => {
    if (!res) return;
    onApply({ ...res.patch, ...answers } as Partial<Checkin>);
    setRes(null);
    setText("");
  };

  return (
    <Card tint={1}>
      <h2>Или расскажи словами</h2>
      <p className="kicker mt-1 text-[13px]">Как спал, что пил, как энергия. Я расставлю ответы, а ты проверишь.</p>
      <div className="mt-2.5 flex items-center gap-2">
        <label htmlFor="tell" className="sr-only">
          Расскажи про свой день
        </label>
        <input id="tell" className="field flex-1" style={{ minHeight: 44 }} placeholder="Например: лёг в два, спал 5 часов…" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void go()} autoComplete="off" />
        {speech.supported && (
          <button type="button" className="ib" onClick={speech.toggle} aria-label={speech.listening ? "Остановить запись" : "Говорить голосом"}>
            {speech.listening ? <Square size={16} aria-hidden /> : <Mic size={20} aria-hidden />}
          </button>
        )}
      </div>
      <div className="mt-2.5">
        <Button small onClick={go} disabled={busy || !text.trim()}>
          {busy ? "Разбираю…" : "Разобрать"}
        </Button>
      </div>
      {crisis && (
        <div className="mt-3">
          <CrisisCard />
        </div>
      )}
      {empty && (
        <p className="note mt-3" role="status">
          Не разобрал ничего конкретного. Расскажи чуть подробнее или отметь кнопками ниже.
        </p>
      )}
      {res && (
        <div className="mt-3" role="status">
          <div className="flex items-center justify-between">
            <p className="eyebrow">Я понял так</p>
            {res.ai && <AiBadge />}
          </div>
          {res.chips.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {res.chips.map((x) => (
                <Chip key={x}>{x}</Chip>
              ))}
            </div>
          )}
          {res.questions.map((q) => (
            <div key={q.field} className="mt-3">
              <p className="font-bold" style={{ color: "var(--ink-head)" }}>
                {q.text}
              </p>
              <div className="mt-1.5">
                <Pick label={q.text} opts={ASK_OPTS[q.field]} value={answers[q.field]} onChange={(v) => setAnswers((a) => ({ ...a, [q.field]: v }))} />
              </div>
            </div>
          ))}
          <p className="kicker mt-2 text-[12px]">Ничего не сохранится, пока ты не нажмёшь «Сохранить» в конце. Всё можно поправить кнопками.</p>
          <div className="mt-2">
            <Button small onClick={apply}>
              Верно, подставить
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}

const empty = (): Checkin => ({ date: dayKey(), tags: [], savedAt: 0 });

function summary(id: SphereId, c: Checkin): string {
  const f = (o: Opt<Delta>, v?: Delta) => o.find((x) => x.v === v)?.l;
  const parts: (string | undefined)[] =
    id === "sleep"
      ? [c.sleepHours != null ? `~${c.sleepHours} ч` : undefined, f(DELTA, c.energy)?.toLowerCase()]
      : id === "food"
        ? [c.meals != null ? `${c.meals} раза` : undefined]
        : id === "caffeine"
          ? [c.coffee != null ? `${c.coffee} чаш.` : undefined, c.water != null ? `${c.water} стак.` : undefined]
          : id === "activity"
            ? [c.moved == null ? undefined : c.moved ? "двигался" : "почти нет"]
            : id === "study"
              ? [c.studyLoad != null ? `нагрузка ${f(LOAD, c.studyLoad)}` : undefined]
              : id === "rest"
                ? [c.rest != null ? `отдыха ${f(REST, c.rest)}` : undefined]
                : [];
  return parts.filter(Boolean).join(" · ") || "пропустить";
}

export default function Minutka() {
  const router = useRouter();
  const app = useAppData();
  const [celebrate, setCelebrate] = useState<number | null>(null);
  const [step, setStep] = useState(1);
  const [c, setC] = useState<Checkin>(empty);
  const [open, setOpen] = useState<SphereId | null>(null);
  const [newTag, setNewTag] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [date, setDate] = useState(dayKey());
  const set = (p: Partial<Checkin>) => setC((x) => ({ ...x, ...p }));

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read URL once
    if (q.get("step") === "2") setStep(2);
    const d = /^\d{4}-\d{2}-\d{2}$/.test(q.get("date") ?? "") && q.get("date")! <= dayKey() ? q.get("date")! : dayKey();
    setDate(d);
    void db.checkins.get(d).then((x) => x && setC({ ...x, tags: x.tags ?? [] }));
  }, []);

  const save = async () => {
    if (!(await hasConsent())) {
      setError("Хранение выключено — отметка не сохранится. Включи его в «Настройки и данные».");
      return;
    }
    const isNew = !app.checkins.some((x) => x.date === date);
    await saveCheckin({ ...c, date, savedAt: Date.now() });
    if (isNew) setCelebrate(app.days + 1);
    else router.push(date === dayKey() ? "/today/" : "/insights/stats/");
  };
  const afterCelebrate = () => {
    const d = celebrate ?? 0;
    router.push(giftFor(d).length && !app.settings.showAll ? `/unlocked/?day=${d}` : date === dayKey() ? "/today/" : "/insights/stats/");
  };
  const toggleTag = (t: string) => set({ tags: c.tags.includes(t) ? c.tags.filter((x) => x !== t) : [...c.tags, t] });
  const tags = [...DEFAULT_TAGS.slice(0, 4), ...c.tags.filter((t) => !DEFAULT_TAGS.slice(0, 4).includes(t as (typeof DEFAULT_TAGS)[number]))];

  if (celebrate) return <Celebrate days={celebrate} onDone={afterCelebrate} />;

  if (step === 2)
    return (
      <Screen gap={10}>
        <ProgressTop back="/minutka/" value={1} label="2/2" />
        <h1 className="title mt-1.5">7 сфер</h1>
        <p className="kicker text-[14px]">По желанию. Любую можно пропустить.</p>
        <div className="card" style={{ padding: "4px 16px" }}>
          {SPHERES.map((s, i) => (
            <div key={s.id} className={i < SPHERES.length - 1 ? "border-b border-line" : ""}>
              <button
                type="button"
                className="flex min-h-[54px] w-full cursor-pointer items-center justify-between gap-2 border-0 bg-transparent p-0 text-left text-ink"
                style={{ fontFamily: "inherit" }}
                aria-expanded={open === s.id || s.id === "state"}
                onClick={() => setOpen(open === s.id ? null : s.id)}
              >
                <span className="flex items-center gap-2.5">
                  <SphereIcon id={s.id} />
                  <b className="text-head">{s.label}</b>
                </span>
                {s.id !== "state" && <span className="kicker">{summary(s.id, c)}</span>}
              </button>
              {(open === s.id || s.id === "state") && (
                <div className="flex flex-col gap-2 pb-3">
                  {s.id === "sleep" && <Pick label="Сколько спал" opts={[4, 5, 6, 7, 8, 9].map((v) => ({ v, l: v === 4 ? "≤4" : v === 9 ? "9+" : String(v) }))} value={c.sleepHours} onChange={(v) => set({ sleepHours: v })} />}
                  {s.id === "food" && <Pick label="Сколько раз ел" opts={[1, 2, 3, 4].map((v) => ({ v, l: v === 4 ? "4+" : String(v) }))} value={c.meals} onChange={(v) => set({ meals: v })} />}
                  {s.id === "caffeine" && (
                    <>
                      <Pick label="Чашек кофе или энергетика" opts={[0, 1, 2, 3, 4].map((v) => ({ v, l: v === 4 ? "4+ ☕" : `${v} ☕` }))} value={c.coffee} onChange={(v) => set({ coffee: v })} />
                      <Pick label="Стаканов воды" opts={[2, 4, 6, 8].map((v) => ({ v, l: v === 8 ? "8+ стак." : `${v} стак.` }))} value={c.water} onChange={(v) => set({ water: v })} />
                    </>
                  )}
                  {s.id === "state" && (
                    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Состояние">
                      {STATES.map((st) => (
                        <Chip key={st} on={c.states?.includes(st)} onClick={() => set({ states: c.states?.includes(st) ? c.states.filter((x) => x !== st) : [...(c.states ?? []), st] })}>
                          {st}
                        </Chip>
                      ))}
                    </div>
                  )}
                  {s.id === "activity" && (
                    <Pick
                      label="Двигался сегодня"
                      opts={[
                        { v: true, l: "Да, ходил или спорт" },
                        { v: false, l: "Почти нет" },
                      ]}
                      value={c.moved}
                      onChange={(v) => set({ moved: v })}
                    />
                  )}
                  {s.id === "study" && <Pick label="Учебная нагрузка" opts={LOAD} value={c.studyLoad} onChange={(v) => set({ studyLoad: v })} />}
                  {s.id === "rest" && <Pick label="Отдых" opts={REST} value={c.rest} onChange={(v) => set({ rest: v })} />}
                </div>
              )}
            </div>
          ))}
        </div>
        {error && <p className="note" role="alert">{error}</p>}
        <div className="flex-1" />
        <Button onClick={save}>Сохранить день · +1 лист</Button>
      </Screen>
    );

  return (
    <Screen>
      <ProgressTop back="/today/" close value={0.5} label="1/2" />
      <p className="eyebrow mt-2">Минутка{date !== dayKey() ? ` · ${date.split("-").reverse().slice(0, 2).join(".")}` : ""}</p>
      <h1 className="title">Быстрый пульс</h1>
      <p className="kicker text-[14px]">Сравни с вчера — так точнее, чем шкала.</p>
      <TellInstead c={c} name={app.profile?.name} onApply={set} />
      <Card>
        <h2>Энергия</h2>
        <div className="mt-2.5">
          <Pick label="Энергия" opts={DELTA} value={c.energy} onChange={(v) => set({ energy: v })} />
        </div>
      </Card>
      <Card>
        <h2>Напряжение</h2>
        <div className="mt-2.5">
          <Pick label="Напряжение" opts={TENSION} value={c.tension} onChange={(v) => set({ tension: v })} />
        </div>
      </Card>
      <Card>
        <h2>Во сколько лёг?</h2>
        <div className="mt-2.5">
          <Pick label="Во сколько лёг" opts={BEDTIMES.map((l, v) => ({ v: v as 0 | 1 | 2 | 3, l }))} value={c.bedtime} onChange={(v) => set({ bedtime: v })} />
        </div>
      </Card>
      <Card>
        <h2>Что было сегодня?</h2>
        <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label="Теги дня">
          {tags.map((t) => (
            <Chip key={t} on={c.tags.includes(t)} onClick={() => toggleTag(t)}>
              {t}
            </Chip>
          ))}
          {newTag === null ? (
            <Chip onClick={() => setNewTag("")}>+ тег</Chip>
          ) : (
            <input
              autoFocus
              aria-label="Новый тег"
              className="field"
              style={{ width: 140, minHeight: 44, padding: "8px 12px" }}
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && newTag.trim()) {
                  toggleTag(`#${newTag.trim().replace(/^#/, "")}`);
                  setNewTag(null);
                }
              }}
              onBlur={() => setNewTag(null)}
            />
          )}
        </div>
      </Card>
      {error && <p className="note" role="alert">{error}</p>}
      <div className="flex-1" />
      <Button onClick={() => setStep(2)}>Дальше: 7 сфер</Button>
      <Button ghost small onClick={save}>
        Готово, хватит на сегодня
      </Button>
    </Screen>
  );
}
