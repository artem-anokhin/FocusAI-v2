"use client";
import { useEffect, useState } from "react";
import { Plus, Users, X } from "lucide-react";
import { shareLink, shareMsg } from "@/lib/share";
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
  const [together, setTogether] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    // A friend's «Учиться вместе» link pre-fills the setup.
    const q = new URLSearchParams(location.search);
    if (!q.has("together")) return;
    const m = q.get("min");
    /* eslint-disable react-hooks/set-state-in-effect -- read URL once */
    setTogether(true);
    if (m && (FOCUS_MINUTES as readonly string[]).includes(m)) setMin(m as (typeof FOCUS_MINUTES)[number]);
    if (q.get("task")) setTask(q.get("task")!);
    if (AMBIENTS.some((a) => a.id === q.get("amb"))) setAmb(q.get("amb") as Ambient);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);
  const invite = () => void shareLink(`${location.origin}/focus/?${new URLSearchParams({ together: "1", min, amb, task })}`, "Учиться вместе в FocusAI").then((r) => setMsg(shareMsg[r]));
  const params = (extra: Record<string, string> = {}) => new URLSearchParams({ min, amb, aside: aside ? "1" : "0", task, steps: steps.filter(Boolean).join("\n"), ...extra });

  return (
    <Screen>
      <TopBar back="/today/" title="Тихий заход" />
      <h1 className="title mt-2.5">Одна задача. Тишина.</h1>
      {together && (
        <Card tint={2}>
          <h2>Друг зовёт учиться вместе</h2>
          <p>Начните в одно время — каждый у себя. Без аккаунтов и слежки.</p>
        </Card>
      )}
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
        <h2>Сколько минут</h2>
        <div className="mt-2.5">
          <Segmented label="Сколько минут" columns={5} value={min} onChange={setMin} options={FOCUS_MINUTES.map((m) => ({ value: m, label: m }))} />
        </div>
      </Card>
      <Card>
        <h2>Фон</h2>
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
          <h2>Телефон в сторону</h2>
          <p>Экран станет тёмным, таймер — крупным</p>
        </div>
        <Toggle on={aside} onChange={setAside} label="Телефон в сторону" />
      </Card>
      <button type="button" className="note inline-flex min-h-11 cursor-pointer items-center gap-1.5 self-center border-0 bg-transparent font-semibold underline" style={{ fontFamily: "inherit" }} onClick={invite}>
        <Users size={16} aria-hidden /> Учиться вместе · ссылка
      </button>
      {msg && (
        <p className="note m-0" role="status">
          {msg}
        </p>
      )}
      <div className="flex-1" />
      <Button href={`/focus/run/?${params()}`}>Начать · {min} минут</Button>
      <Button href={`/focus/run/?${params({ sec: "30" })}`} ghost small>
        Старт за 30 секунд
      </Button>
    </Screen>
  );
}
