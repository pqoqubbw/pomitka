import type { RuleContext } from "../types";
import { rulesMatching, safeMatches } from "./css-index";
import { derived, flatSheet, sheetsFor } from "./css-rules";
import type { FlatSheet } from "./css-rules";

const LAZY_NAME = /lazy/iu;

const SWITCHES = new WeakMap<FlatSheet, readonly string[]>();

const switchesIn = (sheet: CSSStyleSheet): readonly string[] => {
  const flat = flatSheet(sheet);

  return flat === null
    ? []
    : derived(SWITCHES, flat, () =>
        flat.items
          .filter(
            ({ names, selector, style }) =>
              names.includes("background-image") &&
              LAZY_NAME.test(selector) &&
              style.getPropertyValue("background-image") === "none" &&
              style.getPropertyPriority("background-image") === "important"
          )
          .map(({ selector }) => selector)
      );
};

const newSwitches = (): Map<Node, readonly string[]> => new Map();

const switchesFor = (el: Element, ctx: RuleContext): readonly string[] => {
  const known = ctx.pass("deferred:switches", newSwitches);
  const root = el.getRootNode();
  let switches = known.get(root);

  if (switches === undefined) {
    switches = sheetsFor(el).flatMap(switchesIn);
    known.set(root, switches);
  }

  return switches;
};

const holdsPictures = (el: Element, ctx: RuleContext): boolean =>
  switchesFor(el, ctx).length > 0;

const switchedOff = (el: Element, ctx: RuleContext): boolean =>
  switchesFor(el, ctx).some((selector) => safeMatches(el, selector) === true) &&
  getComputedStyle(el).backgroundImage === "none";

const PICTURE = /url\(|gradient\(|image-set\(/u;

const PICTURED: ReadonlyMap<string, RegExp> = new Map([
  ["background-image", PICTURE],
]);

const namesPicture = (el: Element, ctx: RuleContext): boolean =>
  (el instanceof HTMLElement && PICTURE.test(el.style.backgroundImage)) ||
  rulesMatching(el, PICTURED, ctx)?.length !== 0;

const newHeld = (): Map<Element, boolean> => new Map();

const pictureHeld = (el: Element, ctx: RuleContext): boolean => {
  const known = ctx.pass("deferred:held", newHeld);
  let held = known.get(el);

  if (held === undefined) {
    held = switchedOff(el, ctx) && namesPicture(el, ctx);
    known.set(el, held);
  }

  return held;
};

export { holdsPictures, pictureHeld };
