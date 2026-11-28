import { describe, isFocusable, isInert } from "../core/dom";
import { hasAttrOf } from "../core/el";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "positive-tabindex";

const check = (el: Element): Finding | null => {
  if (!hasAttrOf(el, "tabindex") || !isFocusable(el) || isInert(el)) {
    return null;
  }

  const index = "tabIndex" in el ? Number(el.tabIndex) : Number.NaN;

  if (!(index > 0)) {
    return null;
  }

  return {
    data: { index, where: describe(el) },
    reason: "a positive tabindex moves the element ahead of the page order",
    rule: RULE_ID,
    tier: "review",
  };
};

const headline = (issue: Issue): string =>
  `tabindex="${issue.data?.index}" reorders tabbing`;

const card = (issue: Issue): CardCopy => ({
  line: "Tab reaches it before the rest",
  sheet: [
    { kind: "code", sign: "-", text: `tabIndex={${issue.data?.index}}` },
    { kind: "code", sign: "+", text: "tabIndex={0}" },
    { kind: "note", text: "and move it where it belongs" },
  ],
});

const value = (issue: Issue): string => `tabindex ${issue.data?.index}`;

const fix = (): Fix => ({
  code: 'tabindex="0"',
  text: 'use tabindex="0" or none, and move the element to its place in the source order',
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["tabindex", String(issue.data?.index)],
    ["where", String(issue.data?.where)],
    ["check", "tab through the page and confirm the order still makes sense"],
  ],
});

const positiveTabindex: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Tab order?",
    family: "focus",
    gate: { attrs: ["tabindex"] },
    help: "elements with a positive tabindex are reached before everything else, so keyboard users often jump around the page.",
    id: RULE_ID,
    label: "tab order",
    level: "a",
    local: true,
    source: "WCAG 2.2",
    tier: "review",
    title: "tab order is set by a positive tabindex",
    wcag: "2.4.3",
  },
  scope: "element",
  value,
};

export { positiveTabindex };
