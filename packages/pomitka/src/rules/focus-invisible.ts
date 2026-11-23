import { DOC } from "../core/doc";
import { describe, styleOf } from "../core/dom";
import { closestOf, matchesOf, parentOf } from "../core/el";
import { leadingNumber } from "../core/number";
import { deepActive } from "../live/action";
import { countInput, onKeyboardFocus, settle } from "../live/keyboard";
import type { Evidence, Fix, Issue, LiveContext, Rule } from "../types";

type Why = "transparent" | "empty" | "clipped" | "offscreen";

const RULE_ID = "focus-invisible";
const MAX_PARTS = 50;
const TINY = 1;

const SEEN = {
  checkVisibilityCSS: true,
  contentVisibilityAuto: true,
  opacityProperty: true,
  visibilityProperty: true,
} as CheckVisibilityOptions;

const GUARDS =
  "[data-radix-focus-guard], [data-floating-ui-focus-guard], [data-focus-guard], [data-headlessui-focus-guard], [data-testid^='sentinel']";

const CONTROLS =
  'input, select, textarea, [role="checkbox"], [role="radio"], [role="switch"]';

const POSITIONED = new Set(["absolute", "fixed"]);

const RECT = /^rect\((?<values>.*)\)$/u;

const INSET_HALF = /^inset\(\s*50%/u;

const WHAT: Record<Why, string> = {
  clipped: "is clipped to nothing",
  empty: "has no size",
  offscreen: "sits outside the page",
  transparent: "is fully transparent",
};

const isZeroClip = (style: CSSStyleDeclaration): boolean => {
  if (INSET_HALF.test(style.clipPath)) {
    return true;
  }

  const values = RECT.exec(style.getPropertyValue("clip"))
    ?.groups?.values?.split(/[\s,]+/u)
    .map((part) => leadingNumber(part));

  if (!POSITIONED.has(style.position) || values?.length !== 4) {
    return false;
  }

  const [top = 0, right = 0, bottom = 0, left = 0] = values;

  return right - left <= TINY || bottom - top <= TINY;
};

const isClipped = (el: Element): boolean => {
  const body = DOC.body(document);

  for (
    let node: Element | null = el;
    node && node !== body;
    node = parentOf(node)
  ) {
    if (isZeroClip(styleOf(node))) {
      return true;
    }
  }

  return false;
};

const boxOf = (el: Element): DOMRect | null => {
  const parts = [el, ...[...el.querySelectorAll("*")].slice(0, MAX_PARTS)];
  let box: DOMRect | null = null;

  for (const part of parts) {
    const rect = part.getBoundingClientRect();

    if (rect.width > TINY || rect.height > TINY) {
      box = box
        ? new DOMRect(
            Math.min(box.left, rect.left),
            Math.min(box.top, rect.top),
            Math.max(box.right, rect.right) - Math.min(box.left, rect.left),
            Math.max(box.bottom, rect.bottom) - Math.min(box.top, rect.top)
          )
        : rect;
    }
  }

  return box;
};

const whyHidden = (el: Element): Why | null => {
  if (!el.checkVisibility(SEEN)) {
    return "transparent";
  }

  if (isClipped(el)) {
    return "clipped";
  }

  const box = boxOf(el);

  if (box === null || (box.width <= TINY && box.height <= TINY)) {
    return "empty";
  }

  return box.right + scrollX <= 0 || box.bottom + scrollY <= 0
    ? "offscreen"
    : null;
};

const isShown = (el: Element | null): boolean => {
  if (el === null || el === DOC.body(document)) {
    return false;
  }

  const rect = el.getBoundingClientRect();

  return rect.width > TINY && rect.height > TINY && whyHidden(el) === null;
};

const hasProxy = (el: Element): boolean => {
  const labels =
    "labels" in el && el.labels instanceof NodeList ? el.labels : [];

  return (
    [...labels].some((label) => label instanceof Element && isShown(label)) ||
    isShown(el.previousElementSibling) ||
    isShown(el.nextElementSibling) ||
    isShown(parentOf(el))
  );
};

const isSkipped = (el: Element): boolean =>
  el.localName === "iframe" ||
  el === DOC.body(document) ||
  closestOf(el, GUARDS) !== null ||
  (matchesOf(el, CONTROLS) && hasProxy(el));

const watch = (ctx: LiveContext): (() => void) => {
  const input = countInput();

  const check = ctx.guard(async (el: Element): Promise<void> => {
    const seen = input.count();
    const parent = parentOf(el);

    await settle(parent ? [el, parent] : [el]);

    if (
      input.count() !== seen ||
      !el.isConnected ||
      deepActive(document) !== el ||
      isSkipped(el)
    ) {
      return;
    }

    const why = whyHidden(el);

    ctx.report(
      el,
      RULE_ID,
      why === null
        ? null
        : {
            data: { element: describe(el), why },
            reason: "check whether something else shows where focus is",
            rule: RULE_ID,
            tier: "review",
          }
    );
  });

  const keyboard = onKeyboardFocus(ctx.isOwn, (el) => {
    check(el);
  });

  return () => {
    keyboard.stop();
    input.stop();
  };
};

const whyOf = (issue: Issue): Why => {
  const why = issue.data?.why;

  return why === "transparent" || why === "empty" || why === "clipped"
    ? why
    : "offscreen";
};

const headline = (issue: Issue): string =>
  `${issue.data?.element} takes keyboard focus but ${WHAT[whyOf(issue)]}`;

const value = (): string => "focus unseen";

const fix = (): Fix => ({
  code: ".sr-only:focus-visible { position: static; width: auto; height: auto; clip: auto; }",
  text: "show the element while it has focus, as skip links do, or take it out of the tab order with tabindex=-1 if nobody should reach it",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["focused", String(issue.data?.element)],
    ["while focused it", WHAT[whyOf(issue)]],
  ],
});

const focusInvisible: Rule = {
  evidence,
  fix,
  headline,
  meta: {
    family: "focus",
    help: "tab landed on an element nobody can see, so sighted keyboard users lose track of where they are.",
    id: RULE_ID,
    input: true,
    label: "focus unseen",
    level: "aa",
    source: "WCAG 2.2",
    tier: "review",
    title: "focus lands on an invisible element",
    wcag: "2.4.7",
  },
  scope: "live",
  value,
  watch,
};

export { focusInvisible };
