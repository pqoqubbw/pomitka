import { EDITABLE, roleOf } from "../core/aria";
import { describe, isAriaHidden, isInert, isRendered } from "../core/dom";
import { attrOf, closestOf, matchesOf } from "../core/el";
import { PRESENTATIONAL_CHILDREN } from "../core/presentational";
import type { Evidence, Finding, Issue, Rule } from "../types";

const OUTER = "a[href], button";

const NATIVE =
  'a[href], button, input:not([type="hidden"]), select, textarea, iframe, details > summary:first-of-type';

const INNER = `${NATIVE}, ${EDITABLE}, [tabindex], [role="button" i], [role="link" i], [role="checkbox" i], [role="switch" i]`;

const ARIA_DISABLED = '[aria-disabled="true" i]';

const SHADOW_REASON =
  "the control sits inside a shadow root, which the content model check cannot see through";

const CONTENT_MODEL =
  "only the HTML content model forbids this, because a link's children are not presentational in ARIA 1.2";

type Strength = "certain" | "review";

const hasTabIndex = (el: Element): el is HTMLElement => "tabIndex" in el;

const isEditingHost = (el: Element): boolean =>
  el instanceof HTMLElement &&
  el.isContentEditable &&
  !(el.parentElement?.isContentEditable ?? false);

const disabledWithin = (inner: Element, outer: Element): boolean => {
  const found = closestOf(inner, ARIA_DISABLED);

  return found !== null && found !== outer && outer.contains(found);
};

const strengthOf = (inner: Element, outer: Element): Strength | null => {
  if (
    !isRendered(inner) ||
    isInert(inner) ||
    matchesOf(inner, ":disabled") ||
    disabledWithin(inner, outer)
  ) {
    return null;
  }

  if (isAriaHidden(inner)) {
    return "review";
  }

  if (matchesOf(inner, EDITABLE)) {
    return isEditingHost(inner) ? "certain" : "review";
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

const shadowRootsIn = (root: ParentNode): ShadowRoot[] => {
  const roots: ShadowRoot[] = [];

  for (const node of root.querySelectorAll("*")) {
    if (node.shadowRoot !== null) {
      roots.push(node.shadowRoot, ...shadowRootsIn(node.shadowRoot));
    }
  }

  return roots;
};

const shadowInner = (el: Element): Element | null => {
  for (const root of shadowRootsIn(el)) {
    for (const inner of root.querySelectorAll(INNER)) {
      if (strengthOf(inner, el) !== null) {
        return inner;
      }
    }
  }

  return null;
};

const check = (el: Element): Finding | null => {
  if (el.firstElementChild === null) {
    return null;
  }

  const reviews = matchesOf(el, OUTER);
  const presentational = PRESENTATIONAL_CHILDREN.has(roleOf(el));

  if (
    !(reviews || presentational) ||
    isInert(el) ||
    isAriaHidden(el) ||
    !isRendered(el)
  ) {
    return null;
  }

  let review: Element | null = null;
  let content: Element | null = null;

  for (const inner of el.querySelectorAll(INNER)) {
    const strength = strengthOf(inner, el);

    if (strength === "certain" && presentational) {
      return {
        data: { inner: `<${inner.localName}>`, where: describe(inner) },
        rule: "nested",
        tier: "certain",
      };
    }

    if (strength === "certain" && content === null) {
      content = inner;
    }

    if (strength === "review" && reviews && review === null) {
      review = inner;
    }
  }

  if (content !== null) {
    return {
      data: { inner: `<${content.localName}>`, where: describe(content) },
      reason: CONTENT_MODEL,
      rule: "nested",
      tier: "review",
    };
  }

  if (review === null) {
    const shadowed = shadowInner(el);

    return shadowed === null
      ? null
      : {
          data: { inner: `<${shadowed.localName}>`, where: describe(shadowed) },
          reason: SHADOW_REASON,
          rule: "nested",
          tier: "review",
        };
  }

  return {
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
    source: "WCAG 2.2",
    tier: "certain",
    title: "interactive element inside a link or control",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { nested };
