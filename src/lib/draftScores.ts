import type { Draft } from "./onboarding";
import { pss4Score, who5Score } from "./scales";

export function draftScores(d: Draft) {
  const who5 = d.who5.every((v) => v != null) ? who5Score(d.who5 as number[]) : null;
  const pss4 = d.pss4.every((v) => v != null) ? pss4Score(d.pss4 as number[]) : null;
  return { who5, pss4, readiness: d.readiness };
}
