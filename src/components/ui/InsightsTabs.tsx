"use client";
import Link from "next/link";
import { useLayoutEffect, useRef } from "react";

const items = [
  { key: "discoveries", label: "Открытия", href: "/insights/" },
  { key: "week", label: "Неделя", href: "/insights/week/" },
  { key: "stats", label: "Статистика", href: "/insights/stats/" },
  { key: "library", label: "Полка", href: "/insights/library/" },
] as const;

export type InsightsTab = (typeof items)[number]["key"];

let lastIndex = -1;

export function InsightsTabs({ active }: { active: InsightsTab }) {
  const index = items.findIndex((i) => i.key === active);
  const ind = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    // The pill slides from the previous tab to this one.
    if (lastIndex >= 0 && lastIndex !== index && ind.current?.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      ind.current.animate([{ transform: `translateX(${(lastIndex - index) * 100}%)` }, { transform: "none" }], { duration: 320, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    lastIndex = index;
  }, [index]);
  return (
    <nav aria-label="Разделы инструкции" className="card relative grid grid-cols-4 text-center text-[11px] font-bold min-[390px]:text-[12px]" style={{ padding: 4, borderRadius: 999 }}>
      <span ref={ind} aria-hidden className="tab-ind absolute top-1 bottom-1 rounded-full" style={{ left: 4, width: "calc((100% - 8px) / 4)", translate: `${index * 100}% 0`, background: "var(--chip-on-bg)" }} />
      {items.map((i) => (
        <Link
          key={i.key}
          href={i.href}
          aria-current={i.key === active ? "page" : undefined}
          className="relative flex min-h-[44px] items-center justify-center rounded-full"
          style={{ color: i.key === active ? "var(--chip-on-ink)" : "var(--muted-2)" }}
        >
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
