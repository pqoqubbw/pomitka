import { explicitRole } from "../core/aria";
import { DOC } from "../core/doc";
import {
  describe,
  FOCUSABLE,
  isInert,
  isRendered,
  isUnexposed,
} from "../core/dom";
import {
  attrOf,
  hasAttrOf,
  matchesOf,
  isDocumentNode,
  domIdOf,
} from "../core/el";
import { inEpoch, indexIn } from "../core/epoch";
import { SCROLLING } from "../core/keywords";
import { hasPrefix } from "../core/native";
import { code, note } from "../core/sheet";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "unreachable-scroller";

const APPLE_VENDOR = "Apple";

const SLACK = 1;

const ID_SPLIT = /\s+/u;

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

const MEDIA = "img, svg, video, canvas, picture, object, embed";

const NEGATIVE_REASON =
  "tabindex=-1 keeps the scroll area out of the tab order, so the keyboard cannot reach it";

const SAFARI_REASON =
  "this browser does not let the keyboard reach a scroll area on its own";

const scrollersFocusable = (ctx: RuleContext): boolean =>
  !hasPrefix(ctx.win.navigator.vendor, APPLE_VENDOR);

const overflows = (el: Element): boolean => {
  const tall = el.scrollHeight > el.clientHeight + SLACK;
  const wide = el.scrollWidth > el.clientWidth + SLACK;

  if (!(tall || wide)) {
    return false;
  }

  const style = getComputedStyle(el);

  return (
    (tall && SCROLLING.has(style.overflowY)) ||
    (wide && SCROLLING.has(style.overflowX))
  );
};

const referencedIn = (root: Node): Set<string> =>
  indexIn(`${RULE_ID}:referenced`, root, () => {
    const ids = new Set<string>();
    const scope =
      isDocumentNode(root) || root instanceof ShadowRoot ? root : null;

    for (const owner of scope?.querySelectorAll(
      "[aria-controls], [aria-owns]"
    ) ?? []) {
      for (const name of ["aria-controls", "aria-owns"]) {
        for (const id of (attrOf(owner, name) ?? "").split(ID_SPLIT)) {
          ids.add(id);
        }
      }
    }

    return ids;
  });

const referenced = (el: Element): boolean => {
  if (domIdOf(el) === "") {
    return false;
  }

  const root = el.getRootNode();

  return inEpoch()
    ? referencedIn(root).has(domIdOf(el))
    : DOC.querySelector(
        el.ownerDocument,
        `[aria-controls~="${CSS.escape(domIdOf(el))}"], [aria-owns~="${CSS.escape(domIdOf(el))}"]`
      ) !== null;
};

const widget = (el: Element): boolean => {
  const role = explicitRole(el);

  return (
    (role !== null && WIDGET_ROLES.has(role)) ||
    hasAttrOf(el, "aria-activedescendant")
  );
};

const negativeTabindex = (el: Element): boolean =>
  hasAttrOf(el, "tabindex") && el instanceof HTMLElement && el.tabIndex < 0;

const hasContent = (el: Element): boolean =>
  el.textContent.trim() !== "" || el.querySelector(MEDIA) !== null;

const unreachable = (el: Element, ctx: RuleContext): boolean =>
  !NATIVE.has(el.localName) &&
  el !== DOC.scrollingElement(ctx.doc) &&
  (!hasAttrOf(el, "tabindex") || negativeTabindex(el)) &&
  !matchesOf(el, '[contenteditable=""], [contenteditable="true"]') &&
  !widget(el) &&
  el instanceof HTMLElement &&
  overflows(el) &&
  hasContent(el) &&
  el.querySelector(FOCUSABLE) === null &&
  !isInert(el) &&
  !isUnexposed(el) &&
  isRendered(el) &&
  !referenced(el);

const findingOf = (el: Element, reason: string): Finding => ({
  data: { where: describe(el) },
  node: el,
  reason,
  rule: RULE_ID,
  tier: "review",
});

const check = (root: Element, ctx: RuleContext): Finding[] => {
  if (scrollersFocusable(ctx)) {
    return [...root.querySelectorAll("[tabindex]")]
      .filter(
        (el) => negativeTabindex(el) && !ctx.isOwn(el) && unreachable(el, ctx)
      )
      .map((el) => findingOf(el, NEGATIVE_REASON));
  }

  return [...root.querySelectorAll("*")]
    .filter((el) => !ctx.isOwn(el) && unreachable(el, ctx))
    .map((el) =>
      findingOf(el, negativeTabindex(el) ? NEGATIVE_REASON : SAFARI_REASON)
    );
};

const headline = (): string => "keyboard can't scroll this area";

const card = (issue: Issue): CardCopy => {
  const own = attrOf(issue.el, "tabindex")?.trim();

  return {
    line: "Nothing inside it can take focus",
    sheet: [
      ...(own === undefined ? [] : [code("-", `tabIndex={${own}}`)]),
      code("+", 'tabIndex={0} role="region"'),
      code("+", 'aria-label="…"'),
      note("or put a link or button inside"),
    ],
  };
};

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
    [
      "browser",
      issue.reason === NEGATIVE_REASON
        ? "no browser puts it in the tab order"
        : "Safari does not focus scroll areas by default",
    ],
  ],
});

const unreachableScroller: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Scroll area?",
    family: "focus",
    help: "keyboard users scroll with arrow keys only after focus is inside the scroll area. without a focusable element they cannot read the hidden part.",
    id: RULE_ID,
    label: "scroll area",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "scroll area can't be reached by keyboard",
    wcag: "2.1.1",
  },
  scope: "page",
  value,
};

export { unreachableScroller };
