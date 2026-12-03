import Link from "next/link";
import { Lock } from "lucide-react";
import { UNLOCK_DAY, FEATURE_LABEL, type Feature } from "@/lib/unlocks";
import { days as daysWord } from "@/lib/dates";

/** Shown instead of a feature that opens later. No pressure: just how many marked days are left. */
export function Locked({ feature, days }: { feature: Feature; days: number }) {
  const left = Math.max(0, UNLOCK_DAY[feature] - days);
  return (
    <div className="card flex items-center gap-3" style={{ border: "2px dashed var(--accent)", background: "color-mix(in srgb, var(--card-bg) 50%, transparent)" }}>
      <Lock size={20} aria-hidden className="flex-none text-accent" />
      <div>
        <h3>
          {FEATURE_LABEL[feature]} — с {UNLOCK_DAY[feature]}-го дня
        </h3>
        <p>
          Ещё {daysWord(left)} с отметкой. Пропуски ничего не отнимают.{" "}
          <Link href="/me/settings/" className="underline">
            Показать всё сразу
          </Link>
        </p>
      </div>
    </div>
  );
}
