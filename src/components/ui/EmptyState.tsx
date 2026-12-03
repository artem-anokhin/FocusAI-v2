import type { ReactNode } from "react";

/** Friendly empty state: a small picture from simple shapes and a short text on «ты». */
export function EmptyState({ title, children, kind = "sprout" }: { title: string; children?: ReactNode; kind?: "sprout" | "lock" | "notes" }) {
  return (
    <div className="card flex flex-col items-center gap-1 py-6 text-center">
      <svg width="120" height="92" viewBox="0 0 120 92" aria-hidden className="empty-pic">
        <ellipse cx="60" cy="82" rx="40" ry="7" fill="var(--track)" />
        <circle cx="60" cy="46" r="34" fill="var(--t1)" />
        <circle cx="60" cy="46" r="34" fill="none" stroke="var(--line)" strokeDasharray="4 6" strokeWidth="2" />
        {kind === "sprout" && (
          <g className="empty-sway">
            <path d="M60 70 V44" stroke="var(--good)" strokeWidth="4" strokeLinecap="round" />
            <path d="M60 50 C48 48 42 38 44 30 C54 30 60 38 60 50Z" fill="var(--good)" />
            <path d="M60 46 C70 42 78 34 76 26 C66 26 60 34 60 46Z" fill="color-mix(in srgb, var(--good) 70%, white)" />
          </g>
        )}
        {kind === "lock" && (
          <g>
            <rect x="44" y="42" width="32" height="26" rx="7" fill="var(--accent)" />
            <path d="M50 42 V36 a10 10 0 0 1 20 0 V42" fill="none" stroke="var(--accent)" strokeWidth="5" />
            <circle cx="60" cy="54" r="3.5" fill="var(--card-bg)" />
          </g>
        )}
        {kind === "notes" && (
          <g>
            <rect x="42" y="26" width="36" height="42" rx="7" fill="var(--card-bg)" stroke="var(--line)" strokeWidth="2" />
            <path d="M49 38 H71 M49 46 H71 M49 54 H63" stroke="var(--muted-2)" strokeWidth="3" strokeLinecap="round" />
            <circle cx="80" cy="26" r="7" fill="var(--t3)" />
          </g>
        )}
      </svg>
      <h2 className="mt-1">{title}</h2>
      {children && <div className="max-w-[280px] text-[13px] text-muted [&_p]:m-0">{children}</div>}
    </div>
  );
}

/** Placeholder blocks while data loads. */
export function Skeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="Загрузка">
      <div className="skel h-8 w-1/2" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skel" style={{ height: i === 0 ? 150 : 84 }} />
      ))}
    </div>
  );
}
