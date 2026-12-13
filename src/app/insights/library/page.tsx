"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Card, Chip, InsightsTabs, Screen, TopBar } from "@/components/ui";
import { cardById, searchCards, TOPICS, type Topic } from "@/lib/library";

const SHORT: Record<Topic, string> = { Сон: "Сон", Кофеин: "Кофеин", Питание: "Питание", Вода: "Вода", Активность: "Активность", Стресс: "Стресс", Перерывы: "Перерывы", Телефон: "Телефон", Привычки: "Привычки", Фокус: "Фокус", "Как работает FocusAI": "Как это работает" };
const TINT: Record<Topic, number> = { Сон: 2, Кофеин: 1, Питание: 3, Вода: 5, Активность: 2, Стресс: 4, Перерывы: 3, Телефон: 1, Привычки: 2, Фокус: 5, "Как работает FocusAI": 5 };
const minutes = (body: string[]) => Math.max(1, Math.round(body.join(" ").split(/\s+/).length / 120));

export default function Library() {
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState<Topic | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setOpen(new URLSearchParams(window.location.search).get("card"));
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  const card = open ? cardById(open) : undefined;

  if (card)
    return (
      <Screen>
        <TopBar back="/insights/library/" title={<Chip className={`t${TINT[card.topic]}`}>{SHORT[card.topic]}</Chip>} />
        <h1 className="title mt-1.5" style={{ fontSize: 24 }}>
          {card.title}
        </h1>
        <p className="kicker text-[14px]">{card.summary}</p>
        <Card>
          {card.body.map((p) => (
            <p key={p} className="mb-2.5" style={{ fontSize: 14, color: "var(--ink)" }}>
              {p}
            </p>
          ))}
        </Card>
        {card.tryThis && (
          <Card tint={2}>
            <p className="eyebrow">Попробуй</p>
            <p className="mt-1" style={{ fontSize: 14, color: "var(--ink)" }}>
              {card.tryThis}
            </p>
          </Card>
        )}
        <Card>
          <h2 style={{ fontSize: 14 }}>Насколько надёжно</h2>
          <p>{card.evidence}</p>
          {card.sample && <p>Выборка: {card.sample}</p>}
          {card.limits && <p>Ограничения: {card.limits}</p>}
          <h2 className="mt-3" style={{ fontSize: 14 }}>
            Источники
          </h2>
          <ul className="m-0 mt-1 list-none p-0">
            {card.sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-[13px] font-semibold underline" style={{ color: "var(--eyebrow)" }}>
                  {s.name}
                </a>
              </li>
            ))}
          </ul>
        </Card>
        <p className="note">Запись базы знаний {card.id} · не является медицинской консультацией</p>
      </Screen>
    );

  const list = searchCards(q).filter((c) => !topic || c.topic === topic);
  return (
    <Screen tab="insights" gap={16} wide>
      <h1 className="title">Инструкция</h1>
      <InsightsTabs active="library" />
      <label className="card flex items-center gap-2" style={{ borderRadius: 999, padding: "4px 16px" }}>
        <Search size={18} className="text-muted-2" aria-hidden />
        <span className="sr-only">Найти</span>
        <input className="min-h-11 flex-1 border-0 bg-transparent text-[14px] font-semibold text-ink" style={{ fontFamily: "inherit" }} placeholder="Найти: сон, кофе, стресс…" value={q} onChange={(e) => setQ(e.target.value)} type="search" />
      </label>
      <div className="scroll-row -mx-5 flex gap-1.5 overflow-x-auto px-5 pb-1 [&>*]:flex-none" role="group" aria-label="Темы">
        <Chip on={!topic} onClick={() => setTopic(null)}>
          Все
        </Chip>
        {TOPICS.map((t) => (
          <Chip key={t} on={topic === t} onClick={() => setTopic(t)}>
            {SHORT[t]}
          </Chip>
        ))}
      </div>
      <section aria-label="Статьи базы знаний" className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {list.map((c) => (
          <Link key={c.id} href={`/insights/library/?card=${c.id}`} className="card motion-safe:transition-shadow hover:shadow-lg focus-visible:shadow-lg" onClick={() => setOpen(c.id)}>
            <div className="flex items-center justify-between">
              <span className={`chip t${TINT[c.topic]}`} style={{ padding: "4px 10px", fontSize: 11 }}>
                {SHORT[c.topic]}
              </span>
              <span className="kicker text-[11px]">{minutes(c.body)} мин</span>
            </div>
            <h2 className="mt-2">{c.title}</h2>
            <p>{c.summary}</p>
          </Link>
        ))}
      </section>
      {list.length === 0 && <p className="note">Ничего не нашлось. Попробуй другое слово.</p>}
    </Screen>
  );
}
