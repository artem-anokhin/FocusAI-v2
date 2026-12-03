import Link from "next/link";

const items = [
  { key: "discoveries", label: "Открытия", href: "/insights/" },
  { key: "week", label: "Неделя", href: "/insights/week/" },
  { key: "stats", label: "Статистика", href: "/insights/stats/" },
  { key: "library", label: "Полка", href: "/insights/library/" },
] as const;

export type InsightsTab = (typeof items)[number]["key"];

export function InsightsTabs({ active }: { active: InsightsTab }) {
  return (
    <nav aria-label="Разделы инструкции" className="card grid grid-cols-4 text-center text-[12px] font-bold" style={{ padding: 4, borderRadius: 999 }}>
      {items.map((i) => (
        <Link
          key={i.key}
          href={i.href}
          aria-current={i.key === active ? "page" : undefined}
          className="flex min-h-[44px] items-center justify-center rounded-full"
          style={i.key === active ? { background: "var(--chip-on-bg)", color: "var(--chip-on-ink)" } : { color: "var(--muted-2)" }}
        >
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
