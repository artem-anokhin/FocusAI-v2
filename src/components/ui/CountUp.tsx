"use client";
import { useEffect, useState } from "react";

/** Number that counts up from 0 when it appears (instant with reduced motion). */
export function CountUp({ to, decimals = 0, ms = 700 }: { to: number; decimals?: number; ms?: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setV(to); // eslint-disable-line react-hooks/set-state-in-effect -- no animation
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      setV(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return <>{v.toFixed(decimals).replace(".", ",")}</>;
}
