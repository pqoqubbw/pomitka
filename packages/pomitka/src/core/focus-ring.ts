import { parseColor } from "./color";
import { sheetRules, walkStyleRules } from "./css-rules";
import type { StyleVisitor } from "./css-rules";
import { DOC } from "./doc";
import { matchesOf } from "./el";

const FOCUS_PSEUDO = /:focus(?:-visible|-within)?(?![\w-])/giu;

const NEVER = ":not(*)";

const HIDDEN = new Set(["", "none"]);

const RINGS = new WeakMap<Element, boolean>();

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

const visitorFor = (el: Element): StyleVisitor => ({
  style: (selector, style) => !(draws(style) && holdsAtRest(el, selector)),
});

const ringsAtRest = (el: Element): boolean => {
  if (el instanceof HTMLElement && draws(el.style)) {
    return true;
  }

  const visitor = visitorFor(el);

  return [
    ...DOC.styleSheets(document),
    ...DOC.adoptedStyleSheets(document),
  ].some((sheet) => {
    const rules = sheet.disabled ? null : sheetRules(sheet);

    return rules !== null && !walkStyleRules(rules, visitor);
  });
};

const focusRing = (el: Element): boolean => {
  if (!matchesOf(el, ":focus")) {
    RINGS.delete(el);

    return false;
  }

  let ring = RINGS.get(el);

  if (ring === undefined) {
    ring = !ringsAtRest(el);
    RINGS.set(el, ring);
  }

  return ring;
};

export { focusRing };
