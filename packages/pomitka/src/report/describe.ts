import { DOC } from "../core/doc";
import { describe } from "../core/dom";
import { componentChain } from "../core/source";
import type { Evidence, Fix, Issue, Rule } from "../types";
import { inline, markupOf } from "./markup";

const MARKUP_MAX = 160;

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

const whereOf = (
  el: Element,
  chainOf: (el: Element) => string[] = componentChain
): string => {
  if (el === DOC.documentElement(document)) {
    return "page";
  }

  const chain = chainOf(el);

  return chain.length > 0 ? chain.join(" in ") : describe(el);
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
  chainOf: (el: Element) => string[] = componentChain
): string => {
  const fix = fixOf(issue, rule);
  const chain = chainOf(issue.el);
  const lines = [
    `### ${inline(headlineOf(issue, rule))}`,
    `- wcag ${inline(wcagOf(issue, rule))}, ${issue.tier === "certain" ? "certain" : `check manually: ${inline(issue.reason ?? "")}`}`,
    `- element: \`${inline(describe(issue.el))}\``,
  ];

  if (chain.length > 0) {
    lines.push(`- component: ${inline(chain.join(" in "))}`);
  }

  lines.push(
    ...evidenceLines(evidenceOf(issue, rule)).map((line) => inline(line)),
    `- fix: ${fix.code === undefined ? "" : `\`${inline(fix.code)}\` `}${inline(fix.text)}`,
    `- markup: \`${inline(markupOf(issue.el, MARKUP_MAX), MARKUP_MAX)}\``
  );

  return lines.join("\n");
};

export { evidenceOf, fixOf, headlineOf, markdownOf, valueOf, wcagOf, whereOf };
