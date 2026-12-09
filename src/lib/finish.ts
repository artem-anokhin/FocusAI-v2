import { db, giveConsent, saveSettings, setMeta } from "./db";
import type { Draft } from "./onboarding";
import { draftScores } from "./draftScores";
import { mainNeed } from "./needs";
import { needForTopic, QUICK_TOPICS, type PlanStep } from "./plans";
import type { Settings } from "./types";

/** Consent, then the onboarding draft is stored. Without consent nothing is written. */
export async function finishOnboarding(draft: Draft, plan: PlanStep[], store: boolean, theme?: Pick<Settings, "theme" | "mode">) {
  if (!store) return false;
  await giveConsent({ version: 1, ai: draft.ai });
  const s = draftScores(draft);
  const now = Date.now();
  // Story values count only when the person kept them on the wheel (they are in draft.wheel either way after review).
  await setMeta("profile", {
    name: draft.name,
    status: draft.status,
    story: draft.story.trim() || draft.quickNote?.trim() || undefined,
    facts: draft.items.map((i) => `${i.label}: ${i.value}`),
    goals: draft.goals,
    wheel: draft.wheel,
    who5: s.who5 ?? undefined,
    pss4: s.pss4 ?? undefined,
    readiness: s.readiness ?? undefined,
    need: draft.quickTopics?.length ? (needForTopic(draft.quickTopics[0]!) ?? mainNeed(draft.wheel, s)) : mainNeed(draft.wheel, s, draft.priorities),
    topics: draft.quickTopics?.map((id) => QUICK_TOPICS.find((t) => t.id === id)?.title).filter((t): t is string => !!t),
    plan: plan.map((p) => p.title),
    plantName: draft.plantName.trim() || "Фоку",
    createdAt: now,
  });
  await setMeta("startMap", { wheel: draft.wheel, who5: s.who5 ?? undefined, pss4: s.pss4 ?? undefined, readiness: s.readiness ?? undefined, at: now });
  await saveSettings(theme ?? {});
  if (draft.warmup) await db.tests.add(draft.warmup);
  return true;
}
