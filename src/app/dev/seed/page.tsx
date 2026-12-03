"use client";
import { useEffect, useState } from "react";
import { seedDemo } from "@/lib/demo";
import { Screen } from "@/components/ui";

export default function SeedPage() {
  const [done, setDone] = useState(false);
  useEffect(() => {
    void seedDemo().then(() => setDone(true));
  }, []);
  return (
    <Screen>
      <h1 className="title">Демо-данные</h1>
      <p className="kicker" data-seeded={done ? "" : undefined}>
        {done ? "Готово. Данные условные." : "Заполняю…"}
      </p>
    </Screen>
  );
}
