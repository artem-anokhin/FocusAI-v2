"use client";

type Props = { value: number; onChange: (v: number) => void; label: string; min?: number; max?: number; low?: number };

/** Visual bar as in the mockups; an invisible native range covers the parent row (≥44px hit area, keyboard arrows). Parent must be `relative`. */
export function Range({ value, onChange, label, min = 1, max = 10, low = 4 }: Props) {
  return (
    <>
      <div className="track mt-2" aria-hidden>
        <span style={{ width: `${(value / max) * 100}%`, background: value <= low ? "var(--blossom)" : "color-mix(in srgb, var(--good) 55%, transparent)" }} />
      </div>
      <input
        type="range"
        className="absolute inset-0 m-0 h-full w-full cursor-pointer opacity-0"
        min={min}
        max={max}
        step={1}
        value={value}
        aria-label={label}
        aria-valuetext={`${value} из ${max}`}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </>
  );
}
