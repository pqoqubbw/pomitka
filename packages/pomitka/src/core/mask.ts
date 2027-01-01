import { hasPrefix, hasSuffix } from "./affix";
import { parseColor } from "./color";
import { BOXES } from "./keywords";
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
  zeroSized,
} from "./layers";
import type { Region } from "./layers";
import { indexed, times } from "./native";
import { leadingNumber } from "./number";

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

const spansAlong = (
  rects: readonly Region[],
  text: Region,
  along: boolean
): Span[] =>
  merged(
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
  const spans = spansAlong(rects, text, along);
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

const SOLID = 1;

const TILED: ReadonlySet<string> = new Set(["repeat", "repeat repeat"]);

const ANY_GRADIENT =
  /^(?:-webkit-)?(?:repeating-)?(?:linear|radial|conic)-gradient\((?<inner>.*)\)$/su;

const evenLayer = (image: string, alpha: number): boolean => {
  const inner = ANY_GRADIENT.exec(image.trim())?.groups?.inner;

  if (inner === undefined) {
    return false;
  }

  const tones = argsOfList(inner).map((arg) => {
    const color = COLOR.exec(arg.trim())?.groups?.color;

    return color === undefined ? null : parseColor(color);
  });
  const first = tones.findIndex((tone) => tone !== null);

  return (
    first !== -1 && tones.slice(first).every((tone) => tone?.rgba.a === alpha)
  );
};

const solidLayer = (image: string): boolean => evenLayer(image, SOLID);

const blankLayer = (image: string): boolean => evenLayer(image, 0);

const emptyLayer = (style: CSSStyleDeclaration, index: number): boolean =>
  zeroSized(cycled(argsOfList(style.maskSize), index, "auto"));

const paintsNothing = (style: CSSStyleDeclaration): boolean => {
  const empty = argsOfList(style.maskImage).map((_layer, index) =>
    emptyLayer(style, index)
  );

  return (
    empty.length > 0 &&
    (empty.every(Boolean) ||
      (empty.at(-1) === true &&
        compositeOf(style, empty.length) === "intersect"))
  );
};

const solidOf = (style: CSSStyleDeclaration, box: DOMRect): Region[] | null => {
  const layers = argsOfList(style.maskImage);
  const clips = argsOfList(style.maskClip || "border-box");
  const areas = layers.map((_layer, index) =>
    emptyLayer(style, index)
      ? null
      : areaOf(style, box, cycled(clips, index, "border-box"))
  );

  return layers.length > 0 &&
    layers.every(solidLayer) &&
    compositeOf(style, layers.length) === "add" &&
    plainMode(style) &&
    argsOfList(style.maskRepeat).every((repeat) => TILED.has(repeat.trim()))
    ? areas.filter((area) => area !== null)
    : null;
};

const RADIAL_CALL = /^radial-gradient\((?<inner>.*)\)$/su;

const RADIAL_HEAD = /^(?:circle|ellipse|closest-|farthest-|at\s|-?[\d.])/u;

const PLACES: Readonly<Record<string, string>> = {
  bottom: "100%",
  center: "50%",
  left: "0%",
  right: "100%",
  top: "0%",
};

type Round = { cx: number; cy: number; rx: number; ry: number };

const reachIn = (
  [near, far]: Span,
  [low, high]: Span,
  extent: string,
  circle: boolean
): Span | null => {
  const [across, down] = hasPrefix(extent, "closest")
    ? [near, low]
    : [far, high];
  const side = hasPrefix(extent, "closest")
    ? Math.min(across, down)
    : Math.max(across, down);

  if (hasSuffix(extent, "-side")) {
    return circle ? [side, side] : [across, down];
  }

  if (!hasSuffix(extent, "-corner")) {
    return null;
  }

  const corner = Math.hypot(across, down);

  return circle ? [corner, corner] : [across * Math.SQRT2, down * Math.SQRT2];
};

const pairOf = (at: number, length: number): Span => {
  const sides = [Math.abs(at), Math.abs(length - at)];

  return [Math.min(...sides), Math.max(...sides)];
};

const roundIn = (head: string, width: number, height: number): Round | null => {
  const [shape = "", place = "center center"] = head.split(/(?:^|\s)at\s/u);
  const [px = "", py = "center", ...more] = wordsOf(place);
  const cx = positionOf(PLACES[px] ?? px, width);
  const cy = positionOf(PLACES[py] ?? py, height);
  const words = wordsOf(shape);
  const sizes = words.filter((word) => word !== "circle" && word !== "ellipse");
  const [first = "farthest-corner", second] = sizes;

  if (cx === null || cy === null || more.length > 0 || sizes.length > 2) {
    return null;
  }

  const span = reachIn(
    pairOf(cx, width),
    pairOf(cy, height),
    first,
    words.includes("circle")
  );
  const [rx, ry] = span ?? [
    positionOf(first, width),
    positionOf(second ?? first, second === undefined ? width : height),
  ];
  const known = rx !== null && ry !== null && rx > 0 && ry > 0;

  return known && Number.isFinite(cx + cy + rx + ry)
    ? { cx, cy, rx, ry }
    : null;
};

const around = (
  { cx, cy, rx, ry }: Round,
  share: number,
  region: Region
): Region[] => {
  const left = region.x + cx - rx * share;
  const right = region.x + cx + rx * share;
  const top = region.y + cy - ry * share;
  const bottom = region.y + cy + ry * share;
  const endX = region.x + region.w;
  const endY = region.y + region.h;

  return [
    { ...region, h: top - region.y },
    { ...region, h: endY - bottom, y: bottom },
    { ...region, w: left - region.x },
    { ...region, w: endX - right, x: right },
  ];
};

const INNER_TURNS = [0.1, 0.25, 0.5, 0.75, 0.9];

const within = (
  { cx, cy, rx, ry }: Round,
  share: number,
  region: Region
): Region[] =>
  INNER_TURNS.map((turn) => {
    const w = rx * share * Math.cos((turn * Math.PI) / 2);
    const h = ry * share * Math.sin((turn * Math.PI) / 2);

    return {
      h: h * 2,
      w: w * 2,
      x: region.x + cx - w,
      y: region.y + cy - h,
    };
  });

const roundRects = (inner: string, region: Region): Region[] | null => {
  const args = argsOfList(inner);
  const [head = ""] = args;
  const shaped = RADIAL_HEAD.test(head);
  const round = roundIn(shaped ? head : "", region.w, region.h);
  const stops =
    round === null ? null : stopsOf(shaped ? args.slice(1) : args, round.rx);

  if (round === null || stops === null) {
    return null;
  }

  const at = stopsAt(stops, round.rx).map((value) =>
    Math.max(value / round.rx, 0)
  );
  const lastFade = stops.findLastIndex(({ alpha }) => alpha < 1);
  const firstFade = stops.findIndex(({ alpha }) => alpha < 1);
  const outer = at[lastFade + 1];
  const solid = at[firstFade - 1];

  return [
    ...(outer === undefined ? [] : around(round, outer, region)),
    ...(solid === undefined ? [] : within(round, solid, region)),
  ].flatMap((rect) => overlap(rect, region) ?? []);
};

const readsEnough = (
  layers: readonly (string | null)[],
  composite: string
): boolean =>
  composite === "intersect"
    ? !layers.includes(null)
    : layers.some((inner) => inner !== null);

const solidRects = (
  inner: string,
  region: Region,
  round: boolean
): Region[] | null => {
  if (round) {
    return roundRects(inner, region);
  }

  const layer = layerOf(inner, region.w, region.h);

  return layer === null ? null : opaqueRects(layer, region);
};

const repeatsOf = (value: string): [boolean, boolean] | null => {
  const words = wordsOf(value);
  const [first = "repeat", second = first] = words;

  if (first === "repeat-x" || first === "repeat-y") {
    return [first === "repeat-x", first === "repeat-y"];
  }

  return [first, second].every((word) => hasSuffix(word, "repeat"))
    ? [first === "repeat", second === "repeat"]
    : null;
};

const tiledRects = (
  rects: readonly Region[],
  tile: Region,
  [across, down]: readonly [boolean, boolean],
  clip: Region
): Region[] =>
  rects.map((rect) => ({
    ...rect,
    ...(across && rect.w >= tile.w ? { w: clip.w, x: clip.x } : {}),
    ...(down && rect.h >= tile.h ? { h: clip.h, y: clip.y } : {}),
  }));

const layerRects = (
  inner: string,
  round: boolean,
  repeat: string,
  clip: Region,
  regionAt: (repeat: string) => Region | null
): Region[] | null => {
  const region = regionAt(repeat);

  if (region !== null) {
    return solidRects(inner, region, round);
  }

  const tile = regionAt("no-repeat");
  const repeats = repeatsOf(repeat);
  const empty = tile !== null && (tile.w <= 0 || tile.h <= 0);
  const rects = tile === null ? null : solidRects(inner, tile, round);

  if (empty) {
    return [];
  }

  return tile === null || repeats === null || rects === null
    ? null
    : tiledRects(rects, tile, repeats, clip);
};

const opaqueOf = (
  style: CSSStyleDeclaration,
  box: DOMRect
): Region[] | null => {
  const solid = solidOf(style, box);

  if (solid !== null) {
    return solid;
  }

  const images = argsOfList(style.maskImage);
  const composite = compositeOf(style, images.length);
  const rounds = images.map(
    (image) => RADIAL_CALL.exec(image.trim())?.groups?.inner ?? null
  );
  const layers = images.map(
    (image, index) => linearLayers(image)?.[0] ?? rounds[index] ?? null
  );

  if (
    composite === null ||
    !plainMode(style) ||
    !readsEnough(layers, composite)
  ) {
    return null;
  }

  const sizes = argsOfList(style.maskSize);
  const positions = argsOfList(style.maskPosition);
  const repeats = argsOfList(style.maskRepeat);
  const origins = argsOfList(style.maskOrigin || "border-box");
  const clips = argsOfList(style.maskClip || "border-box");
  const perLayer: Region[][] = [];

  for (const [index, inner] of indexed(layers)) {
    if (inner === null) {
      continue;
    }

    const origin = areaOf(style, box, cycled(origins, index, "border-box"));
    const clip = areaOf(style, box, cycled(clips, index, "border-box"));

    if (origin === null || clip === null) {
      return null;
    }

    const rects = layerRects(
      inner,
      rounds[index] !== null,
      cycled(repeats, index, "repeat"),
      clip,
      (repeat) => {
        const laid = regionOf(
          cycled(sizes, index, "auto"),
          cycled(positions, index, "0px 0px"),
          repeat,
          origin
        );

        return laid && { ...laid, x: laid.x + origin.x, y: laid.y + origin.y };
      }
    );

    if (rects === null) {
      return null;
    }

    perLayer.push(intersectAll(rects, [clip]));
  }

  let rects = composite === "add" ? perLayer.flat() : (perLayer[0] ?? []);

  if (composite === "intersect") {
    for (const layer of perLayer.slice(1)) {
      rects = intersectAll(rects, layer);
    }
  }

  return rects;
};

const CRISP = 1;

const KEPT_SHARE = 0.5;

const crispStops = (inner: string, region: Region): boolean => {
  const args = argsOfList(inner);
  const [head = ""] = args;
  const shaped = RADIAL_HEAD.test(head);
  const round = roundIn(shaped ? head : "", region.w, region.h);
  const stops =
    round === null ? null : stopsOf(shaped ? args.slice(1) : args, round.rx);

  if (round === null || stops === null) {
    return false;
  }

  const at = stopsAt(stops, round.rx);

  return stops.every(({ alpha }, index) => {
    const next = stops[index + 1];

    return (
      (alpha === 0 || alpha === 1) &&
      (next === undefined ||
        next.alpha === alpha ||
        (at[index + 1] ?? 0) - (at[index] ?? 0) <= CRISP)
    );
  });
};

const PIXELS = /^[\d.]+px$/u;

type Framed = { box: DOMRect; scale: number; text: DOMRect };

const SIDES = {
  height: [
    "paddingTop",
    "paddingBottom",
    "borderTopWidth",
    "borderBottomWidth",
  ],
  width: ["paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth"],
} as const;

const laidOut = (
  style: CSSStyleDeclaration,
  side: "height" | "width"
): number => {
  const length = style[side];

  if (!PIXELS.test(length)) {
    return 0;
  }

  return style.boxSizing === "border-box"
    ? leadingNumber(length)
    : SIDES[side].reduce(
        (sum, name) => sum + leadingNumber(style[name]),
        leadingNumber(length)
      );
};

const SAME_SIZE = 1;

const BAR = 20;

const SCROLLS: ReadonlySet<string> = new Set(["auto", "scroll"]);

const barRoom = (style: CSSStyleDeclaration): number =>
  style.boxSizing !== "border-box" &&
  (SCROLLS.has(style.overflowX) || SCROLLS.has(style.overflowY))
    ? BAR
    : 0;

const scaleOf = (style: CSSStyleDeclaration, box: DOMRect): number | null => {
  const width = laidOut(style, "width");
  const height = laidOut(style, "height");

  if (width <= 0 || height <= 0) {
    return null;
  }

  const room = barRoom(style);
  const rests = [box.width - width, box.height - height];
  const bars = rests.filter((rest) => rest > SAME_SIZE);

  if (
    rests.every((rest) => rest >= -SAME_SIZE && rest <= room + SAME_SIZE) &&
    Math.max(...bars) - Math.min(...bars) <= SAME_SIZE
  ) {
    return 1;
  }

  const scale = width > height ? box.width / width : box.height / height;

  return room === 0 &&
    scale > 0 &&
    Math.abs(box.width / scale - width) <= SAME_SIZE &&
    Math.abs(box.height / scale - height) <= SAME_SIZE
    ? scale
    : null;
};

const framed = (
  style: CSSStyleDeclaration,
  box: DOMRect,
  text: DOMRect
): Framed | null => {
  const scale = scaleOf(style, box);

  if (scale === null || scale === 1) {
    return scale === null ? null : { box, scale, text };
  }

  return {
    box: new DOMRect(0, 0, box.width / scale, box.height / scale),
    scale,
    text: new DOMRect(
      (text.left - box.left) / scale,
      (text.top - box.top) / scale,
      text.width / scale,
      text.height / scale
    ),
  };
};

const localOf = (text: DOMRect, box: DOMRect): Region => ({
  h: text.height,
  w: text.width,
  x: text.left - box.left,
  y: text.top - box.top,
});

const roundRegion = (
  style: CSSStyleDeclaration,
  box: DOMRect
): Region | null => {
  const inner = RADIAL_CALL.exec(style.maskImage.trim())?.groups?.inner;
  const region =
    inner === undefined
      ? null
      : regionOf(
          cycled(argsOfList(style.maskSize), 0, "auto"),
          cycled(argsOfList(style.maskPosition), 0, "0px 0px"),
          cycled(argsOfList(style.maskRepeat), 0, "repeat"),
          box
        );

  return inner !== undefined && region !== null && crispStops(inner, region)
    ? region
    : null;
};

const maskCuts = (style: CSSStyleDeclaration, shown: DOMRect): boolean => {
  const frame = framed(style, shown, shown);

  return frame !== null && roundRegion(style, frame.box) !== null;
};

const spreadOf = (region: Region | null): number =>
  region === null ? 0 : region.w * region.h;

const jointSpread = (one: Region, other: Region): number =>
  spreadOf(one) + spreadOf(other) - spreadOf(overlap(one, other));

const maskPunches = (
  style: CSSStyleDeclaration,
  shown: DOMRect,
  words: DOMRect
): boolean => {
  const frame = framed(style, shown, words);

  if (frame === null || roundRegion(style, frame.box) === null) {
    return false;
  }

  const spot = localOf(frame.text, frame.box);

  const parts = (opaqueOf(style, frame.box) ?? []).flatMap(
    (rect) => overlap(rect, spot) ?? []
  );
  const least = spot.w * spot.h * KEPT_SHARE;

  return parts.some((one) =>
    parts.some((other) => jointSpread(one, other) >= least)
  );
};

const XOR: ReadonlySet<string> = new Set(["exclude", "xor"]);

const INTERSECT: ReadonlySet<string> = new Set(["intersect", "source-in"]);

const CORNER = 1 - Math.SQRT1_2;

const CORNERS = [
  "border-top-left-radius",
  "border-top-right-radius",
  "border-bottom-right-radius",
  "border-bottom-left-radius",
] as const;

const roundOf = (style: CSSStyleDeclaration, box: DOMRect): number => {
  const half = Math.min(box.width, box.height) / 2;

  return Math.max(
    ...CORNERS.map((corner) => {
      const radius = style.getPropertyValue(corner);

      return PIXELS.test(radius)
        ? Math.min(leadingNumber(radius) || 0, half)
        : half;
    })
  );
};

const holds = (area: Region, spot: Region, inset: number): boolean =>
  spot.x >= area.x + inset &&
  spot.y >= area.y + inset &&
  spot.x + spot.w <= area.x + area.w - inset &&
  spot.y + spot.h <= area.y + area.h - inset;

const joined = (
  style: CSSStyleDeclaration,
  layers: number,
  modes: ReadonlySet<string>
): boolean => {
  const composites = argsOfList(style.maskComposite);

  return times(layers - 1, (index) =>
    cycled(composites, index, "add").trim()
  ).every((mode) => modes.has(mode));
};

const maskClears = (
  style: CSSStyleDeclaration,
  shown: DOMRect,
  words: DOMRect
): boolean => {
  const frame = framed(style, shown, words);

  if (frame === null) {
    return false;
  }

  const { box, text } = frame;
  const layers = argsOfList(style.maskImage);
  const clips = argsOfList(style.maskClip || "border-box");

  if (
    layers.length < 2 ||
    layers.some((_layer, index) => emptyLayer(style, index)) ||
    !plainMode(style) ||
    !argsOfList(style.maskRepeat).every((repeat) => TILED.has(repeat.trim()))
  ) {
    return false;
  }

  const spot = localOf(text, box);
  const inset = roundOf(style, box) * CORNER + 1;
  const areas = layers.map((_, index) =>
    areaOf(style, box, cycled(clips, index, "border-box"))
  );

  if (joined(style, layers.length, INTERSECT)) {
    return layers.some((layer, index) => {
      const area = areas[index] ?? null;

      return blankLayer(layer) && area !== null && holds(area, spot, inset);
    });
  }

  if (!layers.every(solidLayer) || !joined(style, layers.length, XOR)) {
    return false;
  }

  let holding = 0;

  for (const area of areas) {
    if (area === null) {
      return false;
    }

    if (holds(area, spot, inset)) {
      holding += 1;
    } else if (overlap(area, spot) !== null) {
      return false;
    }
  }

  return holding % 2 === 0;
};

const plainBoxes = (style: CSSStyleDeclaration): boolean =>
  [style.maskOrigin, style.maskClip].every(
    (value) =>
      value === undefined ||
      value === "" ||
      argsOfList(value).every((item) => item.trim() === "border-box")
  );

const WHOLE: ReadonlySet<string> = new Set(["auto", "auto auto", "100% 100%"]);

const ORIGIN: ReadonlySet<string> = new Set(["0% 0%", "0px 0px"]);

const wholeMask = (style: CSSStyleDeclaration): boolean =>
  plainMode(style) &&
  plainBoxes(style) &&
  argsOfList(style.maskSize).every((size) => WHOLE.has(size)) &&
  argsOfList(style.maskPosition).every((at) => ORIGIN.has(at));

const solidWhole = (style: CSSStyleDeclaration): boolean =>
  argsOfList(style.maskImage).every(solidLayer) &&
  wholeMask(style) &&
  compositeOf(style, argsOfList(style.maskImage).length) === "add";

const maskIsInert = (
  style: CSSStyleDeclaration,
  box: DOMRect,
  text: DOMRect,
  scroll: Scroll
): boolean => {
  if (solidWhole(style)) {
    const whole = { h: box.height, w: box.width, x: 0, y: 0 };

    return reaches([whole], localOf(text, box), scroll);
  }

  const frame = framed(style, box, text);
  const rects = frame === null ? null : opaqueOf(style, frame.box);

  if (frame === null || rects === null) {
    return false;
  }

  const spanIn = (span: Span | null): Span | null =>
    span && [span[0] / frame.scale, span[1] / frame.scale];

  return reaches(rects, localOf(frame.text, frame.box), {
    x: spanIn(scroll.x),
    y: spanIn(scroll.y),
  });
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

type Cut = { axis: Axis; clip: Span; fade: number; least: number };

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
  const spans = spansAlong(rects, text, along).filter(
    ([low, high]) => high > from + SLACK && low < to - SLACK
  );
  const [span] = spans;

  return span === undefined || spans.length > 1
    ? null
    : [Math.max(span[0], from), Math.min(span[1], to)];
};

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
    inner === undefined ||
    layers?.length !== 1 ||
    !wholeMask(style) ||
    scaleOf(style, box) !== 1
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

const spans = (
  region: Region,
  box: DOMRect,
  text: Region,
  axis: Axis
): boolean => {
  const [at, length, from, to] =
    axis === "x"
      ? [region.x, region.w, region.y, region.y + region.h]
      : [region.y, region.h, region.x, region.x + region.w];
  const [full, low, high] =
    axis === "x"
      ? [box.width, text.y, text.y + text.h]
      : [box.height, text.x, text.x + text.w];

  return (
    at <= SLACK &&
    at + length >= full - SLACK &&
    from <= low + SLACK &&
    to >= high - SLACK
  );
};

const clearLayer = (layer: Layer, region: Region, box: DOMRect): boolean => {
  const [size, whole] =
    layer.axis === "x" ? [region.w, box.width] : [region.h, box.height];

  return (
    region.x <= SLACK &&
    region.y <= SLACK &&
    region.w >= box.width - SLACK &&
    region.h >= box.height - SLACK &&
    opaqueSpans(layer, size).some(
      ([from, to]) => from <= SLACK && to >= whole - SLACK
    )
  );
};

const scrollFade = (
  style: CSSStyleDeclaration,
  shown: DOMRect,
  axis: Axis,
  seen: DOMRect
): boolean => {
  const frame = framed(style, shown, seen);

  if (frame === null) {
    return false;
  }

  const { box } = frame;
  const text = localOf(frame.text, box);
  const size = axis === "x" ? text.w : text.h;
  const layers = linearLayers(style.maskImage);

  const composite = layers === null ? null : compositeOf(style, layers.length);

  if (layers === null || composite === null || !plainMode(style)) {
    return false;
  }

  const sizes = argsOfList(style.maskSize);
  const positions = argsOfList(style.maskPosition);
  const repeats = argsOfList(style.maskRepeat);
  const length = axis === "x" ? box.width : box.height;
  let fades = 0;

  for (const [index, inner] of indexed(layers)) {
    const layer = layerOf(inner, box.width, box.height);

    if (layer === null) {
      return false;
    }

    const region = regionOf(
      cycled(sizes, index, "auto"),
      cycled(positions, index, "0px 0px"),
      cycled(repeats, index, "repeat"),
      box
    );

    if (
      layer.stops.every((stop) => stop.alpha === 1) ||
      (composite === "intersect" &&
        region !== null &&
        clearLayer(layer, region, box))
    ) {
      continue;
    }

    if (
      layer.axis !== axis ||
      region === null ||
      !spans(region, box, text, axis) ||
      !opaqueSpans(layer, length).some(([from, to]) => to - from >= size)
    ) {
      return false;
    }

    fades += 1;
  }

  return fades > 0;
};

const maskRange = (
  style: CSSStyleDeclaration,
  shown: DOMRect,
  words: DOMRect
): Range | null => {
  if (paintsNothing(style)) {
    return { hi: 0, lo: 0 };
  }

  const frame = framed(style, shown, words);

  if (frame === null) {
    return null;
  }

  const { box, text } = frame;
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
  const local = localOf(text, box);
  let lo = composite === "add" ? 0 : 1;
  let hi = lo;

  for (const [index, inner] of indexed(layers)) {
    if (emptyLayer(style, index)) {
      continue;
    }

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

const maskHides = (
  style: CSSStyleDeclaration,
  outer: DOMRect,
  words: DOMRect
): boolean => {
  if (paintsNothing(style)) {
    return true;
  }

  const frame = framed(style, outer, words);

  if (frame === null) {
    return false;
  }

  const { box, text } = frame;
  const left = Math.max(text.left, box.left);
  const top = Math.max(text.top, box.top);
  const shown = new DOMRect(
    left,
    top,
    Math.max(0, Math.min(text.right, box.right) - left),
    Math.max(0, Math.min(text.bottom, box.bottom) - top)
  );

  if ((maskRange(style, box, shown)?.hi ?? 1) > 0) {
    return false;
  }

  const sizes = argsOfList(style.maskSize);
  const positions = argsOfList(style.maskPosition);
  const repeats = argsOfList(style.maskRepeat);
  const local = localOf(shown, box);

  return argsOfList(style.maskImage).every((_, index) => {
    const repeat = cycled(repeats, index, "repeat");
    const tile = regionOf(
      cycled(sizes, index, "auto"),
      cycled(positions, index, "0px 0px"),
      repeat,
      box
    );

    return (
      repeat.trim() === "no-repeat" ||
      (tile !== null && holds(tile, local, -SLACK))
    );
  });
};

const fadeAxes = (
  style: CSSStyleDeclaration,
  box: DOMRect
): ReadonlySet<Axis> | null => {
  const layers = linearLayers(style.maskImage);
  const sizes = argsOfList(style.maskSize);
  const axes = new Set<Axis>();

  if (layers === null || !sizes.every((size) => WHOLE.has(size.trim()))) {
    return null;
  }

  for (const inner of layers) {
    const layer = layerOf(inner, box.width, box.height);

    if (layer === null) {
      return null;
    }

    if (layer.stops.some(({ alpha }) => alpha !== layer.stops[0]?.alpha)) {
      axes.add(layer.axis);
    }
  }

  return axes;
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

const MASK_URL = /^url\((?:"[^"#]*"|'[^'#]*'|[^()'"#]*)\)$/u;

const LENGTH_ONLY = /^-?[\d.]+(?:px|%)$/u;

const REPEATS: Readonly<Record<string, readonly [boolean, boolean]>> = {
  "no-repeat": [false, false],
  "no-repeat no-repeat": [false, false],
  "no-repeat repeat": [false, true],
  "repeat no-repeat": [true, false],
  "repeat-x": [true, false],
  "repeat-y": [false, true],
};

const sizedLayer = (image: string, size: string): boolean => {
  if (ANY_GRADIENT.test(image)) {
    return true;
  }

  const words = wordsOf(size);

  return (
    MASK_URL.test(image) &&
    words.length <= 2 &&
    words.some((word) => LENGTH_ONLY.test(word)) &&
    words.every((word) => word === "auto" || LENGTH_ONLY.test(word))
  );
};

const looseAxes = (image: string, size: string): [boolean, boolean] => {
  const [width = "auto", height = "auto"] = wordsOf(size);

  return MASK_URL.test(image)
    ? [width === "auto", height === "auto"]
    : [false, false];
};

const tileOf = (
  style: CSSStyleDeclaration,
  box: DOMRect,
  index: number,
  image: string
): Region | null | undefined => {
  const size = cycled(argsOfList(style.maskSize), index, "auto").trim();
  const repeat =
    REPEATS[cycled(argsOfList(style.maskRepeat), index, "repeat").trim()];
  const origin = areaOf(
    style,
    box,
    cycled(argsOfList(style.maskOrigin || "border-box"), index, "border-box")
  );
  const clip = areaOf(
    style,
    box,
    cycled(argsOfList(style.maskClip || "border-box"), index, "border-box")
  );

  if (
    repeat === undefined ||
    origin === null ||
    clip === null ||
    !sizedLayer(image, size)
  ) {
    return undefined;
  }

  const laid = regionOf(
    size,
    cycled(argsOfList(style.maskPosition), index, "0px 0px"),
    "no-repeat",
    origin
  );

  if (laid === null) {
    return undefined;
  }

  const loose = looseAxes(image, size);
  const alongX = repeat[0] || loose[0];
  const alongY = repeat[1] || loose[1];
  const tile = {
    h: alongY ? clip.h : laid.h,
    w: alongX ? clip.w : laid.w,
    x: alongX ? clip.x : laid.x + origin.x,
    y: alongY ? clip.y : laid.y + origin.y,
  };

  return overlap(tile, clip);
};

const BORDER_SOURCE = "-webkit-mask-box-image-source";

const maskBounds = (
  style: CSSStyleDeclaration,
  shown: DOMRect
): DOMRect[] | null => {
  const frame = framed(style, shown, shown);

  if (frame === null) {
    return null;
  }

  const { box, scale } = frame;
  const layers = argsOfList(style.maskImage).map((layer) => layer.trim());
  const border = style.getPropertyValue(BORDER_SOURCE).trim();

  if (layers.length === 0 || (border !== "" && border !== "none")) {
    return null;
  }

  const out: DOMRect[] = [];

  for (const [index, image] of indexed(layers)) {
    const tile = tileOf(style, box, index, image);

    if (tile === undefined) {
      return null;
    }

    if (tile !== null) {
      out.push(
        new DOMRect(
          shown.left + tile.x * scale,
          shown.top + tile.y * scale,
          tile.w * scale,
          tile.h * scale
        )
      );
    }
  }

  return out;
};

export {
  fadeAxes,
  maskBounds,
  maskClears,
  maskCuts,
  maskHides,
  maskIsInert,
  maskPeak,
  maskPunches,
  maskRange,
  paintsNothing,
  maskTruncates,
  scrollFade,
};
export type { Cut };
