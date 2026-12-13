"use client";
import { BookOpen } from "lucide-react";
import { useEffect, useState } from "react";
import { AiBadge, Button, Card, Chip, Screen, TopBar } from "@/components/ui";
import { useAppData } from "@/lib/hooks";
import { FACTOR_CARD, FACTOR_SHORT, fmt, splitByFactor } from "@/lib/insight";
import { cardById } from "@/lib/library";
import { explainDiscovery } from "@/lib/ai";

export default function InsightItem() {
  const app = useAppData();
  const [id, setId] = useState("");
  const [ai, setAi] = useState<{ text: string; ai: boolean } | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read URL once
    setId(new URLSearchParams(window.location.search).get("id") ?? "");
  }, []);
  const d = app.discoveries().find((x) => x.id === id);
  const card = d ? cardById(FACTOR_CARD[d.factor] ?? "correlations") : undefined;
  useEffect(() => {
    if (!d || !card) return;
    let alive = true;
    void explainDiscovery(d, card).then((r) => alive && setAi(r));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ask the AI once per discovery id
  }, [d?.id]);

  if (!app.ready) return <Screen>{null}</Screen>;
  if (!d)
    return (
      <Screen>
        <TopBar back="/insights/" title="Открытие" />
        <Card>
          <h2>Это открытие пока не видно</h2>
          <p>Связь могла ослабнуть с новыми днями — так бывает.</p>
        </Card>
      </Screen>
    );
  const s = splitByFactor(d, app.checkins);
  const [hiLabel, loLabel] = FACTOR_SHORT[d.factor] ?? ["да", "нет"];

  return (
    <Screen gap={16}>
      <TopBar back="/insights/" title={<Chip>{d.group} · Энергия</Chip>} />
      <p className="eyebrow mt-1.5">Открытие</p>
      <h1 className="title" style={{ fontSize: 27 }}>
        {d.text}
      </h1>
      <Card>
        <p className="kicker mb-3">{s.outcomeLabel[0]!.toUpperCase() + s.outcomeLabel.slice(1)} по Минуткам, среднее из 5</p>
        <div className="flex gap-1.5" role="img" aria-label={`${hiLabel}: ${fmt(s.hi.mean)} из 5, ${loLabel}: ${fmt(s.lo.mean)} из 5`}>
          <div className="flex h-[120px] flex-col justify-between pb-0 text-right text-[10px] font-semibold text-muted" aria-hidden>
            <span>5</span>
            <span>2,5</span>
            <span>0</span>
          </div>
          <div className="relative flex h-[120px] flex-1 items-end gap-5 px-4" aria-hidden>
            {[0, 50, 100].map((y) => (
              <span key={y} className="absolute right-0 left-0 border-t border-dashed" style={{ bottom: `${y}%`, borderColor: "var(--line)" }} />
            ))}
            {[s.hi, s.lo].map((b, i) => (
              <div key={i} className="relative flex h-full flex-1 flex-col items-center justify-end">
                <b className="mb-1 text-[18px] text-head">{fmt(b.mean)}</b>
                <div className="bar w-full rounded-t-xl" style={{ height: `${Math.max(4, (b.mean / 5) * 100 - 18)}%`, background: i === 0 ? "var(--accent)" : "color-mix(in srgb, var(--muted-2) 35%, transparent)", animationDelay: `${i * 80}ms` }} />
              </div>
            ))}
          </div>
        </div>
        <div className="flex gap-5 pt-2 pr-4 pl-[38px]">
          <span className="kicker flex-1 text-center">
            {hiLabel} · {s.hi.n} дн.
          </span>
          <span className="kicker flex-1 text-center">
            {loLabel} · {s.lo.n} дн.
          </span>
        </div>
      </Card>
      {ai && (
        <Card>
          <div className="flex items-center justify-between">
            <p className="eyebrow">{ai.ai ? "Объяснение" : "Что это значит"}</p>
            {ai.ai && <AiBadge />}
          </div>
          <p className="mt-1.5" style={{ fontSize: 14, color: "var(--ink)" }}>
            {ai.text}
          </p>
          {card?.tryThis && (
            <p className="mt-2 font-bold" style={{ fontSize: 14, color: "var(--ink-head)" }}>
              {card.tryThis}
            </p>
          )}
        </Card>
      )}
      {card && (
        <Card href={`/insights/library/?card=${card.id}`} className="flex items-center gap-3">
          <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl" style={{ background: "var(--track)", color: "var(--ink-head)" }} aria-hidden><BookOpen size={18} /></span>
          <div>
            <h2 style={{ fontSize: 14 }}>Источник: {card.sources[0]?.name}</h2>
            <p style={{ fontSize: 12 }}>Запись базы знаний · {card.evidence.toLowerCase()}</p>
          </div>
        </Card>
      )}
      <div className="flex-1" />
      <Button href="/experiment/">Проверить экспериментом</Button>
      <p className="note">Связь по {d.days} дням, ρ = {fmt(d.rho)} · не является медицинской консультацией</p>
    </Screen>
  );
}
