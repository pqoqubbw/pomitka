type Entry = { h: string; p: string; t: string; x?: string };

const LIMIT = 30;

let index: Promise<Entry[]> | null = null;

const isEntry = (value: unknown): value is Entry =>
  typeof value === "object" &&
  value !== null &&
  "h" in value &&
  "p" in value &&
  "t" in value &&
  typeof value.h === "string" &&
  typeof value.p === "string" &&
  typeof value.t === "string";

const entriesOf = (data: unknown): Entry[] =>
  Array.isArray(data) ? data.filter(isEntry) : [];

const loadIndex = async (): Promise<Entry[]> => {
  index ??= fetch("/search.json")
    .then(async (response) => entriesOf(await response.json()))
    .catch(() => {
      index = null;

      return [];
    });

  return await index;
};

const scoreOf = (entry: Entry, words: readonly string[]): number => {
  const title = entry.t.toLowerCase();
  const all = `${title} ${entry.p.toLowerCase()} ${(entry.x ?? "").toLowerCase()}`;

  if (!words.every((word) => all.includes(word))) {
    return 0;
  }

  const phrase = words.join(" ");
  let score = 1;

  if (title.startsWith(phrase)) {
    score += 8;
  } else if (title.includes(phrase)) {
    score += 4;
  }

  if (words.every((word) => title.includes(word))) {
    score += 2;
  }

  if (!entry.h.includes("#")) {
    score += 1;
  }

  return score;
};

const matches = (entries: readonly Entry[], query: string): Entry[] => {
  const words = query.toLowerCase().split(/\s+/u).filter(Boolean);

  if (words.length === 0) {
    return [];
  }

  return entries
    .map((entry) => ({ entry, score: scoreOf(entry, words) }))
    .filter((hit) => hit.score > 0)
    .toSorted((a, b) => b.score - a.score)
    .slice(0, LIMIT)
    .map((hit) => hit.entry);
};

export type { Entry };
export { loadIndex, matches };
