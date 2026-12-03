import type { CSSProperties, ReactNode } from "react";

type Props = { children: ReactNode; on?: boolean; onClick?: () => void; className?: string; style?: CSSProperties; label?: string; disabled?: boolean };

export function Chip({ children, on, onClick, className = "", style, label, disabled }: Props) {
  if (onClick)
    return (
      <button type="button" className={`chip ${className}`} aria-pressed={!!on} onClick={onClick} style={style} aria-label={label} disabled={disabled}>
        {children}
      </button>
    );
  return (
    <span className={`chip ${on ? "on" : ""} ${className}`} style={style}>
      {children}
    </span>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className="relative flex h-11 w-[52px] flex-none cursor-pointer items-center justify-center border-0 bg-transparent p-0"
    >
      <span className="relative block h-7 w-[46px] rounded-[14px] transition-colors" style={{ background: on ? "var(--accent)" : "var(--track)" }}>
        <span className="absolute top-[3px] block h-[22px] w-[22px] rounded-full bg-white transition-all" style={{ left: on ? 21 : 3 }} />
      </span>
    </button>
  );
}

export function AiBadge() {
  return <span className="chip t1" style={{ fontSize: 11, padding: "6px 10px" }}>Ответ AI</span>;
}
