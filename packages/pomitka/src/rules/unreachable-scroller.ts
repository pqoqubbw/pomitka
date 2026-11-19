import { explicitRole } from "../core/aria";
import { DOC } from "../core/doc";
import {
  FOCUSABLE,
  describe,
  isAriaHidden,
  isInert,
  isRendered,
} from "../core/dom";
import { hasAttrOf, matchesOf } from "../core/el";
import type {
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "unreachable-scroller";

const APPLE_VENDOR = "Apple";

const SCROLLING = new Set(["auto", "scroll"]);

const SLACK = 1;

const NATIVE = new Set([
  "textarea",
  "select",
  "iframe",
  "input",
  "html",
  "body",
]);

const WIDGET_ROLES = new Set([
  "listbox",
  "menu",
  "menubar",
  "tree",
  "treegrid",
  "grid",
  "combobox",
  "tablist",
  "radiogroup",
]);

const scrollersFocusable = (ctx: RuleContext): boolean =>
  !ctx.win.navigator.vendor.startsWith(APPLE_VENDOR);

const overflows = (el: Element): boolean => {
  const style = getComputedStyle(el);
  const vertical =
    SCROLLING.has(style.overflowY) && el.scrollHeight > el.clientHeight + SLACK;
  const horizontal =
    SCROLLING.has(style.overflowX) && el.scrollWidth > el.clientWidth + SLACK;

  return vertical || horizontal;
};

const referenced = (el: Element, ctx: RuleContext): boolean => {
  if (el.id === "") {
    return false;
  }

  const id = CSS.escape(el.id);

  return (
    DOC.querySelector(
      ctx.doc,
      `[aria-controls~="${id}"], [aria-owns~="${id}"]`
    ) !== null
  );
};

const widget = (el: Element): boolean => {
  const role = explicitRole(el);

  return (
    (role !== null && WIDGET_ROLES.has(role)) ||
    hasAttrOf(el, "aria-activedescendant")
  );
};

const unreachable = (el: Element, ctx: RuleContext): boolean =>
  !NATIVE.has(el.localName) &&
  el !== DOC.scrollingElement(ctx.doc) &&
  !hasAttrOf(el, "tabindex") &&
  !matchesOf(el, '[contenteditable=""], [contenteditable="true"]') &&
  !widget(el) &&
  overflows(el) &&
  el instanceof HTMLElement &&
  el.textContent.trim() !== "" &&
  el.querySelector(FOCUSABLE) === null &&
  !isInert(el) &&
  !isAriaHidden(el) &&
  isRendered(el) &&
  !referenced(el, ctx);

const check = (root: Element, ctx: RuleContext): Finding[] => {
  if (scrollersFocusable(ctx)) {
    return [];
  }

  return [...root.querySelectorAll("*")]
    .filter((el) => !ctx.isOwn(el) && unreachable(el, ctx))
    .map((el) => ({
      data: { where: describe(el) },
      node: el,
      reason:
        "this browser does not let the keyboard reach a scroll area on its own",
      rule: RULE_ID,
      tier: "review",
    }));
};

const headline = (): string => "scroll area cannot be reached by keyboard";

const value = (): string => "no keyboard";

const fix = (): Fix => ({
  code: 'tabindex="0" role="region" aria-label="…"',
  text: "make the scroll area focusable and name it, or put a focusable element inside it",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["scroll area", String(issue.data?.where)],
    ["found", "content overflows and nothing inside can take focus"],
    ["browser", "Safari does not focus scroll areas by default"],
  ],
});

const unreachableScroller: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "focus",
    help: "keyboard users scroll with arrow keys only after focus is inside the scroll area. without a focusable element they cannot read the hidden part.",
    id: RULE_ID,
    label: "scroll area",
    level: "a",
    title: "scroll area is not keyboard reachable",
    wcag: "2.1.1",
  },
  scope: "page",
  value,
};

export { unreachableScroller };
