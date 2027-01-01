import { cutAway } from "./dom";
import { checkVisibilityOf, flatParentOf } from "./el";
import { canClip, escapeOf, holds } from "./holds";
import { hasPrefix } from "./native";

type Area = { h: number; w: number; x: number; y: number };

const SCROLLING = new Set(["auto", "scroll"]);

const LIMIT = 48;

const MAX_PARTS = 100;

const ROUND = 0.05;

const cutToClips = (el: Element, area: DOMRect, position: string): Area => {
  let { bottom, left, right, top } = area;
  let escape = position;

  for (let node: Element | null = el; node; node = flatParentOf(node)) {
    const style = getComputedStyle(node);

    if (!holds(escape, style)) {
      continue;
    }

    if (SCROLLING.has(style.overflowX) || SCROLLING.has(style.overflowY)) {
      const rect = node.getBoundingClientRect();

      if (style.overflowX === "hidden") {
        left = Math.max(left, rect.left);
        right = Math.min(right, rect.right);
      }

      if (style.overflowY === "hidden") {
        bottom = Math.min(bottom, rect.bottom);
        top = Math.max(top, rect.top);
      }

      break;
    }

    escape = escapeOf(style);

    if (
      canClip(node, style) &&
      (style.overflowX !== "visible" || style.overflowY !== "visible")
    ) {
      const rect = node.getBoundingClientRect();

      bottom = Math.min(bottom, rect.bottom);
      left = Math.max(left, rect.left);
      right = Math.min(right, rect.right);
      top = Math.max(top, rect.top);
    }
  }

  return { h: bottom - top, w: right - left, x: left, y: top };
};

const sideOf = ({ h, w }: Area): number => Math.min(h, w);

const touches = (a: Area, b: Area): boolean =>
  a.x <= b.x + b.w + ROUND &&
  b.x <= a.x + a.w + ROUND &&
  a.y <= b.y + b.h + ROUND &&
  b.y <= a.y + a.h + ROUND;

const holdsAll = (outer: Area, inner: Area): boolean =>
  outer.x <= inner.x + ROUND &&
  outer.y <= inner.y + ROUND &&
  outer.x + outer.w >= inner.x + inner.w - ROUND &&
  outer.y + outer.h >= inner.y + inner.h - ROUND;

const areaOf = ({ height, width, x, y }: DOMRect): Area => ({
  h: height,
  w: width,
  x,
  y,
});

const reachOf = (part: Element, rect: DOMRect): Area | null => {
  const style = getComputedStyle(part);
  const parent = flatParentOf(part);

  return parent === null ||
    style.pointerEvents === "none" ||
    hasPrefix(style.zIndex, "-") ||
    !checkVisibilityOf(part, { visibilityProperty: true }) ||
    cutAway(part)
    ? null
    : cutToClips(parent, rect, style.position);
};

const belongs = (part: Element, reach: Area, own: Area): boolean =>
  checkVisibilityOf(part, { opacityProperty: true })
    ? touches(reach, own)
    : holdsAll(reach, own);

const withPart = (own: Area, part: Area): Area => {
  const both = {
    ...own,
    h: Math.max(own.h, part.h),
    w: Math.max(own.w, part.w),
  };

  return sideOf(both) > sideOf(part) + ROUND ? part : both;
};

const tapSize = (el: Element, own: Area, nested: string): Area => {
  const box = areaOf(el.getBoundingClientRect());
  let side = sideOf(own);
  let best: Area | null = null;

  if (side >= LIMIT || el.childElementCount === 0) {
    return own;
  }

  for (const part of [...el.querySelectorAll("*")].slice(0, MAX_PARTS)) {
    const rect = part.getBoundingClientRect();

    if (
      Math.min(rect.height, rect.width) <= side + ROUND ||
      part.closest(nested) !== el
    ) {
      continue;
    }

    const reach = reachOf(part, rect);

    if (
      reach !== null &&
      sideOf(reach) > side + ROUND &&
      belongs(part, reach, box)
    ) {
      best = reach;
      side = sideOf(reach);
    }
  }

  return best === null ? own : withPart(own, best);
};

export { cutToClips, tapSize };
