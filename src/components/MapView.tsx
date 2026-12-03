import { Card, Radar } from "@/components/ui";
import { SPHERES, sphereLabel, weakSpheres, type Wheel } from "@/lib/spheres";
import { stressLabel } from "@/lib/scales";

type Props = { wheel: Wheel; who5?: number | null; pss4?: number | null; readiness?: number | null; compare?: Wheel };

export function MapView({ wheel, who5, pss4, readiness, compare }: Props) {
  const weak = weakSpheres(wheel);
  return (
    <>
      <Card style={{ padding: "8px 0 4px", display: "flex", justifyContent: "center" }}>
        <Radar axes={SPHERES.map((s) => ({ label: s.label, value: wheel[s.id] }))} compare={compare ? SPHERES.map((s) => compare[s.id]) : undefined} />
      </Card>
      {weak.length > 0 && (
        <div className="card" style={{ padding: "14px 16px", background: "var(--low-bg)" }}>
          <p className="eyebrow" style={{ color: "var(--low-title)" }}>
            Здесь проседает
          </p>
          <p className="mt-1 text-[14px] font-bold text-head">{weak.map((id) => `${sphereLabel(id)} ${wheel[id]}`).join(" · ")}</p>
        </div>
      )}
      <div className="grid grid-cols-3 gap-2">
        <Card style={{ padding: 12 }}>
          <p className="kicker text-[11px]">Самочувствие</p>
          <b className="text-[20px] tracking-[-0.03em] text-head">
            {who5 ?? "—"}
            <span className="text-[12px] text-muted-2">/100</span>
          </b>
        </Card>
        <Card style={{ padding: 12 }}>
          <p className="kicker text-[11px]">Стресс</p>
          <b className="text-[16px] leading-tight text-head">{pss4 != null ? stressLabel(pss4) : "—"}</b>
        </Card>
        <Card style={{ padding: 12 }}>
          <p className="kicker text-[11px]">Готовность</p>
          <b className="text-[20px] tracking-[-0.03em] text-head">
            {readiness ?? "—"}
            <span className="text-[12px] text-muted-2">/10</span>
          </b>
        </Card>
      </div>
    </>
  );
}
