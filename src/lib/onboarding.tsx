"use client";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { emptyWheel, type SphereId, type Wheel } from "./spheres";

/** Onboarding draft lives in memory only — nothing is stored before consent (screen 08). */
export type Draft = {
  /** Warmup «Цвет и слово» before consent: kept in memory, saved as the first test result after consent. */
  warmup?: { kind: "reaction" | "stroop" | "sequence"; score: number; at: number };
  plantName: string;
  story: string;
  name?: string;
  items: { label: string; value: string }[];
  ai: boolean;
  questions: { field: string; question: string; options: string[] }[];
  answers: Record<string, string>;
  quickTopics?: string[];
  /** Own words on the quick path; becomes the story the AI reads. */
  quickNote?: string;
  /** Spheres the person wants to improve first (full path). */
  priorities?: SphereId[];
  status?: string;
  facts: string[];
  goals: string[];
  /** Values the story suggested (until the person confirms them on the wheel). */
  storyWheel: Partial<Wheel>;
  wheel: Wheel;
  touched: SphereId[];
  who5: (number | null)[];
  pss4: (number | null)[];
  readiness: number | null;
  plan: string[];
  quick?: { hard?: string; want?: string };
};

export const emptyDraft = (): Draft => ({ plantName: "", items: [], ai: false, questions: [], answers: {}, story: "", facts: [], goals: [], storyWheel: {}, wheel: emptyWheel(), touched: [], who5: [null, null, null, null, null], pss4: [null, null, null, null], readiness: null, plan: [] });

type Ctx = { draft: Draft; update: (p: Partial<Draft> | ((d: Draft) => Partial<Draft>)) => void; reset: () => void };
const OnbCtx = createContext<Ctx | null>(null);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const value = useMemo<Ctx>(
    () => ({
      draft,
      update: (p) => setDraft((d) => ({ ...d, ...(typeof p === "function" ? p(d) : p) })),
      reset: () => setDraft(emptyDraft()),
    }),
    [draft],
  );
  return <OnbCtx.Provider value={value}>{children}</OnbCtx.Provider>;
}

/** `?demo=1` fills the draft with example data (screenshots, team demo). */
export function useDemoDraft(fill: () => Partial<Draft>) {
  const { draft, update } = useOnboarding();
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("demo") && !draft.story) update(fill());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fill the demo draft once on mount
  }, []);
}

export function useOnboarding() {
  const c = useContext(OnbCtx);
  if (!c) throw new Error("OnboardingProvider missing");
  return c;
}
