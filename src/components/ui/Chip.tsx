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
