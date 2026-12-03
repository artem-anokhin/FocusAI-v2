import Link from "next/link";
import type { PlanStep } from "@/lib/plans";
import type { Tint } from "@/components/ui";

export function PlanSteps({ steps, tinted }: { steps: PlanStep[]; tinted?: boolean }) {
  const tints: (Tint | undefined)[] = tinted ? [undefined, 2, 3] : [];
  return (
    <ol className="m-0 flex list-none flex-col gap-2 p-0">
      {steps.map((s, i) => (
        <li key={s.title} className={`card flex gap-3 ${tints[i] ? `t${tints[i]}` : ""}`}>
          <b className="text-[20px] text-head" aria-hidden>
            {i + 1}
          </b>
          <div>
            <h3>{s.title}</h3>
            <p>
              {s.text}{" "}
              <Link href={`/insights/library/?card=${s.cardId}`} className="underline">
                источник
              </Link>
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
