/**
 * Local relevance ranking.
 * The SR API has no working free-text search, so we fetch lists and rank them here.
 */

const normalize = (text: string) => text.toLowerCase().normalize('NFC').trim();

/** Score how well `name`/`description` match `query`. 0 means no match. */
export function scoreMatch(query: string, name: string, description = ''): number {
  const q = normalize(query);
  if (!q) return 0;
  const n = normalize(name);
  const d = normalize(description);
  const words = q.split(/\s+/);

  let score = 0;
  if (n === q) score += 100;
  else if (n.startsWith(q)) score += 50;
  else if (n.includes(q)) score += 30;
  else if (d.includes(q)) score += 8;

  for (const word of words) {
    if (n.includes(word)) score += 10;
    else if (d.includes(word)) score += 4;
    else if (words.length > 1) return 0; // every word must match somewhere
  }
  return score;
}

/** Return the items that match `query`, best match first. */
export function rankByRelevance<T>(
  items: T[],
  query: string,
  getName: (item: T) => string | undefined,
  getDescription: (item: T) => string | undefined = () => ''
): T[] {
  return items
    .map((item, index) => ({ item, index, score: scoreMatch(query, getName(item) ?? '', getDescription(item) ?? '') }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((entry) => entry.item);
}
