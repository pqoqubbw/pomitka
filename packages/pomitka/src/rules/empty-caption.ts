import { roleOf } from "../core/aria";
import { describe, isAriaHidden } from "../core/dom";
import { closestOf, parentOf } from "../core/el";
import { code, note } from "../core/sheet";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "empty-caption";

const TEXT = /\S/u;

const PRESENTATIONAL = new Set(["none", "presentation"]);

const CONTENT =
  "img, svg, picture, canvas, video, object, embed, iframe, math, input, select, textarea, button, [aria-label], [aria-labelledby], [title]";

const EMPTY_CONTENT = new Set(["", "none", "normal"]);

const pseudoContent = (el: Element, pseudo: string): boolean =>
  !EMPTY_CONTENT.has(getComputedStyle(el, pseudo).content);

const hasContent = (el: Element): boolean =>
  TEXT.test(el.textContent ?? "") ||
  el.querySelector(CONTENT) !== null ||
  [...el.querySelectorAll("*")].some((node) => node.localName.includes("-")) ||
  pseudoContent(el, "::before") ||
  pseudoContent(el, "::after");

const check = (el: Element): Finding | null => {
  const table = parentOf(el);

  if (
    el.localName !== "caption" ||
    !(table instanceof HTMLTableElement) ||
    table.caption !== el ||
    PRESENTATIONAL.has(roleOf(table)) ||
    isAriaHidden(el) ||
    closestOf(el, '[aria-busy="true" i]') !== null ||
    hasContent(el)
  ) {
    return null;
  }

  return {
    reason: "the caption may be filled in later",
    rule: RULE_ID,
    tier: "review",
  };
};

const headline = (): string => "empty table caption";

const value = (): string => "empty";

const fix = (): Fix => ({
  text: "describe the table in the caption, or remove the caption element",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["table", describe(parentOf(issue.el) ?? issue.el)],
    ["where", describe(issue.el)],
  ],
});

const card = (): CardCopy => ({
  line: "A script may fill it in later",
  sheet: [
    code("+", "<caption>…</caption>"),
    note("or remove the empty caption"),
  ],
});

const emptyCaption: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Caption?",
    family: "structure",
    gate: { tags: ["caption"] },
    help: "screen readers announce the caption when entering a table, and an empty one says nothing about what the table holds.",
    id: RULE_ID,
    label: "table caption",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "table caption is empty",
    wcag: "1.3.1",
  },
  scope: "element",
  value,
};

export { emptyCaption };
