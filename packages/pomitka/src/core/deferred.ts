import type { RuleContext } from "../types";
import { safeMatches } from "./css-index";
import { derived, flatSheet, sheetsFor } from "./css-rules";
import type { FlatItem, FlatSheet } from "./css-rules";
import { attrOf } from "./el";

const FILL = "background-image";

const LAZY_NAME = /lazy/iu;

const PICTURE = /url\(|gradient\(|image-set\(/u;

const FILL_SETTING = "background_background";

type Fills = {
  blind: boolean;
  pictures: readonly string[];
  switches: readonly string[];
};

const FILLS = new WeakMap<FlatSheet, Fills>();

const NO_FILLS: Fills = { blind: true, pictures: [], switches: [] };

const selectorsOf = (items: readonly FlatItem[]): string[] => [
  ...new Set(items.map(({ selector }) => selector)),
];

const fillsIn = (sheet: CSSStyleSheet): Fills => {
  const flat = flatSheet(sheet);

  if (flat === null) {
    return NO_FILLS;
  }

  return derived(FILLS, flat, () => {
    const items = flat.items.filter(({ names }) => names.includes(FILL));

    return {
      blind: flat.unreadable,
      pictures: selectorsOf(
        items.filter(({ style }) => PICTURE.test(style.getPropertyValue(FILL)))
      ),
      switches: selectorsOf(
        items.filter(
          ({ selector, style }) =>
            LAZY_NAME.test(selector) &&
            style.getPropertyValue(FILL) === "none" &&
            style.getPropertyPriority(FILL) === "important"
        )
      ),
    };
  });
};

const newFills = (): Map<Node, Fills> => new Map();

const fillsFor = (el: Element, ctx: RuleContext): Fills => {
  const known = ctx.pass("deferred:fills", newFills);
  const root = el.getRootNode();
  let fills = known.get(root);

  if (fills === undefined) {
    const sheets = sheetsFor(el).map(fillsIn);

    fills = {
      blind: sheets.some(({ blind }) => blind),
      pictures: sheets.flatMap(({ pictures }) => pictures),
      switches: sheets.flatMap(({ switches }) => switches),
    };

    known.set(root, fills);
  }

  return fills;
};

const switchesPictures = (el: Element, ctx: RuleContext): boolean =>
  fillsFor(el, ctx).switches.length > 0;

const matchesAny = (el: Element, selectors: readonly string[]): boolean =>
  selectors.some((selector) => safeMatches(el, selector) === true);

const namesPicture = (el: Element, pictures: readonly string[]): boolean =>
  (el instanceof HTMLElement && PICTURE.test(el.style.backgroundImage)) ||
  (attrOf(el, "data-settings")?.includes(FILL_SETTING) === true &&
    getComputedStyle(el).backgroundColor === "rgba(0, 0, 0, 0)") ||
  matchesAny(el, pictures);

type Held = "maybe" | "no" | "yes";

const heldNow = (el: Element, ctx: RuleContext): Held => {
  const { blind, pictures, switches } = fillsFor(el, ctx);

  if (
    !matchesAny(el, switches) ||
    getComputedStyle(el).backgroundImage !== "none"
  ) {
    return "no";
  }

  if (namesPicture(el, pictures)) {
    return "yes";
  }

  return blind ? "maybe" : "no";
};

const newHeld = (): Map<Element, Held> => new Map();

const pictureHeld = (el: Element, ctx: RuleContext): Held => {
  const known = ctx.pass("deferred:held", newHeld);
  const held = known.get(el) ?? heldNow(el, ctx);

  known.set(el, held);

  return held;
};

export { pictureHeld, switchesPictures };
