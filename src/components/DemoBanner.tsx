"use client";
import { useEffect, useState } from "react";
import { db, DEMO_KEY, isDemo } from "@/lib/db";
import { seedDemo } from "@/lib/demo";

export async function enableDemo() {
  localStorage.setItem(DEMO_KEY, "1");
  location.replace(new URL("/today/", location.origin).href); // full reload: the database is chosen at start
}
/** Erases the demo database completely; the real one was never opened. */
export async function disableDemo() {
  await db.delete();
  localStorage.removeItem(DEMO_KEY);
  location.replace(new URL("/me/settings/", location.origin).href);
}

export function DemoBanner() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!isDemo()) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once on the client
    setOn(true);
    void db.checkins.count().then((n) => (n ? undefined : seedDemo(14).then(() => location.reload())));
  }, []);
  if (!on) return null;
  return (
    <div className="fixed top-2 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full py-0.5 pr-0.5 pl-3 text-[12px] font-bold" style={{ background: "var(--accent)", color: "var(--on-dark-ink)", boxShadow: "0 4px 14px rgba(0,0,0,.15)" }} role="status">
      Демо-данные
      <button type="button" className="min-h-8 cursor-pointer rounded-full border-0 px-3 font-bold" style={{ background: "color-mix(in srgb, #fff 25%, transparent)", color: "var(--on-dark-ink)", fontFamily: "inherit", fontSize: 12 }} onClick={() => void disableDemo()}>
        Выйти и стереть
      </button>
    </div>
  );
}
