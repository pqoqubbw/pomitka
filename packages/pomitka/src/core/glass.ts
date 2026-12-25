import type { RuleContext } from "../types";
import { animates } from "./animated";
import { parseColor } from "./color";
import { flatParentOf } from "./el";
import { PSEUDOS } from "./keywords";
import { paintsAbove } from "./order";

const glassy = (style: CSSStyleDeclaration): boolean =>
  !["", "none", undefined].includes(style.backdropFilter);

const BACKDROP_ROOTS = /opacity|filter|mask|mix-blend-mode|clip-path/u;

const GROUPED_KEYS: ReadonlySet<string> = new Set([
  "backdropFilter",
  "filter",
  "opacity",
]);

const RARE_ROOTS = [
  "view-transition-name",
  "-webkit-box-reflect",
  "-webkit-mask-box-image-source",
] as const;

const rootsBackdrop = (style: CSSStyleDeclaration, el: Element): boolean =>
  style.opacity !== "1" ||
  style.filter !== "none" ||
  glassy(style) ||
  style.mixBlendMode !== "normal" ||
  !["", "none"].includes(style.maskImage) ||
  style.clipPath !== "none" ||
  BACKDROP_ROOTS.test(style.willChange) ||
  RARE_ROOTS.some(
    (name) => !["", "none", "root"].includes(style.getPropertyValue(name))
  ) ||
  animates(el, GROUPED_KEYS);

const underRoot = (from: Element | null): Element | null => {
  let tinted = false;

  for (let at = from; at !== null; at = flatParentOf(at)) {
    const style = getComputedStyle(at);

    if (style.display !== "contents") {
      const alpha = parseColor(style.backgroundColor)?.rgba.a ?? 0;

      if (alpha === 1) {
        return null;
      }

      tinted ||=
        alpha > 0 ||
        style.backgroundImage !== "none" ||
        style.boxShadow.includes("inset");

      if (rootsBackdrop(style, at)) {
        return tinted ? at : null;
      }
    }
  }

  return null;
};

const rootAbove = (from: Element | null): Element | null => {
  for (let at = from; at !== null; at = flatParentOf(at)) {
    if (rootsBackdrop(getComputedStyle(at), at)) {
      return at;
    }
  }

  return null;
};

const pseudoGlass = (el: Element): boolean =>
  PSEUDOS.some((name) => {
    const style = getComputedStyle(el, name);

    return (
      style.content !== "none" && style.content !== "normal" && glassy(style)
    );
  });

const flatWithin = (root: Element): Element[] => {
  const found: Element[] = [];
  const open = [root];

  for (let at = open.pop(); at !== undefined; at = open.pop()) {
    const inside = [...(at.shadowRoot?.children ?? at.children)];

    if (at instanceof HTMLSlotElement) {
      inside.push(...at.assignedElements());
    }

    found.push(...inside);
    open.push(...inside);
  }

  return found;
};

const groupAbove = (sheet: Element): Element | null =>
  rootAbove(glassy(getComputedStyle(sheet)) ? flatParentOf(sheet) : sheet);

const glassesIn = (root: Element, ctx: RuleContext): Element[] => {
  const known = ctx.pass(
    "contrast:glasses",
    () => new Map<Element, Element[]>()
  );
  let found = known.get(root);

  if (found === undefined) {
    found = flatWithin(root).filter(
      (el) =>
        (glassy(getComputedStyle(el)) || pseudoGlass(el)) &&
        groupAbove(el) === root
    );

    known.set(root, found);
  }

  return found;
};

const meets = (el: Element, box: DOMRect, reach: number): boolean => {
  const { bottom, left, right, top } = el.getBoundingClientRect();

  return (
    right > left &&
    bottom > top &&
    left - reach < box.right &&
    right + reach > box.left &&
    top - reach < box.bottom &&
    bottom + reach > box.top
  );
};

const sheetsUnder = (
  el: Element,
  root: Element,
  box: DOMRect,
  ctx: RuleContext
): Element[] =>
  glassesIn(root, ctx).filter(
    (sheet) =>
      !sheet.contains(el) &&
      !el.contains(sheet) &&
      meets(sheet, box, 0) &&
      !paintsAbove(sheet, el)
  );

const depthOf = (sheets: readonly Element[]): number => {
  const boxes = sheets.map((sheet) => sheet.getBoundingClientRect());

  return Math.max(
    0,
    ...boxes.map((box) => sheets.filter((sheet) => meets(sheet, box, 0)).length)
  );
};

const sheeted = (
  el: Element,
  chain: readonly Element[],
  rects: readonly DOMRect[],
  ctx: RuleContext
): boolean =>
  chain.some(
    (root) =>
      rootsBackdrop(getComputedStyle(root), root) &&
      rects.some((rect) => sheetsUnder(el, root, rect, ctx).length > 0)
  );

export {
  depthOf,
  glassesIn,
  glassy,
  meets,
  pseudoGlass,
  rootAbove,
  rootsBackdrop,
  sheeted,
  sheetsUnder,
  underRoot,
};
