import Link from "next/link";
import { EmptyState } from "@/components/ui";
import { UNLOCK_DAY, FEATURE_LABEL, type Feature } from "@/lib/unlocks";
import { days as daysWord } from "@/lib/dates";

/** Shown instead of a feature that opens later. No pressure: just how many marked days are left. */
export function Locked({ feature, days }: { feature: Feature; days: number }) {
  const left = Math.max(0, UNLOCK_DAY[feature] - days);
  return (
    <EmptyState kind="lock" title={`${FEATURE_LABEL[feature]} — с ${UNLOCK_DAY[feature]}-го дня`}>
      <p>
        Здесь появится {FEATURE_LABEL[feature].toLowerCase()}: нужно ещё {daysWord(left)} с отметкой. Пропуски ничего не отнимают.
      </p>
      <Link href="/me/settings/" className="mt-1 inline-flex min-h-11 items-center font-semibold underline">
        Показать всё сразу
      </Link>
    </EmptyState>
  );
}
