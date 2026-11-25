import { accessibleName } from "../core/accname";
import { roleOf } from "../core/aria";
import { describe, isAriaHidden, isInert } from "../core/dom";
import { closestOf } from "../core/el";
import { NON_SPACE_CHAR } from "../core/text";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "empty-heading";

const ownText = (el: Element): boolean =>
  !el.hasAttribute("aria-label") &&
  !el.hasAttribute("aria-labelledby") &&
  [...el.childNodes].some(
    (node) =>
      node.nodeType === Node.TEXT_NODE &&
      NON_SPACE_CHAR.test(node.textContent ?? "")
  );

const hasCustomElement = (el: Element): boolean =>
  [...el.querySelectorAll("*")].some((node) => node.localName.includes("-"));

const check = (el: Element): Finding | null => {
  if (
    roleOf(el) !== "heading" ||
    isAriaHidden(el) ||
    isInert(el) ||
    closestOf(el, '[aria-busy="true" i]') !== null
  ) {
    return null;
  }

  if (ownText(el)) {
    return null;
  }

  const { name, unsure } = accessibleName(el);

  if (name !== "") {
    return null;
  }

  return unsure || hasCustomElement(el)
    ? {
        reason: "the text may come from shadow dom or generated content",
        rule: RULE_ID,
        tier: "review",
      }
    : { rule: RULE_ID, tier: "certain" };
};

const headline = (): string => "heading has no text";

const value = (): string => "empty heading";

const fix = (): Fix => ({
  text: "give the heading text, or remove it if it only adds space",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [["where", describe(issue.el)]],
});

const emptyHeading: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Heading?",
    family: "structure",
    help: "screen reader users jump between headings, and an empty one announces nothing.",
    id: RULE_ID,
    label: "heading",
    level: "a",
    source: "WAI-ARIA 1.2",
    tier: "certain",
    title: "heading has no text",
    wcag: "1.3.1",
  },
  scope: "element",
  value,
};

export { emptyHeading };
