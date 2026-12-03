import { parseStoryLocal, type ParsedStory } from "./parseStory";
import { dayDraftLocal, type DayDraft } from "./dayDraft";

export async function parseStory(text: string): Promise<ParsedStory> {
  return parseStoryLocal(text);
}

export async function dayDraft(texts: string[]): Promise<DayDraft> {
  return dayDraftLocal(texts);
}

import type { Discovery } from "./discoveries";
import type { KnowledgeCard } from "./library";

export async function explainDiscovery(d: Discovery, card: KnowledgeCard): Promise<{ text: string; ai: boolean }> {
  return { text: `В твои дни так и было: ${d.text.toLowerCase()} (${d.days} дн.). Это связь, а не доказанная причина. ${card.summary}`, ai: false };
}
