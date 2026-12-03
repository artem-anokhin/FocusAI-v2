"use client";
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d?.id]);

  if (!app.ready) return <Screen>{null}</Screen>;
  if (!d)
    return (
      <Screen>
        <TopBar back="/insights/" title="Открытие" />
        <Card>
          <h3>Это открытие пока не видно</h3>
          <p>Связь могла ослабнуть с новыми днями — так бывает.</p>
        </Card>
      </Screen>
    );
  const s = splitByFactor(d, app.checkins);
  const [hiLabel, loLabel] = FACTOR_SHORT[d.factor] ?? ["да", "нет"];
  const max = Math.max(s.hi.mean, s.lo.mean, 1);

  return (
    <Screen>
      <TopBar back="/insights/" title={<Chip>{d.group} · Энергия</Chip>} />
      <p className="eyebrow mt-1.5">Открытие</p>
      <h1 className="title" style={{ fontSize: 27 }}>
        {d.text}
      </h1>
      <Card>
        <p className="kicker mb-3">{s.outcomeLabel[0]!.toUpperCase() + s.outcomeLabel.slice(1)} по Минуткам, среднее из 5</p>
        <div className="flex h-[120px] items-end gap-5 px-5" role="img" aria-label={`${hiLabel}: ${fmt(s.hi.mean)}, ${loLabel}: ${fmt(s.lo.mean)}`}>
          {[s.hi, s.lo].map((b, i) => (
            <div key={i} className="flex-1 text-center">
              <b className="text-[20px] text-head">{fmt(b.mean)}</b>
              <div className="mt-1.5 rounded-xl" style={{ height: (b.mean / max) * 78, background: i === 0 ? "#5B8DEF" : "var(--track)" }} />
            </div>
          ))}
        </div>
        <div className="flex gap-5 px-5 pt-2">
          <span className="kicker flex-1 text-center">
            {hiLabel} · {s.hi.n} дн.
          </span>
          <span className="kicker flex-1 text-center">
            {loLabel} · {s.lo.n} дн.
          </span>
        </div>
      </Card>
      {ai && (
        <Card tint={1}>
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
          <span className="h-9 w-9 flex-none rounded-xl" style={{ background: "var(--t5)" }} aria-hidden />
          <div>
            <h3 style={{ fontSize: 14 }}>Источник: {card.sources[0]?.name}</h3>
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
