import { parseColor } from "./color";
import { DOC } from "./doc";
import { tagOf } from "./dom";
import { flatParentOf, holdsFlat, isTextNode } from "./el";
import { inertFilter } from "./fills";
import { opaqueGradient } from "./hull";
import { PSEUDOS, SIDES } from "./keywords";
import { contextOf, fontOf } from "./meter";
import { hasPrefix, hasSuffix } from "./native";
import { leadingNumber } from "./number";
import { MEDIA, commonOf, paintsBefore, paintsBetween } from "./order";

const UPRIGHT = /^(?:none|matrix\([\d.]+, 0, 0, [\d.]+, [^,]+, [^,]+\))$/u;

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

const SCROLLS = /auto|scroll/u;

const FLATTENS = new Set(["auto", "hidden", "scroll"]);

const ROUND = new Set(["", "round", "superellipse(1)"]);

const holdsStill = (el: Element): boolean =>
  el
    .getAnimations()
    .every(
      (animation) =>
        animation instanceof CSSTransition ||
        (animation.playState === "finished" &&
          animation.timeline === document.timeline)
    );

const plain = (style: CSSStyleDeclaration, name: string): boolean =>
  NONE.has(style.getPropertyValue(name));

const sitsFlat = (el: Element, style: CSSStyleDeclaration): boolean =>
  style.opacity === "1" &&
  inertFilter(style.filter) &&
  style.mixBlendMode === "normal" &&
  NONE.has(style.clipPath) &&
  NONE.has(style.maskImage) &&
  NONE.has(style.rotate) &&
  !style.scale.includes("-") &&
  UPRIGHT.test(style.transform) &&
  (style.transformStyle !== "preserve-3d" ||
    (FLATTENS.has(style.overflowX) && tagOf(el) !== "body")) &&
  plain(style, "offset-path") &&
  holdsStill(el);

type Drawing = { el: Element; pseudo: "::before" | "::after" | null };

type Radius = { x: number; y: number };

const lengthOf = (value: string, size: number, zoom: number): number =>
  hasSuffix(value, "%")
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
  tagOf(node) !== "fieldset" &&
  node.getClientRects().length === 1 &&
  BOXES.has(style.display) &&
  style.visibility === "visible" &&
  style.backgroundClip === "border-box" &&
  ROUND.has(style.getPropertyValue("corner-shape")) &&
  holdsRect(node, style, rect);

const isFilled = (style: CSSStyleDeclaration): boolean =>
  parseColor(style.backgroundColor)?.rgba.a === 1;

const union = (rects: readonly DOMRect[], around: number): DOMRect => {
  const left = Math.min(...rects.map((rect) => rect.left)) - around;
  const top = Math.min(...rects.map((rect) => rect.top)) - around;

  return new DOMRect(
    left,
    top,
    Math.max(...rects.map((rect) => rect.right)) + around - left,
    Math.max(...rects.map((rect) => rect.bottom)) + around - top
  );
};

const strokeOf = (part: Element): number => {
  if (!(part instanceof SVGGraphicsElement)) {
    return 0;
  }

  const { stroke, strokeWidth } = getComputedStyle(part);
  const frame = part.getScreenCTM();

  return stroke === "none" || frame === null
    ? 0
    : leadingNumber(strokeWidth) * Math.hypot(frame.a, frame.b);
};

const drawnBySvg = (el: Element, rect: DOMRect): DOMRect => {
  if (getComputedStyle(el).overflow === "hidden") {
    return rect;
  }

  const parts = [...el.querySelectorAll("*")];
  const rects = parts
    .map((part) => part.getBoundingClientRect())
    .filter(({ height, width }) => height > 0 || width > 0);

  return union([rect, ...rects], Math.max(0, ...parts.map(strokeOf)));
};

const MARK = /^["'](?<mark>[^"'\\])["']$/u;

const TYPE = [
  "font-family",
  "font-size",
  "font-style",
  "font-weight",
  "line-height",
];

const SPREAD = 1;

const centersLine = (
  host: CSSStyleDeclaration,
  style: CSSStyleDeclaration
): boolean =>
  style.display === "inline" &&
  style.verticalAlign === "baseline" &&
  style.textTransform === "none" &&
  host.textAlign === "center" &&
  host.writingMode === "horizontal-tb" &&
  host.textIndent === "0px" &&
  host.letterSpacing === "normal" &&
  TYPE.every(
    (name) => host.getPropertyValue(name) === style.getPropertyValue(name)
  ) &&
  SIDES.every(
    (side) =>
      leadingNumber(style.getPropertyValue(`padding-${side}`)) === 0 &&
      leadingNumber(style.getPropertyValue(`margin-${side}`)) === 0
  );

const drawsOnly = ({ el, pseudo }: Drawing): boolean =>
  el.childElementCount === 0 &&
  (el.textContent ?? "").trim() === "" &&
  PSEUDOS.every(
    (other) =>
      other === pseudo || getComputedStyle(el, other).content === "none"
  );

const inkInMiddle = (
  drawing: Drawing,
  style: CSSStyleDeclaration,
  rect: DOMRect
): DOMRect | null => {
  const { el } = drawing;
  const host = getComputedStyle(el);
  const context = contextOf(document);
  const mark = MARK.exec(style.content)?.groups?.mark;
  const line = leadingNumber(host.lineHeight);
  const [top = 0, right = 0, bottom = 0, left = 0] = SIDES.map(
    (side) =>
      leadingNumber(host.getPropertyValue(`padding-${side}`)) +
      leadingNumber(host.getPropertyValue(`border-${side}-width`))
  );

  if (
    context === null ||
    mark === undefined ||
    !(el instanceof HTMLElement) ||
    !centersLine(host, style) ||
    !drawsOnly(drawing) ||
    Math.abs(rect.width - el.offsetWidth) > SPREAD ||
    Math.abs(rect.height - top - bottom - line) > SPREAD
  ) {
    return null;
  }

  const font = fontOf(style);

  if (!DOC.fonts(el.ownerDocument).check(font, mark)) {
    return null;
  }

  context.font = font;

  const {
    actualBoundingBoxAscent: above,
    actualBoundingBoxDescent: below,
    actualBoundingBoxLeft: before,
    actualBoundingBoxRight: after,
    fontBoundingBoxAscent: up,
    fontBoundingBoxDescent: down,
    width,
  } = context.measureText(mark);

  if (width > rect.width - left - right) {
    return null;
  }

  const start = (rect.left + left + rect.right - right - width) / 2;
  const base = rect.top + top + (line - up - down) / 2 + up;

  return union(
    [new DOMRect(start - before, base - above, before + after, above + below)],
    SPREAD
  );
};

const drawnByGlyph = (
  { el, pseudo }: Drawing,
  rect: DOMRect
): DOMRect | null => {
  const style = getComputedStyle(el, pseudo);

  if (
    !["relative", "static"].includes(style.position) ||
    !["top", "right", "bottom", "left"].every((side) =>
      ["0px", "auto"].includes(style.getPropertyValue(side))
    ) ||
    !["transform", "translate", "scale", "rotate", "offset-path"].every(
      (name) => plain(style, name)
    )
  ) {
    return null;
  }

  const ink = inkInMiddle({ el, pseudo }, style, rect);

  if (ink !== null) {
    return ink;
  }

  const size = leadingNumber(style.fontSize);

  return union(
    [
      rect,
      new DOMRect(
        (rect.left + rect.right - size) / 2,
        (rect.top + rect.bottom - size) / 2,
        size,
        size
      ),
    ],
    0
  );
};

const drawnRect = (drawing: Drawing, rect: DOMRect): DOMRect | null => {
  if (drawing.pseudo !== null) {
    return drawnByGlyph(drawing, rect);
  }

  return tagOf(drawing.el) === "svg" ? drawnBySvg(drawing.el, rect) : rect;
};

const isGround = (style: CSSStyleDeclaration): boolean =>
  isFilled(style) || opaqueGradient(style);

const isSheer = (style: CSSStyleDeclaration): boolean => {
  const alpha = parseColor(style.backgroundColor)?.rgba.a ?? 0;

  return style.backgroundImage === "none" && alpha > 0 && alpha < 1;
};

const plateUnder = (
  drawing: Drawing,
  rect: DOMRect,
  fits: (style: CSSStyleDeclaration) => boolean = isGround
): Element | null => {
  const page = new Set<Element | null>([
    DOC.documentElement(document),
    DOC.body(document),
  ]);
  const drawn = drawnRect(drawing, rect);
  let plate: Element | null = null;
  let loose = false;

  if (drawn === null) {
    return null;
  }

  for (let at: Element | null = drawing.el; at; at = flatParentOf(at)) {
    const style = getComputedStyle(at);

    if (!sitsFlat(at, style)) {
      return null;
    }

    if (plate === null && !page.has(at)) {
      const held = style.position !== "static";

      if (fits(style) && isPlate(at, style, drawn)) {
        if (loose && !held) {
          return null;
        }

        plate = at;
      } else if (style.position === "fixed" || hasPrefix(style.zIndex, "-")) {
        return null;
      } else if (held) {
        loose = style.position === "absolute";
      }
    }
  }

  return plate;
};

const FIELDS = new Set(["input", "meter", "progress", "select", "textarea"]);

const keepsOrder = (node: Element, plate: Element): boolean => {
  for (
    let at: Element | null = node;
    at && !holdsFlat(at, plate);
    at = flatParentOf(at)
  ) {
    const style = getComputedStyle(at);

    if (
      !holdsStill(at) ||
      !plain(style, "offset-path") ||
      !plain(style, "-webkit-box-reflect")
    ) {
      return false;
    }
  }

  return true;
};

const underPlate = (
  node: Element,
  style: CSSStyleDeclaration,
  plate: Element | null
): boolean =>
  plate !== null &&
  plate !== node &&
  !FIELDS.has(tagOf(node)) &&
  style.outlineStyle === "none" &&
  (getComputedStyle(plate).position !== "static" ||
    [...node.childNodes].every(
      (child) => !isTextNode(child) || (child.nodeValue ?? "").trim() === ""
    )) &&
  ((MEDIA.has(tagOf(node)) && tagOf(node) !== "picture") ||
    PSEUDOS.every(
      (pseudo) => getComputedStyle(node, pseudo).content === "none"
    )) &&
  paintsBefore(node, plate) &&
  keepsOrder(node, plate);

const PINNED = new Set(["fixed", "sticky"]);

const holdsBoth = (outer: DOMRect, inner: DOMRect): boolean =>
  outer.left <= inner.left &&
  outer.right >= inner.right &&
  outer.top <= inner.top &&
  outer.bottom >= inner.bottom;

const ridesIn = (from: Element, top: Element, rect: DOMRect): boolean => {
  for (
    let at: Element | null = from;
    at !== null && at !== top;
    at = flatParentOf(at)
  ) {
    const style = getComputedStyle(at);
    const open = style.overflowX === "visible" && style.overflowY === "visible";

    if (
      PINNED.has(style.position) ||
      !sitsFlat(at, style) ||
      (at !== from &&
        !open &&
        (SCROLLS.test(style.overflow) ||
          !holdsBoth(at.getBoundingClientRect(), rect)))
    ) {
      return false;
    }
  }

  return true;
};

const steadyAbove = (top: Element): boolean => {
  for (let at: Element | null = top; at !== null; at = flatParentOf(at)) {
    if (!sitsFlat(at, getComputedStyle(at))) {
      return false;
    }
  }

  return true;
};

type Floor = { el: Element; top: Element };

const floorUnder = (
  drawing: Drawing,
  rect: DOMRect,
  painters: readonly Element[]
): Floor | null => {
  const drawn = drawnRect(drawing, rect);
  let floor: Floor | null = null;

  if (drawn === null) {
    return null;
  }

  for (const el of painters) {
    const style = getComputedStyle(el);

    if (
      style.backgroundImage === "none" &&
      isFilled(style) &&
      isPlate(el, style, drawn) &&
      (floor === null || paintsBefore(floor.el, el)) &&
      paintsBetween(el, drawing.el, null)
    ) {
      const top = commonOf(el, drawing.el);

      if (
        top !== null &&
        ridesIn(el, top, drawn) &&
        ridesIn(drawing.el, top, drawn)
      ) {
        floor = { el, top };
      }
    }
  }

  return floor !== null && steadyAbove(floor.top) ? floor : null;
};

export type { Floor };
export { floorUnder, isSheer, plateUnder, underPlate };
