import { parseColor } from "./color";
import { DOC } from "./doc";
import { tagOf } from "./dom";
import { flatParentOf, isTextNode } from "./el";
import { inertFilter } from "./fills";
import { PSEUDOS } from "./keywords";
import { leadingNumber } from "./number";
import { MEDIA, paintsBefore } from "./order";

const UPRIGHT = /^(?:none|matrix\([\d.e-]+, 0, 0, [\d.e-]+, [^,]+, [^,]+\))$/u;

const BOXES = new Set([
  "block",
  "flex",
  "flow-root",
  "grid",
  "inline-block",
  "inline-flex",
  "inline-grid",
  "list-item",
]);

const NONE = new Set(["", "none"]);

const ROUND = new Set(["", "round", "superellipse(1)"]);

const holdsStill = (el: Element): boolean =>
  el
    .getAnimations()
    .every(
      (animation) =>
        animation instanceof CSSTransition || animation.playState === "finished"
    );

const sitsFlat = (el: Element, style: CSSStyleDeclaration): boolean =>
  style.opacity === "1" &&
  inertFilter(style.filter) &&
  style.mixBlendMode === "normal" &&
  NONE.has(style.clipPath) &&
  NONE.has(style.maskImage) &&
  NONE.has(style.rotate) &&
  UPRIGHT.test(style.transform) &&
  holdsStill(el);

type Radius = { x: number; y: number };

const lengthOf = (value: string, size: number, zoom: number): number =>
  value.endsWith("%")
    ? (leadingNumber(value) / 100) * size
    : leadingNumber(value) * zoom;

const radiusOf = (
  value: string,
  box: DOMRect,
  { offsetHeight, offsetWidth }: HTMLElement
): Radius => {
  const [x = "0", y = x] = value.split(" ");

  return {
    x: lengthOf(x, box.width, box.width / offsetWidth),
    y: lengthOf(y, box.height, box.height / offsetHeight),
  };
};

const holdsCorner = (
  { x, y }: Radius,
  fit: number,
  across: number,
  down: number
): boolean =>
  across >= 0 &&
  down >= 0 &&
  (across >= x * fit ||
    down >= y * fit ||
    Math.hypot(1 - across / (x * fit), 1 - down / (y * fit)) <= 1);

const holdsRect = (
  node: HTMLElement,
  style: CSSStyleDeclaration,
  rect: DOMRect
): boolean => {
  const box = node.getBoundingClientRect();
  const [topLeft, topRight, bottomRight, bottomLeft] = [
    style.borderTopLeftRadius,
    style.borderTopRightRadius,
    style.borderBottomRightRadius,
    style.borderBottomLeftRadius,
  ].map((value) => radiusOf(value, box, node));

  if (!topLeft || !topRight || !bottomRight || !bottomLeft) {
    return false;
  }

  const fit = Math.min(
    1,
    box.width / (topLeft.x + topRight.x),
    box.width / (bottomLeft.x + bottomRight.x),
    box.height / (topLeft.y + bottomLeft.y),
    box.height / (topRight.y + bottomRight.y)
  );
  const left = rect.left - box.left;
  const right = box.right - rect.right;
  const top = rect.top - box.top;
  const bottom = box.bottom - rect.bottom;

  return (
    holdsCorner(topLeft, fit, left, top) &&
    holdsCorner(topRight, fit, right, top) &&
    holdsCorner(bottomRight, fit, right, bottom) &&
    holdsCorner(bottomLeft, fit, left, bottom)
  );
};

const isPlate = (
  node: Element,
  style: CSSStyleDeclaration,
  rect: DOMRect
): boolean =>
  node instanceof HTMLElement &&
  parseColor(style.backgroundColor)?.rgba.a === 1 &&
  tagOf(node) !== "fieldset" &&
  BOXES.has(style.display) &&
  style.visibility === "visible" &&
  style.backgroundClip === "border-box" &&
  ROUND.has(style.getPropertyValue("corner-shape")) &&
  holdsRect(node, style, rect);

const drawnRect = (el: Element, rect: DOMRect): DOMRect => {
  if (tagOf(el) !== "svg" || getComputedStyle(el).overflow === "hidden") {
    return rect;
  }

  const rects = [
    rect,
    ...[...el.querySelectorAll("*")].map((part) =>
      part.getBoundingClientRect()
    ),
  ].filter(({ height, width }) => height > 0 || width > 0);
  const left = Math.min(...rects.map((part) => part.left));
  const top = Math.min(...rects.map((part) => part.top));

  return new DOMRect(
    left,
    top,
    Math.max(...rects.map((part) => part.right)) - left,
    Math.max(...rects.map((part) => part.bottom)) - top
  );
};

const plateUnder = (el: Element, rect: DOMRect): Element | null => {
  const page = new Set<Element | null>([
    DOC.documentElement(document),
    DOC.body(document),
  ]);
  const drawn = drawnRect(el, rect);
  let plate: Element | null = null;
  let loose = false;

  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    const style = getComputedStyle(at);

    if (!sitsFlat(at, style)) {
      return null;
    }

    if (plate === null && !page.has(at)) {
      const held = style.position !== "static";

      if (isPlate(at, style, drawn)) {
        if (loose && !held) {
          return null;
        }

        plate = at;
      } else if (style.position === "fixed" || style.zIndex.startsWith("-")) {
        return null;
      } else if (held) {
        loose = style.position === "absolute";
      }
    }
  }

  return plate;
};

const underPlate = (
  node: Element,
  style: CSSStyleDeclaration,
  plate: Element | null
): boolean =>
  plate !== null &&
  plate !== node &&
  style.outlineStyle === "none" &&
  [...node.childNodes].every(
    (child) => !isTextNode(child) || (child.nodeValue ?? "").trim() === ""
  ) &&
  ((MEDIA.has(tagOf(node)) && tagOf(node) !== "picture") ||
    PSEUDOS.every(
      (pseudo) => getComputedStyle(node, pseudo).content === "none"
    )) &&
  paintsBefore(node, plate);

export { plateUnder, underPlate };
