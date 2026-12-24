import type { RuleContext } from "../types";
import { parseColor } from "./color";
import { upright } from "./cover";
import { tagOf } from "./dom";
import { flatParentOf } from "./el";
import { visibleShadow } from "./fills";
import { SIDES } from "./keywords";
import { recheckLater } from "./later";
import { leadingNumber } from "./number";
import { freshPaint } from "./scratch";
import type { Paint } from "./scratch";
import { signed } from "./sign";

type Slice = { height: number; width: number; x: number; y: number };

type Print = { drawn: boolean; sign: number };

type Area = {
  failed: boolean;
  first: number;
  reads: number;
  sign: number;
};

type Watch = {
  areas: WeakMap<Element, Map<string, Area>>;
  moving: boolean;
  sign: number;
};

const PROBE = 256;

const MAX_PIXELS = 2_097_152;

const STILL_AT: readonly number[] = [250, 1000];

const MOVING_AT: readonly number[] = [1000, 2000];

const MARGIN = 24;

const ALPHA = 3;

const ALPHA_WORD = 16_777_216;

const WATCHES = new WeakMap<RuleContext, WeakMap<HTMLCanvasElement, Watch>>();

const widthOf = (s: CSSStyleDeclaration, part: string): number =>
  leadingNumber(s.getPropertyValue(part)) || 0;

const paintOf = (
  width: number,
  height: number,
  ctx: RuleContext
): Paint | null => {
  const paint = ctx.pass("canvas:scratch", freshPaint);

  if (paint === null) {
    return null;
  }

  const { canvas } = paint;

  if (canvas.width < width || canvas.height < height) {
    canvas.width = Math.max(canvas.width, width);
    canvas.height = Math.max(canvas.height, height);
  } else {
    paint.clearRect(0, 0, width, height);
  }

  paint.imageSmoothingQuality = "high";

  return paint;
};

const pixelsOf = (
  canvas: HTMLCanvasElement,
  { height, width, x, y }: Slice,
  scale: number,
  ctx: RuleContext
): Uint8ClampedArray | null => {
  const wide = Math.max(1, Math.ceil(width * scale));
  const tall = Math.max(1, Math.ceil(height * scale));

  try {
    const paint = paintOf(wide, tall, ctx);

    if (paint === null) {
      return null;
    }

    paint.drawImage(canvas, x, y, width, height, 0, 0, wide, tall);

    return paint.getImageData(0, 0, wide, tall).data;
  } catch {
    return null;
  }
};

const inked = (data: Uint8ClampedArray): boolean => {
  for (let at = ALPHA; at < data.length; at += 4) {
    if ((data[at] ?? 0) > 0) {
      return true;
    }
  }

  return false;
};

const printFrom = (data: Uint8ClampedArray): Print => {
  const words = new Uint32Array(
    data.buffer,
    data.byteOffset,
    data.byteLength / 4
  );
  const { length } = words;
  let sign = length;
  let top = 0;

  for (let at = 0; at < length; at += 1) {
    const word = words[at] ?? 0;

    sign = signed(sign, word);
    top = Math.max(top, word);
  }

  return { drawn: top >= ALPHA_WORD, sign };
};

const printOf = (canvas: HTMLCanvasElement, ctx: RuleContext): Print | null => {
  const known = ctx.pass(
    "canvas:prints",
    () => new Map<HTMLCanvasElement, Print | null>()
  );

  if (known.has(canvas)) {
    return known.get(canvas) ?? null;
  }

  const { height, width } = canvas;
  const whole = { height, width, x: 0, y: 0 };
  const data =
    width * height <= MAX_PIXELS
      ? pixelsOf(canvas, whole, 1, ctx)
      : pixelsOf(canvas, whole, PROBE / Math.max(width, height), ctx);
  const print = data === null ? null : printFrom(data);

  known.set(canvas, print);

  return print;
};

const watchOf = (
  canvas: HTMLCanvasElement,
  sign: number,
  ctx: RuleContext
): Watch => {
  let watches = WATCHES.get(ctx);

  if (watches === undefined) {
    watches = new WeakMap();
    WATCHES.set(ctx, watches);
  }

  const watch = watches.get(canvas);

  if (watch === undefined) {
    const fresh = {
      areas: new WeakMap<Element, Map<string, Area>>(),
      moving: false,
      sign,
    };

    watches.set(canvas, fresh);

    return fresh;
  }

  if (watch.sign !== sign) {
    watch.moving = true;
    watch.sign = sign;
  }

  return watch;
};

const steady = (
  watch: Watch,
  { el, owner }: { el: Element; owner: Element },
  { key, sign }: { key: string; sign: number },
  ctx: RuleContext
): boolean => {
  const now = performance.now();
  const plan = watch.moving ? MOVING_AT : STILL_AT;
  let areas = watch.areas.get(el);

  if (areas === undefined) {
    areas = new Map();
    watch.areas.set(el, areas);
  }

  const area = areas.get(key);

  if (area === undefined) {
    areas.set(key, { failed: false, first: now, reads: 1, sign });
    recheckLater(ctx, plan[0] ?? 0, owner);

    return false;
  }

  if (area.failed || area.sign !== sign) {
    area.failed = true;

    return false;
  }

  const next = plan[area.reads - 1];

  if (next !== undefined && now - area.first >= next) {
    area.reads += 1;
  }

  const due = plan[area.reads - 1];

  if (due === undefined) {
    return true;
  }

  recheckLater(ctx, Math.max(0, due - (now - area.first)), owner);

  return false;
};

const isCanvas = (el: Element): el is HTMLCanvasElement =>
  tagOf(el) === "canvas" && "getContext" in el;

const bare = (s: CSSStyleDeclaration): boolean =>
  s.filter === "none" &&
  (s.backdropFilter ?? "none") === "none" &&
  !visibleShadow(s.boxShadow) &&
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

const canvasInked = (
  node: Element,
  style: CSSStyleDeclaration,
  rect: DOMRect,
  ctx: RuleContext
): boolean => {
  if (!isCanvas(node) || node.width * node.height === 0) {
    return false;
  }

  const slice = sliceUnder(node, style, rect);
  const under = slice === null ? null : pixelsOf(node, slice, 1, ctx);

  return under !== null && inked(under);
};

const canvasBlank = (
  node: Element,
  style: CSSStyleDeclaration,
  text: { el: Element; owner?: Element; rect: DOMRect },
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

  const under = pixelsOf(node, slice, 1, ctx);
  const print = under === null || inked(under) ? null : printOf(node, ctx);

  if (print === null || !print.drawn) {
    return false;
  }

  const margin = Math.max(
    MARGIN,
    leadingNumber(getComputedStyle(text.el).fontSize) || 0
  );
  const near = sliceUnder(
    node,
    style,
    new DOMRect(
      text.rect.left - margin,
      text.rect.top - margin,
      text.rect.width + margin * 2,
      text.rect.height + margin * 2
    )
  );
  const pixels = near === null ? null : pixelsOf(node, near, 1, ctx);

  return (
    near !== null &&
    pixels !== null &&
    steady(
      watchOf(node, print.sign, ctx),
      { el: text.el, owner: text.owner ?? text.el },
      {
        key: `${near.x} ${near.y} ${near.width} ${near.height}`,
        sign: printFrom(pixels).sign,
      },
      ctx
    )
  );
};

export { canvasBlank, canvasInked };
