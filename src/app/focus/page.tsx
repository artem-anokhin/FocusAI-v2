"use client";
import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button, Card, Chip, Screen, Segmented, Toggle, TopBar } from "@/components/ui";
import { AMBIENTS, type Ambient } from "@/lib/sound";
import { FOCUS_MINUTES } from "@/lib/focus";

const field = { border: 0, fontSize: 16, borderRadius: 14, background: "var(--input-bg)" } as const;

export default function Focus() {
  const [task, setTask] = useState("");
  const [steps, setSteps] = useState<string[]>([]);
  const [min, setMin] = useState<(typeof FOCUS_MINUTES)[number]>("25");
  const [amb, setAmb] = useState<Ambient>("silence");
  const [aside, setAside] = useState(true);
  const params = (extra: Record<string, string> = {}) => new URLSearchParams({ min, amb, aside: aside ? "1" : "0", task, steps: steps.filter(Boolean).join("\n"), ...extra });

  return (
    <Screen>
      <TopBar back="/today/" title="Тихий заход" />
      <h1 className="title mt-2.5">Одна задача. Тишина.</h1>
      <Card>
        <label htmlFor="task" className="kicker mb-2 block">
          Что делаешь?
        </label>
        <input id="task" className="field font-bold" style={field} placeholder="Например, конспект" value={task} onChange={(e) => setTask(e.target.value)} />
        {steps.map((s, i) => (
          <div key={i} className="mt-2 flex items-center gap-2">
            <span className="kicker w-5 text-center">{i + 1}</span>
            <input aria-label={`Микрошаг ${i + 1}`} className="field flex-1" style={{ ...field, fontSize: 15 }} placeholder={i === 0 ? "Открыть файл и прочитать заголовки" : "Следующий маленький шаг"} value={s} onChange={(e) => setSteps(steps.map((x, j) => (j === i ? e.target.value : x)))} />
            <button type="button" className="ib" aria-label={`Убрать шаг ${i + 1}`} onClick={() => setSteps(steps.filter((_, j) => j !== i))}>
              <X size={16} aria-hidden />
            </button>
          </div>
        ))}
        {steps.length < 4 && (
          <button type="button" className="btn ghost small mt-2.5" onClick={() => setSteps([...steps, ""])}>
            <Plus size={16} aria-hidden /> {steps.length ? "Ещё шаг" : "Разбить на 2–4 микрошага"}
          </button>
        )}
      </Card>
      <Card>
        <h3>Сколько минут</h3>
        <div className="mt-2.5">
          <Segmented label="Сколько минут" columns={5} value={min} onChange={setMin} options={FOCUS_MINUTES.map((m) => ({ value: m, label: m }))} />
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
      <Button href={`/focus/run/?${params()}`}>Начать · {min} минут</Button>
      <Button href={`/focus/run/?${params({ sec: "30" })}`} ghost>
        Старт за 30 секунд
      </Button>
    </Screen>
  );
}
