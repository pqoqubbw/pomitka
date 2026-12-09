import type { RuleContext } from "../types";
import { parseColor } from "./color";
import { upright } from "./cover";
import { tagOf } from "./dom";
import { flatParentOf } from "./el";
import { leadingNumber } from "./number";

type Bitmap = { data: Uint8ClampedArray; height: number; width: number };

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

const readBitmap = (canvas: HTMLCanvasElement): Bitmap | null => {
  const { height, width } = canvas;

  if (width * height > MAX_PIXELS) {
    return null;
  }

  try {
    const paint = scratchOf(width, height);

    if (paint === null) {
      return null;
    }

    paint.drawImage(canvas, 0, 0);

    const { data } = paint.getImageData(0, 0, width, height);

    return inked(data) ? { data, height, width } : null;
  } catch {
    return null;
  }
};

const bitmapOf = (
  canvas: HTMLCanvasElement,
  ctx: RuleContext
): Bitmap | null => {
  const known = ctx.pass(
    "canvas:bitmaps",
    () => new Map<HTMLCanvasElement, Bitmap | null>()
  );

  if (!known.has(canvas)) {
    known.set(canvas, readBitmap(canvas));
  }

  return known.get(canvas) ?? null;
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

const blankUnder = (
  { data, height, width }: Bitmap,
  canvas: Element,
  s: CSSStyleDeclaration,
  text: DOMRect
): boolean => {
  const box = canvas.getBoundingClientRect();
  const left = box.left + widthOf(s, "padding-left");
  const top = box.top + widthOf(s, "padding-top");
  const inner =
    box.width - widthOf(s, "padding-left") - widthOf(s, "padding-right");
  const tall =
    box.height - widthOf(s, "padding-top") - widthOf(s, "padding-bottom");

  if (inner <= 0 || tall <= 0) {
    return true;
  }

  const sx = width / inner;
  const sy = height / tall;
  const x0 = Math.max(0, Math.floor((text.left - left) * sx) - 1);
  const x1 = Math.min(width, Math.ceil((text.right - left) * sx) + 1);
  const y0 = Math.max(0, Math.floor((text.top - top) * sy) - 1);
  const y1 = Math.min(height, Math.ceil((text.bottom - top) * sy) + 1);

  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      if ((data[(y * width + x) * 4 + ALPHA] ?? 0) > 0) {
        return false;
      }
    }
  }

  return true;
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

  const bitmap = bitmapOf(node, ctx);

  return bitmap === null ? false : blankUnder(bitmap, node, style, text.rect);
};

export { canvasBlank };
