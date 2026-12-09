import type { RuleContext } from "../types";
import { parseColor } from "./color";
import { upright } from "./cover";
import { tagOf } from "./dom";
import { flatParentOf } from "./el";
import { leadingNumber } from "./number";

type Slice = { height: number; width: number; x: number; y: number };

const PROBE = 256;

const MAX_PIXELS = 4_194_304;

const ALPHA = 3;

const SIDES = ["top", "right", "bottom", "left"] as const;

const widthOf = (s: CSSStyleDeclaration, part: string): number =>
  leadingNumber(s.getPropertyValue(part)) || 0;

const scratchOf = (
  width: number,
  height: number
): CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null => {
  if (typeof OffscreenCanvas === "function") {
    return new OffscreenCanvas(width, height).getContext("2d", {
      willReadFrequently: true,
    });
  }

  const canvas = document.createElement("canvas");

  canvas.width = width;
  canvas.height = height;

  return canvas.getContext("2d", { willReadFrequently: true });
};

const inked = (data: Uint8ClampedArray): boolean => {
  for (let at = ALPHA; at < data.length; at += 4) {
    if ((data[at] ?? 0) > 0) {
      return true;
    }
  }

  return false;
};

const readInk = (
  canvas: HTMLCanvasElement,
  { height, width, x, y }: Slice,
  scale: number
): boolean | null => {
  const wide = Math.max(1, Math.ceil(width * scale));
  const tall = Math.max(1, Math.ceil(height * scale));

  try {
    const paint = scratchOf(wide, tall);

    if (paint === null) {
      return null;
    }

    paint.imageSmoothingQuality = "high";
    paint.drawImage(canvas, x, y, width, height, 0, 0, wide, tall);

    return inked(paint.getImageData(0, 0, wide, tall).data);
  } catch {
    return null;
  }
};

const drawnAnywhere = (
  canvas: HTMLCanvasElement,
  ctx: RuleContext
): boolean => {
  const known = ctx.pass(
    "canvas:drawn",
    () => new Map<HTMLCanvasElement, boolean>()
  );
  let drawn = known.get(canvas);

  if (drawn === undefined) {
    const { height, width } = canvas;
    const whole = { height, width, x: 0, y: 0 };

    drawn =
      readInk(canvas, whole, Math.min(1, PROBE / Math.max(width, height))) ===
        true ||
      (width * height <= MAX_PIXELS && readInk(canvas, whole, 1) === true);

    known.set(canvas, drawn);
  }

  return drawn;
};

const isCanvas = (el: Element): el is HTMLCanvasElement =>
  tagOf(el) === "canvas" && "getContext" in el;

const bare = (s: CSSStyleDeclaration): boolean =>
  s.filter === "none" &&
  (s.backdropFilter ?? "none") === "none" &&
  s.boxShadow === "none" &&
  s.backgroundImage === "none" &&
  parseColor(s.backgroundColor)?.rgba.a === 0 &&
  (s.objectFit === "fill" || s.objectFit === "") &&
  (s.outlineStyle === "none" || widthOf(s, "outline-width") === 0) &&
  SIDES.every((side) => widthOf(s, `border-${side}-width`) === 0);

const plainReach = (canvas: Element, text: Element): boolean => {
  for (
    let at = flatParentOf(canvas);
    at !== null && !at.contains(text);
    at = flatParentOf(at)
  ) {
    if (getComputedStyle(at).filter !== "none") {
      return false;
    }
  }

  return true;
};

const sliceUnder = (
  canvas: HTMLCanvasElement,
  s: CSSStyleDeclaration,
  text: DOMRect
): Slice | null => {
  const box = canvas.getBoundingClientRect();
  const left = box.left + widthOf(s, "padding-left");
  const top = box.top + widthOf(s, "padding-top");
  const inner =
    box.width - widthOf(s, "padding-left") - widthOf(s, "padding-right");
  const tall =
    box.height - widthOf(s, "padding-top") - widthOf(s, "padding-bottom");

  if (inner <= 0 || tall <= 0) {
    return null;
  }

  const sx = canvas.width / inner;
  const sy = canvas.height / tall;
  const x = Math.max(0, Math.floor((text.left - left) * sx) - 1);
  const y = Math.max(0, Math.floor((text.top - top) * sy) - 1);
  const right = Math.min(canvas.width, Math.ceil((text.right - left) * sx) + 1);
  const bottom = Math.min(
    canvas.height,
    Math.ceil((text.bottom - top) * sy) + 1
  );

  return right > x && bottom > y
    ? { height: bottom - y, width: right - x, x, y }
    : null;
};

const canvasBlank = (
  node: Element,
  style: CSSStyleDeclaration,
  text: { el: Element; rect: DOMRect },
  ctx: RuleContext
): boolean | null => {
  if (
    !isCanvas(node) ||
    !bare(style) ||
    !upright(node) ||
    !plainReach(node, text.el)
  ) {
    return null;
  }

  const slice =
    node.width * node.height === 0 ? null : sliceUnder(node, style, text.rect);

  if (slice === null) {
    return true;
  }

  return readInk(node, slice, 1) === false && drawnAnywhere(node, ctx);
};

export { canvasBlank };
