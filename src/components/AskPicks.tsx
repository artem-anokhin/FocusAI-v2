"use client";
import { Segmented } from "@/components/ui";
import { BEDTIMES } from "@/lib/types";
import type { CheckinAsk } from "@/lib/dayDraft";

type Val = number | boolean;
type Opt = { v: Val; l: string }[];
const three = (a: string, b: string, c: string): Opt => [
  { v: -1, l: a },
  { v: 0, l: b },
  { v: 1, l: c },
];

/** Answers to AI follow-up questions: the same buttons as in the check-in, so the model never invents values. */
export const ASK_OPTS: Record<CheckinAsk["field"], Opt> = {
  sleepHours: [4, 5, 6, 7, 8, 9].map((v) => ({ v, l: v === 4 ? "≤4" : v === 9 ? "9+" : String(v) })),
  bedtime: BEDTIMES.map((l, v) => ({ v, l })),
  coffee: [0, 1, 2, 3, 4].map((v) => ({ v, l: v === 4 ? "4+" : String(v) })),
  meals: [1, 2, 3, 4].map((v) => ({ v, l: v === 4 ? "4+" : String(v) })),
  water: [2, 4, 6, 8].map((v) => ({ v, l: v === 8 ? "8+" : String(v) })),
  energy: three("Хуже", "Так же", "Лучше"),
  tension: three("Меньше", "Так же", "Больше"),
  moved: [
    { v: true, l: "Да" },
    { v: false, l: "Почти нет" },
  ],
};

export type Answers = Partial<Record<CheckinAsk["field"], Val>>;

export function AskPicks({ questions, answers, onChange }: { questions: CheckinAsk[]; answers: Answers; onChange: (a: Answers) => void }) {
  return (
    <>
      {questions.map((q) => {
        const opts = ASK_OPTS[q.field];
        const cur = answers[q.field];
        return (
          <div key={q.field} className="mt-3">
            <p className="font-bold" style={{ color: "var(--ink-head)" }}>
              {q.text}
            </p>
            <div className="mt-1.5">
              <Segmented
                label={q.text}
                columns={opts.length}
                compact
                value={cur === undefined ? null : String(cur)}
                onChange={(s) => {
                  const o = opts.find((x) => String(x.v) === s)!;
                  onChange({ ...answers, [q.field]: cur === o.v ? undefined : o.v });
                }}
                options={opts.map((o) => ({ value: String(o.v), label: o.l }))}
              />
            </div>
          </div>
        );
      })}
    </>
  );
}
