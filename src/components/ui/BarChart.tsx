type Props = {
  values: (number | undefined)[];
  labels: string[];
  max: number;
  good?: (v: number) => boolean;
  /** Index of today's bar: outlined and labelled. */
  today?: number;
  unit?: string;
  label: string;
  height?: number;
};

/** Bars with a y axis (0, half, max), x labels, today highlighted; bars grow in. */
export function BarChart({ values, labels, max, good, today, unit = "", label, height = 120 }: Props) {
  const n = values.length;
  const every = n > 16 ? 5 : n > 8 ? 2 : 1;
  const ticks = [max, max / 2, 0];
  const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1).replace(".", ","));
  return (
    <figure className="m-0" aria-label={`${label}: ${values.map((v, i) => `${labels[i]} ${v == null ? "нет отметки" : fmt(v) + unit}`).join(", ")}`} role="img">
      <div className="flex gap-1.5">
        <div className="flex flex-col justify-between text-right text-[10px] font-semibold text-muted" style={{ height }} aria-hidden>
          {ticks.map((t) => (
            <span key={t} className="leading-none">
              {fmt(t)}
            </span>
          ))}
        </div>
        <div className="relative flex flex-1 items-end" style={{ height, gap: n > 16 ? 2 : 4 }} aria-hidden>
          {[0, 50, 100].map((y) => (
            <span key={y} className="absolute right-0 left-0 border-t border-dashed" style={{ bottom: `${y}%`, borderColor: "var(--line)" }} />
          ))}
          {values.map((v, i) => {
            const isToday = i === today;
            return (
              <span
                key={i}
                className="bar relative flex-1 rounded-md"
                style={{
                  height: v == null ? "18%" : `${Math.max(6, Math.min(100, (v / max) * 100))}%`,
                  background: v == null ? "transparent" : good?.(v) ? "var(--good)" : "var(--accent)",
                  border: v == null ? `1.5px dashed var(${isToday ? "--accent" : "--line"})` : undefined,
                  outline: isToday && v != null ? "2px solid var(--ink-head)" : undefined,
                  outlineOffset: 2,
                  animationDelay: `${i * 18}ms`,
                }}
              />
            );
          })}
        </div>
      </div>
      <div className="mt-1.5 flex text-[10px] font-semibold text-muted" style={{ paddingLeft: 22, gap: n > 16 ? 2 : 4 }} aria-hidden>
        {labels.map((l, i) => (
          <span key={i} className="flex-1 text-center" style={i === today ? { color: "var(--ink-head)", fontWeight: 800 } : undefined}>
            {i === today ? "сег." : i % every === (n - 1) % every ? l : ""}
          </span>
        ))}
      </div>
    </figure>
  );
}
