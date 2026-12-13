import type { RuleContext } from "../types";
import { DOC } from "./doc";
import { isTextNode } from "./el";
import { leadingNumber } from "./number";

type Halo = { alpha: number; blur: number; x: number; y: number };

type Paint = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

type Spaced = {
  fontKerning?: string;
  letterSpacing?: string;
  wordSpacing?: string;
};

type Sheets = { glow: Paint | null; ink: Paint | null };

const SHEETS: Sheets = { glow: null, ink: null };

const SCALE = 2;

const PHASES = [0, 0.5];

const PAD = 2;

const FAR = 100;

const MAX_CHARS = 200;

const MAX_AREA = 1_048_576;

const MAX_REACH = 0.1;

const OPAQUE = 255;

const ALPHA = 3;

const STEP = 4;

const SPACES = /\s+/gu;

const fresh = (): Paint | null => {
  if (typeof OffscreenCanvas === "function") {
    return new OffscreenCanvas(1, 1).getContext("2d", {
      willReadFrequently: true,
    });
  }

  return DOC.createTag(document, "canvas").getContext("2d", {
    willReadFrequently: true,
  });
};

const sheets = (): { glow: Paint; ink: Paint } | null => {
  SHEETS.ink ??= fresh();
  SHEETS.glow ??= fresh();

  const { glow, ink } = SHEETS;

  return glow === null || ink === null ? null : { glow, ink };
};

const shown = (text: string, transform: string): string | null => {
  if (transform === "none") {
    return text;
  }

  if (transform === "uppercase") {
    return text.toUpperCase();
  }

  return transform === "lowercase" ? text.toLowerCase() : null;
};

const ownText = (el: Element, style: CSSStyleDeclaration): string | null => {
  let text = "";

  for (let node = el.firstChild; node; node = node.nextSibling) {
    if (isTextNode(node)) {
      text += ` ${node.nodeValue ?? ""}`;
    }
  }

  return shown(text.replaceAll(SPACES, " ").trim(), style.textTransform);
};

const lineCount = (el: Element): number => {
  const range = DOC.createRange(el.ownerDocument);
  const tops: number[] = [];

  for (let node = el.firstChild; node; node = node.nextSibling) {
    if (isTextNode(node)) {
      range.selectNodeContents(node);

      for (const rect of range.getClientRects()) {
        if (
          rect.width > 0 &&
          rect.height > 0 &&
          !tops.some((top) => Math.abs(top - rect.top) < rect.height / 2)
        ) {
          tops.push(rect.top);
        }
      }
    }
  }

  return tops.length;
};

const roomy = (
  el: Element,
  style: CSSStyleDeclaration,
  reach: number
): boolean =>
  reach <= leadingNumber(style.fontSize) * MAX_REACH && lineCount(el) === 1;

const plain = (style: CSSStyleDeclaration): boolean =>
  style.writingMode === "horizontal-tb" &&
  style.textDecorationLine === "none" &&
  style.fontStretch === "100%" &&
  style.fontVariationSettings === "normal" &&
  style.fontVariantCaps === "normal" &&
  style.getPropertyValue("font-size-adjust") === "none" &&
  style.getPropertyValue("text-emphasis-style") === "none";

const spacing = (value: string): number =>
  value === "normal" ? 0 : leadingNumber(value);

const dressed = (paint: Paint, style: CSSStyleDeclaration): boolean => {
  const pen: Spaced = paint;
  const letters = spacing(style.letterSpacing);
  const words = spacing(style.wordSpacing);

  paint.font = `${style.fontStyle} ${style.fontWeight} ${leadingNumber(style.fontSize) * SCALE}px ${style.fontFamily}`;
  paint.textBaseline = "alphabetic";
  paint.textAlign = "left";
  paint.direction = style.direction === "rtl" ? "rtl" : "ltr";

  if (
    (letters !== 0 && pen.letterSpacing === undefined) ||
    (words !== 0 && pen.wordSpacing === undefined) ||
    (style.fontKerning !== "auto" && pen.fontKerning === undefined)
  ) {
    return false;
  }

  if (pen.letterSpacing !== undefined) {
    pen.letterSpacing = `${letters * SCALE}px`;
  }

  if (pen.wordSpacing !== undefined) {
    pen.wordSpacing = `${words * SCALE}px`;
  }

  if (pen.fontKerning !== undefined) {
    pen.fontKerning = style.fontKerning;
  }

  return true;
};

const sized = (paint: Paint, width: number, height: number): void => {
  paint.canvas.width = width;
  paint.canvas.height = height;
};

const strongest = (ink: Paint, glow: Paint): number => {
  const { height, width } = ink.canvas;
  const inked = ink.getImageData(0, 0, width, height).data;
  const lit = glow.getImageData(0, 0, width, height).data;
  let peak = 0;

  for (let at = ALPHA; at < inked.length; at += STEP) {
    if (inked[at] === 0) {
      peak = Math.max(peak, lit[at] ?? 0);
    }
  }

  return peak;
};

const measured = (
  text: string,
  style: CSSStyleDeclaration,
  halos: readonly Halo[],
  reach: number
): number | null => {
  const pair = sheets();

  if (pair === null) {
    return null;
  }

  const { glow, ink } = pair;

  sized(ink, 1, 1);

  if (!dressed(ink, style)) {
    return null;
  }

  const metrics = ink.measureText(text);
  const pad = Math.ceil(reach * SCALE) + PAD;
  const left = Math.ceil(Math.max(metrics.actualBoundingBoxLeft, 0));
  const width =
    left + Math.ceil(Math.max(metrics.actualBoundingBoxRight, 0)) + pad * 2 + 1;
  const height =
    Math.ceil(
      metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent
    ) +
    pad * 2 +
    1;

  if (!(width > 0 && height > 0 && width * height <= MAX_AREA)) {
    return null;
  }

  let peak = 0;

  for (const dx of PHASES) {
    for (const dy of PHASES) {
      const x = pad + left + dx;
      const y = pad + Math.ceil(metrics.actualBoundingBoxAscent) + dy;

      sized(ink, width, height);
      sized(glow, width, height);
      dressed(ink, style);
      dressed(glow, style);
      ink.fillText(text, x, y);

      for (const halo of halos.toReversed()) {
        glow.shadowColor = `rgba(0, 0, 0, ${halo.alpha})`;
        glow.shadowBlur = halo.blur * SCALE;
        glow.shadowOffsetX = width + FAR + halo.x * SCALE;
        glow.shadowOffsetY = halo.y * SCALE;
        glow.fillText(text, x - width - FAR, y);
      }

      peak = Math.max(peak, strongest(ink, glow));
    }
  }

  return peak / OPAQUE;
};

const glowBeside = (
  el: Element,
  style: CSSStyleDeclaration,
  halos: readonly Halo[],
  ctx: RuleContext
): number | null => {
  const reach = Math.max(
    0,
    ...halos.map((halo) => Math.abs(halo.x) + Math.abs(halo.y) + halo.blur)
  );
  const text =
    plain(style) && roomy(el, style, reach) ? ownText(el, style) : null;

  if (text === null || text === "" || text.length > MAX_CHARS) {
    return null;
  }

  const seen = ctx.pass("glow", () => new Map<string, number | null>());
  const key = [
    style.fontStyle,
    style.fontWeight,
    style.fontSize,
    style.fontFamily,
    style.letterSpacing,
    style.wordSpacing,
    style.fontKerning,
    style.direction,
    style.fontFeatureSettings,
    ...halos.map((halo) => `${halo.alpha},${halo.blur},${halo.x},${halo.y}`),
    text,
  ].join("|");
  let peak = seen.get(key);

  if (peak === undefined) {
    try {
      peak = measured(text, style, halos, reach);
    } catch {
      peak = null;
    }

    seen.set(key, peak);
  }

  return peak;
};

export { glowBeside };
