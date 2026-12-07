import { times } from "./native";

const MAX_DISTANCE = 3;

const distance = (a: string, b: string): number => {
  const row = times(b.length + 1, (index) => index);

  for (let i = 1; i <= a.length; i += 1) {
    let previous = row[0] ?? 0;

    row[0] = i;

    for (let j = 1; j <= b.length; j += 1) {
      const saved = row[j] ?? 0;
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;

      row[j] = Math.min(saved + 1, (row[j - 1] ?? 0) + 1, previous + cost);
      previous = saved;
    }
  }

  return row[b.length] ?? 0;
};

const closest = (name: string, candidates: Iterable<string>): string | null => {
  let best: string | null = null;
  let score = MAX_DISTANCE;

  for (const candidate of candidates) {
    const current = distance(name, candidate);

    if (current < score) {
      score = current;
      best = candidate;
    }
  }

  return best;
};

export { closest };
