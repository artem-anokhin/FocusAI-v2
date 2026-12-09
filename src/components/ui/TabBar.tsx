"use client";
import Link from "next/link";
import { House, Lightbulb, Mic, Sprout, UserRound } from "lucide-react";

export type TabKey = "today" | "insights" | "say" | "growth" | "me";

const tabs = [
  { key: "today", label: "Сегодня", href: "/today/", Icon: House },
  { key: "insights", label: "Инструкция", href: "/insights/", Icon: Lightbulb },
  { key: "growth", label: "Рост", href: "/growth/", Icon: Sprout },
  { key: "me", label: "Профиль", href: "/me/", Icon: UserRound },
] as const;

function Tab({ t, active }: { t: (typeof tabs)[number]; active: boolean }) {
  return (
    <Link
      href={t.href}
      aria-current={active ? "page" : undefined}
      className="flex min-h-[48px] w-[62px] flex-col items-center justify-center gap-[3px] text-[10px] font-bold"
      style={{ color: active ? "var(--tab-on)" : "var(--tab-off)" }}
    >
      <t.Icon size={22} strokeWidth={2} aria-hidden />
      {t.label}
    </Link>
  );
}

export function TabBar({ active }: { active: TabKey }) {
  return (
    <nav
      aria-label="Главное меню"
      className="fixed bottom-4 left-1/2 z-20 flex h-[68px] w-[calc(100%-40px)] max-w-[358px] -translate-x-1/2 items-center justify-between px-2.5"
      style={{ background: "var(--tab-bg)", border: "var(--tab-border)", borderRadius: "var(--tab-radius)", boxShadow: "var(--tab-shadow)", boxSizing: "border-box", bottom: "max(1rem, env(safe-area-inset-bottom))" }}
    >
      <Tab t={tabs[0]} active={active === "today"} />
      <Tab t={tabs[1]} active={active === "insights"} />
      <Link
        href="/say/"
        aria-label="Скажи"
        aria-current={active === "say" ? "page" : undefined}
        className="flex h-[54px] w-[54px] items-center justify-center rounded-full"
        style={{ background: "var(--say-bg)", boxShadow: "var(--say-shadow)", border: "var(--say-border)", color: "var(--say-ink)", boxSizing: "border-box" }}
      >
        <Mic size={22} strokeWidth={2.2} aria-hidden />
      </Link>
      <Tab t={tabs[2]} active={active === "growth"} />
      <Tab t={tabs[3]} active={active === "me"} />
    </nav>
  );
}
