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

type Chip = { icon: Category | "ignored"; text: string; tier: Issue["tier"] };

const CATEGORIES: readonly Category[] = [
  "contrast",
  "names",
  "targets",
  "focus",
  "aria",
  "structure",
  "page",
];

const tierRank = (issue: Issue): number => {
  if (isFine(issue)) {
    return 2;
  }

  return issue.tier === "certain" ? 0 : 1;
};

const byTier = (a: Issue, b: Issue): number => tierRank(a) - tierRank(b);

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

  const icon = categoryOf(rule);
  const label = rule?.meta.label ?? issue.rule;

  if (issue.tier === "review") {
    return { icon, text: `Check ${wordsOf(label)}`, tier: issue.tier };
  }

  const value = rule?.value?.(issue);

  return { icon, text: sentence(value ?? label), tier: issue.tier };
};

export type { Category };
export { CATEGORIES, byTier, categoryOf, chipOf, sentence };
