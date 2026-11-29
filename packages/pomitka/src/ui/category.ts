import { capitalize } from "../core/text";
import type { Issue } from "../types";
import { isFine } from "./answered";

const TIER_RANK: Record<Issue["tier"], number> = {
  certain: 0,
  improve: 2,
  review: 1,
};

const byTier = (a: Issue, b: Issue): number =>
  Number(isFine(a)) - Number(isFine(b)) ||
  TIER_RANK[a.tier] - TIER_RANK[b.tier];

const UPPER = new Map([
  ["aria", "ARIA"],
  ["id", "ID"],
]);

const wordsOf = (text: string): string =>
  text
    .split(" ")
    .map((word) => UPPER.get(word) ?? word)
    .join(" ");

const sentence = (text: string): string => {
  const words = wordsOf(text);
  const [first = ""] = words.split(" ");

  if (/^(?:aria-|data-)|[=<>"]/u.test(first)) {
    return words;
  }

  return capitalize(words);
};

export { TIER_RANK, byTier, sentence };
