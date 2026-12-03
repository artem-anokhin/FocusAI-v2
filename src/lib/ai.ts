import { parseStoryLocal, type ParsedStory } from "./parseStory";

export async function parseStory(text: string): Promise<ParsedStory> {
  return parseStoryLocal(text);
}
