"use client";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { emptyWheel, type SphereId, type Wheel } from "./spheres";

/** Onboarding draft lives in memory only — nothing is stored before consent (screen 08). */
export type Draft = {
  story: string;
  status?: string;
  facts: string[];
  goals: string[];
  /** Values the story suggested (until the person confirms them on the wheel). */
  storyWheel: Partial<Wheel>;
  wheel: Wheel;
  touched: SphereId[];
  question?: string;
  who5: (number | null)[];
  pss4: (number | null)[];
  readiness: number | null;
  plan: string[];
  quick?: { hard?: string; want?: string };
};

export const emptyDraft = (): Draft => ({ story: "", facts: [], goals: [], storyWheel: {}, wheel: emptyWheel(), touched: [], who5: [null, null, null, null, null], pss4: [null, null, null, null], readiness: null, plan: [] });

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

export function useOnboarding() {
  const c = useContext(OnbCtx);
  if (!c) throw new Error("OnboardingProvider missing");
  return c;
}
