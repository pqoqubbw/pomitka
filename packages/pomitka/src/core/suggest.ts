import {
  PERCENT,
  contrastRatio,
  fromOklch,
  parseColor,
  toHex,
  toCssLab,
  toOklabOf,
  toOklch,
  toP3,
} from "./color";
import type { Rgba } from "./color";

type Suggestion = { css: string; hex: string; ratio: number };

type Space = "hex" | "lab" | "lch" | "oklab" | "oklch" | "p3";

const MARGIN = 0.05;
const STEPS = 24;
const CHROMA_STEPS = 12;
const CHROMA_DECAY = 0.85;
const CHROMA_FLOOR = 0.001;
const RATIO_PRECISION = 100;
const BYTE = 255;
const P3 = /^color\(\s*display-p3\b/iu;
const OK_FAMILY = /^(?<name>oklch|oklab|lab|lch|color)\(/iu;
const NAMED_SPACES = ["lab", "lch", "oklab"] as const;
const NAMED: ReadonlySet<Space> = new Set(NAMED_SPACES);

const spaceOf = (authored: string): Space => {
  const value = authored.trim();

  if (P3.test(value)) {
    return "p3";
  }

  const name = OK_FAMILY.exec(value)?.groups?.name?.toLowerCase();

  if (name === undefined) {
    return "hex";
  }

  return NAMED_SPACES.find((space) => space === name) ?? "oklch";
};

const fixed = (value: number, digits: number): string =>
  String(Number(value.toFixed(digits)));

const polarOf = (a: number, b: number): [number, number] => {
  const hue = (Math.atan2(b, a) * 180) / Math.PI;

  return [Math.hypot(a, b), hue < 0 ? hue + 360 : hue];
};

const writeLab = (space: Space, rgba: Rgba): string => {
  if (space === "oklab") {
    const [l, a, b] = toOklabOf(rgba);

    return `oklab(${(l * PERCENT).toFixed(1)}% ${fixed(a, 3)} ${fixed(b, 3)})`;
  }

  const [l, a, b] = toCssLab(rgba);

  if (space === "lab") {
    return `lab(${fixed(l, 1)} ${fixed(a, 1)} ${fixed(b, 1)})`;
  }

  const [c, h] = polarOf(a, b);

  return `lch(${fixed(l, 1)} ${fixed(c, 1)} ${Math.round(h)})`;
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

  if (NAMED.has(space)) {
    return writeLab(space, rgba);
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

  return contrastRatio(fromOklch(lightness, 0, hue).rgba, bg) >= need + MARGIN
    ? 0
    : null;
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

const ARGS = /^[a-z]+\((?<inner>[^()]*)\)$/iu;
const TOKEN =
  /^(?<value>[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)(?<unit>%|deg|rad|grad|turn)?$/iu;
const FULL_SCALE: Readonly<Record<string, number>> = {
  lab: 125,
  lch: 150,
  oklab: 0.4,
  oklch: 0.4,
};
const TURN: Readonly<Record<string, number>> = {
  deg: 1,
  grad: 0.9,
  rad: 180 / Math.PI,
  turn: 360,
};

const componentOf = (
  token: string | undefined,
  space: Space,
  hue: boolean
): number | null => {
  if (token === undefined) {
    return null;
  }

  if (token.toLowerCase() === "none") {
    return 0;
  }

  const groups = TOKEN.exec(token)?.groups;
  const value = Number(groups?.value);
  const unit = groups?.unit?.toLowerCase();

  if (groups === undefined || !Number.isFinite(value)) {
    return null;
  }

  if (hue) {
    const scale = unit === undefined ? 1 : TURN[unit];

    return scale === undefined ? null : value * scale;
  }

  if (unit === "%") {
    return (value / PERCENT) * (FULL_SCALE[space] ?? 1);
  }

  return unit === undefined ? value : null;
};

const authoredPair = (
  authored: string,
  space: Space
): [number, number] | null => {
  const inner = ARGS.exec(authored.trim())?.groups?.inner;
  const tokens = inner?.split("/")[0]?.trim().split(/\s+/u) ?? [];

  if (tokens.length !== 3) {
    return null;
  }

  const second = componentOf(tokens[1], space, false);
  const third = componentOf(tokens[2], space, space === "lch");

  return second === null || third === null
    ? null
    : [Number(second.toFixed(4)), Number(third.toFixed(4))];
};

const LAB_GRID = 1000;
const LAB_STEP = 0.1;
const RELIGHT_STEPS = 40;

const relight = (
  authored: string,
  space: Space,
  target: Rgba,
  passes: (css: string) => boolean,
  darker: boolean
): string | null => {
  if (!NAMED.has(space) || spaceOf(authored) !== space) {
    return null;
  }

  const pair = authoredPair(authored, space);

  if (pair === null) {
    return null;
  }

  const [second, third] = pair;

  const oklab = space === "oklab";
  const unit = oklab ? 1 / LAB_GRID : LAB_STEP;
  const from = oklab ? toOklabOf(target)[0] : toCssLab(target)[0];
  const at = (l: number): string =>
    oklab
      ? `oklab(${(l * PERCENT).toFixed(1)}% ${second} ${third})`
      : `${space}(${fixed(l, 1)} ${second} ${third})`;
  const first = darker
    ? Math.floor(from / unit) * unit
    : Math.ceil(from / unit) * unit;

  for (let step = 0; step < RELIGHT_STEPS; step += 1) {
    const css = at(first + (darker ? -step : step) * unit);

    if (passes(css)) {
      return css;
    }
  }

  return null;
};

const suggestColor = (
  fgCss: string,
  bgCss: string,
  need: number,
  space: Space = "oklch",
  authored = ""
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
  const css =
    relight(
      authored,
      space,
      color,
      (candidate) => {
        const parsed = parseColor(candidate);

        return (
          parsed !== null &&
          !parsed.outOfGamut &&
          contrastRatio(parsed.rgba, bg.rgba) >= need + MARGIN
        );
      },
      best.l < l
    ) ?? write(space, best, h, color);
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

const writeIn = (css: string, space: Space): string | null => {
  const color = parseColor(css);

  if (!color) {
    return null;
  }

  const { c, h, l } = toOklch(color.rgba);

  return write(space, { c, l }, h, color.rgba);
};

export type { Suggestion };
export { spaceOf, suggestColor, writeIn };
