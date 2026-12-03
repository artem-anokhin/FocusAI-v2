"use client";
import type { KeyboardEvent } from "react";

export type Option<T extends string> = { value: T; label: string; disabled?: boolean };
type Props<T extends string> = { options: Option<T>[]; value: T | null | undefined; onChange: (v: T) => void; label: string; columns?: number; className?: string; compact?: boolean };

export function Segmented<T extends string>({ options, value, onChange, label, columns, className = "", compact }: Props<T>) {
  const onKey = (e: KeyboardEvent, i: number) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = options[(i + d + options.length) % options.length];
    if (next && !next.disabled) onChange(next.value);
  };
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`gap-1.5 ${columns ? "grid" : "flex flex-wrap"} ${className}`}
      style={columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}
    >
      {options.map((o, i) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          tabIndex={value === o.value || (value == null && i === 0) ? 0 : -1}
          disabled={o.disabled}
          className="chip text-center"
          style={compact ? { padding: "6px 4px" } : undefined}
          onClick={() => onChange(o.value)}
          onKeyDown={(e) => onKey(e, i)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
