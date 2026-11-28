import {
  PERCENT,
  contrastRatio,
  fromOklch,
  parseColor,
  toHex,
  toOklch,
  toP3,
} from "./color";
import type { Rgba } from "./color";

type Suggestion = { css: string; hex: string; ratio: number };

type Space = "hex" | "oklch" | "p3";

const MARGIN = 0.05;
const STEPS = 24;
const CHROMA_STEPS = 12;
const CHROMA_DECAY = 0.85;
const CHROMA_FLOOR = 0.001;
const RATIO_PRECISION = 100;
const BYTE = 255;
const P3 = /^color\(\s*display-p3\b/iu;
const OK_FAMILY = /^(?:oklch|oklab|lab|lch|color)\(/iu;

const spaceOf = (authored: string): Space => {
  const value = authored.trim();

  if (P3.test(value)) {
    return "p3";
  }

  return OK_FAMILY.test(value) ? "oklch" : "hex";
};

const quantized = (color: Rgba): Rgba => ({
  a: 1,
  b: Math.round(Math.min(1, Math.max(0, color.b)) * BYTE) / BYTE,
  g: Math.round(Math.min(1, Math.max(0, color.g)) * BYTE) / BYTE,
  r: Math.round(Math.min(1, Math.max(0, color.r)) * BYTE) / BYTE,
});

const write = (
  space: Space,
  best: { l: number; c: number },
  hue: number,
  rgba: Rgba
): string => {
  if (space === "hex") {
    return toHex(rgba);
  }

  return space === "p3"
    ? toP3(rgba)
    : `oklch(${(best.l * PERCENT).toFixed(1)}% ${best.c.toFixed(3)} ${Math.round(hue)})`;
};

const passesAt = (
  lightness: number,
  chroma: number,
  hue: number,
  bg: Rgba,
  need: number
): number | null => {
  let current = chroma;

  for (let step = 0; step < CHROMA_STEPS; step += 1) {
    const color = fromOklch(lightness, current, hue);

    if (!color.outOfGamut || current < CHROMA_FLOOR) {
      return contrastRatio(color.rgba, bg) >= need + MARGIN ? current : null;
    }

    current *= CHROMA_DECAY;
  }

  return null;
};

const searchLightness = (
  chroma: number,
  hue: number,
  start: number,
  end: number,
  bg: Rgba,
  need: number
): { l: number; c: number } | null => {
  if (passesAt(end, chroma, hue, bg, need) === null) {
    return null;
  }

  let failing = start;
  let passing = end;

  for (let step = 0; step < STEPS; step += 1) {
    const middle = (failing + passing) / 2;

    if (passesAt(middle, chroma, hue, bg, need) === null) {
      failing = middle;
    } else {
      passing = middle;
    }
  }

  return { c: passesAt(passing, chroma, hue, bg, need) ?? 0, l: passing };
};

const suggestColor = (
  fgCss: string,
  bgCss: string,
  need: number,
  space: Space = "oklch"
): Suggestion | null => {
  const fg = parseColor(fgCss);
  const bg = parseColor(bgCss);

  if (!fg || !bg) {
    return null;
  }

  const { c, h, l } = toOklch(fg.rgba);
  const options = [
    searchLightness(c, h, l, 0, bg.rgba, need),
    searchLightness(c, h, l, 1, bg.rgba, need),
  ].filter((option): option is { l: number; c: number } => option !== null);

  if (options.length === 0) {
    return null;
  }

  const [best] = options.toSorted(
    (a, b) => Math.abs(a.l - l) - Math.abs(b.l - l)
  );

  if (!best) {
    return null;
  }

  const color = fromOklch(best.l, best.c, h).rgba;
  const css = write(space, best, h, color);
  const shown =
    space === "hex" ? quantized(color) : (parseColor(css)?.rgba ?? color);
  const ratio = contrastRatio(shown, bg.rgba);

  if (ratio < need) {
    return null;
  }

  return {
    css,
    hex: toHex(shown),
    ratio: Math.floor(ratio * RATIO_PRECISION) / RATIO_PRECISION,
  };
};

export type { Space, Suggestion };
export { spaceOf, suggestColor };
