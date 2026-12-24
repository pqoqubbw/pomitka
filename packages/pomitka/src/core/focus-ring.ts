import { parseColor } from "./color";
import { sheetRules, sheetsFor, walkStyleRules } from "./css-rules";
import type { StyleVisitor } from "./css-rules";
import { tagOf } from "./dom";
import { matchesOf } from "./el";
import { argsOfList } from "./layers";

const FOCUS_PSEUDO = /:focus(?:-visible|-within)?(?![\w-])/giu;

const NEVER = ":not(*)";

const HIDDEN = new Set(["", "none"]);

const FORE = /::?(?:before|after)\s*$/iu;

const LOOSE = /(?:^|[\s>+~])$/u;

const RINGS = new WeakMap<Element, boolean>();

const LIT = new WeakMap<Element, { active: Element; ring: boolean }>();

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

const holds = (el: Element, selector: string): boolean => {
  try {
    return matchesOf(el, selector);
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

  return sheetsFor(el).some((sheet) => {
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

const ringsOnFocus = (host: Element): boolean => {
  let lit = false;

  const visitor: StyleVisitor = {
    style: (selector, style) => {
      const parts = draws(style)
        ? argsOfList(selector)
            .filter((part) => FORE.test(part))
            .map(hostOf)
        : [];

      lit ||= parts.some(
        (part) => part.includes(":focus") && holds(host, part)
      );

      return !parts.some((part) => holdsAtRest(host, part));
    },
  };

  return (
    sheetsFor(host).every((sheet) => {
      const rules = sheet.disabled ? null : sheetRules(sheet);

      return rules === null || walkStyleRules(rules, visitor);
    }) && lit
  );
};

const foreRing = (host: Element): boolean => {
  const root = host.getRootNode();
  const active =
    root instanceof Document || root instanceof ShadowRoot
      ? root.activeElement
      : null;

  if (active === null || tagOf(active) === "body") {
    return false;
  }

  const known = LIT.get(host);

  if (known?.active === active) {
    return known.ring;
  }

  const ring = ringsOnFocus(host);

  LIT.set(host, { active, ring });

  return ring;
};

export { focusRing, foreRing };
