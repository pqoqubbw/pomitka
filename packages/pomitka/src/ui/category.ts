import type { Issue } from "../types";
import { isFine } from "./answered";

const TIER_RANK: Record<Issue["tier"], number> = {
  certain: 0,
  improve: 2,
  review: 1,
};

const tierRank = (issue: Issue): number =>
  isFine(issue) ? 3 : TIER_RANK[issue.tier];

const byTier = (a: Issue, b: Issue): number => tierRank(a) - tierRank(b);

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

  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
};

const heading = (text: string): string =>
  `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

export { TIER_RANK, byTier, heading, sentence };
