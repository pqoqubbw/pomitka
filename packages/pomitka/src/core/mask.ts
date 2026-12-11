import { parseColor } from "./color";
import {
  GRADIENT_CALL,
  argsOfList,
  boxIn,
  cycled,
  linearLayers,
  positionOf,
  regionOf,
  stopsAt,
  wordsOf,
} from "./layers";
import type { Region } from "./layers";
import { indexed } from "./native";

type Stop = { alpha: number; at: number | null };

type Span = [number, number];

type Axis = "x" | "y";

type Layer = { axis: Axis; reversed: boolean; stops: Stop[] };

const COLOR =
  /^(?<color>(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\((?:[^()]|\([^()]*\))*\)|transparent|[a-z]+)\s*(?<rest>.*)$/iu;

const DIRECTIONS: Readonly<Record<string, { axis: Axis; reversed: boolean }>> =
  {
    "0deg": { axis: "y", reversed: true },
    "180deg": { axis: "y", reversed: false },
    "270deg": { axis: "x", reversed: true },
    "90deg": { axis: "x", reversed: false },
    "to bottom": { axis: "y", reversed: false },
    "to left": { axis: "x", reversed: true },
    "to right": { axis: "x", reversed: false },
    "to top": { axis: "y", reversed: true },
  };

const SLACK = 0.5;

const stopsOf = (args: readonly string[], length: number): Stop[] | null => {
  const stops: Stop[] = [];

  for (const arg of args) {
    const groups = COLOR.exec(arg.trim())?.groups;
    const color = groups?.color === undefined ? null : parseColor(groups.color);

    if (color === null) {
      return null;
    }

    const positions = wordsOf(groups?.rest ?? "");

    if (positions.length > 2) {
      return null;
    }

    const [first = "", second] = positions;
    const at = positionOf(first, length);

    if (Number.isNaN(at)) {
      return null;
    }

    stops.push({ alpha: color.rgba.a, at });

    if (second !== undefined) {
      const next = positionOf(second, length);

      if (next === null || Number.isNaN(next)) {
        return null;
      }

      stops.push({ alpha: color.rgba.a, at: next });
    }
  }

  return stops.length >= 2 ? stops : null;
};

const layerOf = (
  inner: string,
  width: number,
  height: number
): Layer | null => {
  const args = argsOfList(inner);
  const head = (args[0] ?? "").trim();
  const direction = DIRECTIONS[head];
  const { axis, reversed } = direction ?? { axis: "y", reversed: false };
  const rest = direction ? args.slice(1) : args;

  if (!direction && !COLOR.test(head)) {
    return null;
  }

  const stops = stopsOf(rest, axis === "x" ? width : height);

  return stops === null ? null : { axis, reversed, stops };
};

const opaqueSpans = (layer: Layer, length: number): Span[] => {
  const at = stopsAt(layer.stops, length);
  const alphas = layer.stops.map((stop) => stop.alpha);
  const spans: Span[] = [];

  const add = (from: number, to: number): void => {
    const a = Math.max(from, 0);
    const b = Math.min(to, length);

    if (b > a) {
      spans.push(layer.reversed ? [length - b, length - a] : [a, b]);
    }
  };

  if (alphas[0] === 1) {
    add(Number.NEGATIVE_INFINITY, at[0] ?? 0);
  }

  for (let index = 0; index + 1 < alphas.length; index += 1) {
    if (alphas[index] === 1 && alphas[index + 1] === 1) {
      add(at[index] ?? 0, at[index + 1] ?? 0);
    }
  }

  if (alphas.at(-1) === 1) {
    add(at.at(-1) ?? length, Number.POSITIVE_INFINITY);
  }

  return spans;
};

const opaqueRects = (layer: Layer, region: Region): Region[] => {
  const along = layer.axis === "x";

  return opaqueSpans(layer, along ? region.w : region.h).map(([from, to]) =>
    along
      ? { h: region.h, w: to - from, x: region.x + from, y: region.y }
      : { h: to - from, w: region.w, x: region.x, y: region.y + from }
  );
};

const merged = (spans: Span[]): Span[] => {
  const out: Span[] = [];

  for (const [from, to] of spans.toSorted((a, b) => a[0] - b[0])) {
    const last = out.at(-1);

    if (last && from <= last[1] + SLACK) {
      last[1] = Math.max(last[1], to);
    } else {
      out.push([from, to]);
    }
  }

  return out;
};

type Scroll = { x: Span | null; y: Span | null };

const roomIn = ([from, to]: Span, within: Span): number =>
  Math.min(to, within[1]) - Math.max(from, within[0]);

const reaches = (
  rects: readonly Region[],
  text: Region,
  scroll: Scroll
): boolean => {
  if (scroll.x && scroll.y) {
    const { x, y } = scroll;

    return rects.some(
      (rect) =>
        roomIn([rect.x, rect.x + rect.w], x) >= text.w - SLACK &&
        roomIn([rect.y, rect.y + rect.h], y) >= text.h - SLACK
    );
  }

  const along = scroll.x !== null || scroll.y === null;
  const spans = merged(
    rects
      .filter((rect) =>
        along
          ? rect.y <= text.y + SLACK &&
            rect.y + rect.h >= text.y + text.h - SLACK
          : rect.x <= text.x + SLACK &&
            rect.x + rect.w >= text.x + text.w - SLACK
      )
      .map((rect): Span =>
        along ? [rect.x, rect.x + rect.w] : [rect.y, rect.y + rect.h]
      )
  );
  const start = along ? text.x : text.y;
  const size = along ? text.w : text.h;
  const moves = along ? scroll.x : scroll.y;

  return spans.some((span) =>
    moves
      ? roomIn(span, moves) >= size - SLACK
      : span[0] <= start + SLACK && span[1] >= start + size - SLACK
  );
};

const LEGACY_COMPOSITE: Readonly<Record<string, string>> = {
  "source-in": "intersect",
  "source-over": "add",
};

const compositeOf = (
  style: CSSStyleDeclaration,
  layers: number
): "add" | "intersect" | null => {
  const modes = new Set(
    argsOfList(style.maskComposite).map(
      (mode) => LEGACY_COMPOSITE[mode.trim()] ?? mode.trim()
    )
  );

  if (layers === 1) {
    return "add";
  }

  if (modes.size !== 1) {
    return null;
  }

  const [mode] = modes;

  return mode === "add" || mode === "intersect" ? mode : null;
};

const plainMode = (style: CSSStyleDeclaration): boolean =>
  style.maskMode
    .split(",")
    .every((mode) => ["match-source", "alpha"].includes(mode.trim()));

const overlap = (a: Region, b: Region): Region | null => {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const w = Math.min(a.x + a.w, b.x + b.w) - x;
  const h = Math.min(a.y + a.h, b.y + b.h) - y;

  return w > 0 && h > 0 ? { h, w, x, y } : null;
};

const intersectAll = (
  left: readonly Region[],
  right: readonly Region[]
): Region[] =>
  left.flatMap((a) =>
    right.flatMap((b) => {
      const both = overlap(a, b);

      return both === null ? [] : [both];
    })
  );

const BOXES: ReadonlySet<string> = new Set([
  "border-box",
  "padding-box",
  "content-box",
]);

const areaOf = (
  style: CSSStyleDeclaration,
  box: DOMRect,
  name: string
): (Region & { height: number; width: number }) | null => {
  const word = name.trim();

  if (!BOXES.has(word)) {
    return null;
  }

  const area = boxIn(box, style, word);

  return {
    h: area.height,
    height: area.height,
    w: area.width,
    width: area.width,
    x: area.left - box.left,
    y: area.top - box.top,
  };
};

const opaqueOf = (
  style: CSSStyleDeclaration,
  box: DOMRect
): Region[] | null => {
  const layers = linearLayers(style.maskImage);

  const composite = layers === null ? null : compositeOf(style, layers.length);

  if (layers === null || composite === null || !plainMode(style)) {
    return null;
  }

  const sizes = argsOfList(style.maskSize);
  const positions = argsOfList(style.maskPosition);
  const repeats = argsOfList(style.maskRepeat);
  const origins = argsOfList(style.maskOrigin || "border-box");
  const clips = argsOfList(style.maskClip || "border-box");
  const perLayer: Region[][] = [];

  for (const [index, inner] of indexed(layers)) {
    const origin = areaOf(style, box, cycled(origins, index, "border-box"));
    const clip = areaOf(style, box, cycled(clips, index, "border-box"));
    const laid =
      origin === null
        ? null
        : regionOf(
            cycled(sizes, index, "auto"),
            cycled(positions, index, "0px 0px"),
            cycled(repeats, index, "repeat"),
            origin
          );
    const region =
      laid === null || origin === null
        ? null
        : { ...laid, x: laid.x + origin.x, y: laid.y + origin.y };
    const layer = region === null ? null : layerOf(inner, region.w, region.h);

    if (region === null || layer === null || clip === null) {
      return null;
    }

    perLayer.push(intersectAll(opaqueRects(layer, region), [clip]));
  }

  let rects = composite === "add" ? perLayer.flat() : (perLayer[0] ?? []);

  if (composite === "intersect") {
    for (const layer of perLayer.slice(1)) {
      rects = intersectAll(rects, layer);
    }
  }

  return rects;
};

const localOf = (text: DOMRect, box: DOMRect): Region => ({
  h: text.height,
  w: text.width,
  x: text.left - box.left,
  y: text.top - box.top,
});

const maskIsInert = (
  style: CSSStyleDeclaration,
  box: DOMRect,
  text: DOMRect,
  scroll: Scroll
): boolean => {
  const rects = opaqueOf(style, box);

  return rects !== null && reaches(rects, localOf(text, box), scroll);
};

type Range = { hi: number; lo: number };

const alphaAt = (
  at: readonly number[],
  alphas: readonly number[],
  p: number
): number => {
  const last = at.length - 1;

  if (p <= (at[0] ?? 0)) {
    return alphas[0] ?? 0;
  }

  if (p >= (at[last] ?? 0)) {
    return alphas[last] ?? 0;
  }

  const next = at.findIndex((value) => value > p);
  const from = at[next - 1] ?? 0;
  const to = at[next] ?? from;
  const a = alphas[next - 1] ?? 0;
  const b = alphas[next] ?? a;

  return to > from ? a + ((b - a) * (p - from)) / (to - from) : b;
};

const spanRange = (layer: Layer, length: number, [from, to]: Span): Range => {
  const at = stopsAt(layer.stops, length);
  const alphas = layer.stops.map((stop) => stop.alpha);
  const start = layer.reversed ? length - to : from;
  const end = layer.reversed ? length - from : to;
  const a = Math.max(start, 0);
  const b = Math.min(end, length);

  if (b < a) {
    return { hi: 0, lo: 0 };
  }

  const values = [alphaAt(at, alphas, a), alphaAt(at, alphas, b)];

  for (const [index, value] of indexed(at)) {
    if (value >= a && value <= b) {
      values.push(alphas[index] ?? 0);
    }
  }

  const outside = start < -SLACK || end > length + SLACK;

  return {
    hi: Math.max(...values),
    lo: outside ? 0 : Math.min(...values),
  };
};

const layerRange = (layer: Layer, region: Region, text: Region): Range => {
  const along = layer.axis === "x";
  const cross: Span = along
    ? [text.y - region.y, text.y + text.h - region.y]
    : [text.x - region.x, text.x + text.w - region.x];
  const size = along ? region.h : region.w;

  if (cross[1] <= SLACK || cross[0] >= size - SLACK) {
    return { hi: 0, lo: 0 };
  }

  const range = spanRange(
    layer,
    along ? region.w : region.h,
    along
      ? [text.x - region.x, text.x + text.w - region.x]
      : [text.y - region.y, text.y + text.h - region.y]
  );

  return cross[0] < -SLACK || cross[1] > size + SLACK
    ? { ...range, lo: 0 }
    : range;
};

const plainBoxes = (style: CSSStyleDeclaration): boolean =>
  [style.maskOrigin, style.maskClip].every(
    (value) =>
      value === undefined ||
      value === "" ||
      argsOfList(value).every((item) => item.trim() === "border-box")
  );

type Cut = { axis: Axis; clip: Span; fade: number; least: number };

const WHOLE: ReadonlySet<string> = new Set(["auto", "auto auto", "100% 100%"]);

const ORIGIN: ReadonlySet<string> = new Set(["0% 0%", "0px 0px"]);

const keptSpan = (
  rects: readonly Region[],
  text: Region,
  { axis, clip }: Cut
): Span | null => {
  const along = axis === "x";
  const start = along ? text.x : text.y;
  const end = start + (along ? text.w : text.h);
  const from = Math.max(start, clip[0]);
  const to = Math.min(end, clip[1]);
  const spans = merged(
    rects
      .filter((rect) =>
        along
          ? rect.y <= text.y + SLACK &&
            rect.y + rect.h >= text.y + text.h - SLACK
          : rect.x <= text.x + SLACK &&
            rect.x + rect.w >= text.x + text.w - SLACK
      )
      .map((rect): Span =>
        along ? [rect.x, rect.x + rect.w] : [rect.y, rect.y + rect.h]
      )
  ).filter(([low, high]) => high > from + SLACK && low < to - SLACK);
  const [span] = spans;

  return span === undefined || spans.length > 1
    ? null
    : [Math.max(span[0], from), Math.min(span[1], to)];
};

const wholeMask = (style: CSSStyleDeclaration): boolean =>
  plainMode(style) &&
  plainBoxes(style) &&
  argsOfList(style.maskSize).every((size) => WHOLE.has(size)) &&
  argsOfList(style.maskPosition).every((at) => ORIGIN.has(at));

const fadesOut = (
  alpha: (p: number) => number,
  edge: number,
  inward: number,
  opaque: number,
  { clip, fade }: Cut
): boolean =>
  alpha(edge) === 0 &&
  alpha(edge + inward) > 0 &&
  Math.abs(edge - opaque) <= Math.min(fade, (clip[1] - clip[0]) / 2);

const maskTruncates = (
  style: CSSStyleDeclaration,
  box: DOMRect,
  text: DOMRect,
  cut: Cut
): boolean => {
  const layers = linearLayers(style.maskImage);
  const [inner] = layers ?? [];
  const layer =
    inner === undefined || layers?.length !== 1 || !wholeMask(style)
      ? null
      : layerOf(inner, box.width, box.height);

  if (layer === null || layer.axis !== cut.axis) {
    return false;
  }

  const along = cut.axis === "x";
  const length = along ? box.width : box.height;
  const at = stopsAt(layer.stops, length);
  const alphas = layer.stops.map((stop) => stop.alpha);
  const alpha = (p: number): number =>
    alphaAt(at, alphas, layer.reversed ? length - p : p);
  const local = localOf(text, box);
  const kept = keptSpan(
    opaqueRects(layer, { h: box.height, w: box.width, x: 0, y: 0 }),
    local,
    cut
  );
  const start = along ? local.x : local.y;
  const end = start + (along ? local.w : local.h);
  const [low, high] = cut.clip;

  if (kept === null || kept[1] - kept[0] < cut.least) {
    return false;
  }

  const head =
    kept[0] <= Math.max(start, low) + SLACK ||
    (start < low - SLACK && fadesOut(alpha, low, 1, kept[0], cut));
  const tail =
    kept[1] >= Math.min(end, high) - SLACK ||
    (end > high + SLACK && fadesOut(alpha, high, -1, kept[1], cut));

  return head && tail;
};

const maskRange = (
  style: CSSStyleDeclaration,
  box: DOMRect,
  text: DOMRect
): Range | null => {
  const layers = linearLayers(style.maskImage);
  const composite = layers === null ? null : compositeOf(style, layers.length);

  if (
    layers === null ||
    composite === null ||
    !plainMode(style) ||
    !plainBoxes(style)
  ) {
    return null;
  }

  const sizes = argsOfList(style.maskSize);
  const positions = argsOfList(style.maskPosition);
  const repeats = argsOfList(style.maskRepeat);
  const local: Region = {
    h: text.height,
    w: text.width,
    x: text.left - box.left,
    y: text.top - box.top,
  };
  let lo = composite === "add" ? 0 : 1;
  let hi = lo;

  for (const [index, inner] of indexed(layers)) {
    const region = regionOf(
      cycled(sizes, index, "auto"),
      cycled(positions, index, "0px 0px"),
      cycled(repeats, index, "repeat"),
      box
    );
    const layer = region === null ? null : layerOf(inner, region.w, region.h);

    if (region === null || layer === null) {
      return null;
    }

    const range = layerRange(layer, region, local);

    if (composite === "add") {
      lo = 1 - (1 - lo) * (1 - range.lo);
      hi = 1 - (1 - hi) * (1 - range.hi);
    } else {
      lo *= range.lo;
      hi *= range.hi;
    }
  }

  const outside =
    local.x < -SLACK ||
    local.y < -SLACK ||
    local.x + local.w > box.width + SLACK ||
    local.y + local.h > box.height + SLACK;

  return { hi, lo: outside ? 0 : lo };
};

const maskPeak = (style: CSSStyleDeclaration): number | null => {
  const [layer, ...rest] = argsOfList(style.maskImage);
  const inner = GRADIENT_CALL.exec(layer?.trim() ?? "")?.groups?.inner;

  if (inner === undefined || rest.length > 0 || !plainMode(style)) {
    return null;
  }

  const [head = "", ...stops] = argsOfList(inner);
  const lead = COLOR.exec(head.trim())?.groups?.color;
  const first = lead === undefined ? null : parseColor(lead);
  let peak = first?.rgba.a ?? 0;

  for (const stop of stops) {
    const color = COLOR.exec(stop.trim())?.groups?.color;
    const parsed = color === undefined ? null : parseColor(color);

    if (parsed === null) {
      return null;
    }

    peak = Math.max(peak, parsed.rgba.a);
  }

  return peak;
};

export { maskIsInert, maskPeak, maskRange, maskTruncates };
export type { Cut };
