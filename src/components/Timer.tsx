"use client";
import { useEffect, useRef, useState } from "react";

/** Countdown that survives tab switches (uses timestamps). */
export function useCountdown(totalSec: number, running: boolean) {
  const [left, setLeft] = useState(totalSec);
  const endAt = useRef<number | null>(null);
  useEffect(() => {
    if (!running) {
      endAt.current = null;
      return;
    }
    endAt.current = Date.now() + left * 1000;
    const id = setInterval(() => {
      const l = Math.max(0, Math.round(((endAt.current ?? 0) - Date.now()) / 1000));
      setLeft(l);
    }, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the interval restarts only when running changes
  }, [running]);
  return [left, setLeft] as const;
}

export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
