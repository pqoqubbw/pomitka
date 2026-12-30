import { EDITABLE, WIDGET_ROLES, roleOf } from "../core/aria";
import {
  describe,
  hasTabIndex,
  isAriaHidden,
  isInert,
  isRendered,
} from "../core/dom";
import { attrOf, closestOf, matchesOf } from "../core/el";
import { VOWEL } from "../core/keywords";
import { PRESENTATIONAL_CHILDREN } from "../core/presentational";
import { code, note } from "../core/sheet";
import { SVG_NS } from "../core/text";
import type { CardCopy, Evidence, Finding, Issue, Rule } from "../types";

const RULE_ID = "nested";

const OUTER = "a[href], button";

const NATIVE =
  'a[href], button, input:not([type="hidden"]), select, textarea, iframe, details > summary:first-of-type';

const INNER = `${NATIVE}, ${EDITABLE}, [tabindex], [role="button" i], [role="link" i], [role="checkbox" i], [role="switch" i]`;

const PLAYER = "audio[controls], video[controls]";

const COMPOSITE_ROLES: ReadonlySet<string> = new Set([
  "grid",
  "listbox",
  "menu",
  "menubar",
  "radiogroup",
  "scrollbar",
  "tablist",
  "tree",
  "treegrid",
]);

const ARIA_DISABLED = '[aria-disabled="true" i]';

const SHADOW_REASON =
  "the control sits inside a shadow root, which the content model check cannot see through";

const CONTENT_MODEL =
  "only the HTML content model forbids this, because a link's children are not presentational in ARIA 1.2";

type Strength = "certain" | "review";

const isEditingHost = (el: Element): boolean =>
  el instanceof HTMLElement &&
  el.isContentEditable &&
  !(el.parentElement?.isContentEditable ?? false);

const disabledWithin = (inner: Element, outer: Element): boolean => {
  const found = closestOf(inner, ARIA_DISABLED);

  return found !== null && found !== outer && outer.contains(found);
};

const isWidget = (role: string): boolean =>
  WIDGET_ROLES.has(role) || COMPOSITE_ROLES.has(role);

const skipsFocus = (inner: Element): boolean =>
  hasTabIndex(inner) &&
  !matchesOf(inner, `${NATIVE}, ${EDITABLE}, ${PLAYER}`) &&
  !(inner.namespaceURI === SVG_NS && inner.localName === "a") &&
  Number(attrOf(inner, "tabindex")) < 0 &&
  !isWidget(roleOf(inner));

const strengthOf = (inner: Element, outer: Element): Strength | null => {
  if (
    !isRendered(inner) ||
    isInert(inner) ||
    matchesOf(inner, ":disabled") ||
    disabledWithin(inner, outer) ||
    skipsFocus(inner)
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

const dataOf = (inner: Element): Record<string, string> => {
  const data = { inner: `<${inner.localName}>`, where: describe(inner) };

  if (matchesOf(inner, NATIVE)) {
    return data;
  }

  if (matchesOf(inner, EDITABLE)) {
    return { ...data, editable: attrOf(inner, "contenteditable") ?? "" };
  }

  const tabindex = attrOf(inner, "tabindex");

  return tabindex === null ? data : { ...data, tabindex };
};

const shadowRootsIn = (root: ParentNode): ShadowRoot[] => {
  const roots: ShadowRoot[] = [];

  for (const node of root.querySelectorAll("*")) {
    if (node.shadowRoot !== null) {
      roots.push(node.shadowRoot);

      for (const inner of shadowRootsIn(node.shadowRoot)) {
        roots.push(inner);
      }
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
        data: dataOf(inner),
        rule: RULE_ID,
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
      data: dataOf(content),
      reason: CONTENT_MODEL,
      rule: RULE_ID,
      tier: "review",
    };
  }

  if (review === null) {
    const shadowed = shadowInner(el);

    return shadowed === null
      ? null
      : {
          data: dataOf(shadowed),
          reason: SHADOW_REASON,
          rule: RULE_ID,
          tier: "review",
        };
  }

  return {
    data: dataOf(review),
    reason:
      "the inner element is interactive by role, or kept out of the tab order",
    rule: RULE_ID,
    tier: "review",
  };
};

const REVIEW_NOTES = new Map([
  [CONTENT_MODEL, "only HTML forbids it, ARIA allows it"],
  [SHADOW_REASON, "it sits in a shadow root"],
]);

const headline = (issue: Issue): string =>
  `nested interactive ${issue.data?.inner}`;

const outerOf = (el: Element): string => {
  const role = attrOf(el, "role")?.trim();

  return role === undefined || role === ""
    ? `<${el.localName}>`
    : `<${el.localName} role="${role}">`;
};

const card = (issue: Issue): CardCopy => {
  const role = roleOf(issue.el) || issue.el.localName;
  const outer = outerOf(issue.el);
  const inner = String(issue.data?.inner);
  const close = `</${issue.el.localName}>`;
  const shut = `${inner.slice(0, 1)}/${inner.slice(1)}`;
  const hint =
    issue.tier === "review"
      ? (REVIEW_NOTES.get(issue.reason ?? "") ?? "check if it can take focus")
      : `or move it next to the ${role}`;

  if (typeof issue.data?.tabindex === "string") {
    return {
      line: "Its tabindex makes it a control",
      sheet: [code("", `tabIndex={${issue.data.tabindex}}`), note(hint)],
    };
  }

  if (typeof issue.data?.editable === "string") {
    return {
      line: "Editing makes it a control",
      sheet: [code("", `contenteditable="${issue.data.editable}"`), note(hint)],
    };
  }

  return {
    line:
      issue.tier === "review"
        ? "Browsers may merge the two controls"
        : `${VOWEL.test(role) ? "An" : "A"} ${role} reads its content as text`,
    sheet: [
      code("-", `${outer}${inner}…${shut}${close}`),
      code("+", `${outer}…${close}`),
      code("+", `${inner}…${shut}`),
      ...(issue.tier === "review" ? [note(hint)] : []),
    ],
  };
};

const value = (): string => "nested control";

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
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Nested?",
    family: "structure",
    gate: {
      attrs: ["role"],
      tags: ["a", "button", "meter", "progress", "option"],
    },
    help: "a control inside a link, button or other control whose children are presentational breaks keyboard and screen reader behavior. keep them as siblings.",
    id: RULE_ID,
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
