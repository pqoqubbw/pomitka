import { mixOklab, parseColor, tonesIn } from "./color";
import type { Rgba } from "./color";
import {
  GRADIENT_CALL,
  LINEAR_CALL,
  argsOfList,
  boxIn,
  cycled,
  positionOf,
  stopsAt,
  wordsOf,
} from "./layers";
import { indexed } from "./native";
import { leadingNumber } from "./number";
import { gridOf, toneSamples, windowTone } from "./pixels";
import type { Grid } from "./pixels";

const COLOR_HEAD =
  /^(?<color>(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\((?:[^()]|\([^()]*\))*\)|transparent)/iu;

const STEPS = 8;

const MAX_COLORS = 1200;

const KEY_SCALE = 10_000;

const LEGACY = /^(?:rgba?\(|transparent)/u;

const ANGLE = /^(?<value>-?[\d.]+)(?<unit>deg|grad|rad|turn)$/u;

const TURNS: Readonly<Record<string, number>> = {
  deg: 1 / 360,
  grad: 1 / 400,
  rad: 1 / (2 * Math.PI),
  turn: 1,
};

const SIDES: Readonly<Record<string, readonly [number, number]>> = {
  bottom: [0, 1],
  left: [-1, 0],
  right: [1, 0],
  top: [0, -1],
};

type Mixer = (from: Rgba, to: Rgba, t: number) => Rgba;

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

const samplesOf = (
  stops: readonly Rgba[],
  gaps: boolean,
  blend: Mixer
): Rgba[] => {
  const out: Rgba[] = gaps ? [CLEAR] : [];

  for (let index = 0; index + 1 < stops.length; index += 1) {
    const from = stops[index];
    const to = stops[index + 1];

    if (from && to) {
      for (let step = 0; step <= STEPS; step += 1) {
        out.push(blend(from, to, step / STEPS));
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

type Head = { stops: string[]; words: string[]; blend: Mixer };

type Direction = readonly [number, number];

const directionOf = (
  words: readonly string[],
  box: DOMRect
): Direction | null => {
  const [first, ...sides] = words;

  if (first === undefined) {
    return SIDES.bottom ?? null;
  }

  if (first !== "to") {
    const groups = ANGLE.exec(first)?.groups;
    const turn =
      2 * Math.PI * Number(groups?.value) * (TURNS[groups?.unit ?? ""] ?? 0);

    return words.length === 1 && groups
      ? [Math.sin(turn), -Math.cos(turn)]
      : null;
  }

  let x = 0;
  let y = 0;

  for (const side of sides) {
    const step = SIDES[side];

    if (step === undefined) {
      return null;
    }

    x += step[0];
    y += step[1];
  }

  const length = Math.hypot(x * box.height, y * box.width);

  return sides.length > 2 || !(length > 0)
    ? null
    : [(x * box.height) / length, (y * box.width) / length];
};

const headOf = (inner: string): Head | null => {
  const args = argsOfList(inner);
  const first = (args[0] ?? "").trim();
  const named = !COLOR_HEAD.test(first);
  const stops = named ? args.slice(1) : args;
  const words = named ? wordsOf(first) : [];
  const at = words.indexOf("in");
  const fallback = stops.every((stop) => LEGACY.test(stop.trim()))
    ? "srgb"
    : "oklab";
  const space = at === -1 ? fallback : words[at + 1];

  if (space !== "srgb" && space !== "oklab") {
    return null;
  }

  return {
    blend: space === "srgb" ? mix : mixOklab,
    stops,
    words: at === -1 ? words : [...words.slice(0, at), ...words.slice(at + 2)],
  };
};

const alongSpan = (head: Head, span: Span): Rgba[] | null => {
  const stops = placedStops(head.stops, span.length);

  if (stops === null) {
    return null;
  }

  const at = stopsAt(stops, span.length);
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

      out.push(head.blend(colors[i - 1] ?? CLEAR, colors[i] ?? CLEAR, share));
    }
  }

  for (const [index, value] of indexed(at)) {
    const color = colors[index];

    if (color && value >= span.start && value <= span.end) {
      out.push(color);
    }
  }

  return out;
};

const spanOf = ([dx, dy]: Direction, box: DOMRect, text: DOMRect): Span => {
  const length = Math.abs(box.width * dx) + Math.abs(box.height * dy);
  const cx = box.left + box.width / 2;
  const cy = box.top + box.height / 2;
  const ts = [
    [text.left, text.top],
    [text.right, text.top],
    [text.left, text.bottom],
    [text.right, text.bottom],
  ].map(([x = 0, y = 0]) => (x - cx) * dx + (y - cy) * dy + length / 2);

  return { end: Math.max(...ts), length, start: Math.min(...ts) };
};

const FULL: ReadonlySet<string> = new Set(["auto", "auto auto", "cover"]);

const REPEATS: Readonly<Record<string, readonly [string, string]>> = {
  "no-repeat": ["no-repeat", "no-repeat"],
  repeat: ["repeat", "repeat"],
  "repeat-x": ["repeat", "no-repeat"],
  "repeat-y": ["no-repeat", "repeat"],
};

type Reach = { low: number; high: number; clear: boolean };

const axisWindow = (
  [from, to]: readonly [number, number],
  start: number,
  size: number,
  natural: number,
  repeat: string | undefined
): Reach | null => {
  if (!(size > 0) || (repeat !== "repeat" && repeat !== "no-repeat")) {
    return null;
  }

  let low = from - start;
  let high = to - start;
  let clear = false;

  if (repeat === "repeat") {
    const shift = Math.floor(low / size) * size;

    low -= shift;
    high -= shift;

    if (high > size) {
      return { clear: false, high: natural, low: 0 };
    }
  } else {
    clear = low < 0 || high > size;
    low = Math.max(low, 0);
    high = Math.min(high, size);

    if (high <= low) {
      return { clear: true, high: -1, low: 0 };
    }
  }

  const scale = natural / size;
  const pad = Math.max(1, scale) + 1;

  return { clear, high: high * scale + pad, low: low * scale - pad };
};

const unscaled = (style: CSSStyleDeclaration, box: DOMRect): boolean => {
  const border = style.boxSizing === "border-box";
  const extra = (sides: readonly string[]): number =>
    border ? 0 : sides.reduce((sum, side) => sum + leadingNumber(side), 0);
  const width =
    leadingNumber(style.width) +
    extra([
      style.paddingLeft,
      style.paddingRight,
      style.borderLeftWidth,
      style.borderRightWidth,
    ]);
  const height =
    leadingNumber(style.height) +
    extra([
      style.paddingTop,
      style.paddingBottom,
      style.borderTopWidth,
      style.borderBottomWidth,
    ]);

  return (
    Math.abs(width - box.width) <= 0.5 && Math.abs(height - box.height) <= 0.5
  );
};

const tileOf = (
  words: readonly string[],
  grid: Grid,
  origin: DOMRect
): readonly [number, number] | null => {
  const [first = "auto", second = "auto"] = words;

  if (first === "cover" || first === "contain") {
    const fit = (first === "cover" ? Math.max : Math.min)(
      origin.width / grid.width,
      origin.height / grid.height
    );

    return [grid.width * fit, grid.height * fit];
  }

  const w = first === "auto" ? null : positionOf(first, origin.width);
  const h = second === "auto" ? null : positionOf(second, origin.height);

  if (Number.isNaN(w) || Number.isNaN(h)) {
    return null;
  }

  if (w === null && h === null) {
    return [grid.width, grid.height];
  }

  return [
    w ?? ((h ?? 0) * grid.width) / grid.height,
    h ?? ((w ?? 0) * grid.height) / grid.width,
  ];
};

const imageWindow = (
  grid: Grid,
  place: Place,
  text: DOMRect
): Rgba[] | null => {
  const { box, index, style } = place;

  if (!unscaled(style, box)) {
    return null;
  }

  const origin = boxIn(
    box,
    style,
    cycled(argsOfList(style.backgroundOrigin), index, "padding-box")
  );
  const tile = tileOf(
    wordsOf(cycled(argsOfList(style.backgroundSize), index, "auto")),
    grid,
    origin
  );
  const [px = "0%", py = "0%"] = wordsOf(
    cycled(argsOfList(style.backgroundPosition), index, "0% 0%")
  );
  const repeat = wordsOf(
    cycled(argsOfList(style.backgroundRepeat), index, "repeat")
  );
  const [rx, ry] =
    repeat.length === 1 ? (REPEATS[repeat[0] ?? ""] ?? []) : repeat;

  if (tile === null) {
    return null;
  }

  const x = positionOf(px, origin.width - tile[0]);
  const y = positionOf(py, origin.height - tile[1]);

  if (x === null || y === null || Number.isNaN(x) || Number.isNaN(y)) {
    return null;
  }

  const across = axisWindow(
    [text.left, text.right],
    origin.left + x,
    tile[0],
    grid.width,
    rx
  );
  const down = axisWindow(
    [text.top, text.bottom],
    origin.top + y,
    tile[1],
    grid.height,
    ry
  );

  if (across === null || down === null) {
    return null;
  }

  const clear = across.clear || down.clear;

  if (across.high < across.low || down.high < down.low) {
    return [CLEAR];
  }

  const tone = windowTone(grid, {
    x0: across.low,
    x1: across.high,
    y0: down.low,
    y1: down.high,
  });

  return clear ? [CLEAR, ...tone] : tone;
};

type Place = { box: DOMRect; index: number; style: CSSStyleDeclaration };

const TILED: ReadonlySet<string> = new Set(["repeat", "round"]);

const blankets = (style: CSSStyleDeclaration, index: number): boolean => {
  const size = cycled(argsOfList(style.backgroundSize), index, "auto");
  const repeat = wordsOf(
    cycled(argsOfList(style.backgroundRepeat), index, "repeat")
  );

  return (
    size === "cover" ||
    (FULL.has(size) && repeat.every((word) => TILED.has(word)))
  );
};

const urlSamples = (
  layer: string,
  { box, index, style }: Omit<Place, "box"> & { box: DOMRect | null },
  text: DOMRect
): Rgba[] | null => {
  const whole = toneSamples(layer);
  const grid = whole === null ? null : gridOf(layer);
  const placed =
    grid === null || box === null
      ? null
      : imageWindow(grid, { box, index, style }, text);

  if (placed !== null || whole === null) {
    return placed;
  }

  return blankets(style, index) ? whole : [CLEAR, ...whole];
};

const layerSamples = (
  layer: string,
  gaps: boolean,
  box: DOMRect | null,
  text: DOMRect
): Rgba[] | null => {
  const linear = gaps ? undefined : LINEAR_CALL.exec(layer)?.groups?.inner;
  const head = linear === undefined ? null : headOf(linear);
  const direction =
    head === null || box === null ? null : directionOf(head.words, box);
  const along =
    head === null || box === null || direction === null
      ? null
      : alongSpan(head, spanOf(direction, box, text));

  if (along !== null) {
    return along;
  }

  const inner = GRADIENT_CALL.exec(layer)?.groups?.inner;
  const stops = inner === undefined ? null : stopsOf(inner);
  const blend = inner === undefined ? null : headOf(inner)?.blend;

  return stops === null || !blend ? null : samplesOf(stops, gaps, blend);
};

const HINT = /^-?[\d.]+(?:%|[a-z]+)$/u;

const SETUP =
  /^(?:to |in |from |at |circle|ellipse|closest-|farthest-|-?[\d.])/u;

const listed = (parts: readonly string[]): Rgba[] | null => {
  const tones: Rgba[] = [];

  for (const part of parts) {
    const head = COLOR_HEAD.exec(part.trim())?.groups?.color;
    const parsed = head === undefined ? null : parseColor(head);

    if (parsed !== null) {
      tones.push(...tonesIn(parsed));
    } else if (!HINT.test(part.trim())) {
      return null;
    }
  }

  return tones.length > 0 ? tones : null;
};

const stopTones = (layer: string): Rgba[] | null => {
  const inner = GRADIENT_CALL.exec(layer.trim())?.groups?.inner;
  const first = inner === undefined ? "" : (argsOfList(inner)[0] ?? "").trim();
  const head =
    inner === undefined || !(COLOR_HEAD.test(first) || SETUP.test(first))
      ? null
      : headOf(inner);

  return head === null ? null : listed(head.stops);
};

const keyOf = ({ a, b, g, r }: Rgba): string =>
  `${Math.round(r * KEY_SCALE)},${Math.round(g * KEY_SCALE)},${Math.round(b * KEY_SCALE)},${Math.round(a * KEY_SCALE)}`;

const stack = (top: readonly Rgba[], bottom: readonly Rgba[]): Rgba[] => [
  ...new Map(
    top.flatMap((upper) =>
      bottom.map((lower) => {
        const color = over(upper, lower);

        return [keyOf(color), color] as const;
      })
    )
  ).values(),
];

const opaqueGradient = (image: string, size: string): boolean =>
  argsOfList(size).every((value) => FULL.has(value)) &&
  argsOfList(image).some((layer) => {
    const inner = GRADIENT_CALL.exec(layer)?.groups?.inner;
    const stops = inner === undefined ? null : stopsOf(inner);

    return stops !== null && stops.every((color) => color.a >= 1);
  });

const gradientHull = (
  style: CSSStyleDeclaration,
  box: DOMRect | null,
  text: DOMRect
): Rgba[] | null => {
  if (
    !argsOfList(style.backgroundBlendMode).every((mode) => mode === "normal")
  ) {
    return null;
  }

  const gaps = !argsOfList(style.backgroundSize).every((value) =>
    FULL.has(value)
  );
  const placed = argsOfList(style.backgroundAttachment).every(
    (value) => value === "scroll"
  );
  const layers = [...indexed(argsOfList(style.backgroundImage))]
    .filter(([, layer]) => layer !== "none")
    .map(([index, layer]) =>
      layer.startsWith("url(")
        ? urlSamples(layer, { box: placed ? box : null, index, style }, text)
        : layerSamples(layer, gaps, placed ? box : null, text)
    );

  const [first = null, ...rest] = layers;
  let hull = first;

  for (const layer of rest) {
    hull = hull === null || layer === null ? null : stack(hull, layer);

    if (hull === null || hull.length > MAX_COLORS) {
      return null;
    }
  }

  return hull;
};

export { gradientHull, opaqueGradient, stopTones };
