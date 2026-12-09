"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Mic, Square } from "lucide-react";
import { Button, Chip, Screen, TopBar } from "@/components/ui";
import { CrisisCard } from "@/components/CrisisCard";
import { useOnboarding } from "@/lib/onboarding";
import { useSpeech } from "@/lib/speech";
import { hasCrisisWording } from "@/lib/crisis";
import { parseStory } from "@/lib/ai";

const HINTS = [
  "Чем занят",
  "Как спишь",
  "Как питаюсь",
  "Сколько двигаюсь",
  "Что откладываю",
  "Что тревожит",
  "Что радует",
  "С кем общаюсь",
  "Чего хочется",
];
const BARS = [10, 22, 30, 16, 24, 12, 26, 18, 8, 8, 8];

export default function Intro() {
  const { draft, update } = useOnboarding();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const speech = useSpeech((t) => update((d) => ({ story: `${d.story}${d.story ? " " : ""}${t}` })));
  const crisis = hasCrisisWording(draft.story);

  const done = async () => {
    if (crisis || !draft.story.trim()) return;
    setBusy(true);
    const p = await parseStory(draft.story);
    update((d) => ({
      name: p.name,
      status: p.status,
      items: p.items,
      goals: p.goals,
      facts: p.items.map((i) => i.value),
      storyWheel: p.storyWheel,
      wheel: { ...d.wheel, ...p.storyWheel },
      questions: p.questions.slice(0, 2),
      ai: p.ai,
    }));
    router.push("/onboarding/parsed/");
  };

  return (
    <Screen>
      <TopBar back="/onboarding/welcome/" title={<span className="kicker">2 из 8</span>} />
      <h1 className="title mt-2">Расскажи о себе</h1>
      <p className="kicker text-[14px] leading-[1.45]">Как другу. Голосом или текстом — как удобнее. Можно про это:</p>
      <div className="flex flex-wrap gap-1.5">
        {HINTS.map((h) => (
          <Chip key={h} onClick={() => update((d) => (d.story.includes(`${h}: `) ? d : { story: `${d.story}${d.story && !d.story.endsWith(" ") ? " " : ""}${h}: ` }))}>
            {h}
          </Chip>
        ))}
      </div>
      <div className="card flex flex-1 flex-col" style={{ padding: 18, minHeight: 260 }}>
        <label htmlFor="story" className="eyebrow">
          {speech.listening ? "Пишу за тобой" : "Твой рассказ"}
        </label>
        <textarea
          id="story"
          className="mt-2 w-full flex-1 resize-none border-0 bg-transparent p-0 text-[15px] leading-normal text-ink outline-offset-4"
          style={{ fontFamily: "inherit", fontSize: 15, minHeight: 140 }}
          placeholder="Например: учусь на втором курсе, сплю часов шесть, хочу начать ходить в зал…"
          value={draft.story}
          onChange={(e) => update({ story: e.target.value })}
        />
        {speech.supported && (
          <div className="mt-3 flex items-center gap-3">
            <button
              type="button"
              onClick={speech.toggle}
              className="orb flex cursor-pointer items-center justify-center"
              style={{ width: 56, height: 56, boxShadow: speech.listening ? "0 0 0 8px rgba(201,185,250,.35)" : undefined }}
              aria-label={speech.listening ? "Остановить запись" : "Говорить голосом"}
            >
              {speech.listening ? <Square size={16} fill="var(--accent)" stroke="none" /> : <Mic size={22} color="var(--ink-head)" />}
            </button>
            <div className="flex h-8 flex-1 items-center gap-[3px]" aria-hidden>
              {BARS.map((h, i) => (
                <span key={i} className="w-[3px] rounded-sm bg-accent" style={{ height: speech.listening ? h : 6, opacity: i > 7 ? 0.6 : 1 }} />
              ))}
            </div>
            <b className="text-[14px]">
              {Math.floor(speech.seconds / 60)}:{String(speech.seconds % 60).padStart(2, "0")}
            </b>
          </div>
        )}
      </div>
      {crisis && <CrisisCard />}
      <p className="note">Голос сразу превращается в текст, запись удаляется. Ничего не сохраняется без твоего «верно».</p>
      <Button onClick={done} disabled={busy || crisis || !draft.story.trim()}>
        {busy ? "Разбираю…" : "Готово"}
      </Button>
      <Link href="/onboarding/question/" className="kicker flex min-h-11 items-center justify-center text-center underline">
        Не хочу рассказывать — выбрать из списка
      </Link>
    </Screen>
  );
}
