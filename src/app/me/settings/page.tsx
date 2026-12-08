"use client";
import { disableDemo, enableDemo } from "@/components/DemoBanner";
import { isDemo } from "@/lib/db";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import { Card, Screen, Segmented, Toggle, TopBar } from "@/components/ui";
import { useAppData } from "@/lib/hooks";
import { deleteAll, exportAll, giveConsent, importAll, saveSettings, setMeta } from "@/lib/db";
import { download, reminderIcs } from "@/lib/ics";
import { cloudEnabled } from "@/lib/cloud";
import { PushReminder } from "@/components/PushReminder";
import { forgetOnServer } from "@/lib/forget";
import { emptyWheel } from "@/lib/spheres";
import type { Profile } from "@/lib/types";

const STATUSES = ["учусь", "учусь + работаю"];

function Row({ children, last }: { children: React.ReactNode; last?: boolean }) {
  return <div className={`flex min-h-12 items-center justify-between gap-2 py-1.5 ${last ? "" : "border-b border-line"}`}>{children}</div>;
}

export default function Settings() {
  const app = useAppData();
  const router = useRouter();
  const file = useRef<HTMLInputElement>(null);
  const [demo, setDemo] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- read on the client only
  useEffect(() => setDemo(isDemo()), []);
  const [time, setTime] = useState("21:30");
  const [msg, setMsg] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const p: Profile = app.profile ?? { facts: [], goals: [], wheel: emptyWheel(), plan: [], createdAt: 0 };
  const saveProfile = (patch: Partial<Profile>) => app.consent && setMeta("profile", { ...p, ...patch });

  return (
    <Screen gap={10}>
      <TopBar back="/me/" title="Настройки" />
      <h2 className="eyebrow mt-1">Профиль</h2>
      <div className="card" style={{ padding: "2px 16px" }}>
        <Row>
          <label htmlFor="name" className="text-[14px] font-bold text-head">
            Имя
          </label>
          <input id="name" className="kicker min-h-11 w-40 border-0 bg-transparent text-right" defaultValue={p.name} key={`n${p.name}`} placeholder="—" onBlur={(e) => saveProfile({ name: e.target.value.trim() || undefined })} disabled={!app.consent} />
        </Row>
        <Row>
          <label htmlFor="plant" className="text-[14px] font-bold text-head">
            Имя ростка
          </label>
          <input id="plant" className="kicker min-h-11 w-40 border-0 bg-transparent text-right" defaultValue={p.plantName ?? "Фоку"} key={`p${p.plantName}`} onBlur={(e) => saveProfile({ plantName: e.target.value.trim() || "Фоку" })} disabled={!app.consent} />
        </Row>
        <Row last>
          <b className="text-[14px] text-head">Сейчас я</b>
          <Segmented label="Сейчас я" value={p.status} onChange={(v) => saveProfile({ status: v })} options={STATUSES.map((s) => ({ value: s, label: s, disabled: !app.consent }))} compact className="flex-nowrap [&>button]:px-2 [&>button]:text-[12px]" />
        </Row>
      </div>

      <h2 className="eyebrow mt-1">Напоминания</h2>
      <Card>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 style={{ margin: 0 }}>Минутка вечером</h2>
            <p>в календарь телефона</p>
          </div>
          <label className="sr-only" htmlFor="time">
            Время напоминания
          </label>
          <input id="time" type="time" className="chip min-h-11" value={time} onChange={(e) => setTime(e.target.value || "21:30")} />
        </div>
        <button type="button" className="btn ghost small mt-2.5" onClick={() => download("focusai-minutka.ics", reminderIcs(time, location.origin), "text/calendar")}>
          Добавить в календарь
        </button>
        <PushReminder time={time} />
      </Card>

      <h2 className="eyebrow mt-1">Функции</h2>
      <Card className="flex items-center justify-between gap-2" style={{ padding: "10px 16px" }}>
        <div>
          <h2 style={{ margin: 0 }}>Демо-режим</h2>
          <p>Примерные данные на 14 дней — для показа. Твои данные не трогаем; выход стирает демо целиком.</p>
        </div>
        <Toggle on={demo} onChange={(v) => void (v ? enableDemo() : disableDemo())} label="Демо-режим" />
      </Card>
      <Card className="flex items-center justify-between gap-2" style={{ padding: "10px 16px" }}>
        <div>
          <h2 style={{ margin: 0 }}>Показать всё сразу</h2>
          <p>Не ждать дней с отметкой</p>
        </div>
        <Toggle on={app.settings.showAll} onChange={(v) => app.consent && saveSettings({ showAll: v })} label="Показать всё сразу" />
      </Card>

      <h2 className="eyebrow mt-1">Данные</h2>
      <div className="card" style={{ padding: "2px 16px" }}>
        <Row>
          <b className="text-[14px] text-head">{app.consent ? "Согласие дано · данные только на телефоне" : "Хранить на этом телефоне"}</b>
          {!app.consent && (
            <Toggle
              on={false}
              label="Хранить на этом телефоне"
              onChange={async () => {
                await giveConsent({ version: 1, ai: false });
                await saveSettings({});
              }}
            />
          )}
        </Row>
        <Row>
          <button
            type="button"
            className="flex min-h-11 flex-1 cursor-pointer items-center justify-between border-0 bg-transparent p-0 text-[14px] font-bold text-head"
            style={{ fontFamily: "inherit" }}
            onClick={async () => download(`focusai-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(await exportAll(), null, 1), "application/json")}
          >
            Экспорт в файл <ChevronRight size={18} className="text-muted" aria-hidden />
          </button>
        </Row>
        <Row>
          <button type="button" className="flex min-h-11 flex-1 cursor-pointer items-center justify-between border-0 bg-transparent p-0 text-[14px] font-bold text-head" style={{ fontFamily: "inherit" }} onClick={() => file.current?.click()}>
            Перенести с другого телефона <ChevronRight size={18} className="text-muted" aria-hidden />
          </button>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            className="hidden"
            aria-label="Файл экспорта FocusAI"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                await importAll(JSON.parse(await f.text()));
                setMsg("Данные перенесены.");
              } catch (err) {
                setMsg(err instanceof Error ? err.message : "Не получилось прочитать файл");
              }
            }}
          />
        </Row>
        {cloudEnabled() && (
          <>
            <Row>
              <Link href="/me/account/" className="flex min-h-11 flex-1 items-center justify-between text-[14px] font-bold text-head">
                Резервная копия <ChevronRight size={18} className="text-muted" aria-hidden />
              </Link>
            </Row>
            <Row>
              <Link href="/me/pilot/" className="flex min-h-11 flex-1 items-center justify-between text-[14px] font-bold text-head">
                Участвовать в пилоте <ChevronRight size={18} className="text-muted" aria-hidden />
              </Link>
            </Row>
            <Row>
              <Link href="/me/partner/" className="flex min-h-11 flex-1 items-center justify-between text-[14px] font-bold text-head">
                Напарник <ChevronRight size={18} className="text-muted" aria-hidden />
              </Link>
            </Row>
          </>
        )}
        <Row>
          <Link href="/me/privacy/" className="flex min-h-11 flex-1 items-center justify-between text-[14px] font-bold text-head">
            Как работает AI и приватность <ChevronRight size={18} className="text-muted" aria-hidden />
          </Link>
        </Row>
        <Row>
          <Link href="/me/about/" className="flex min-h-11 flex-1 items-center justify-between text-[14px] font-bold text-head">
            О проекте <ChevronRight size={18} className="text-muted" aria-hidden />
          </Link>
        </Row>
        <Row last>
          {confirmDelete ? (
            <div className="flex flex-1 items-center justify-between gap-2">
              <span className="text-[13px] font-semibold">Удалить все данные без возврата?</span>
              <span className="flex gap-1">
                <button
                  type="button"
                  className="chip"
                  style={{ background: "var(--low-ink)", color: "#fff" }}
                  onClick={async () => {
                    await forgetOnServer();
                    await deleteAll();
                    router.push("/onboarding/welcome/");
                  }}
                >
                  Удалить
                </button>
                <button type="button" className="chip" onClick={() => setConfirmDelete(false)}>
                  Нет
                </button>
              </span>
            </div>
          ) : (
            <button type="button" className="min-h-11 cursor-pointer border-0 bg-transparent p-0 text-[14px] font-bold" style={{ color: "var(--low-ink)", fontFamily: "inherit" }} onClick={() => setConfirmDelete(true)}>
              Удалить всё
            </button>
          )}
        </Row>
      </div>
      {msg && (
        <p className="note" role="status">
          {msg}
        </p>
      )}
      <p className="note text-left">AI получает только текст рассказа и заметок, без имени. Не является медицинской консультацией.</p>
    </Screen>
  );
}
