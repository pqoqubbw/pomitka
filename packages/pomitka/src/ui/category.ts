import type { Issue, Rule } from "../types";
import { isFine } from "./answered";
import { groupIdOf } from "./groups";
import type { GroupId } from "./groups";

type Chip = { icon: GroupId | "ignored"; text: string; tier: Issue["tier"] };

const TIER_RANK: Record<Issue["tier"], number> = {
  certain: 0,
  improve: 2,
  review: 1,
};

const tierRank = (issue: Issue): number =>
  isFine(issue) ? 3 : TIER_RANK[issue.tier];

const byTier = (a: Issue, b: Issue): number => tierRank(a) - tierRank(b);

const byRank = (a: Issue, b: Issue): number =>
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

  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
};

const chipOf = (issue: Issue, rule: Rule | undefined): Chip => {
  if (isFine(issue)) {
    return { icon: "ignored", text: "Ignored", tier: "review" };
  }

  const icon = groupIdOf(rule);
  const label = rule?.meta.label ?? issue.rule;

  if (issue.tier === "review") {
    return {
      icon,
      text: rule?.meta.ask ?? `${sentence(label)}?`,
      tier: issue.tier,
    };
  }

  const value = rule?.value?.(issue);

  return { icon, text: sentence(value ?? label), tier: issue.tier };
};

export { TIER_RANK, byRank, byTier, chipOf, sentence };
