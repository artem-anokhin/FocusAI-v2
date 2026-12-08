"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Card, Screen, TopBar } from "@/components/ui";
import { createGroup, getBuddy, groupWeek, joinGroup, leaveGroup, shareToday, type Friend } from "@/lib/buddy";
import { cloudEnabled } from "@/lib/cloud";
import { isDemo, useLive } from "@/lib/db";
import { lastDays, WEEKDAYS } from "@/lib/dates";
import { useAppData } from "@/lib/hooks";

export default function Partner() {
  const app = useAppData();
  const data = useLive(async () => ({ buddy: await getBuddy() }));
  const buddy = data?.buddy;
  const [friends, setFriends] = useState<Friend[]>([]);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const token = buddy?.token;

  const run = useCallback(async (action: () => Promise<void>) => {
    setBusy(true);
    setMsg("");
    try {
      await action();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Не получилось");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the invite code arrives in the address
    setCode(new URLSearchParams(location.search).get("code") ?? "");
  }, []);
  useEffect(() => {
    if (!token) return;
    void (async () => {
      try {
        await shareToday();
        const b = await getBuddy();
        if (b) setFriends(await groupWeek(b));
      } catch (e) {
        setMsg(e instanceof Error ? e.message : "Нет связи с сервером");
      }
    })();
  }, [token]);

  const invite = async () => {
    const url = `${location.origin}/me/partner/?code=${buddy!.code}`;
    if (navigator.share) await navigator.share({ title: "FocusAI: будем отмечаться вместе", url }).catch(() => {});
    else {
      await navigator.clipboard.writeText(url);
      setMsg("Ссылка скопирована.");
    }
  };

  return (
    <Screen gap={10} loading={!app.ready || !data}>
      <TopBar back="/me/" title="Напарник" />
      {!cloudEnabled() || isDemo() ? (
        <Card>
          <p>Напарник здесь недоступен.</p>
        </Card>
      ) : !app.consent ? (
        <Card>
          <p>
            Сначала включи хранение на телефоне в{" "}
            <Link href="/me/settings/" className="underline">
              настройках
            </Link>
            .
          </p>
        </Card>
      ) : !buddy ? (
        <Card>
          <h2>Отмечаться вместе легче</h2>
          <p>До пяти человек по ссылке. Видно только, в какие дни каждый отметился. Без имён, заметок и переписки.</p>
          {code ? (
            <button type="button" className="btn mt-3" disabled={busy} onClick={() => void run(() => joinGroup(code))}>
              Присоединиться по приглашению
            </button>
          ) : (
            <button type="button" className="btn mt-3" disabled={busy} onClick={() => void run(createGroup)}>
              Создать группу
            </button>
          )}
        </Card>
      ) : (
        <>
          <Card>
            <div className="grid grid-cols-[1fr_repeat(7,28px)] items-center gap-y-2 text-center">
              <span />
              {lastDays(7).map((d) => (
                <span key={d.getTime()} className="kicker text-[10px]">
                  {WEEKDAYS[d.getDay()]}
                </span>
              ))}
              {friends.map((f) => (
                <div key={f.mascot} className="contents" role="group" aria-label={`${f.mascot}${f.me ? " (ты)" : ""}: отмечено ${f.days.filter(Boolean).length} из 7`}>
                  <b className="text-left text-[13px] text-head">
                    {f.mascot}
                    {f.me ? " · ты" : ""}
                  </b>
                  {f.days.map((on, i) => (
                    <span key={i} className="mx-auto h-4 w-4 rounded-full" style={{ background: on ? "var(--good)" : "transparent", border: on ? "none" : "1.5px dashed color-mix(in srgb, var(--muted-2) 55%, transparent)" }} aria-hidden />
                  ))}
                </div>
              ))}
            </div>
            <p className="mt-3">Пропуски не считаются и никого не подводят.</p>
          </Card>
          <button type="button" className="btn" onClick={() => void invite()}>
            Пригласить по ссылке
          </button>
          <button type="button" className="btn ghost small" disabled={busy} onClick={() => void run(() => leaveGroup(buddy))}>
            Выйти из группы
          </button>
        </>
      )}
      {msg && (
        <p className="note" role="status">
          {msg}
        </p>
      )}
    </Screen>
  );
}
