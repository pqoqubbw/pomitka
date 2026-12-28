import type { RuleContext } from "../types";
import { readableRules, safeMatches } from "./css-index";
import type { Matched } from "./css-index";
import { derived, flatSheet, sheetsFor } from "./css-rules";
import type { FlatSheet } from "./css-rules";
import { DOC } from "./doc";
import { attrOf } from "./el";

const FILL = "background-image";

const LAZY_NAME = /lazy/iu;

const PICTURE = /url\(|gradient\(|image-set\(/u;

const SWITCHES: ReadonlyMap<string, RegExp> = new Map([[FILL, /^none$/u]]);

const PICTURES: ReadonlyMap<string, RegExp> = new Map([
  [FILL, /^$|url\(|gradient\(|image-set\(|var\(/u],
]);

const FILL_SETTING = /"background_background"\s*:\s*"[^"]/u;

const VARIABLE = /var\(\s*(?<name>--[^\s,)]+)/gu;

const SETS_PICTURE = /(?<name>--[\w-]+)\s*:\s*url\(/gu;

const NAMED = new WeakMap<Element, string[]>();

const namedBy = (script: Element): string[] => {
  const names =
    NAMED.get(script) ??
    [...(script.textContent ?? "").matchAll(SETS_PICTURE)].map(
      ({ groups }) => groups?.name ?? ""
    );

  NAMED.set(script, names);

  return names;
};

const newNames = (): Set<string> =>
  new Set(
    [...DOC.querySelectorAll(document, "script:not([src])")].flatMap(namedBy)
  );

const comingNames = (ctx: RuleContext): ReadonlySet<string> =>
  ctx.pass("deferred:coming", newNames);

const fillOf = (style: CSSStyleDeclaration): string =>
  style.getPropertyValue(FILL) || style.getPropertyValue("background");

const waitsForPicture = (
  el: Element,
  style: CSSStyleDeclaration,
  ctx: RuleContext
): boolean =>
  [...fillOf(style).matchAll(VARIABLE)].some(
    ({ groups: { name = "" } = {} }) =>
      comingNames(ctx).has(name) &&
      getComputedStyle(el).getPropertyValue(name).trim() === ""
  );

const isSwitch = (style: CSSStyleDeclaration, selector: string): boolean =>
  LAZY_NAME.test(selector) &&
  style.getPropertyValue(FILL) === "none" &&
  style.getPropertyPriority(FILL) === "important";

const SWITCHING = new WeakMap<FlatSheet, boolean>();

const switchesIn = (sheet: CSSStyleSheet): boolean => {
  const flat = flatSheet(sheet);

  return (
    flat !== null &&
    derived(SWITCHING, flat, () =>
      flat.items.some(
        ({ names, selector, style }) =>
          names.includes(FILL) && isSwitch(style, selector)
      )
    )
  );
};

const newRoots = (): Map<Node, boolean> => new Map();

const switchesPictures = (el: Element, ctx: RuleContext): boolean => {
  const known = ctx.pass("deferred:switches", newRoots);
  const root = el.getRootNode();
  const switched =
    known.get(root) ??
    (comingNames(ctx).size > 0 || sheetsFor(el).some(switchesIn));

  known.set(root, switched);

  return switched;
};

const selectorOf = ({ style }: Matched): string =>
  style.parentRule instanceof CSSStyleRule ? style.parentRule.selectorText : "";

const applies = (el: Element, rule: Matched): boolean =>
  rule.exact || safeMatches(el, selectorOf(rule)) === true;

const holdsPicture = (el: Element, style: CSSStyleDeclaration): boolean => {
  const value = fillOf(style);

  return (
    PICTURE.test(value) ||
    [...value.matchAll(VARIABLE)].some(({ groups }) =>
      PICTURE.test(getComputedStyle(el).getPropertyValue(groups?.name ?? ""))
    )
  );
};

const settingsNameFill = (el: Element): boolean =>
  FILL_SETTING.test(attrOf(el, "data-settings") ?? "") &&
  getComputedStyle(el).backgroundColor === "rgba(0, 0, 0, 0)";

type Held = "maybe" | "no" | "yes";

const heldNow = (el: Element, ctx: RuleContext): Held => {
  if (getComputedStyle(el).backgroundImage !== "none") {
    return "no";
  }

  const { blind, found } = readableRules(el, PICTURES, ctx);

  if (
    comingNames(ctx).size > 0 &&
    found.some(
      (rule) => waitsForPicture(el, rule.style, ctx) && applies(el, rule)
    )
  ) {
    return "yes";
  }

  const switched = readableRules(el, SWITCHES, ctx).found.some(
    (rule) => isSwitch(rule.style, selectorOf(rule)) && applies(el, rule)
  );

  if (!switched) {
    return "no";
  }

  if (
    (el instanceof HTMLElement && holdsPicture(el, el.style)) ||
    settingsNameFill(el) ||
    found.some((rule) => holdsPicture(el, rule.style) && applies(el, rule))
  ) {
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

const newInside = (): Map<Element, Element[]> => new Map();

const heldInside = (parent: Element, ctx: RuleContext): Element[] => {
  const known = ctx.pass("deferred:inside", newInside);
  const inside =
    known.get(parent) ??
    [...parent.children].filter((child) => pictureHeld(child, ctx) !== "no");

  known.set(parent, inside);

  return inside;
};

export { heldInside, pictureHeld, switchesPictures };
