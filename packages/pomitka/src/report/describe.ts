import { describe } from "../core/dom";
import type { Evidence, Fix, Issue, Rule } from "../types";
import { inline, markupOf } from "./markup";

const MARKDOWN_MARKUP_MAX = 160;

const headlineOf = (issue: Issue, rule: Rule): string =>
  rule.headline?.(issue) ?? rule.meta.title;

const valueOf = (issue: Issue, rule: Rule): string =>
  rule.value?.(issue) ?? rule.meta.label;

const fixOf = (issue: Issue, rule: Rule): Fix =>
  rule.fix?.(issue) ?? { text: rule.meta.help };

const evidenceOf = (issue: Issue, rule: Rule): Evidence =>
  rule.evidence?.(issue) ?? {
    kind: "text",
    text: issue.tier === "review" ? (issue.reason ?? "") : rule.meta.help,
  };

const wcagOf = (issue: Issue, rule: Rule): string =>
  `${issue.wcag ?? rule.meta.wcag} ${issue.level ?? rule.meta.level}`;

const tierLine = (issue: Issue, rule: Rule): string => {
  if (issue.tier === "improve") {
    return `- improve, ${inline(issue.source ?? rule.meta.source ?? "platform guideline")}, not a wcag failure`;
  }

  return `- wcag ${inline(wcagOf(issue, rule))}, ${issue.tier === "certain" ? "certain" : `check manually: ${inline(issue.reason ?? "")}`}`;
};

const evidenceLines = (evidence: Evidence): string[] => {
  if (evidence.kind === "swatch") {
    return evidence.lines.map((line) => `- ${line}`);
  }

  if (evidence.kind === "pairs") {
    return evidence.pairs.map(([key, value]) => `- ${key}: ${value}`);
  }

  return [];
};

const markdownOf = (
  issue: Issue,
  rule: Rule,
  chainOf: (el: Element) => string[]
): string => {
  const fix = fixOf(issue, rule);
  const chain = chainOf(issue.el);
  const lines = [
    `### ${inline(headlineOf(issue, rule))}`,
    tierLine(issue, rule),
    `- element: \`${inline(describe(issue.el))}\``,
  ];

  if (chain.length > 0) {
    lines.push(`- component: ${inline(chain.join(" in "))}`);
  }

  lines.push(
    ...evidenceLines(evidenceOf(issue, rule)).map((line) => inline(line)),
    `- fix: ${fix.code === undefined ? "" : `\`${inline(fix.code)}\` `}${inline(fix.text)}`,
    `- markup: \`${inline(markupOf(issue.el, MARKDOWN_MARKUP_MAX), MARKDOWN_MARKUP_MAX)}\``
  );

  return lines.join("\n");
};

export { evidenceOf, fixOf, headlineOf, markdownOf, valueOf };
