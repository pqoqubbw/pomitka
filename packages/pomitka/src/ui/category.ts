import { IMPROVE_FAMILY_LIST, improveCategoryOf } from "../core/improve";
import type { ImproveCategory, ImproveFamily } from "../core/improve";
import type { Issue, Rule } from "../types";
import { isFine } from "./answered";

type Category =
  | "aria"
  | "contrast"
  | "focus"
  | "names"
  | "page"
  | "structure"
  | "targets";

type Kind = Category | ImproveCategory;

type RuleGroup = Category | ImproveFamily;

type Chip = { icon: Kind | "ignored"; text: string; tier: Issue["tier"] };

const CATEGORIES: readonly Category[] = [
  "contrast",
  "names",
  "targets",
  "focus",
  "aria",
  "structure",
  "page",
];

const GROUPS: readonly RuleGroup[] = [...CATEGORIES, ...IMPROVE_FAMILY_LIST];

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

const FOCUS_FORMS = new Set(["input-navigates", "paste-blocked"]);
const UPPER = new Map([
  ["aria", "ARIA"],
  ["id", "ID"],
]);

const categoryOf = (rule: Rule | undefined): Category => {
  const family = rule?.meta.family ?? "page";

  if (family === "forms") {
    return FOCUS_FORMS.has(rule?.meta.id ?? "") ? "focus" : "names";
  }

  if (
    family === "contrast" ||
    family === "names" ||
    family === "targets" ||
    family === "focus" ||
    family === "aria" ||
    family === "structure"
  ) {
    return family;
  }

  return "page";
};

const kindOf = (rule: Rule | undefined): Kind =>
  improveCategoryOf(rule?.meta.family ?? "") ?? categoryOf(rule);

const ruleGroupOf = (rule: Rule | undefined): RuleGroup => {
  const improve = improveCategoryOf(rule?.meta.family ?? "");

  return improve === null ? categoryOf(rule) : `improve-${improve}`;
};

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

  const icon = kindOf(rule);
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

export type { RuleGroup, Kind };
export {
  CATEGORIES,
  GROUPS,
  TIER_RANK,
  byRank,
  byTier,
  chipOf,
  ruleGroupOf,
  kindOf,
  sentence,
};
