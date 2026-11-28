import { DOC } from "../core/doc";
import { describe, styleOf } from "../core/dom";
import { closestOf, matchesOf, parentOf } from "../core/el";
import { FOCUS_GUARDS } from "../core/focus-guards";
import { leadingNumber } from "../core/number";
import { deepActive } from "../live/action";
import { countInput, onKeyboardFocus, settle } from "../live/keyboard";
import type {
  CardCopy,
  Evidence,
  Fix,
  Issue,
  LiveContext,
  Rule,
  SheetRow,
} from "../types";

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

const upFrom = function* upFrom(el: Element): Generator<Element> {
  const body = DOC.body(document);

  for (
    let node: Element | null = el;
    node && node !== body;
    node = parentOf(node)
  ) {
    yield node;
  }
};

const clipperOf = (el: Element): Element | null => {
  for (const node of upFrom(el)) {
    if (isZeroClip(styleOf(node))) {
      return node;
    }
  }

  return null;
};

const isClipped = (el: Element): boolean => clipperOf(el) !== null;

const selectorOf = (el: Element): string => {
  const [first] = el.classList;

  return first === undefined ? el.localName : `.${CSS.escape(first)}`;
};

const hiddenCss = (el: Element): string => {
  for (const node of upFrom(el)) {
    const style = styleOf(node);

    if (style.opacity === "0") {
      return "opacity: 0;";
    }

    if (style.visibility === "hidden") {
      return "visibility: hidden;";
    }
  }

  return "";
};

const offscreenCss = (el: Element): string => {
  for (const node of upFrom(el)) {
    const style = styleOf(node);
    const positioned = POSITIONED.has(style.position);

    for (const [name, moved] of [
      ["left", positioned],
      ["top", positioned],
      ["margin-left", true],
      ["margin-top", true],
      ["text-indent", true],
    ] as const) {
      const css = style.getPropertyValue(name);

      if (moved && leadingNumber(css) < 0) {
        return `${name}: ${css};`;
      }
    }
  }

  return "";
};

const CSS_OF: Partial<Record<Why, (el: Element) => string>> = {
  offscreen: offscreenCss,
  transparent: hiddenCss,
};

const cssOf = (el: Element, why: Why): Record<string, string> => {
  if (why === "clipped") {
    const clipper = clipperOf(el);

    return { selector: selectorOf(clipper ?? el) };
  }

  const css = (CSS_OF[why] ?? ((): string => ""))(el);

  return css === "" ? {} : { css };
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
  closestOf(el, FOCUS_GUARDS) !== null ||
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
            data: { element: describe(el), why, ...cssOf(el, why) },
            reason: "something else on the page may show where focus is",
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
  `takes focus but ${WHAT[whyOf(issue)]}`;

const SKIP: SheetRow = { kind: "note", text: "or tabIndex={-1} to skip it" };

const SHOW: Record<Exclude<Why, "clipped">, string> = {
  empty: "give it a size while focused",
  offscreen: "show it on screen while focused",
  transparent: "show it while focused",
};

const sheetOf = (issue: Issue): SheetRow[] => {
  const why = whyOf(issue);

  if (why === "clipped") {
    return [
      {
        kind: "code",
        sign: "+",
        text: `${String(issue.data?.selector ?? ".sr-only")}:focus-visible {`,
      },
      { kind: "code", sign: "+", text: "  position: static; clip: auto;" },
      { kind: "code", sign: "+", text: "  width: auto; height: auto;" },
      { kind: "code", sign: "+", text: "}" },
      SKIP,
    ];
  }

  const css = String(issue.data?.css ?? "");

  return [
    ...(css === "" ? [] : [{ kind: "code", sign: "", text: css } as const]),
    { kind: "note", text: SHOW[why] },
    SKIP,
  ];
};

const card = (issue: Issue): CardCopy => ({
  line: "Fine if something else shows focus",
  sheet: sheetOf(issue),
});

const value = (): string => "focus unseen";

const fix = (): Fix => ({
  code: ".sr-only:focus-visible { position: static; width: auto; height: auto; clip: auto; }",
  text: 'show the element while it has focus, as skip links do, or take it out of the tab order with tabindex="-1"',
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["focused", String(issue.data?.element)],
    ["while focused it", WHAT[whyOf(issue)]],
  ],
});

const focusInvisible: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Invisible?",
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
