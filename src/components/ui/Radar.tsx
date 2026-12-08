export type RadarAxis = { label: string; value: number };
type Props = { axes: RadarAxis[]; max?: number; size?: number; low?: number; compare?: number[]; mini?: boolean; title?: string };

const R = 104;
const CX = 160;
const CY = 150;

function pt(i: number, n: number, r: number) {
  const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)] as const;
}
const poly = (pts: (readonly [number, number])[]) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

export function Radar({ axes, max = 10, size = 340, low = 4, compare, mini, title }: Props) {
  const n = axes.length;
  const label = title ?? `Радар: ${axes.map((a) => `${a.label.toLowerCase()} ${a.value}`).join(", ")}`;
  if (mini) {
    const pts = axes.map((a, i) => pt(i, n, (R * Math.max(a.value, 1)) / max));
    return (
      <svg viewBox="40 40 240 220" width={size} height={size} aria-hidden="true">
        <polygon points={poly(axes.map((_, i) => pt(i, n, R)))} fill="none" stroke="var(--track)" strokeWidth={6} />
        <polygon className="radar-line" pathLength={1} points={poly(pts)} fill="color-mix(in srgb, var(--accent) 28%, transparent)" stroke="var(--accent)" strokeWidth={6} strokeLinejoin="round" />
      </svg>
    );
  }
  const rings = [1, 2, 3, 4, 5].map((k) => poly(axes.map((_, i) => pt(i, n, (R * k) / 5))));
  const val = axes.map((a, i) => pt(i, n, (R * Math.max(0, Math.min(max, a.value))) / max));
  return (
    <svg viewBox="-10 0 340 300" width={size} height={(size * 300) / 340} className="max-w-full" role="img" aria-label={label}>
      {rings.map((p, k) => (
        <polygon key={k} points={p} fill="none" stroke="var(--line)" strokeWidth={1} />
      ))}
      {axes.map((_, i) => {
        const [x, y] = pt(i, n, R);
        return <line key={i} x1={CX} y1={CY} x2={x.toFixed(1)} y2={y.toFixed(1)} stroke="var(--line)" strokeWidth={1} />;
      })}
      {compare && (
        <polygon
          points={poly(compare.map((v, i) => pt(i, n, (R * v) / max)))}
          fill="none"
          stroke="var(--muted-2)"
          strokeDasharray="4 4"
          strokeWidth={2}
        />
      )}
      <polygon className="radar-fill" points={poly(val)} fill="color-mix(in srgb, var(--accent) 28%, transparent)" />
      <polygon className="radar-line" pathLength={1} points={poly(val)} fill="none" stroke="var(--accent)" strokeWidth={2.5} strokeLinejoin="round" />
      {axes.map((a, i) => {
        const [x, y] = pt(i, n, R + 12);
        const anchor = Math.abs(x - CX) < 2 ? "middle" : x > CX ? "start" : "end";
        const isLow = a.value <= low;
        const [vx, vy] = val[i]!;
        return (
          <g key={a.label}>
            <text x={x.toFixed(1)} y={(y + (y > CY ? 12 : 0)).toFixed(1)} textAnchor={anchor} fontFamily="inherit" fontSize={11} fontWeight={700} fill={isLow ? "var(--low-ink)" : "var(--ink)"}>
              {anchor !== "middle" && a.label.length > 10 && a.label.includes(" ") ? (
                <>
                  <tspan x={x.toFixed(1)}>{a.label.split(" ")[0]}</tspan>
                  <tspan x={x.toFixed(1)} dy={13}>
                    {a.label.split(" ").slice(1).join(" ")} {a.value}
                  </tspan>
                </>
              ) : (
                `${a.label} ${a.value}`
              )}
            </text>
            {isLow && <circle cx={vx.toFixed(1)} cy={vy.toFixed(1)} r={5} fill="var(--blossom)" stroke="var(--card-bg)" strokeWidth={2} />}
          </g>
        );
      })}
    </svg>
  );
}
