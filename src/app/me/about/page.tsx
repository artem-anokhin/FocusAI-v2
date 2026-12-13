import { Card, Orb, Screen, TopBar } from "@/components/ui";

const TEAM = [
  ["Артём", "разработка, AI, данные"],
  ["Лейла", "идеи и научная база"],
  ["Василина", "контент, источники, пилот"],
];
const SCIENCE = ["исполнительные функции (Diamond, 2013)", "теория потока (Csikszentmihalyi)", "самоэффективность (Bandura)", "модель Фогга B = MAP", "элементы КПТ", "регуляция эмоций (Gross)", "закон Хика: меньше выбора — меньше тревоги"];

export default function About() {
  return (
    <Screen>
      <TopBar back="/me/settings/" title="О проекте" />
      <Card dark style={{ padding: 20 }}>
        <Orb size={48} />
        <h1 className="m-0 mt-3 text-[26px] leading-tight font-extrabold">Инструкция к себе. Минута в день.</h1>
        <p style={{ color: "var(--dark-muted)" }}>Меняешь себя — меняешь мир вокруг.</p>
      </Card>
      <Card>
        <h2>Что это</h2>
        <p>Бесплатный спутник для студентов. Ты рассказываешь о днях своими словами, FocusAI находит личные закономерности, предлагает проверить их маленьким экспериментом и помогает в тяжёлые дни. Это не медицинский продукт и не лечение.</p>
      </Card>
      <Card>
        <h2>На чём основано</h2>
        <ul className="m-0 mt-1.5 flex list-none flex-col gap-1 p-0 text-[14px] text-ink">
          {SCIENCE.map((s) => (
            <li key={s}>· {s}</li>
          ))}
        </ul>
      </Card>
      <Card tint={2}>
        <h2>Команда</h2>
        {TEAM.map(([n, r]) => (
          <p key={n} className="mt-1">
            <b className="text-head">{n}</b> — {r}
          </p>
        ))}
        <p className="mt-2">Проект студенческой программы AI-Sana, Казахстан.</p>
      </Card>
      <footer className="note text-center">
        <a className="underline" href="https://github.com/artem-anokhin/FocusAI-v2" target="_blank" rel="noopener noreferrer">
          Исходный код на GitHub
        </a>
      </footer>
    </Screen>
  );
}
