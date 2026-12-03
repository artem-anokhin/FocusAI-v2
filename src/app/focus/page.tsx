"use client";
import { useState } from "react";
import { Button, Card, Chip, Screen, Segmented, Toggle, TopBar } from "@/components/ui";
import { AMBIENTS, type Ambient } from "@/lib/sound";

const MINUTES = ["5", "10", "15", "25", "50"] as const;

export default function Focus() {
  const [task, setTask] = useState("");
  const [min, setMin] = useState<(typeof MINUTES)[number]>("25");
  const [amb, setAmb] = useState<Ambient>("silence");
  const [aside, setAside] = useState(true);
  const q = new URLSearchParams({ min, amb, aside: aside ? "1" : "0", task });
  return (
    <Screen>
      <TopBar back="/today/" title="Тихий заход" />
      <h1 className="title mt-2.5">Одна задача. Тишина.</h1>
      <Card>
        <label htmlFor="task" className="kicker mb-2 block">
          Что делаешь?
        </label>
        <input id="task" className="field font-bold" style={{ border: 0, fontSize: 16, borderRadius: 14, background: "var(--input-bg)" }} placeholder="Конспект по статистике" value={task} onChange={(e) => setTask(e.target.value)} />
      </Card>
      <Card>
        <h3>Сколько минут</h3>
        <div className="mt-2.5">
          <Segmented label="Сколько минут" columns={5} value={min} onChange={setMin} options={MINUTES.map((m) => ({ value: m, label: m }))} />
        </div>
      </Card>
      <Card>
        <h3>Фон</h3>
        <div className="mt-2.5 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Фон">
          {AMBIENTS.map((a) => (
            <Chip key={a.id} on={amb === a.id} onClick={() => setAmb(a.id)}>
              {a.label}
            </Chip>
          ))}
        </div>
      </Card>
      <Card className="flex items-center justify-between gap-2">
        <div>
          <h3>Телефон в сторону</h3>
          <p>Экран станет тёмным, таймер — крупным</p>
        </div>
        <Toggle on={aside} onChange={setAside} label="Телефон в сторону" />
      </Card>
      <div className="flex-1" />
      <Button href={`/focus/run/?${q}`}>Начать · {min} минут</Button>
    </Screen>
  );
}
