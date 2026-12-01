import { parseColor } from "./color";
import type { Rgba } from "./color";
import { argsOfList, positionOf, wordsOf } from "./layers";

const GRADIENT_CALL =
  /^(?:repeating-)?(?:linear|radial|conic)-gradient\((?<inner>.*)\)$/su;

const COLOR_HEAD =
  /^(?<color>(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\((?:[^()]|\([^()]*\))*\)|transparent)/iu;

const STEPS = 8;

const MAX_LAYERS = 2;

const CLEAR: Rgba = { a: 0, b: 0, g: 0, r: 0 };

const mix = (from: Rgba, to: Rgba, t: number): Rgba => {
  const a = from.a + (to.a - from.a) * t;

  if (a === 0) {
    return CLEAR;
  }

  const channel = (x: number, y: number): number =>
    (x * from.a + (y * to.a - x * from.a) * t) / a;

  return {
    a,
    b: channel(from.b, to.b),
    g: channel(from.g, to.g),
    r: channel(from.r, to.r),
  };
};

const stopsOf = (inner: string): Rgba[] | null => {
  const colors: Rgba[] = [];

  for (const part of argsOfList(inner)) {
    const head = COLOR_HEAD.exec(part.trim())?.groups?.color;

    if (head !== undefined) {
      const parsed = parseColor(head);

      if (parsed === null || parsed.outOfGamut) {
        return null;
      }

      colors.push(parsed.rgba);
    }
  }

  return colors.length >= 2 ? colors : null;
};

const samplesOf = (stops: readonly Rgba[], gaps: boolean): Rgba[] => {
  const out: Rgba[] = gaps ? [CLEAR] : [];

  for (let index = 0; index + 1 < stops.length; index += 1) {
    const from = stops[index];
    const to = stops[index + 1];

    if (from && to) {
      for (let step = 0; step <= STEPS; step += 1) {
        out.push(mix(from, to, step / STEPS));
      }
    }
  }

  return out;
};

const over = (top: Rgba, bottom: Rgba): Rgba => {
  const a = top.a + bottom.a * (1 - top.a);

  if (a === 0) {
    return CLEAR;
  }

  const channel = (x: number, y: number): number =>
    (x * top.a + y * bottom.a * (1 - top.a)) / a;

  return {
    a,
    b: channel(top.b, bottom.b),
    g: channel(top.g, bottom.g),
    r: channel(top.r, bottom.r),
  };
};

type Span = { start: number; end: number; length: number };

type Stop = { color: Rgba; at: number | null };

const AXES: Readonly<Record<string, { x: boolean; flip: boolean }>> = {
  "0deg": { flip: true, x: false },
  "180deg": { flip: false, x: false },
  "270deg": { flip: true, x: true },
  "90deg": { flip: false, x: true },
  "to bottom": { flip: false, x: false },
  "to left": { flip: true, x: true },
  "to right": { flip: false, x: true },
  "to top": { flip: true, x: false },
};

const placedStops = (
  args: readonly string[],
  length: number
): Stop[] | null => {
  const stops: Stop[] = [];

  for (const arg of args) {
    const head = COLOR_HEAD.exec(arg.trim())?.groups?.color;
    const parsed = head === undefined ? null : parseColor(head);

    if (head === undefined || parsed === null || parsed.outOfGamut) {
      return null;
    }

    const words = wordsOf(arg.trim().slice(head.length));

    if (words.length === 0) {
      stops.push({ at: null, color: parsed.rgba });
    }

    for (const word of words) {
      const at = positionOf(word, length);

      if (at === null || Number.isNaN(at)) {
        return null;
      }

      stops.push({ at, color: parsed.rgba });
    }
  }

  return stops.length >= 2 ? stops : null;
};

const resolved = (stops: Stop[], length: number): number[] => {
  const at = stops.map((stop) => stop.at);

  at[0] ??= 0;
  at[at.length - 1] ??= length;

  let last = 0;

  for (let index = 0; index < at.length; index += 1) {
    let value = at[index];

    if (value === null || value === undefined) {
      const next = at.findIndex((item, j) => j > index && item !== null);
      const end = at[next] ?? length;

      value = last + (end - last) / (next - index + 1);
    }

    last = Math.max(last, value);
    at[index] = last;
  }

  return at.map((value) => value ?? 0);
};

const alongSpan = (inner: string, span: Span): Rgba[] | null => {
  const args = argsOfList(inner);
  const head = (args[0] ?? "").trim();
  const axis = AXES[head];
  const stops = placedStops(axis ? args.slice(1) : args, span.length);

  if (stops === null) {
    return null;
  }

  const at = resolved(stops, span.length);
  const colors = stops.map((stop) => stop.color);
  const out: Rgba[] = [];

  for (let step = 0; step <= STEPS * 4; step += 1) {
    const t = span.start + ((span.end - span.start) * step) / (STEPS * 4);
    const i = at.findIndex((value) => value >= t);

    if (i <= 0) {
      out.push((i === 0 ? colors[0] : colors.at(-1)) ?? CLEAR);
    } else {
      const from = at[i - 1] ?? 0;
      const to = at[i] ?? 0;
      const share = to > from ? (t - from) / (to - from) : 1;

      out.push(mix(colors[i - 1] ?? CLEAR, colors[i] ?? CLEAR, share));
    }
  }

  for (const [index, value] of at.entries()) {
    const color = colors[index];

    if (color && value >= span.start && value <= span.end) {
      out.push(color);
    }
  }

  return out;
};

const spanOf = (inner: string, box: DOMRect, text: DOMRect): Span | null => {
  const head = (argsOfList(inner)[0] ?? "").trim();
  const axis =
    AXES[head] ?? (COLOR_HEAD.test(head) ? AXES["to bottom"] : undefined);

  if (!axis) {
    return null;
  }

  const length = axis.x ? box.width : box.height;
  const start = axis.x ? text.left - box.left : text.top - box.top;
  const end = axis.x ? text.right - box.left : text.bottom - box.top;

  return axis.flip
    ? { end: length - start, length, start: length - end }
    : { end, length, start };
};

const LINEAR_CALL = /^linear-gradient\((?<inner>.*)\)$/su;

const FULL: ReadonlySet<string> = new Set(["auto", "auto auto", "cover"]);

const layerSamples = (
  layer: string,
  gaps: boolean,
  box: DOMRect,
  text: DOMRect
): Rgba[] | null => {
  const linear = gaps ? undefined : LINEAR_CALL.exec(layer)?.groups?.inner;
  const span = linear === undefined ? null : spanOf(linear, box, text);
  const along =
    span === null || linear === undefined ? null : alongSpan(linear, span);

  if (along !== null) {
    return along;
  }

  const inner = GRADIENT_CALL.exec(layer)?.groups?.inner;
  const stops = inner === undefined ? null : stopsOf(inner);

  return stops === null ? null : samplesOf(stops, gaps);
};

const opaqueGradient = (image: string, size: string): boolean =>
  argsOfList(size).every((value) => FULL.has(value)) &&
  argsOfList(image).some((layer) => {
    const inner = GRADIENT_CALL.exec(layer)?.groups?.inner;
    const stops = inner === undefined ? null : stopsOf(inner);

    return stops !== null && stops.every((color) => color.a >= 1);
  });

const gradientHull = (
  image: string,
  size: string,
  box: DOMRect,
  text: DOMRect
): Rgba[] | null => {
  const gaps = !argsOfList(size).every((value) => FULL.has(value));
  const layers = argsOfList(image)
    .filter((layer) => layer !== "none")
    .map((layer) => layerSamples(layer, gaps, box, text));

  if (
    layers.length === 0 ||
    layers.length > MAX_LAYERS ||
    layers.some((layer) => layer === null)
  ) {
    return null;
  }

  const [top, bottom] = layers;

  if (!top) {
    return null;
  }

  return bottom
    ? top.flatMap((upper) => bottom.map((lower) => over(upper, lower)))
    : top;
};

export { gradientHull, opaqueGradient };
