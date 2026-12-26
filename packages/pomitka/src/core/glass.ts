import type { RuleContext } from "../types";
import { animates } from "./animated";
import { parseColor } from "./color";
import { tagOf } from "./dom";
import { flatParentOf } from "./el";
import { sliceIn } from "./epoch";
import { PSEUDOS } from "./keywords";
import { MEDIA, paintsAbove } from "./order";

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
  sliceIn(
    "glass:roots",
    el,
    () =>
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
      animates(el, GROUPED_KEYS)
  );

const underRoot = (from: Element | null): Element | null => {
  for (let at = from; at !== null; at = flatParentOf(at)) {
    const style = getComputedStyle(at);

    if (style.display !== "contents") {
      if (parseColor(style.backgroundColor)?.rgba.a === 1) {
        return null;
      }

      if (rootsBackdrop(style, at)) {
        return at;
      }
    }
  }

  return null;
};

const rootAbove = (from: Element | null): Element | null =>
  from === null
    ? null
    : sliceIn("glass:root-above", from, () =>
        rootsBackdrop(getComputedStyle(from), from)
          ? from
          : rootAbove(flatParentOf(from))
      );

const pseudoGlass = (el: Element): boolean =>
  sliceIn("glass:pseudo", el, () =>
    PSEUDOS.some((name) => {
      const style = getComputedStyle(el, name);

      return (
        style.content !== "none" && style.content !== "normal" && glassy(style)
      );
    })
  );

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

const shows = ({ opacity, visibility }: CSSStyleDeclaration): boolean =>
  opacity !== "0" && visibility === "visible";

type Group = { glasses: Element[]; painted: Element[] };

const paintsFill = (style: CSSStyleDeclaration): boolean =>
  parseColor(style.backgroundColor)?.rgba.a !== 0 ||
  style.backgroundImage !== "none" ||
  style.boxShadow.includes("inset");

const paintsSome = (el: Element): boolean =>
  MEDIA.has(tagOf(el)) ||
  paintsFill(getComputedStyle(el)) ||
  PSEUDOS.some((name) => {
    const style = getComputedStyle(el, name);

    return (
      style.content !== "none" &&
      style.content !== "normal" &&
      paintsFill(style)
    );
  });

const groupIn = (root: Element, ctx: RuleContext): Group => {
  const known = ctx.pass("contrast:glasses", () => new Map<Element, Group>());
  let found = known.get(root);

  if (found === undefined) {
    const shown = flatWithin(root).filter((el) => shows(getComputedStyle(el)));

    found = {
      glasses: shown.filter(
        (el) =>
          (glassy(getComputedStyle(el)) || pseudoGlass(el)) &&
          groupAbove(el) === root
      ),
      painted: shown.filter(paintsSome),
    };

    known.set(root, found);
  }

  return found;
};

const sheetBox = (el: Element, ctx: RuleContext): DOMRect => {
  const boxes = ctx.slice("glass:boxes", () => new Map<Element, DOMRect>());
  let box = boxes.get(el);

  if (box === undefined) {
    box = el.getBoundingClientRect();
    boxes.set(el, box);
  }

  return box;
};

const meets = ({ bottom, left, right, top }: DOMRect, box: DOMRect): boolean =>
  right > left &&
  bottom > top &&
  left < box.right &&
  right > box.left &&
  top < box.bottom &&
  bottom > box.top;

type Bands = { rows: Map<number, Element[]>; tall: Element[] };

const FEW = 24;

const ROW = 128;

const MAX_ROWS = 16;

const bandsOf = (els: readonly Element[], ctx: RuleContext): Bands => {
  const bands: Bands = { rows: new Map(), tall: [] };

  for (const el of els) {
    const { bottom, top } = sheetBox(el, ctx);
    const first = Math.floor(top / ROW);
    const last = Math.floor(bottom / ROW);

    if (last - first > MAX_ROWS) {
      bands.tall.push(el);
      continue;
    }

    for (let row = first; row <= last; row += 1) {
      const held = bands.rows.get(row);

      if (held === undefined) {
        bands.rows.set(row, [el]);
      } else {
        held.push(el);
      }
    }
  }

  return bands;
};

const within = (
  els: readonly Element[],
  box: DOMRect,
  ctx: RuleContext
): readonly Element[] => {
  if (els.length <= FEW) {
    return els.filter((el) => meets(sheetBox(el, ctx), box));
  }

  const known = ctx.slice(
    "glass:bands",
    () => new Map<readonly Element[], Bands>()
  );
  const bands = known.get(els) ?? bandsOf(els, ctx);
  const found = new Set(bands.tall);

  known.set(els, bands);

  for (
    let row = Math.floor(box.top / ROW);
    row <= Math.floor(box.bottom / ROW);
    row += 1
  ) {
    for (const el of bands.rows.get(row) ?? []) {
      found.add(el);
    }
  }

  return [...found].filter((el) => meets(sheetBox(el, ctx), box));
};

const glassesOver = (
  root: Element,
  box: DOMRect,
  ctx: RuleContext
): readonly Element[] => within(groupIn(root, ctx).glasses, box, ctx);

const holdsFlat = (outer: Element, inner: Element): boolean => {
  for (let at: Element | null = inner; at !== null; at = flatParentOf(at)) {
    if (at === outer) {
      return true;
    }
  }

  return false;
};

const sheetsUnder = (
  el: Element,
  root: Element,
  box: DOMRect,
  ctx: RuleContext
): Element[] =>
  glassesOver(root, box, ctx).filter(
    (sheet) => !holdsFlat(sheet, el) && !paintsAbove(sheet, el)
  );

const depthOf = (sheets: readonly Element[], ctx: RuleContext): number =>
  Math.max(
    0,
    ...sheets.map(
      (at) =>
        sheets.filter((sheet) => meets(sheetBox(sheet, ctx), sheetBox(at, ctx)))
          .length
    )
  );

const echoing = (
  root: Element,
  sheets: readonly Element[],
  box: DOMRect,
  ctx: RuleContext
): boolean =>
  sheets.length > 0 &&
  (depthOf(sheets, ctx) > 1 ||
    paintsSome(root) ||
    within(groupIn(root, ctx).painted, box, ctx).some(
      (el) =>
        !sheets.includes(el) &&
        sheets.some((sheet) => !holdsFlat(sheet, el) && !paintsAbove(el, sheet))
    ));

const sheeted = (
  el: Element,
  chain: readonly Element[],
  rects: readonly DOMRect[],
  ctx: RuleContext
): boolean =>
  chain.some(
    (root) =>
      rootsBackdrop(getComputedStyle(root), root) &&
      rects.some((rect) =>
        echoing(root, sheetsUnder(el, root, rect, ctx), rect, ctx)
      )
  );

export {
  sheetBox,
  depthOf,
  glassesOver,
  glassy,
  groupAbove,
  holdsFlat,
  pseudoGlass,
  rootAbove,
  rootsBackdrop,
  sheeted,
  sheetsUnder,
  underRoot,
};
