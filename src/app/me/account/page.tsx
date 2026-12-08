"use client";
import { useCallback, useEffect, useState } from "react";
import { Card, Screen, TopBar } from "@/components/ui";
import { cloudEnabled, deleteAccount, getSession, listBackups, restoreBackup, saveBackup, signIn, signOut, type Session } from "@/lib/cloud";
import { isDemo } from "@/lib/db";

const when = (iso: string) => new Date(/Z|\+\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`).toLocaleString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

export default function Account() {
  const [session, setSession] = useState<Session | null>(null);
  const [demo, setDemo] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [last, setLast] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"restore" | "delete" | null>(null);

  const refresh = useCallback(async (s: Session) => {
    const [newest] = await listBackups(s);
    setLast(newest ? when(newest.created_at) : null);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read on the client only
    setDemo(isDemo());
    const s = getSession();
    setSession(s);
    if (s) refresh(s).catch((e: Error) => (setMsg(e.message), setSession(getSession())));
  }, [refresh]);

  const run = async (action: () => Promise<string>) => {
    setBusy(true);
    setMsg("");
    setConfirm(null);
    try {
      setMsg(await action());
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Не получилось");
    } finally {
      setSession(getSession());
      setBusy(false);
    }
  };

  const enter = (create: boolean) =>
    run(async () => {
      const s = await signIn(email, password, create);
      setPassword("");
      await refresh(s);
      return create ? "Аккаунт создан. Теперь сохрани копию." : "Ты вошёл.";
    });

  const ready = email.includes("@") && password.length >= 8 && !busy;

  return (
    <Screen gap={10}>
      <TopBar back="/me/settings/" title="Резервная копия" />
      {!cloudEnabled() ? (
        <Card>
          <p>Резервная копия пока не подключена. Перенести данные можно файлом в настройках.</p>
        </Card>
      ) : demo ? (
        <Card>
          <p>В демо-режиме копии выключены.</p>
        </Card>
      ) : !session ? (
        <>
          <Card>
            <p>Аккаунт нужен только для копии: чтобы не потерять отметки при смене телефона. Без него всё работает как раньше.</p>
            <p>Копия шифруется на этом телефоне твоим паролем — прочитать её не сможем даже мы. Поэтому забытый пароль восстановить нельзя.</p>
          </Card>
          <form
            className="card flex flex-col gap-2.5"
            style={{ padding: 16 }}
            onSubmit={(e) => {
              e.preventDefault();
              if (ready) void enter(false);
            }}
          >
            <label htmlFor="email" className="text-[13px] font-bold text-head">
              Email
            </label>
            <input id="email" className="field" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <label htmlFor="password" className="text-[13px] font-bold text-head">
              Пароль, от 8 символов
            </label>
            <input id="password" className="field" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="submit" className="btn" disabled={!ready}>
              Войти
            </button>
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-[13px] font-semibold">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
              Согласен хранить зашифрованную копию на сервере
            </label>
            <button type="button" className="btn ghost" disabled={!ready || !agree} onClick={() => void enter(true)}>
              Создать аккаунт
            </button>
          </form>
        </>
      ) : (
        <>
          <Card>
            <h2 style={{ margin: 0 }}>{session.email}</h2>
            <p>{last ? `Последняя копия: ${last}` : "Копий пока нет."}</p>
            <button
              type="button"
              className="btn mt-2.5"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  await saveBackup(session);
                  await refresh(session);
                  return "Копия сохранена.";
                })
              }
            >
              Сохранить копию сейчас
            </button>
            {confirm === "restore" ? (
              <div className="mt-2.5">
                <p>Отметки на этом телефоне заменятся копией. Продолжить?</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button type="button" className="btn small" onClick={() => void run(async () => (await restoreBackup(session), "Данные восстановлены."))}>
                    Да, восстановить
                  </button>
                  <button type="button" className="btn ghost small" onClick={() => setConfirm(null)}>
                    Нет
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" className="btn ghost mt-2" disabled={busy || !last} onClick={() => setConfirm("restore")}>
                Восстановить из копии
              </button>
            )}
          </Card>
          <Card>
            <button type="button" className="btn ghost small" disabled={busy} onClick={() => void run(async () => (signOut(), "Ты вышел. Данные на телефоне остались."))}>
              Выйти
            </button>
            {confirm === "delete" ? (
              <div className="mt-2.5">
                <p>Удалить аккаунт и все копии без возврата? Данные на телефоне останутся.</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button type="button" className="btn small" onClick={() => void run(async () => (await deleteAccount(session), "Аккаунт и копии удалены."))}>
                    Да, удалить
                  </button>
                  <button type="button" className="btn ghost small" onClick={() => setConfirm(null)}>
                    Нет
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" className="mt-2 min-h-11 cursor-pointer border-0 bg-transparent p-0 text-[14px] font-bold" style={{ color: "var(--low-ink)", fontFamily: "inherit" }} onClick={() => setConfirm("delete")}>
                Удалить аккаунт
              </button>
            )}
          </Card>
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
