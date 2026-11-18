import { describe, textOf } from "../core/dom";
import { componentChain } from "../core/source";
import type { Evidence, Fix, Issue, Rule } from "../types";

const MARKUP_MAX = 160;
const TEXT_MAX = 40;
const VOID_TAG = /^<(?:img|input|br|hr|meta|link)/u;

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

const markupOf = (el: Element): string => {
  if (el === document.documentElement) {
    return "<html>";
  }

  const attributes = [...el.attributes]
    .map((attribute) =>
      attribute.value === ""
        ? attribute.name
        : `${attribute.name}="${attribute.value}"`
    )
    .join(" ");
  const open =
    attributes === "" ? `<${el.localName}>` : `<${el.localName} ${attributes}>`;
  const text = textOf(el, TEXT_MAX);
  const html =
    text && !VOID_TAG.test(open) ? `${open}${text}</${el.localName}>` : open;

  return html.length > MARKUP_MAX ? `${html.slice(0, MARKUP_MAX - 1)}…` : html;
};

const whereOf = (
  el: Element,
  chainOf: (el: Element) => string[] = componentChain
): string => {
  if (el === document.documentElement) {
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
    `### ${headlineOf(issue, rule)}`,
    `- wcag ${wcagOf(issue, rule)}, ${issue.tier === "certain" ? "certain" : `check manually: ${issue.reason ?? ""}`}`,
    `- element: \`${describe(issue.el)}\``,
  ];

  if (chain.length > 0) {
    lines.push(`- component: ${chain.join(" in ")}`);
  }

  lines.push(
    ...evidenceLines(evidenceOf(issue, rule)),
    `- fix: ${fix.code === undefined ? "" : `\`${fix.code}\` `}${fix.text}`,
    `- markup: \`${markupOf(issue.el)}\``
  );

  return lines.join("\n");
};

export {
  evidenceOf,
  fixOf,
  headlineOf,
  markdownOf,
  markupOf,
  valueOf,
  wcagOf,
  whereOf,
};
