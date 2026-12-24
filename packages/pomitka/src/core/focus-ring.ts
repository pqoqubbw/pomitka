import { parseColor } from "./color";
import { sheetRules, sheetsFor, walkStyleRules } from "./css-rules";
import type { StyleVisitor } from "./css-rules";
import { matchesOf } from "./el";
import { argsOfList } from "./layers";

const FOCUS_PSEUDO = /:focus(?:-visible|-within)?(?![\w-])/giu;

const NEVER = ":not(*)";

const HIDDEN = new Set(["", "none"]);

const FORE = /::?(?:before|after)\s*$/iu;

const LOOSE = /(?:^|[\s>+~])$/u;

const RINGS = {
  fore: new WeakMap<Element, boolean>(),
  own: new WeakMap<Element, boolean>(),
} as const;

type Part = keyof typeof RINGS;

const draws = (style: CSSStyleDeclaration): boolean =>
  (!HIDDEN.has(style.outlineStyle) || style.outline.includes("var(")) &&
  parseColor(style.outlineColor)?.rgba.a !== 0;

const holdsAtRest = (el: Element, selector: string): boolean => {
  try {
    return matchesOf(el, selector.replaceAll(FOCUS_PSEUDO, NEVER));
  } catch {
    return false;
  }
};

const hostOf = (selector: string): string => {
  const host = selector.replace(FORE, "");

  return LOOSE.test(host) ? `${host}*` : host;
};

const foreAtRest = (el: Element, selector: string): boolean =>
  argsOfList(selector).some(
    (part) => FORE.test(part) && holdsAtRest(el, hostOf(part))
  );

const visitorFor = (el: Element, part: Part): StyleVisitor => ({
  style: (selector, style) =>
    !(
      draws(style) && (part === "own" ? holdsAtRest : foreAtRest)(el, selector)
    ),
});

const ringsAtRest = (el: Element, part: Part): boolean => {
  if (part === "own" && el instanceof HTMLElement && draws(el.style)) {
    return true;
  }

  const visitor = visitorFor(el, part);

  return sheetsFor(el).some((sheet) => {
    const rules = sheet.disabled ? null : sheetRules(sheet);

    return rules !== null && !walkStyleRules(rules, visitor);
  });
};

const ringed = (el: Element, part: Part): boolean => {
  const rings = RINGS[part];

  if (!matchesOf(el, ":focus")) {
    rings.delete(el);

    return false;
  }

  let ring = rings.get(el);

  if (ring === undefined) {
    ring = !ringsAtRest(el, part);
    rings.set(el, ring);
  }

  return ring;
};

const focusRing = (el: Element): boolean => ringed(el, "own");

const foreRing = (host: Element): boolean => ringed(host, "fore");

export { focusRing, foreRing };
