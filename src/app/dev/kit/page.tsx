"use client";
import { useState } from "react";
import { Button, Card, Chip, List, ListRow, Orb, Radar, Segmented, TabBar } from "@/components/ui";
import { THEMES } from "@/lib/theme";

const axes = [
  { label: "Сон", value: 4 },
  { label: "Питание", value: 6 },
  { label: "Кофеин и вода", value: 5 },
  { label: "Состояние", value: 5 },
  { label: "Активность", value: 3 },
  { label: "Учёба", value: 7 },
  { label: "Отдых", value: 3 },
];

function Kit({ theme, mode }: { theme: string; mode: "light" | "dark" }) {
  const [seg, setSeg] = useState<"a" | "b" | "c">("a");
  const [chip, setChip] = useState(true);
  const name = THEMES.find((t) => t.id === theme)?.name;
  return (
    <section data-theme={theme} data-mode={mode} className="screen no-tabs" style={{ minHeight: 0 }} aria-label={`${name} · ${mode}`}>
      <p className="kicker">
        {name} · {mode === "dark" ? "тёмная" : "светлая"}
      </p>
      <h2 className="title">Привет!</h2>
      <p className="eyebrow">Надзаголовок</p>
      <Card>
        <h3>Карточка</h3>
        <p>Вторичный текст на карточке.</p>
      </Card>
      <Card dark>
        <p className="eyebrow">Минутка · 1 мин</p>
        <h3>Как прошёл день?</h3>
      </Card>
      <div className="grid grid-cols-5 gap-2">
        {([1, 2, 3, 4, 5] as const).map((t) => (
          <Card key={t} tint={t} style={{ padding: 10 }}>
            <p>t{t}</p>
          </Card>
        ))}
      </div>
      <Button>Главная кнопка</Button>
      <Button ghost small>
        Вторая кнопка
      </Button>
      <div className="flex flex-wrap gap-1.5">
        <Chip on={chip} onClick={() => setChip(!chip)}>
          Выбрано
        </Chip>
        <Chip onClick={() => {}}>Чип</Chip>
        <Chip>Метка</Chip>
      </div>
      <Segmented
        label="Переключатель"
        columns={3}
        value={seg}
        onChange={setSeg}
        options={[
          { value: "a", label: "Хуже" },
          { value: "b", label: "Так же" },
          { value: "c", label: "Лучше" },
        ]}
      />
      <List>
        <ListRow title="Настройки и данные" href="#" />
        <ListRow title="Помощь · 111 · 150" subtitle="всегда доступно" href="#" last />
      </List>
      <div className="flex items-center gap-3">
        <Orb size={56} />
        <Orb size={34} />
        <div className="track flex-1">
          <span style={{ width: "57%" }} />
        </div>
      </div>
      <Card style={{ display: "flex", justifyContent: "center", padding: "8px 0 4px" }}>
        <Radar axes={axes} />
      </Card>
    </section>
  );
}

export default function KitPage() {
  return (
    <div className="grid gap-0" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(390px, 1fr))" }}>
      <h1 className="sr-only">Компоненты</h1>
      {THEMES.flatMap((t) => (["light", "dark"] as const).map((m) => <Kit key={t.id + m} theme={t.id} mode={m} />))}
      <TabBar active="today" />
    </div>
  );
}
