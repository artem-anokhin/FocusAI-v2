import { parseStoryLocal, type ParsedStory } from "./parseStory";
import { dayDraftLocal, type DayDraft } from "./dayDraft";

export async function parseStory(text: string): Promise<ParsedStory> {
  return parseStoryLocal(text);
}

export async function dayDraft(texts: string[]): Promise<DayDraft> {
  return dayDraftLocal(texts);
}
