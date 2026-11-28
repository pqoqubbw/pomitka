import { accessibleName } from "../core/accname";
import { roleOf } from "../core/aria";
import { describe, isAriaHidden, isInert, tagOf } from "../core/dom";
import { attrOf, closestOf } from "../core/el";
import { NON_SPACE_CHAR } from "../core/text";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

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

const headline = (): string => "empty heading";

const card = (issue: Issue): CardCopy => {
  const tag = tagOf(issue.el);
  const remove = /^h[1-6]$/u.test(tag) ? tag : "it";
  const labelledby = attrOf(issue.el, "aria-labelledby");
  const label = attrOf(issue.el, "aria-label");

  if (issue.tier === "review") {
    return {
      line: "Its text may come from shadow DOM",
      sheet: [{ kind: "note", text: "check what a screen reader says" }],
    };
  }

  if (labelledby !== null) {
    return {
      line: "Its label points at empty text",
      sheet: [
        { kind: "code", sign: "", text: `aria-labelledby="${labelledby}"` },
        { kind: "note", text: `point it at text or remove ${remove}` },
      ],
    };
  }

  return {
    line:
      label === null ? "It has no text to announce" : "Its aria-label is empty",
    sheet: [
      {
        kind: "code",
        sign: "",
        text: label === null ? `<${tag}></${tag}>` : `aria-label="${label}"`,
      },
      { kind: "note", text: `add text or remove ${remove}` },
    ],
  };
};

const value = (): string => "empty heading";

const fix = (): Fix => ({
  text: "give the heading text, or remove it if it only adds space",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [["where", describe(issue.el)]],
});

const emptyHeading: Rule = {
  card,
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
