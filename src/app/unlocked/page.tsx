"use client";
import { useEffect, useState } from "react";
import { Button, Screen } from "@/components/ui";
import { FEATURE_HREF, FEATURE_LABEL, giftFor, type Feature } from "@/lib/unlocks";

/** Gift screen when features open on day 3/7/14/30. */
export default function Unlocked() {
  const [day, setDay] = useState(0);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read URL once
    setDay(Number(new URLSearchParams(location.search).get("day")) || 0);
  }, []);
  const features: Feature[] = giftFor(day);
  const first = features[0];
  return (
    <Screen className="items-center text-center">
      <div className="flex-1" />
      <svg width="170" height="170" viewBox="-60 -60 120 120" className="bud" aria-hidden>
        <circle r="54" fill="var(--t2)" className="bud-glow" />
        {[0, 72, 144, 216, 288].map((a, i) => (
          <g key={a} transform={`rotate(${a})`}>
            <ellipse className="petal" style={{ animationDelay: `${120 + i * 60}ms` }} cx="0" cy="-22" rx="13" ry="24" fill={i % 2 ? "var(--t4)" : "var(--t3)"} stroke="var(--line)" />
          </g>
        ))}
        <circle r="12" fill="var(--good)" className="bud-core" />
      </svg>
      <p className="eyebrow mt-4">{day} дней с отметкой</p>
      <h1 className="title">Открылось: {features.map((f) => FEATURE_LABEL[f].toLowerCase()).join(", ") || "новое"}</h1>
      <p className="note max-w-[300px]">Это за регулярность, а не за идеальные дни. Пропуски ничего не отнимают.</p>
      <div className="flex-1" />
      <Button href={first ? FEATURE_HREF[first] : "/today/"} className="w-full">
        Посмотреть
      </Button>
      <Button href="/today/" ghost className="w-full">
        На сегодня
      </Button>
    </Screen>
  );
}
