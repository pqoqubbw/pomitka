import { checkVisibilityOf, flatParentOf } from "./el";
import { canClip, escapeOf, holds } from "./holds";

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

const reachOf = (part: Element, rect: DOMRect): Area | null => {
  const style = getComputedStyle(part);
  const parent = flatParentOf(part);

  return parent === null ||
    style.pointerEvents === "none" ||
    style.zIndex.startsWith("-") ||
    !checkVisibilityOf(part, { visibilityProperty: true })
    ? null
    : cutToClips(parent, rect, style.position);
};

const largestPart = (el: Element, nested: string): Area | null => {
  const { height, width } = el.getBoundingClientRect();
  let side = Math.min(height, width);
  let best: Area | null = null;

  if (side >= LIMIT || el.childElementCount === 0) {
    return null;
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

    if (reach !== null && sideOf(reach) > side + ROUND) {
      best = reach;
      side = sideOf(reach);
    }
  }

  return best;
};

export { cutToClips, largestPart };
