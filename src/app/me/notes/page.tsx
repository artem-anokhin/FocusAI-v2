"use client";
import { Trash2 } from "lucide-react";
import { Button, Card, Screen, TopBar } from "@/components/ui";
import { db, useLive, write } from "@/lib/db";

export default function Notes() {
  const notes = useLive(() => db.notes.orderBy("at").reverse().toArray());
  return (
    <Screen gap={10}>
      <TopBar back="/me/" title="Заметки" />
      <p className="kicker mt-1">Всё, что ты писал в «Скажи». Хранится только на телефоне.</p>
      {notes?.length === 0 && (
        <Card>
          <h3>Пока пусто</h3>
          <p>Напиши в «Скажи», что на уме — заметка появится здесь.</p>
        </Card>
      )}
      {notes?.map((n) => (
        <Card key={n.id} className="flex items-start gap-2">
          <div className="flex-1">
            <p className="kicker text-[11px]">{new Date(n.at).toLocaleString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}</p>
            <p className="mt-1" style={{ fontSize: 14, color: "var(--ink)" }}>
              {n.text}
            </p>
          </div>
          <button type="button" className="kicker flex h-11 w-11 flex-none cursor-pointer items-center justify-center border-0 bg-transparent" aria-label="Удалить заметку" onClick={() => write(() => db.notes.delete(n.id!))}>
            <Trash2 size={16} aria-hidden />
          </button>
        </Card>
      ))}
      <div className="flex-1" />
      <Button href="/say/">Написать в «Скажи»</Button>
    </Screen>
  );
}
