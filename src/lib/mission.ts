/**
 * Tree mission: when the sprout blooms, partners plant a real tree.
 * The counter comes from NEXT_PUBLIC_TREES_URL (JSON {"planted": number}); empty → "партнёров ищем".
 */
export const TREES_URL = process.env.NEXT_PUBLIC_TREES_URL ?? "";

export async function plantedTrees(fetchImpl: typeof fetch = fetch): Promise<number | null> {
  if (!TREES_URL) return null;
  try {
    const r = await fetchImpl(TREES_URL);
    const j = (await r.json()) as { planted?: unknown };
    return typeof j.planted === "number" && j.planted >= 0 ? Math.floor(j.planted) : null;
  } catch {
    return null;
  }
}
