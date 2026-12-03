"use client";
import { useState } from "react";
import { Button, Card, Range, Screen, TopBar } from "@/components/ui";
import { MapView } from "@/components/MapView";
import { useAppData } from "@/lib/hooks";
import { setMeta } from "@/lib/db";
import { SPHERES, type Wheel } from "@/lib/spheres";

export default function MyMap() {
  const app = useAppData();
  const [edit, setEdit] = useState<Wheel | null>(null);
  const start = app.startMap;
  const now = app.profile?.wheel;
  const [nowMs] = useState(Date.now);
  const daysSince = start ? Math.floor((nowMs - start.at) / 864e5) : 0;
  const canUpdate = app.settings.showAll || daysSince >= 21;

  if (!start || !now)
    return (
      <Screen>
        <TopBar back="/me/" title="Моя карта" />
        <Card>
          <h2>Карты пока нет</h2>
          <p>Её можно собрать в начале: расскажи о себе и оцени 7 сфер.</p>
        </Card>
        <Button href="/onboarding/intro/">Собрать карту</Button>
      </Screen>
    );

  if (edit)
    return (
      <Screen gap={10}>
        <TopBar back="/me/map/" title="Карта сейчас" />
        <div className="card" style={{ padding: "6px 16px" }}>
          {SPHERES.map((s, i) => (
            <div key={s.id} className={`slider-row relative min-h-11 py-[7px] ${i < SPHERES.length - 1 ? "border-b border-line" : ""}`}>
              <div className="flex justify-between">
                <b className="text-[14px] text-head">{s.label}</b>
                <b>{edit[s.id]}</b>
              </div>
              <Range value={edit[s.id]} label={s.label} onChange={(v) => setEdit({ ...edit, [s.id]: v })} />
            </div>
          ))}
        </div>
        <div className="flex-1" />
        <Button
          onClick={async () => {
            await setMeta("profile", { ...app.profile!, wheel: edit });
            setEdit(null);
          }}
        >
          Сохранить
        </Button>
      </Screen>
    );

  const changed = SPHERES.some((s) => now[s.id] !== start.wheel[s.id]);
  return (
    <Screen gap={10}>
      <TopBar back="/me/" title="Моя карта" />
      <p className="eyebrow mt-1.5">{changed ? "Старт (пунктир) → сейчас" : "Стартовая карта"}</p>
      <MapView wheel={now} who5={start.who5} pss4={start.pss4} readiness={start.readiness} compare={changed ? start.wheel : undefined} />
      <p className="note">{canUpdate ? "Можно оценить сферы заново и сравнить со стартом." : `Сравним «старт → сейчас» через ${21 - daysSince} дн.`}</p>
      <div className="flex-1" />
      <Button onClick={() => setEdit(now)} disabled={!canUpdate}>
        Оценить заново
      </Button>
    </Screen>
  );
}
