import { roleOf } from "../core/aria";
import {
  describe,
  isAriaHidden,
  isDisabled,
  isInert,
  isRendered,
} from "../core/dom";
import { attrOf, matchesOf } from "../core/el";
import { PRESENTATIONAL_CHILDREN } from "../core/presentational";
import type { Evidence, Finding, Issue, Rule } from "../types";

const OUTER = "a[href], button";

const NATIVE =
  'a[href], button, input:not([type="hidden"]), select, textarea, iframe, details > summary:first-of-type';

const INNER = `${NATIVE}, [tabindex], [role="button" i], [role="link" i], [role="checkbox" i], [role="switch" i]`;

type Strength = "certain" | "review";

const hasTabIndex = (el: Element): el is HTMLElement => "tabIndex" in el;

const strengthOf = (inner: Element): Strength | null => {
  if (!isRendered(inner) || isInert(inner) || isDisabled(inner)) {
    return null;
  }

  if (isAriaHidden(inner)) {
    return "review";
  }

  const raw = attrOf(inner, "tabindex");
  const negative = raw !== null && hasTabIndex(inner) && inner.tabIndex < 0;

  if (negative) {
    return "review";
  }

  if (matchesOf(inner, NATIVE)) {
    return "certain";
  }

  return raw !== null && hasTabIndex(inner) && inner.tabIndex >= 0
    ? "certain"
    : "review";
};

const isOuter = (el: Element): boolean =>
  matchesOf(el, OUTER) || PRESENTATIONAL_CHILDREN.has(roleOf(el));

const check = (el: Element): Finding | null => {
  if (
    el.firstElementChild === null ||
    !isOuter(el) ||
    isInert(el) ||
    isAriaHidden(el) ||
    !isRendered(el)
  ) {
    return null;
  }

  const reviews = matchesOf(el, OUTER);
  let review: Element | null = null;

  for (const inner of el.querySelectorAll(INNER)) {
    const strength = strengthOf(inner);

    if (strength === "certain") {
      return {
        data: { inner: `<${inner.localName}>`, where: describe(inner) },
        rule: "nested",
        tier: "certain",
      };
    }

    if (strength === "review" && reviews && review === null) {
      review = inner;
    }
  }

  return review === null
    ? null
    : {
        data: { inner: `<${review.localName}>`, where: describe(review) },
        reason:
          "the inner element is interactive by role, or kept out of the tab order",
        rule: "nested",
        tier: "review",
      };
};

const headline = (issue: Issue): string =>
  `${issue.data?.inner} nested inside <${issue.el.localName}>`;

const value = (): string => "nested";

const fix = (): { text: string } => ({
  text: "move the inner control out, or split the outer element into siblings",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["outer", describe(issue.el)],
    ["inner", String(issue.data?.where)],
  ],
});

const nested: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "structure",
    gate: {
      attrs: ["role"],
      tags: ["a", "button", "meter", "progress", "option"],
    },
    help: "a control inside a link, button or other control whose children are presentational breaks keyboard and screen reader behaviour. keep them as siblings.",
    id: "nested",
    label: "nested",
    level: "a",
    title: "interactive element inside a link or control",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { nested };
