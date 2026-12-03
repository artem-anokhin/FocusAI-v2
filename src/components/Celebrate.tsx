"use client";
import { useEffect } from "react";
import { Leaf } from "lucide-react";
import { Orb } from "@/components/ui";
import { stageFor } from "@/lib/unlocks";
import { haptic } from "@/lib/haptics";

/** «+1 лист»: the sprout jumps, a leaf flies into the growth ring. At most 1.2 s. */
export function Celebrate({ days, onDone }: { days: number; onDone: () => void }) {
  useEffect(() => {
    haptic([15, 40, 15]);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(onDone, reduce ? 700 : 1200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once; onDone may change after the save
  }, []);
  const C = 2 * Math.PI * 26;
  const frac = (d: number) => Math.min(1, d / 30);
  return (
    <div className="celebrate fixed inset-0 z-50 flex flex-col items-center justify-center gap-3" role="status" aria-live="polite">
      <svg width="72" height="72" viewBox="0 0 64 64" className="cel-ring" aria-hidden>
        <circle cx="32" cy="32" r="26" fill="none" stroke="var(--track)" strokeWidth="6" />
        <circle cx="32" cy="32" r="26" fill="none" stroke="var(--good)" strokeWidth="6" strokeLinecap="round" strokeDasharray={C} transform="rotate(-90 32 32)" style={{ ["--from" as string]: C * (1 - frac(days - 1)), ["--to" as string]: C * (1 - frac(days)) }} className="cel-fill" />
        <text x="32" y="37" textAnchor="middle" fontWeight="800" fontSize="16" fill="var(--ink-head)">
          {days}
        </text>
      </svg>
      <div className="relative mt-10">
        <Orb size={110} className="cel-jump" />
        <Leaf size={30} className="cel-leaf absolute left-1/2 top-0 -ml-[15px]" style={{ color: "var(--good)" }} aria-hidden />
      </div>
      <p className="cel-text title mt-3 text-center">+1 лист</p>
      <p className="note m-0">
        {stageFor(days).label} · {days} {days === 1 ? "день" : "дн."} с отметкой
      </p>
    </div>
  );
}
