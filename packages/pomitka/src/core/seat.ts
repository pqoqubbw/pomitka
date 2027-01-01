import { hasDepth, shapeOf } from "./depth";
import { flatParentOf } from "./el";
import { sizeOfPseudo } from "./fills";
import { holdsAbsolute, holdsFixed } from "./holds";
import { OUT_OF_FLOW } from "./keywords";
import { leadingNumber, pixelsOf } from "./number";
import { steadyBox } from "./tilt";
import { WIN } from "./win";
import { zoomOf } from "./zoom";

type Seated = "in" | "out" | "unsure";

type Frame = { by: number; x: number; y: number };

const EVEN = 0.02;

const holderFor = (el: Element, position: string): Element | null => {
  const held = position === "fixed" ? holdsFixed : holdsAbsolute;

  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    if (held(getComputedStyle(at))) {
      return at;
    }
  }

  return null;
};

const scaleOf = (el: Element): number | null => {
  if (!(el instanceof HTMLElement) || !steadyBox(el)) {
    return null;
  }

  const { height, width } = el.getBoundingClientRect();
  const across = width / el.offsetWidth;
  const down = height / el.offsetHeight;
  const slack = EVEN + 1 / Math.min(el.offsetWidth, el.offsetHeight);

  return Number.isFinite(across) && Math.abs(across - down) <= slack
    ? across
    : null;
};

const frameFor = (el: Element, position: string): Frame | null => {
  const holder = holderFor(el, position);

  if (holder === null) {
    const fixed = position === "fixed";

    return {
      by: zoomOf(el),
      x: fixed ? 0 : -WIN.scrollX,
      y: fixed ? 0 : -WIN.scrollY,
    };
  }

  const by = scaleOf(holder);

  if (by === null || getComputedStyle(holder).display === "inline") {
    return null;
  }

  const { left, top } = holder.getBoundingClientRect();

  return {
    by,
    x: left + (holder.clientLeft - holder.scrollLeft) * by,
    y: top + (holder.clientTop - holder.scrollTop) * by,
  };
};

const sizeIn = (style: CSSStyleDeclaration): readonly [number, number] => {
  const size = pixelsOf(style.fontSize);
  const [width, height] = sizeOfPseudo(style);

  return [width || size, height || size];
};

const centerOf = (
  el: Element,
  style: CSSStyleDeclaration,
  [width, height]: readonly [number, number]
): { by: number; x: number; y: number } | null => {
  const box = el.getBoundingClientRect();
  const free = OUT_OF_FLOW.has(style.position);
  const frame = free
    ? frameFor(el, style.position)
    : { by: scaleOf(el) ?? 1, x: 0, y: 0 };

  if (frame === null || hasDepth(style)) {
    return null;
  }

  const { by } = frame;
  const moved = new DOMPoint(width / 2, height / 2).matrixTransform(
    shapeOf(style, width, height)
  );
  const middle = [box.left + box.width / 2, box.top + box.height / 2] as const;

  const at = (
    inset: string,
    margin: string,
    [start, center, to, half]: readonly [number, number, number, number]
  ): number => {
    const offset = leadingNumber(inset);

    if (!free) {
      return (
        center +
        (to - half + (style.position === "relative" ? pixelsOf(inset) : 0)) * by
      );
    }

    return Number.isNaN(offset)
      ? center + (to - half) * by
      : start + (offset + pixelsOf(margin) + to) * by;
  };

  return {
    by,
    x: at(style.left, style.marginLeft, [
      frame.x,
      middle[0],
      moved.x,
      width / 2,
    ]),
    y: at(style.top, style.marginTop, [
      frame.y,
      middle[1],
      moved.y,
      height / 2,
    ]),
  };
};

const seatedIn = (glyph: DOMRect, box: DOMRect): Seated => {
  const x = glyph.left + glyph.width / 2;
  const y = glyph.top + glyph.height / 2;

  if (x >= box.left && x <= box.right && y >= box.top && y <= box.bottom) {
    return "in";
  }

  return glyph.right <= box.left ||
    glyph.left >= box.right ||
    glyph.bottom <= box.top ||
    glyph.top >= box.bottom
    ? "out"
    : "unsure";
};

const shrunk = (style: CSSStyleDeclaration): boolean => {
  const { m11, m12, m21, m22 } = shapeOf(style, 0, 0);

  return (
    Math.hypot(m11, m12) < EVEN ||
    Math.hypot(m21, m22) < EVEN ||
    (style.overflow !== "visible" &&
      (leadingNumber(style.width) === 0 || leadingNumber(style.height) === 0))
  );
};

const pushed = (
  style: CSSStyleDeclaration,
  { height, width }: DOMRect
): boolean =>
  !OUT_OF_FLOW.has(style.position) &&
  (Math.abs(pixelsOf(style.marginLeft) - pixelsOf(style.marginRight)) * 2 >=
    width ||
    Math.abs(pixelsOf(style.marginTop) - pixelsOf(style.marginBottom)) * 2 >=
      height);

const seatedPseudo = (el: Element, style: CSSStyleDeclaration): Seated => {
  const box = el.getBoundingClientRect();

  if (
    leadingNumber(style.fontSize) === 0 ||
    Math.abs(pixelsOf(style.textIndent)) >= Math.max(box.width, 1) ||
    shrunk(style)
  ) {
    return "out";
  }

  const size = sizeIn(style);
  const center = centerOf(el, style, size);

  if (center === null || style.clipPath !== "none" || pushed(style, box)) {
    return "unsure";
  }

  const width = size[0] * center.by;
  const height = size[1] * center.by;

  return seatedIn(
    new DOMRect(center.x - width / 2, center.y - height / 2, width, height),
    box
  );
};

export type { Seated };
export { seatedIn, seatedPseudo };
