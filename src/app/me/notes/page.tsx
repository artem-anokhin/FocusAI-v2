"use client";
import { useState } from "react";
import { Search, Trash2 } from "lucide-react";
import { Button, Card, EmptyState, Screen, TopBar } from "@/components/ui";
import { db, useLive, write } from "@/lib/db";

export default function Notes() {
  const all = useLive(() => db.notes.orderBy("at").reverse().toArray());
  const [q, setQ] = useState("");
  const norm = (t: string) => t.toLowerCase().replace(/ё/g, "е");
  const notes = all?.filter((n) => !q.trim() || norm(n.text).includes(norm(q.trim())));
  return (
    <Screen gap={10}>
      <TopBar back="/me/" title="Заметки" />
      <p className="kicker mt-1">Всё, что ты писал в «Скажи». Хранится только на телефоне.</p>
      {!!all?.length && (
        <label className="card flex items-center gap-2" style={{ borderRadius: 999, padding: "4px 16px" }}>
          <Search size={16} aria-hidden className="text-muted" />
          <span className="sr-only">Поиск по заметкам</span>
          <input className="min-h-11 flex-1 border-0 bg-transparent text-[14px] outline-none" style={{ fontFamily: "inherit", color: "var(--ink)" }} placeholder="Найти в заметках" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      )}
      {!!all?.length && notes?.length === 0 && <p className="note">Ничего не нашлось по «{q}».</p>}
      {all?.length === 0 && (
        <EmptyState kind="notes" title="Здесь будут твои мысли">
          <p>Напиши в «Скажи», что на уме, — заметка появится здесь. Хранится только на телефоне.</p>
        </EmptyState>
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
