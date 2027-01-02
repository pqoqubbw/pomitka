import { hasPrefix, hasSuffix } from "./affix";
import { animates, playingOn } from "./animated";
import { clipRects, insetRect } from "./clip";
import { COLOR_TOKEN, endsOf, parseColor } from "./color";
import type { Rgba } from "./color";
import {
  flattenedTo,
  hasDepth,
  inDepth,
  landOf,
  rolled,
  shapeOf,
  tokensOf,
} from "./depth";
import type { Landing } from "./depth";
import { DOC } from "./doc";
import { tagOf } from "./dom";
import {
  flatParentOf,
  holdsFlat,
  isElementNode,
  isTextNode,
  matchesOf,
  nodeAfter,
  nodeBefore,
  previousSiblingOf,
} from "./el";
import { indexIn } from "./epoch";
import { focusRing } from "./focus-ring";
import { styleAt } from "./held-page";
import { canClip, holdsAbsolute, holdsFixed } from "./holds";
import { gradientSamples } from "./hull";
import { isInitial } from "./initial";
import { BORDER_SIDES, PSEUDOS, SIDES, SCROLLING, TILING } from "./keywords";
import {
  argsOfList,
  attachedOf,
  boxIn,
  cycled,
  frameFills,
  linearLayers,
  positionOf,
  regionOf,
  shrink,
  wordsOf,
} from "./layers";
import { lazy } from "./lazy";
import { maskBounds, maskClears } from "./mask";
import { seatOf } from "./meter";
import { calm } from "./motion";
import { indexed } from "./native";
import { erf, leadingNumber } from "./number";
import {
  inGecko,
  isolates,
  ITEM,
  levelOf,
  MEDIA,
  stacks,
  holdsSunk,
} from "./order";
import { pinsAt } from "./pinned";
import { awaitsPicture, markAlpha, naturalOf, sizeOf } from "./pixels";
import type { Natural } from "./pixels";
import {
  everlasting,
  frameOf,
  keysIn,
  keysWritten,
  wakes,
  peaksOf,
  pulsesOf,
  shadowsOf,
} from "./pulse";
import type { Drop, Keys, Pulse } from "./pulse";
import { animationsIn, livingRoot } from "./shadow";
import {
  gapTo,
  linearOf,
  steadyBox,
  times as timesLinear,
  turnOf as turnLinear,
} from "./tilt";
import type { Linear, Point } from "./tilt";
import { unposed } from "./unposed";
import { WIN } from "./win";
import { zoomOf } from "./zoom";

type Mode =
  | "darken"
  | "exclusion"
  | "lighten"
  | "multiply"
  | "normal"
  | "screen";

type Mark = { box: DOMRect; layer: string };

type Reach = "edge" | "in" | "out";

type Fill = {
  after: boolean;
  clears: ((text: DOMRect) => boolean) | null;
  color: Rgba | null;
  curve: ((text: DOMRect) => Reach) | null;
  faint: number;
  flows: boolean;
  mark: Mark | null;
  mode: Mode;
  masked: boolean;
  pinned: boolean;
  pulse: ((text: DOMRect, own: boolean) => Rgba[][] | null) | null;
  sticks: boolean;
  rect: DOMRect;
  shade: number | null;
  style: CSSStyleDeclaration | null;
  z: number | null;
};

const MODES: readonly Mode[] = [
  "darken",
  "exclusion",
  "lighten",
  "multiply",
  "normal",
  "screen",
];

const modeOf = (style: CSSStyleDeclaration): Mode | null =>
  MODES.find((mode) => mode === style.mixBlendMode) ?? null;

type Look = {
  fills: readonly Fill[];
  context: boolean;
  aside: boolean;
};

const CORNER = 1 - Math.SQRT1_2;

const SLACK = 0.5;

const same = (a: Rgba, b: Rgba): boolean =>
  a.r === b.r && a.g === b.g && a.b === b.b && a.a === b.a;

const flatLayer = (layer: string): Rgba | null => {
  const tokens = layer.match(COLOR_TOKEN) ?? [];
  const colors = tokens.map((token) => parseColor(token));
  const [first] = colors;

  if (!first || colors.some((color) => color === null || color.outOfGamut)) {
    return null;
  }

  return colors.every((color) => color !== null && same(color.rgba, first.rgba))
    ? first.rgba
    : null;
};

type Patch = {
  rect: DOMRect;
  color: Rgba | null;
  curve?: Fill["curve"];
  shade?: number;
};

const scaled = (color: Rgba, opacity: number): Rgba => ({
  ...color,
  a: color.a * opacity,
});

const paintedBox = (
  rect: DOMRect,
  style: CSSStyleDeclaration
): DOMRect | null => {
  const clip = argsOfList(style.backgroundClip).at(-1) ?? "border-box";

  if (clip === "text") {
    return null;
  }

  const box = boxIn(rect, style, clip);
  const [x, y] = cornerInset(style, rect.width, rect.height);

  return shrink(box, [y, x, y, x]);
};

const radiusOf = (value: string, size: number): number =>
  hasSuffix(value, "%") ? (leadingNumber(value) / 100) * size : px(value);

type Corner = readonly [rx: number, ry: number];

const SHARP: Corner = [0, 0];

const cornersOf = (
  style: CSSStyleDeclaration,
  width: number,
  height: number
): readonly Corner[] => {
  if (style.borderRadius === "0px") {
    return [];
  }

  const corners = [
    style.borderTopLeftRadius,
    style.borderTopRightRadius,
    style.borderBottomRightRadius,
    style.borderBottomLeftRadius,
  ].map((value): Corner => {
    const [rx = "0px", ry = rx] = value.trim().split(/\s+/u);

    return [radiusOf(rx, width), radiusOf(ry, height)];
  });
  const [tl = SHARP, tr = SHARP, br = SHARP, bl = SHARP] = corners;
  const fit = Math.min(
    1,
    ...[
      [width, tl[0] + tr[0]],
      [width, bl[0] + br[0]],
      [height, tl[1] + bl[1]],
      [height, tr[1] + br[1]],
    ].map(([room = 0, sum = 0]) => (sum > 0 ? room / sum : 1))
  );

  return corners.map(([rx, ry]): Corner => [rx * fit, ry * fit]);
};

const roundOf = (
  style: CSSStyleDeclaration,
  width: number,
  height: number
): [number, number] => {
  const corners = cornersOf(style, width, height);
  const rx = Math.max(0, ...corners.map(([value]) => value));
  const ry = Math.max(0, ...corners.map(([, value]) => value));

  return [Math.min(rx, width / 2), Math.min(ry, height / 2)];
};

const gapsTo = (rect: DOMRect, area: DOMRect): readonly Corner[] => [
  [area.left - rect.left, area.top - rect.top],
  [rect.right - area.right, area.top - rect.top],
  [rect.right - area.right, rect.bottom - area.bottom],
  [area.left - rect.left, rect.bottom - area.bottom],
];

const clearOfCorner = ([rx, ry]: Corner, x: number, y: number): boolean =>
  x >= rx || y >= ry || Math.hypot((rx - x) / rx, (ry - y) / ry) <= 1;

const withinCorners = (
  rect: DOMRect,
  corners: readonly Corner[],
  area: DOMRect
): boolean => {
  const near = gapsTo(rect, area);

  return corners.every((corner, index) => {
    const [x, y] = near[index] ?? SHARP;

    return clearOfCorner(corner, x, y);
  });
};

const outsideCorners = (
  rect: DOMRect,
  corners: readonly Corner[],
  area: DOMRect
): boolean => {
  const near = gapsTo(rect, area);

  return corners.some(([rx, ry], index) => {
    const [left, top] = near[index] ?? SHARP;
    const x = left + area.width;
    const y = top + area.height;

    return x < rx && y < ry && Math.hypot((rx - x) / rx, (ry - y) / ry) >= 1;
  });
};

const insideCorners = (
  rect: DOMRect,
  style: CSSStyleDeclaration,
  area: DOMRect,
  zoom: number
): boolean =>
  withinCorners(
    rect,
    cornersOf(style, rect.width / zoom, rect.height / zoom).map(
      ([rx, ry]): Corner => [rx * zoom, ry * zoom]
    ),
    area
  );

const cornerInset = (
  style: CSSStyleDeclaration,
  width: number,
  height: number
): [number, number] => {
  const [rx, ry] = roundOf(style, width, height);

  return [rx * CORNER, ry * CORNER];
};

const paintsAcross = (
  rect: DOMRect,
  style: CSSStyleDeclaration,
  area: DOMRect,
  zoom: number
): boolean =>
  argsOfList(style.backgroundClip).at(-1) === "border-box" &&
  covers(rect, area) &&
  insideCorners(rect, style, area, zoom);

type Edges = { bottom: number; left: number; right: number; top: number };

const clearOfCorners = (
  rect: DOMRect,
  style: CSSStyleDeclaration,
  area: Edges
): [number, number] => {
  const [rx, ry] = roundOf(style, rect.width, rect.height);

  if (area.left >= rect.left + rx && area.right <= rect.right - rx) {
    return [rx, 0];
  }

  return area.top >= rect.top + ry && area.bottom <= rect.bottom - ry
    ? [0, ry]
    : [rx * CORNER, ry * CORNER];
};

const paintedNear = (
  rect: DOMRect,
  style: CSSStyleDeclaration,
  area: Edges
): DOMRect | null => {
  const clip = argsOfList(style.backgroundClip).at(-1) ?? "border-box";
  const [x, y] = clearOfCorners(rect, style, area);

  return clip === "text"
    ? null
    : shrink(boxIn(rect, style, clip), [y, x, y, x]);
};

const imagePatches = (style: CSSStyleDeclaration, rect: DOMRect): Patch[] => {
  const image = style.backgroundImage;

  if (image === "none") {
    return [];
  }

  const layers = linearLayers(image);

  if (layers === null) {
    return [{ color: null, rect }];
  }

  const sizes = argsOfList(style.backgroundSize);
  const positions = argsOfList(style.backgroundPosition);
  const repeats = argsOfList(style.backgroundRepeat);
  const origins = argsOfList(style.backgroundOrigin);
  const patches: Patch[] = [];

  for (const [index, layer] of indexed(layers)) {
    const origin = boxIn(rect, style, cycled(origins, index, "padding-box"));
    const region = regionOf(
      cycled(sizes, index, "auto"),
      cycled(positions, index, "0px 0px"),
      cycled(repeats, index, "repeat"),
      origin
    );

    patches.unshift(
      region === null
        ? { color: null, rect }
        : {
            color: flatLayer(layer),
            rect: new DOMRect(
              origin.left + region.x,
              origin.top + region.y,
              region.w,
              region.h
            ),
          }
    );
  }

  return patches;
};

const PLACED_LAYER =
  /^(?:-webkit-)?(?:url|image-set|(?:repeating-)?(?:linear|radial|conic)-gradient)\(/u;

const spanMisses = (
  size: string | undefined,
  position: string | undefined,
  repeat: string | undefined,
  span: { start: number; total: number; from: number; to: number }
): boolean => {
  const length =
    size === undefined || size === "auto" ? null : positionOf(size, span.total);

  if (length === 0) {
    return true;
  }

  if (repeat !== "no-repeat" || length === null || Number.isNaN(length)) {
    return false;
  }

  const at = positionOf(position ?? "0%", span.total - length);

  return (
    at !== null &&
    !Number.isNaN(at) &&
    (span.start + at + length <= span.from || span.start + at >= span.to)
  );
};

type View = {
  width: number;
  height: number;
  x: readonly [number, number];
  y: readonly [number, number];
};

const GRADIENT_LAYER: Readonly<RegExp> =
  /^(?:repeating-)?(?:linear|radial|conic)-gradient\(/u;

const clearLayer = (layer: string): boolean => {
  if (!GRADIENT_LAYER.test(layer)) {
    return false;
  }

  const colors = layer.match(COLOR_TOKEN) ?? [];

  return (
    colors.length > 0 &&
    colors.every((color) => parseColor(color)?.rgba.a === 0)
  );
};

const imagesSized = (style: CSSStyleDeclaration): boolean =>
  argsOfList(style.backgroundImage).every((layer) => {
    if (!hasPrefix(layer, "url(")) {
      return true;
    }

    const size = sizeOf(layer);

    return size !== null && size[0] > 0 && size[1] > 0;
  });

const meets = (a: DOMRect, b: DOMRect): boolean =>
  a.left < b.right - SLACK &&
  a.right > b.left + SLACK &&
  a.top < b.bottom - SLACK &&
  a.bottom > b.top + SLACK;

type Torn = { own: boolean; parts: readonly DOMRect[] };

const SLICED: ReadonlySet<string> = new Set(["", "slice"]);

const tornOf = (
  el: Element,
  style: CSSStyleDeclaration,
  own: boolean
): Torn | null => {
  if (style.display !== "inline") {
    return null;
  }

  const parts = [...el.getClientRects()];
  const [first] = parts;

  return first !== undefined &&
    parts.length > 1 &&
    style.direction === "ltr" &&
    style.writingMode === "horizontal-tb" &&
    SLICED.has(style.getPropertyValue("box-decoration-break")) &&
    SLICED.has(style.getPropertyValue("-webkit-box-decoration-break")) &&
    parts.every((part) => Math.abs(part.height - first.height) <= SLACK)
    ? { own, parts }
    : null;
};

const tileWords = (
  words: readonly string[],
  natural: Natural | null,
  area: DOMRect
): readonly (string | undefined)[] => {
  const [first = "auto", second = "auto"] = words;

  const fits = first === "contain" || first === "cover";

  if (
    natural === null ||
    natural.kind === "loose" ||
    (natural.kind === "guessed" && !fits)
  ) {
    return words;
  }

  const [wide, tall] = natural.size;
  const free = first === "auto" && second === "auto";

  if (free && natural.kind === "fixed") {
    return [`${wide}px`, `${tall}px`];
  }

  if (free || fits) {
    const fit = (first === "cover" ? Math.max : Math.min)(
      area.width / wide,
      area.height / tall
    );

    return [`${wide * fit}px`, `${tall * fit}px`];
  }

  if (first === "auto") {
    const height = positionOf(second, area.height);

    return [height === null ? first : `${(height * wide) / tall}px`, second];
  }

  if (second === "auto") {
    const width = positionOf(first, area.width);

    return [first, width === null ? second : `${(width * tall) / wide}px`];
  }

  return words;
};

const slicesOf = (
  parts: readonly DOMRect[],
  from: number,
  to: number
): DOMRect[] => {
  const slices: DOMRect[] = [];
  let start = 0;

  for (const part of parts) {
    const low = Math.max(from, start);
    const high = Math.min(to, start + part.width);

    if (high > low) {
      slices.push(
        new DOMRect(part.left + low - start, part.top, high - low, part.height)
      );
    }

    start += part.width;
  }

  return slices;
};

type Strip = {
  natural: Natural | null;
  origin: string;
  size: readonly string[];
  x: string | undefined;
};

const stripMisses = (
  style: CSSStyleDeclaration,
  { own, parts }: Torn,
  text: DOMRect,
  { natural, origin, size, x }: Strip
): boolean => {
  const whole = new DOMRect(
    0,
    0,
    parts.reduce((sum, part) => sum + part.width, 0),
    parts[0]?.height ?? 0
  );
  const area = boxIn(whole, style, origin);
  const inner = boxIn(whole, style, "content-box");
  const [width] = tileWords(size, natural, area);
  const length =
    width === undefined || width === "auto"
      ? null
      : positionOf(width, area.width);
  const at =
    length === null ? null : positionOf(x ?? "0%", area.width - length);

  if (
    length === null ||
    at === null ||
    Number.isNaN(length) ||
    Number.isNaN(at)
  ) {
    return false;
  }

  const from = area.left + at;
  const spots = slicesOf(parts, from, from + length);
  const zones = own ? slicesOf(parts, inner.left, inner.right) : [text];

  return !spots.some(
    (spot) =>
      meets(spot, text) &&
      zones.some((zone) => meets(spot, zone) && meets(zone, text))
  );
};

const repeatsOf = (
  value: string
): readonly [string | undefined, string | undefined] => {
  const repeat = wordsOf(value);

  return TILING[repeat[0] ?? ""] ?? [repeat[0], repeat[1] ?? repeat[0]];
};

const imageMisses = (
  style: CSSStyleDeclaration,
  rect: DOMRect,
  text: DOMRect,
  view: View | null = null,
  torn: Torn | null = null
): boolean => {
  const sizes = argsOfList(style.backgroundSize);
  const positions = argsOfList(style.backgroundPosition);
  const repeats = argsOfList(style.backgroundRepeat);
  const origins = argsOfList(style.backgroundOrigin);
  const attachments = argsOfList(attachedOf(style));
  const layers = [...indexed(argsOfList(style.backgroundImage))].filter(
    ([, layer]) => layer !== "none"
  );

  return (
    layers.length > 0 &&
    layers
      .filter(([, layer]) => !clearLayer(layer))
      .every(([index, layer]) => {
        const natural = naturalOf(layer);

        if (natural?.size.every((side) => side === 0) === true) {
          return true;
        }

        const attachment = cycled(attachments, index, "scroll");
        const fixed = attachment === "fixed" ? view : null;

        if (attachment !== "scroll" && fixed === null) {
          return false;
        }

        const box =
          fixed === null
            ? boxIn(rect, style, cycled(origins, index, "padding-box"))
            : new DOMRect(0, 0, fixed.width, fixed.height);
        const [left, right] = fixed?.x ?? [text.left, text.right];
        const [top, bottom] = fixed?.y ?? [text.top, text.bottom];
        const words = wordsOf(cycled(sizes, index, "auto"));
        const [width, height] = tileWords(words, natural, box);
        const [x, y] = wordsOf(cycled(positions, index, "0% 0%"));
        const [rx, ry] = repeatsOf(cycled(repeats, index, "repeat"));

        if (!PLACED_LAYER.test(layer)) {
          return false;
        }

        if (torn !== null) {
          return (
            fixed === null &&
            rx === "no-repeat" &&
            stripMisses(style, torn, text, {
              natural,
              origin: cycled(origins, index, "padding-box"),
              size: words,
              x,
            })
          );
        }

        return (
          spanMisses(width, x, rx, {
            from: left,
            start: box.left,
            to: right,
            total: box.width,
          }) ||
          spanMisses(height, y, ry, {
            from: top,
            start: box.top,
            to: bottom,
            total: box.height,
          })
        );
      })
  );
};

const zoomOfPseudo = (
  style: CSSStyleDeclaration,
  rect: DOMRect
): [across: number, down: number] => {
  const [width, height] = sizeOfPseudo(style);

  return [
    width > 0 ? rect.width / width : 1,
    height > 0 ? rect.height / height : 1,
  ];
};

const boxInScaled = (
  rect: DOMRect,
  style: CSSStyleDeclaration,
  kind: string
): DOMRect => {
  const [across, down] = zoomOfPseudo(style, rect);
  const laid = new DOMRect(0, 0, rect.width / across, rect.height / down);
  const box = boxIn(laid, style, kind);

  return new DOMRect(
    rect.left + box.left * across,
    rect.top + box.top * down,
    box.width * across,
    box.height * down
  );
};

const patchesOf = (style: CSSStyleDeclaration, rect: DOMRect): Patch[] => {
  const bg = parseColor(style.backgroundColor);
  const clip = boxInScaled(
    rect,
    style,
    argsOfList(style.backgroundClip)[0] ?? "border-box"
  );
  const base: Patch[] =
    bg !== null && bg.rgba.a === 0
      ? []
      : [{ color: bg === null || bg.outOfGamut ? null : bg.rgba, rect: clip }];
  const patches = [...base, ...imagePatches(style, rect)];
  const opacity = Number(style.opacity);

  if (opacity === 1) {
    return patches;
  }

  return patches.length === 1
    ? patches.map((patch) => ({
        ...patch,
        color: patch.color === null ? null : scaled(patch.color, opacity),
      }))
    : patches.map((patch) => ({ ...patch, color: null }));
};

const px = (value: string): number => leadingNumber(value);

const TABLES: ReadonlySet<string> = new Set(["inline-table", "table"]);

const OUT_OF_LINE: ReadonlySet<string> = new Set(["absolute", "fixed"]);

const upended = (el: Element): boolean => {
  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    const { rotate, scale, transform } = getComputedStyle(at);
    const shift = flattened(transform);

    if (
      rotate !== "none" ||
      scale.includes("-") ||
      shift === null ||
      turned(shift) ||
      shift[0] < 0 ||
      shift[3] < 0
    ) {
      return true;
    }
  }

  return false;
};

const captionsIn = (table: Element): CSSStyleDeclaration[] =>
  [...table.children].flatMap((kid) => {
    const style = getComputedStyle(kid);

    if (style.display === "contents") {
      return captionsIn(kid);
    }

    return style.display === "table-caption" ? [style] : [];
  });

const BLOCK_EDGES = [
  "border-block-start-width",
  "border-block-end-width",
  "padding-block-start",
  "padding-block-end",
] as const;

const blockSizeOf = (style: CSSStyleDeclaration): number => {
  let size = px(style.blockSize);

  if (style.boxSizing !== "border-box") {
    for (const edge of BLOCK_EDGES) {
      size += px(style.getPropertyValue(edge));
    }
  }

  return size;
};

const grownTo = (shown: number, laid: number): number =>
  Math.abs(shown - laid) < 1 || laid === 0 ? 1 : shown / laid;

const withoutCaptions = (
  table: Element,
  { writingMode }: CSSStyleDeclaration,
  rect: DOMRect
): DOMRect => {
  const captions = captionsIn(table);

  if (captions.length === 0) {
    return rect;
  }

  const [grid, ...rest] = table.getClientRects();

  if (grid !== undefined && rest.length > 0) {
    return inGecko() ? grid : rect;
  }

  if (!(table instanceof HTMLElement) || upended(table)) {
    return rect;
  }

  const taken = { bottom: 0, top: 0 };

  for (const style of captions) {
    taken[style.captionSide === "bottom" ? "bottom" : "top"] +=
      blockSizeOf(style) +
      px(style.marginBlockStart) +
      px(style.marginBlockEnd);
  }

  const lying = writingMode !== "horizontal-tb";
  const grown = lying
    ? grownTo(rect.width, table.offsetWidth)
    : grownTo(rect.height, table.offsetHeight);
  const start = Math.max(0, taken.top) * grown;
  const end = Math.max(0, taken.bottom) * grown;

  if (!lying) {
    return new DOMRect(
      rect.left,
      rect.top + start,
      rect.width,
      Math.max(0, rect.height - start - end)
    );
  }

  return new DOMRect(
    rect.left + (hasSuffix(writingMode, "-lr") ? start : end),
    rect.top,
    Math.max(0, rect.width - start - end),
    rect.height
  );
};

const legendOf = (fieldset: Element): Element | undefined =>
  [...fieldset.children].find((kid) => {
    const { display, float, position } = getComputedStyle(kid);

    return (
      kid.localName === "legend" &&
      display !== "none" &&
      float === "none" &&
      !OUT_OF_LINE.has(position)
    );
  });

const belowLegend = (
  fieldset: Element,
  style: CSSStyleDeclaration,
  rect: DOMRect
): DOMRect => {
  const legend = legendOf(fieldset);

  if (
    legend === undefined ||
    fieldset.getClientRects().length > 1 ||
    upended(fieldset)
  ) {
    return rect;
  }

  const look = getComputedStyle(legend);
  const drop = inGecko() ? px(look.marginTop) : 0;
  const grown =
    fieldset instanceof HTMLElement
      ? grownTo(rect.height, fieldset.offsetHeight)
      : 1;
  const shift =
    (drop + Math.max(0, blockSizeOf(look) - px(style.borderTopWidth)) / 2) *
    grown;

  return shift > 0
    ? new DOMRect(rect.left, rect.top + shift, rect.width, rect.height - shift)
    : rect;
};

const topRims = (
  el: Element,
  style: CSSStyleDeclaration,
  box: DOMRect,
  size: number
): DOMRect[] => {
  const legend = el.localName === "fieldset" ? legendOf(el) : undefined;
  const { height, left, right, top, width } =
    el.localName === "fieldset" ? belowLegend(el, style, box) : box;
  const line = new DOMRect(left, top, width, Math.min(size, height));

  if (legend === undefined) {
    return [line];
  }

  const gap = legend.getBoundingClientRect();

  return [
    new DOMRect(left, top, Math.max(0, gap.left - left), line.height),
    new DOMRect(gap.right, top, Math.max(0, right - gap.right), line.height),
  ];
};

const filledBox = (
  el: Element,
  style: CSSStyleDeclaration,
  rect: DOMRect
): DOMRect => {
  if (TABLES.has(style.display)) {
    return withoutCaptions(el, style, rect);
  }

  return el.localName === "fieldset" && style.writingMode === "horizontal-tb"
    ? belowLegend(el, style, rect)
    : rect;
};

const MATRIX = /^matrix\((?<values>[^()]+)\)$/u;

type Shift = readonly [number, number, number, number, number, number];

const IDENTITY: Shift = [1, 0, 0, 1, 0, 0];

const shiftOf = (transform: string): Shift | null => {
  if (transform === "none") {
    return IDENTITY;
  }

  const [a = Number.NaN, b = 0, c = 0, d = 0, e = 0, f = 0, ...rest] =
    MATRIX.exec(transform)?.groups?.values?.split(",").map(Number) ?? [];
  const shift: Shift = [a, b, c, d, e, f];

  return rest.length === 0 && shift.every(Number.isFinite) ? shift : null;
};

const stretched = (shift: Shift): boolean =>
  shift.slice(0, 4).some((value, index) => value !== IDENTITY[index]);

const turned = (shift: Shift): boolean => shift[1] !== 0 || shift[2] !== 0;

const flat = ([a, b, c, d]: Shift): boolean => a * d - b * c === 0;

const moved = (placed: DOMRect, shift: Shift, origin: string): DOMRect => {
  const [ox = 0, oy = 0] = origin.split(" ").map((part) => px(part));
  const [a, b, c, d, e, f] = shift;
  const left = placed.left + ox;
  const top = placed.top + oy;
  const xs: number[] = [];
  const ys: number[] = [];

  for (const x of [placed.left - left, placed.right - left]) {
    for (const y of [placed.top - top, placed.bottom - top]) {
      xs.push(left + a * x + c * y + e);
      ys.push(top + b * x + d * y + f);
    }
  }

  const x1 = Math.min(...xs);
  const y1 = Math.min(...ys);

  return new DOMRect(x1, y1, Math.max(...xs) - x1, Math.max(...ys) - y1);
};

const QUOTED = /"(?<text>(?:[^"\\]|\\.)*)"/gu;

const INVISIBLE = /^[\s\u200B-\u200D\u2060\uFEFF]*$/u;

const silent = (content: string): boolean => {
  const [shown = ""] = content.split(" / ");
  const strings = [...shown.matchAll(QUOTED)];

  return (
    strings.length > 0 &&
    shown.replace(QUOTED, "").trim() === "" &&
    strings.every((match) => INVISIBLE.test(match.groups?.text ?? ""))
  );
};

const visibleShadow = (shadow: string): boolean =>
  shadow !== "none" &&
  (shadow.match(COLOR_TOKEN) ?? ["?"]).some(
    (token) => parseColor(token)?.rgba.a !== 0
  );

const SHADOW_SPLIT: Readonly<RegExp> = /,(?![^(]*\))/u;

const FILTER_STEP =
  /\s*(?<name>[a-z-]+)\((?<args>(?:[^()]|\([^()]*\))*)\)\s*/uy;

const NEUTRAL: Readonly<Record<string, number>> = {
  blur: 0,
  brightness: 1,
  contrast: 1,
  grayscale: 0,
  "hue-rotate": 0,
  invert: 0,
  opacity: 1,
  saturate: 1,
  sepia: 0,
};

const TURN: Readonly<Record<string, number>> = {
  deg: 360,
  grad: 400,
  turn: 1,
};

const IDENTITY_ARG =
  /^(?<amount>-?[\d.]+(?:e-?\d+)?)(?<unit>%|px|deg|rad|grad|turn)?$/u;

const identityStep = (name: string, args: string): boolean => {
  if (name === "drop-shadow") {
    const colors = args.match(COLOR_TOKEN) ?? [];

    return colors.length === 1 && parseColor(colors[0] ?? "")?.rgba.a === 0;
  }

  const want = Object.hasOwn(NEUTRAL, name) ? NEUTRAL[name] : undefined;
  const match = IDENTITY_ARG.exec(args.trim())?.groups;

  if (want === undefined || match === undefined) {
    return false;
  }

  const amount = Number(match.amount) / (match.unit === "%" ? 100 : 1);
  const turn = match.unit === undefined ? undefined : TURN[match.unit];

  if (name === "hue-rotate" && turn !== undefined) {
    return Number.isInteger(amount / turn);
  }

  return amount === want && (name !== "blur" || match.unit !== "%");
};

const inertFilter = (filter: string): boolean => {
  if (filter === "none") {
    return true;
  }

  FILTER_STEP.lastIndex = 0;

  for (
    let step = FILTER_STEP.exec(filter);
    step !== null;
    step = FILTER_STEP.exec(filter)
  ) {
    if (!identityStep(step.groups?.name ?? "", step.groups?.args ?? "")) {
      return false;
    }

    if (FILTER_STEP.lastIndex === filter.length) {
      return true;
    }
  }

  return false;
};

type Matrix = readonly (readonly number[])[];

const LUMA: Matrix = [
  [0.213, 0.715, 0.072],
  [0.213, 0.715, 0.072],
  [0.213, 0.715, 0.072],
];

const SAME: Matrix = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

const SWING: Matrix = [
  [-0.213, -0.715, 0.928],
  [0.143, 0.14, -0.283],
  [-0.787, 0.715, 0.072],
];

const SEPIA: Matrix = [
  [0.393, 0.769, 0.189],
  [0.349, 0.686, 0.168],
  [0.272, 0.534, 0.131],
];

const blendOf = (parts: readonly (readonly [Matrix, number])[]): Matrix =>
  SAME.map((row, y) =>
    row.map((_, x) =>
      parts.reduce((sum, [matrix, by]) => sum + (matrix[y]?.[x] ?? 0) * by, 0)
    )
  );

const turnedBy = (angle: number): Matrix =>
  blendOf([
    [LUMA, 1 - Math.cos(angle)],
    [SAME, Math.cos(angle)],
    [SWING, Math.sin(angle)],
  ]);

type LensStep = { matrix: Matrix; plus: number };

const lensStep = (name: string, args: string): LensStep | null => {
  const match = IDENTITY_ARG.exec(args.trim())?.groups;

  if (match === undefined) {
    return null;
  }

  const amount = Number(match.amount) / (match.unit === "%" ? 100 : 1);
  const part = Math.min(1, amount);

  switch (name) {
    case "blur": {
      return { matrix: SAME, plus: 0 };
    }

    case "brightness": {
      return { matrix: blendOf([[SAME, amount]]), plus: 0 };
    }

    case "contrast": {
      return { matrix: blendOf([[SAME, amount]]), plus: (1 - amount) / 2 };
    }

    case "grayscale": {
      return {
        matrix: blendOf([
          [LUMA, part],
          [SAME, 1 - part],
        ]),
        plus: 0,
      };
    }

    case "hue-rotate": {
      const turn = TURN[match.unit ?? ""];

      return match.unit === "rad" || turn !== undefined
        ? {
            matrix: turnedBy(
              turn === undefined ? amount : (amount / turn) * Math.PI * 2
            ),
            plus: 0,
          }
        : null;
    }

    case "invert": {
      return { matrix: blendOf([[SAME, 1 - 2 * part]]), plus: part };
    }

    case "saturate": {
      return {
        matrix: blendOf([
          [LUMA, 1 - amount],
          [SAME, amount],
        ]),
        plus: 0,
      };
    }

    case "sepia": {
      return {
        matrix: blendOf([
          [SEPIA, part],
          [SAME, 1 - part],
        ]),
        plus: 0,
      };
    }

    default: {
      return null;
    }
  }
};

const LENS_SLACK = 0.5 / 255;

const lensSteps = (filter: string): LensStep[] | null => {
  const steps: LensStep[] = [];
  let end = 0;

  FILTER_STEP.lastIndex = 0;

  for (
    let step = FILTER_STEP.exec(filter);
    step !== null;
    step = FILTER_STEP.exec(filter)
  ) {
    const read = lensStep(step.groups?.name ?? "", step.groups?.args ?? "");

    if (read === null) {
      return null;
    }

    steps.push(read);
    end = FILTER_STEP.lastIndex;
  }

  return end === filter.length ? steps : null;
};

const levelsOf = ({ b, g, r }: Rgba): readonly number[] => [r, g, b];

const bentBy = (
  { matrix, plus }: LensStep,
  levels: readonly number[]
): number[] =>
  matrix.map((row) =>
    row.reduce((sum, by, at) => sum + by * (levels[at] ?? 0), plus)
  );

const clampedTo = (levels: readonly number[]): number[] =>
  levels.map((level) => Math.min(1, Math.max(0, level)));

const alike = (one: readonly number[], other: readonly number[]): boolean =>
  one.every((level, at) => Math.abs(level - (other[at] ?? 0)) <= LENS_SLACK);

const lensKeeps = (filter: string, tones: readonly Rgba[]): boolean => {
  const steps = lensSteps(filter);

  return (
    steps !== null &&
    tones.every((tone) =>
      steps.every((step) => alike(bentBy(step, levelsOf(tone)), levelsOf(tone)))
    )
  );
};

const lensed = (filter: string, tone: Rgba): Rgba | null => {
  const steps = lensSteps(filter);

  if (steps === null) {
    return null;
  }

  let cut = levelsOf(tone);
  let free = cut;

  for (const step of steps) {
    cut = clampedTo(bentBy(step, cut));
    free = bentBy(step, free);
  }

  const [r = 0, g = 0, b = 0] = cut;

  return alike(cut, clampedTo(free)) ? { a: tone.a, b, g, r } : null;
};

const BLURS_ONLY = /^(?:none|(?:blur\([\d.e-]+px\) ?)+)$/u;

const onlyBlurs = (backdrop: string | undefined): boolean =>
  backdrop === undefined || backdrop === "" || BLURS_ONLY.test(backdrop);

const plainEffects = (style: CSSStyleDeclaration): boolean =>
  style.filter === "none" &&
  onlyBlurs(style.backdropFilter) &&
  (style.maskImage === "" || style.maskImage === "none");

const sizeOfPseudo = (style: CSSStyleDeclaration): [number, number] => {
  const padded = style.boxSizing === "border-box";

  return [
    px(style.width) +
      (padded
        ? 0
        : px(style.paddingLeft) +
          px(style.paddingRight) +
          px(style.borderLeftWidth) +
          px(style.borderRightWidth)),
    px(style.height) +
      (padded
        ? 0
        : px(style.paddingTop) +
          px(style.paddingBottom) +
          px(style.borderTopWidth) +
          px(style.borderBottomWidth)),
  ];
};

const offsetIn = (token: string, size: number): number => {
  if (hasPrefix(token, "calc(")) {
    return positionOf(token, size) ?? Number.NaN;
  }

  if (hasSuffix(token, "%")) {
    return (leadingNumber(token) * size) / 100;
  }

  return hasSuffix(token, "px") ? leadingNumber(token) : Number.NaN;
};

const placedShift = (style: CSSStyleDeclaration): Shift | null => {
  const shift = shiftOf(style.transform);

  if (style.rotate !== "none" || style.scale !== "none") {
    return null;
  }

  if (shift === null || style.translate === "none") {
    return shift;
  }

  const [width, height] = sizeOfPseudo(style);
  const [x = "0px", y = "0px", z = "0px"] = wordsOf(style.translate);
  const [a, b, c, d, e, f] = shift;
  const moves: Shift = [
    a,
    b,
    c,
    d,
    e + offsetIn(x, width),
    f + offsetIn(y, height),
  ];

  return px(z) === 0 && moves.every(Number.isFinite) ? moves : null;
};

const times = (outer: Shift, inner: Shift): Shift => {
  const [a, b, c, d, e, f] = outer;
  const [p, q, r, s, t, u] = inner;

  return [
    ...timesLinear([a, b, c, d], [p, q, r, s]),
    a * t + c * u + e,
    b * t + d * u + f,
  ];
};

const turnOf = (rotate: string): Shift | null => {
  const turn = turnLinear(rotate);

  return turn === null ? null : [...turn, 0, 0];
};

const stretchOf = (scale: string): Shift | null => {
  if (scale === "none") {
    return IDENTITY;
  }

  const [x = Number.NaN, y = x, z = 1, ...rest] = scale
    .trim()
    .split(/\s+/u)
    .map(Number);

  return rest.length === 0 && z === 1 && Number.isFinite(x + y)
    ? [x, 0, 0, y, 0, 0]
    : null;
};

const untransformed = (style: CSSStyleDeclaration): boolean =>
  style.display === "inline";

const ownShift = (style: CSSStyleDeclaration): Shift | null => {
  if (untransformed(style)) {
    return IDENTITY;
  }

  const shift = shiftOf(style.transform);

  if (style.rotate === "none" && style.scale === "none") {
    return shift;
  }

  const turn = turnOf(style.rotate);
  const stretch = stretchOf(style.scale);

  return shift === null || turn === null || stretch === null
    ? null
    : times(turn, times(stretch, shift));
};

const FLEX = /^(?:inline-)?flex$/u;

const GRID = /^(?:inline-)?grid$/u;

const ITEMS = /^(?:inline-)?(?:flex|grid)$/u;

const CAP_PART = 0.7;

const X_HALF = 0.3;

const LINE_ALIGNED: ReadonlySet<string> = new Set([
  "inline-block",
  "inline-flex",
]);

const headOf = (style: CSSStyleDeclaration, size: number): number => {
  const [, height] = sizeOfPseudo(style);
  const top = height + px(style.marginBottom);

  if (style.verticalAlign === "middle") {
    return top + size * X_HALF - (top + leadingNumber(style.marginTop)) / 2;
  }

  return hasSuffix(style.verticalAlign, "px")
    ? top + px(style.verticalAlign)
    : top;
};

const RAISED = /^(?:baseline|middle|-?[\d.]+px)$/u;

const liftOver = (host: Element, style: CSSStyleDeclaration): number | null => {
  const { display, fontSize, lineHeight, writingMode } = getComputedStyle(host);
  const size = leadingNumber(fontSize);

  if (
    !LINE_ALIGNED.has(style.display) ||
    !(style.verticalAlign === "top" || RAISED.test(style.verticalAlign)) ||
    FLEX.test(display) ||
    GRID.test(display) ||
    writingMode !== "horizontal-tb" ||
    (lineHeight !== "normal" && leadingNumber(lineHeight) < size)
  ) {
    return null;
  }

  if (style.verticalAlign === "top") {
    return 0;
  }

  return Math.max(0, size * CAP_PART - headOf(style, size));
};

const UPPER_PART = 0.6;

const staysOnLine = (host: Element, style: CSSStyleDeclaration): boolean => {
  if (leadingNumber(style.marginTop) >= 0) {
    return true;
  }

  const { fontSize, lineHeight } = getComputedStyle(host);
  const size = leadingNumber(fontSize);
  const line = lineHeight === "normal" ? size : leadingNumber(lineHeight);

  return (
    RAISED.test(style.verticalAlign) &&
    headOf(style, size) <= (line + size * UPPER_PART) / 2
  );
};

const staysInBox = (
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number],
  gap: number | null,
  mixed: boolean,
  lift: number
): boolean => {
  const row = gap !== null;
  const shift = ownShift(style);

  if (shift === IDENTITY) {
    return true;
  }

  const [width, height] = sizeOfPseudo(style);
  const out =
    shift === null || !hasSuffix(style.width, "px")
      ? null
      : moved(new DOMRect(0, 0, width, height), shift, style.transformOrigin);
  const textOnLeft = (pseudo === "::after") === (style.direction !== "rtl");
  const room = (margin: string): number =>
    row ? Math.max(0, px(margin) + gap) : 0;

  return (
    out !== null &&
    (row || pseudo === "::before" || out.top >= -lift - SLACK) &&
    (row || pseudo === "::after" || out.bottom <= height + SLACK) &&
    (!(textOnLeft || mixed) || out.left >= -room(style.marginLeft) - SLACK) &&
    ((textOnLeft && !mixed) ||
      out.right <= width + room(style.marginRight) + SLACK)
  );
};

type Free = "" | "absolute" | "fixed";

const holds = (free: Free, s: CSSStyleDeclaration): boolean =>
  free === "absolute" ? holdsAbsolute(s) : holdsFixed(s);

const holderOf = (el: Element, free: Free): Element | null => {
  for (let node: Element | null = el; node; node = flatParentOf(node)) {
    if (holds(free, getComputedStyle(node))) {
      return node;
    }
  }

  return null;
};

const EVEN = 0.01;

const slackOf = (size: number): number => EVEN + 1 / Math.max(1, size);

type Scale = { x: number; y: number };

const UNSCALED: Scale = { x: 1, y: 1 };

const grownBy = (size: number, own: number): number => {
  const by = size / own;

  return Number.isFinite(by) && Math.abs(by - 1) > slackOf(own) ? by : 1;
};

const scaleIn = (el: Element | null): Scale => {
  if (!(el instanceof HTMLElement)) {
    return UNSCALED;
  }

  const { offsetHeight, offsetWidth } = el;
  const { height, width } = el.getBoundingClientRect();
  const x = grownBy(width, offsetWidth);
  const y = grownBy(height, offsetHeight);
  const by = offsetWidth >= offsetHeight ? x : y;
  const slack =
    slackOf(Math.min(offsetWidth, offsetHeight)) * Math.max(1, x, y);

  return Math.abs(x - y) <= slack ? { x: by, y: by } : { x, y };
};

const stretches = ({ x, y }: Scale): boolean => x !== 1 || y !== 1;

const scaledFrom = (origin: DOMRect, by: Scale, box: DOMRect): DOMRect =>
  new DOMRect(
    origin.left + box.x * by.x,
    origin.top + box.y * by.y,
    box.width * by.x,
    box.height * by.y
  );

const upright = (el: Element | null): boolean => {
  const linear = el === null ? null : linearOf(el);

  return (
    el === null ||
    (linear === null
      ? steadyBox(el)
      : linear[0] > 0 &&
        linear[3] > 0 &&
        Math.abs(linear[1]) + Math.abs(linear[2]) < EVEN)
  );
};

const turnedFrom = (
  holder: HTMLElement,
  linear: Linear | null,
  box: DOMRect
): DOMRect => {
  const rect = holder.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const left = box.left + holder.clientLeft - holder.offsetWidth / 2;
  const top = box.top + holder.clientTop - holder.offsetHeight / 2;

  if (linear === null) {
    const reach =
      Math.hypot(
        Math.max(Math.abs(left), Math.abs(left + box.width)),
        Math.max(Math.abs(top), Math.abs(top + box.height))
      ) *
      Math.max(
        1,
        Math.hypot(rect.width, rect.height) /
          Math.hypot(holder.offsetWidth, holder.offsetHeight)
      );

    return new DOMRect(x - reach, y - reach, reach * 2, reach * 2);
  }

  const [a, b, c, d] = linear;

  return moved(
    new DOMRect(left, top, box.width, box.height),
    [a, b, c, d, x, y],
    `${-left}px ${-top}px`
  );
};

const paddingBox = (node: Element, by: Scale = UNSCALED): DOMRect => {
  const r = node.getBoundingClientRect();

  return new DOMRect(
    r.left + node.clientLeft * by.x,
    r.top + node.clientTop * by.y,
    node.clientWidth * by.x,
    node.clientHeight * by.y
  );
};

const boxOfBlock = (
  holder: Element | null,
  free: Free,
  by: Scale = UNSCALED
): DOMRect => {
  if (holder !== null) {
    const box = paddingBox(holder, by);
    const { x, y } = rolled(holder);
    const [first, second] = holder.getClientRects();
    const left =
      first === undefined || second === undefined ? box.left : first.left;

    return new DOMRect(
      left - x * by.x,
      box.top - y * by.y,
      box.width,
      box.height
    );
  }

  return free === "fixed"
    ? new DOMRect(0, 0, WIN.innerWidth, WIN.innerHeight)
    : new DOMRect(-WIN.scrollX, -WIN.scrollY, WIN.innerWidth, WIN.innerHeight);
};

const blockOf = (el: Element, free: Free): DOMRect =>
  boxOfBlock(holderOf(el, free), free);

const FAR = 1e7;

const fillsScreen = (rect: DOMRect): boolean =>
  rect.left <= 0 &&
  rect.top <= 0 &&
  rect.right >= WIN.innerWidth &&
  rect.bottom >= WIN.innerHeight;

const pseudoBox = (block: DOMRect, style: CSSStyleDeclaration): DOMRect => {
  const [width, height] = sizeOfPseudo(style);

  return new DOMRect(
    block.left + px(style.left) + px(style.marginLeft),
    block.top + px(style.top) + px(style.marginTop),
    width,
    height
  );
};

const MATRIX_3D = /^matrix3d\((?<values>[^()]+)\)$/u;

const DEPTH = 16;

const flattened = (transform: string): Shift | null => {
  const values = MATRIX_3D.exec(transform)
    ?.groups?.values?.split(",")
    .map(Number);

  if (values === undefined) {
    return shiftOf(transform);
  }

  const shift: Shift = [
    values[0] ?? Number.NaN,
    values[1] ?? Number.NaN,
    values[4] ?? Number.NaN,
    values[5] ?? Number.NaN,
    values[12] ?? Number.NaN,
    values[13] ?? Number.NaN,
  ];

  return values.length === DEPTH &&
    values[3] === 0 &&
    values[7] === 0 &&
    values[15] === 1 &&
    shift.every(Number.isFinite)
    ? shift
    : null;
};

const projected = (
  box: DOMRect,
  style: CSSStyleDeclaration,
  rim: number
): DOMRect | null =>
  flattenedTo(
    new DOMMatrix()
      .translate(box.left, box.top)
      .multiply(shapeOf(style, box.width, box.height))
      .translate(-box.left, -box.top),
    { box, rim },
    0
  );

const deepened = (style: CSSStyleDeclaration, host: Element): boolean =>
  hasDepth(style) && inDepth(host);

const anywhere = (): DOMRect => new DOMRect(-FAR, -FAR, FAR * 2, FAR * 2);

const sweptPseudo = (
  block: DOMRect,
  style: CSSStyleDeclaration,
  host: Element,
  rim = 0
): DOMRect => {
  if (deepened(style, host)) {
    return anywhere();
  }

  const box = pseudoBox(block, style);
  const shift = MATRIX_3D.test(style.transform)
    ? null
    : shiftOf(style.transform);
  const [sx = 1, sy = sx] = tokensOf(style, "scale").map(Number);
  const [x = "0px", y = "0px"] = tokensOf(style, "translate");
  const dx = offsetIn(x, box.width);
  const dy = offsetIn(y, box.height);

  if (shift === null || ![sx, sy, dx, dy].every(Number.isFinite)) {
    return projected(box, style, rim) ?? anywhere();
  }

  const [a, b, c, d, e, f] = shift;
  const [ox = 0, oy = 0] = style.transformOrigin
    .split(" ")
    .map((part) => px(part));
  const out = moved(
    new DOMRect(
      box.left - rim,
      box.top - rim,
      box.width + rim * 2,
      box.height + rim * 2
    ),
    [a * sx, b * sy, c * sx, d * sy, e * sx, f * sy],
    `${ox + rim}px ${oy + rim}px`
  );

  if (tokensOf(style, "rotate").every((turn) => turn === "0deg")) {
    return new DOMRect(out.x + dx, out.y + dy, out.width, out.height);
  }

  const cx = box.left + ox;
  const cy = box.top + oy;
  const reach = Math.hypot(
    Math.max(cx - out.left, out.right - cx),
    Math.max(cy - out.top, out.bottom - cy)
  );

  return new DOMRect(cx - reach + dx, cy - reach + dy, reach * 2, reach * 2);
};

const scaleOver = (host: Element, holder: Element | null): Scale => {
  const { x, y } = scaleIn(holder);
  const zoom = zoomOf(host) / zoomOf(holder);

  return { x: x * zoom, y: y * zoom };
};

type Area = { box: DOMRect; by: Scale; turned: boolean };

type Cast = { box: DOMRect; by: Scale; unsure: boolean };

const castOn = (landing: Landing): Cast => {
  const { box, root, unsure } = landing;
  const by = scaleIn(root);

  return {
    box: upright(root)
      ? scaledFrom(paddingBox(root, by), by, box)
      : turnedFrom(root, linearOf(root), box),
    by,
    unsure,
  };
};

const MISPLACED = 3;

const missOf = (host: HTMLElement, strict: boolean): number => {
  const landing = landOf(
    host,
    {
      box: new DOMRect(
        host.scrollLeft - host.clientLeft,
        host.scrollTop - host.clientTop,
        host.offsetWidth,
        host.offsetHeight
      ),
      rim: 0,
    },
    new DOMMatrix(),
    { stands: upright, still: true, strict }
  );

  if (landing === null) {
    return Number.POSITIVE_INFINITY;
  }

  const { box } = castOn(landing);
  const seen = host.getBoundingClientRect();

  return Math.max(
    Math.abs(box.left - seen.left),
    Math.abs(box.top - seen.top),
    Math.abs(box.right - seen.right),
    Math.abs(box.bottom - seen.bottom)
  );
};

const widened = ({ height, width, x, y }: DOMRect, by: number): DOMRect =>
  new DOMRect(x - by, y - by, width + by * 2, height + by * 2);

const castArea = (
  host: Element,
  style: CSSStyleDeclaration,
  rim: number
): Area | null => {
  if (!(host instanceof HTMLElement) || host.getClientRects().length > 1) {
    return null;
  }

  const sheet = { box: pseudoBox(new DOMRect(), style), rim };
  const shape = shapeOf(style, sheet.box.width, sheet.box.height);
  const casts: Cast[] = [];

  for (const strict of [false, true]) {
    if (!strict || casts.length === 0 || casts.some(({ unsure }) => unsure)) {
      const miss = missOf(host, strict);
      const landing =
        miss <= MISPLACED
          ? landOf(host, sheet, shape, {
              stands: upright,
              still: false,
              strict,
            })
          : null;

      if (landing !== null) {
        const cast = castOn(landing);

        casts.push({ ...cast, box: widened(cast.box, miss) });
      }
    }
  }

  const [first] = casts;

  return first === undefined
    ? null
    : {
        box: boundsOf(casts.map(({ box }) => box)),
        by: first.by,
        turned: true,
      };
};

const scattered = (holder: Element | null): boolean => {
  if (holder === null || holder.getClientRects().length < 2) {
    return false;
  }

  const { direction, display, writingMode } = getComputedStyle(holder);

  return (
    display !== "inline" ||
    direction !== "ltr" ||
    writingMode !== "horizontal-tb"
  );
};

const areaOfPseudo = (
  host: Element,
  free: Free,
  style: CSSStyleDeclaration,
  rim = 0
): Area => {
  const holder = holderOf(host, free);

  const deep = deepened(style, host);
  const cast = deep ? castArea(host, style, rim) : null;

  if (cast !== null) {
    return cast;
  }

  if (deep || scattered(holder)) {
    return { box: anywhere(), by: UNSCALED, turned: true };
  }

  const by = scaleOver(host, holder);
  const own = sweptPseudo(new DOMRect(), style, host, rim);
  const spun = holder instanceof HTMLElement && !upright(holder);
  const zoom = zoomOf(host) / zoomOf(holder);

  return {
    box: spun
      ? turnedFrom(
          holder,
          linearOf(holder),
          new DOMRect(
            own.x * zoom,
            own.y * zoom,
            own.width * zoom,
            own.height * zoom
          )
        )
      : scaledFrom(boxOfBlock(holder, free, scaleIn(holder)), by, own),
    by,
    turned: spun,
  };
};

const reachOfPseudo = (
  host: Element,
  free: Free,
  style: CSSStyleDeclaration
): DOMRect => areaOfPseudo(host, free, style, filterSpill(style.filter).by).box;

const zOf = (z: string): number | null => (z === "auto" ? null : Number(z));

const stripOf = (
  rect: DOMRect,
  side: (typeof BORDER_SIDES)[number],
  width: number
): DOMRect => {
  if (side === "Top") {
    return new DOMRect(rect.left, rect.top, rect.width, width);
  }

  if (side === "Bottom") {
    return new DOMRect(rect.left, rect.bottom - width, rect.width, width);
  }

  return side === "Left"
    ? new DOMRect(rect.left, rect.top, width, rect.height)
    : new DOMRect(rect.right - width, rect.top, width, rect.height);
};

const LEVEL_SIDES: ReadonlySet<string> = new Set(["Top", "Bottom"]);

const strips = (
  style: CSSStyleDeclaration,
  rect: DOMRect,
  by: Scale = UNSCALED
): DOMRect[] =>
  BORDER_SIDES.flatMap((side) => {
    const width = px(
      style.getPropertyValue(`border-${side.toLowerCase()}-width`)
    );
    const line = style.getPropertyValue(`border-${side.toLowerCase()}-style`);
    const color = parseColor(
      style.getPropertyValue(`border-${side.toLowerCase()}-color`)
    );

    return width > 0 &&
      line !== "none" &&
      line !== "hidden" &&
      color?.rgba.a !== 0
      ? [stripOf(rect, side, width * (LEVEL_SIDES.has(side) ? by.y : by.x))]
      : [];
  });

const paintsBox = (style: CSSStyleDeclaration): boolean =>
  parseColor(style.backgroundColor)?.rgba.a !== 0 ||
  frameFills(style) ||
  style.backgroundImage !== "none" ||
  visibleShadow(style.boxShadow) ||
  style.filter.includes("url(") ||
  style.backdropFilter !== "none" ||
  BORDER_SIDES.some(
    (side) =>
      leadingNumber(
        style.getPropertyValue(`border-${side.toLowerCase()}-width`)
      ) > 0 &&
      parseColor(style.getPropertyValue(`border-${side.toLowerCase()}-color`))
        ?.rgba.a !== 0 &&
      style.getPropertyValue(`border-${side.toLowerCase()}-style`) !== "none"
  );

const IN_FLOW: ReadonlySet<string> = new Set(["static", "relative", "sticky"]);

const TOWARD_TEXT = {
  "::after": {
    ltr: ["marginTop", "marginLeft"],
    rtl: ["marginTop", "marginRight"],
  },
  "::before": {
    ltr: ["marginRight", "marginBottom"],
    rtl: ["marginLeft", "marginBottom"],
  },
} as const;

const ROW_SIDES = ["marginLeft", "marginRight"] as const;

const PX_ONLY = /^-?[\d.]+(?:e-?\d+)?px$/u;

const translateStays = (
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number],
  row: boolean
): boolean => {
  if (style.translate === "none" || untransformed(style)) {
    return true;
  }

  const parts = style.translate.trim().split(/\s+/u);

  if (
    ownShift(style) !== IDENTITY ||
    parts.length > 3 ||
    !parts.every((part) => PX_ONLY.test(part))
  ) {
    return false;
  }

  const [x = 0, y = 0, z = 0] = parts.map(leadingNumber);
  const after = pseudo === "::after";

  if (z !== 0) {
    return false;
  }

  if (!row) {
    return after ? y >= 0 : y <= 0;
  }

  const textOnLeft = after === (style.direction !== "rtl");
  const room = Math.max(
    0,
    px(textOnLeft ? style.marginLeft : style.marginRight)
  );

  return textOnLeft ? x >= -room : x <= room;
};

const ordered = (host: Element): boolean => {
  for (const child of host.children) {
    if (getComputedStyle(child).order !== "0") {
      return true;
    }
  }

  return false;
};

const mixedRow = (host: Element, style: CSSStyleDeclaration): boolean =>
  style.order !== "0" || ordered(host);

const rowSides = (
  host: Element,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number]
): readonly ("marginLeft" | "marginRight")[] => {
  const textOnLeft = (pseudo === "::after") === (style.direction !== "rtl");
  const far = textOnLeft ? "marginRight" : "marginLeft";

  return leadingNumber(style[far]) >= 0 || mixedRow(host, style)
    ? ROW_SIDES
    : [textOnLeft ? "marginLeft" : "marginRight"];
};

const gapOf = (gap: string): number => (hasSuffix(gap, "px") ? px(gap) : 0);

const pullsText = (host: Element): boolean =>
  [...host.children].some((kid) => {
    const { marginLeft, marginRight } = getComputedStyle(kid);

    return leadingNumber(marginLeft) < 0 || leadingNumber(marginRight) < 0;
  });

const nudge = (start: string, end: string): number | null => {
  if (
    start !== "auto" &&
    end !== "auto" &&
    leadingNumber(start) !== -leadingNumber(end)
  ) {
    return null;
  }

  const [value, sign] = start === "auto" ? [end, -1] : [start, 1];

  if (value === "auto") {
    return 0;
  }

  return hasSuffix(value, "px") ? leadingNumber(value) * sign : null;
};

const nudges = (start: string, end: string): (number | null)[] => {
  const by = nudge(start, end);

  return by === null && start !== "auto" && end !== "auto"
    ? [nudge(start, "auto"), nudge("auto", end)]
    : [by];
};

const risesAway = (
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number]
): boolean => {
  const y = nudge(style.top, style.bottom);

  return y !== null && (pseudo === "::after" ? y >= 0 : y <= 0);
};

const STACKS_LINES =
  /^(?:block|inline|inline-block|flow-root|list-item|table-cell)$/u;

const inRow = (hostStyle: CSSStyleDeclaration): boolean =>
  FLEX.test(hostStyle.display) &&
  hostStyle.flexDirection === "row" &&
  hostStyle.flexWrap === "nowrap";

const sharesOnlyLine = (
  host: Element,
  textOnLeft: boolean,
  outer: number
): boolean => {
  const range = host.ownerDocument.createRange();

  range.selectNodeContents(host);

  const rects = [...range.getClientRects()].filter(
    ({ height, width }) => height > 0 && width > 0
  );
  const box = host.getBoundingClientRect();
  const wide = host instanceof HTMLElement ? host.offsetWidth : 0;

  if (rects.length === 0 || wide === 0) {
    return false;
  }

  const style = getComputedStyle(host);
  const scale = box.width / wide;
  const edge = textOnLeft
    ? px(style.paddingRight) + px(style.borderRightWidth)
    : px(style.paddingLeft) + px(style.borderLeftWidth);
  const room = textOnLeft
    ? box.right - Math.max(...rects.map(({ right }) => right))
    : Math.min(...rects.map(({ left }) => left)) - box.left;

  return (
    Math.max(...rects.map(({ top }) => top)) <
      Math.min(...rects.map(({ bottom }) => bottom)) &&
    room / scale - edge >= outer - 1
  );
};

const DESCENT = 0.2;

const dipOf = (host: Element, style: CSSStyleDeclaration): number =>
  style.verticalAlign === "baseline"
    ? leadingNumber(getComputedStyle(host).fontSize) * DESCENT
    : 0;

const ROOMY = 1.2;

const spareUnder = (host: Element, style: CSSStyleDeclaration): number => {
  const { fontSize, lineHeight } = getComputedStyle(host);
  const line = hasSuffix(lineHeight, "px") ? leadingNumber(lineHeight) : 0;

  return style.verticalAlign === "top" &&
    line >= leadingNumber(fontSize) * ROOMY
    ? Math.max(
        0,
        line -
          sizeOfPseudo(style)[1] -
          Math.max(0, leadingNumber(style.marginTop))
      )
    : 0;
};

const sinkOf = (host: Element, style: CSSStyleDeclaration): number =>
  style.content === '""' && style.display === "inline-block"
    ? dipOf(host, style) +
      spareUnder(host, style) +
      Math.min(0, leadingNumber(style.marginBottom))
    : 0;

const trailsLine = (
  host: Element,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number]
): boolean => {
  const lift = liftOver(host, style);
  const shift = ownShift(style);
  const moving = style.position === "relative";
  const x = moving ? nudge(style.left, style.right) : 0;
  const drops = moving ? nudges(style.top, style.bottom) : [0];

  if (
    lift === null ||
    shift === null ||
    x === null ||
    style.position === "sticky" ||
    style.translate !== "none" ||
    !hasSuffix(style.width, "px") ||
    !staysOnLine(host, style) ||
    leadingNumber(style.marginBottom) < -dipOf(host, style)
  ) {
    return false;
  }

  const [width, height] = sizeOfPseudo(style);
  const box = new DOMRect(0, 0, width, height);
  const out =
    shift === IDENTITY ? box : moved(box, shift, style.transformOrigin);
  const after = pseudo === "::after";
  const textOnLeft = after === (style.direction !== "rtl");
  const near = textOnLeft
    ? leadingNumber(style.marginLeft) + out.left + x
    : leadingNumber(style.marginRight) + width - out.right - x;

  return (
    near >= -SLACK &&
    (drops.every(
      (y) =>
        y !== null &&
        (after
          ? out.top + y >= -lift - SLACK
          : out.bottom + y <= height + sinkOf(host, style) + SLACK)
    ) ||
      sharesOnlyLine(
        host,
        textOnLeft,
        width +
          leadingNumber(style.marginLeft) +
          leadingNumber(style.marginRight)
      ))
  );
};

const boxStyleOf = (
  host: Element,
  style: CSSStyleDeclaration
): CSSStyleDeclaration => {
  const above = style.display === "contents" ? flatParentOf(host) : null;

  return above === null ? style : boxStyleOf(above, getComputedStyle(above));
};

const TURNED_BACK = /^(?:row|column)-reverse$/u;

const fillsFlexLine = (
  host: Element,
  hostStyle: CSSStyleDeclaration,
  style: CSSStyleDeclaration
): boolean => {
  if (
    [...host.childNodes].some(
      (kid) => kid.nodeType === Node.TEXT_NODE && kid.nodeValue?.trim() !== ""
    ) ||
    !(host instanceof HTMLElement)
  ) {
    return false;
  }

  const [width] = sizeOfPseudo(style);
  const room =
    host.clientWidth - px(hostStyle.paddingLeft) - px(hostStyle.paddingRight);
  const next = [...host.children].find(
    (kid) =>
      kid.getClientRects().length > 0 &&
      IN_FLOW.has(getComputedStyle(kid).position)
  );

  if (!(next instanceof HTMLElement)) {
    return false;
  }

  const beside = getComputedStyle(next);

  return (
    [style, beside].every(
      (side) =>
        leadingNumber(side.marginLeft) >= 0 &&
        leadingNumber(side.marginRight) >= 0
    ) && width + next.offsetWidth > room + 1
  );
};

const topsLines = (
  host: Element,
  hostStyle: CSSStyleDeclaration,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number]
): boolean =>
  pseudo === "::before" &&
  FLEX.test(hostStyle.display) &&
  hostStyle.flexDirection === "row" &&
  hostStyle.flexWrap === "wrap" &&
  hostStyle.writingMode === "horizontal-tb" &&
  host.clientWidth > 0 &&
  !mixedRow(host, style) &&
  fillsFlexLine(host, hostStyle, style);

const clearsText = (
  host: Element,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number]
): boolean => {
  const box = boxStyleOf(host, getComputedStyle(host));

  if (!FLEX.test(box.display) || !TURNED_BACK.test(box.flexDirection)) {
    const margins =
      TOWARD_TEXT[pseudo][box.direction === "rtl" ? "rtl" : "ltr"];
    const pulled = margins.filter((margin) => leadingNumber(style[margin]) < 0);

    return (
      pulled.length === 0 ||
      (pulled.every((margin) => margin === "marginBottom") &&
        leadingNumber(style.marginBottom) + gapOf(box.rowGap) >= 0 &&
        topsLines(host, box, style, pseudo))
    );
  }

  const first = pseudo === "::before";
  const [margin, gap] =
    box.flexDirection === "column-reverse"
      ? [first ? style.marginTop : style.marginBottom, box.rowGap]
      : [
          first === (box.direction !== "rtl")
            ? style.marginLeft
            : style.marginRight,
          box.columnGap,
        ];

  return leadingNumber(margin) + gapOf(gap) >= 0;
};

const ownsLine = (
  host: Element,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number]
): boolean => {
  const hostStyle = getComputedStyle(host);

  return risesAway(style, pseudo) && topsLines(host, hostStyle, style, pseudo);
};

const staysPut = (
  host: Element,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number],
  gap: number | null
): boolean =>
  staysInBox(
    style,
    pseudo,
    gap,
    gap !== null && mixedRow(host, style),
    liftOver(host, style) ?? 0
  ) &&
  translateStays(style, pseudo, gap !== null) &&
  (gap === null
    ? clearsText(host, style, pseudo)
    : rowSides(host, style, pseudo).every(
        (margin) => leadingNumber(style[margin]) + gap >= 0
      )) &&
  (style.position !== "relative" ||
    ownsLine(host, style, pseudo) ||
    ([style.right, style.left].every(
      (offset) => offset === "auto" || leadingNumber(offset) === 0
    ) &&
      (gap !== null ||
        nudge(style.top, style.bottom) === 0 ||
        (STACKS_LINES.test(getComputedStyle(host).display) &&
          risesAway(style, pseudo)))));

const floatIn = (host: Element, style: CSSStyleDeclaration): string =>
  style.float !== "none" &&
  ITEMS.test(boxStyleOf(host, getComputedStyle(host)).display)
    ? "none"
    : style.float;

const inFlow = (
  host: Element,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number],
  gap: number | null
): boolean =>
  IN_FLOW.has(style.position) &&
  floatIn(host, style) === "none" &&
  (style.offsetPath ?? "none") === "none" &&
  ((gap === null && trailsLine(host, style, pseudo)) ||
    staysPut(host, style, pseudo, gap));

const gridPlaced = (
  host: Element,
  hostStyle: CSSStyleDeclaration,
  style: CSSStyleDeclaration
): boolean =>
  (style.gridRowStart !== "auto" || style.gridColumnStart !== "auto") &&
  GRID.test(boxStyleOf(host, hostStyle).display);

const rowGap = (host: Element, style: CSSStyleDeclaration): number =>
  pullsText(host) ? 0 : gapOf(style.columnGap);

const spillsOver = (host: Element, style: CSSStyleDeclaration): boolean => {
  const room = Math.max(1, rowGap(host, style));

  return [...host.children].some(
    (kid) => kid.clientWidth > 0 && kid.scrollWidth > kid.clientWidth + room
  );
};

const SPACES = /\s+/u;

const tracksOf = (list: string): number[] | null => {
  const sizes = list
    .replace(/\[[^\]]*\]/gu, " ")
    .trim()
    .split(SPACES);

  return sizes.every((size) => hasSuffix(size, "px"))
    ? sizes.map((size) => px(size))
    : null;
};

const startsInFirst = (
  host: Element,
  grid: CSSStyleDeclaration,
  width: number
): boolean => {
  const box = host.getBoundingClientRect();
  const rtl = grid.direction === "rtl";
  const edge = rtl
    ? box.right - px(grid.borderRightWidth) - px(grid.paddingRight) - width
    : box.left + px(grid.borderLeftWidth) + px(grid.paddingLeft) + width;

  return [...host.childNodes].some((kid) => {
    if (!isElementNode(kid)) {
      return (
        kid.nodeType === Node.TEXT_NODE && (kid.textContent ?? "").trim() !== ""
      );
    }

    const rect = kid.getBoundingClientRect();

    return (
      rect.width > 0 &&
      (rtl ? rect.right > edge + SLACK : rect.left < edge - SLACK)
    );
  });
};

const outgrowsTrack = (
  host: Element,
  hostStyle: CSSStyleDeclaration,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number]
): boolean => {
  const grid = boxStyleOf(host, hostStyle);

  if (pseudo === "::after" || !GRID.test(grid.display)) {
    return false;
  }

  const [width, height] = sizeOfPseudo(style);
  const columns = tracksOf(grid.gridTemplateColumns) ?? [];
  const rows = tracksOf(grid.gridTemplateRows) ?? [];

  return (
    (columns.length > 1 &&
      px(style.marginLeft) + width >
        (columns[0] ?? 0) + gapOf(grid.columnGap) + SLACK) ||
    (rows.length > 1 &&
      px(style.marginTop) + height >
        (rows[0] ?? 0) + gapOf(grid.rowGap) + SLACK &&
      (columns.length < 2 || startsInFirst(host, grid, columns[0] ?? 0)))
  );
};

const staysAside = (
  host: Element,
  hostStyle: CSSStyleDeclaration,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number]
): boolean =>
  inFlow(
    host,
    style,
    pseudo,
    inRow(hostStyle) ? rowGap(host, hostStyle) : null
  ) &&
  !gridPlaced(host, hostStyle, style) &&
  !outgrowsTrack(host, hostStyle, style, pseudo) &&
  !(
    rowHost(hostStyle) &&
    !(pseudo === "::before" && inRow(hostStyle) && !mixedRow(host, style)) &&
    spillsOver(host, hostStyle)
  );

const LEVEL: ReadonlySet<string> = new Set([
  "block",
  "flex",
  "flow-root",
  "grid",
  "table",
]);

const STACKS: Readonly<RegExp> =
  /^(?:block|flow-root|inline-block|list-item)$/u;

const REORDERED: ReadonlySet<string> = new Set(["details", "fieldset"]);

const ANCHORED: ReadonlySet<string> = new Set(["static", "relative"]);

const FLOW_SIDES = [
  "marginTop",
  "marginRight",
  "marginBottom",
  "marginLeft",
] as const;

const pushesOut = (style: CSSStyleDeclaration): boolean =>
  FLOW_SIDES.every((side) => px(style[side]) >= 0);

const atRest = (style: CSSStyleDeclaration): boolean =>
  ANCHORED.has(style.position) &&
  (style.position === "static" ||
    [style.top, style.right, style.bottom, style.left].every(
      (side) => side === "auto" || px(side) === 0
    )) &&
  MOVES.every((name) => style.getPropertyValue(name) === "none") &&
  pushesOut(style);

const holdsMargins = (kid: Element, last: boolean): boolean => {
  for (
    let at = last ? kid.lastElementChild : kid.firstElementChild;
    at;
    at = last ? at.lastElementChild : at.firstElementChild
  ) {
    if (!pushesOut(getComputedStyle(at))) {
      return false;
    }
  }

  return true;
};

type Near = {
  aside: readonly [across: number, down: number];
  far: number;
  font: CSSStyleDeclaration | null;
  rect: DOMRect;
  stacks: boolean;
  tight: boolean;
};

const overlapsLines = (style: CSSStyleDeclaration, rect: DOMRect): boolean =>
  style.lineHeight !== "normal" && px(style.lineHeight) < rect.height;

const farthest = (rects: readonly DOMRect[]): number =>
  Math.max(...rects.map((rect) => rect.right));

const SEATED =
  /^(?:-webkit-(?:border-(?:horizontal|vertical|image)|box-(?:align|decoration|direction|flex|lines|ordinal|orient|pack)|cursor|font|hyphen|line-break|locale|mask|nbsp|rtl|ruby|tap|text-(?:decor|fill|orient|security|stroke|zoom)|user|writing)|-moz-(?:box|orient|osx|text)|-apple|accent|anchor-|align-(?:items|self)|alignment|animation|app-|appearance|aspect|back|baseline-shift|block-size|border-(?!shape)|bottom$|box-|break-|buffered|caption|caret|clip|color|column-(?:fill|gap|rule)|contain-intrinsic|container-name|corner|counter|cursor|direction$|display|dynamic|empty|field|fill|filter|fit|flex|float$|flood|font|forced|frame|glyph|grid|height|hyphen|image|ime|inline-size|inset|interact|interest|interpolate|isolation|justify-(?:content|self)|left$|letter|lighting|line-(?:break|height)|link|list|margin-(?!trim)|marker|mask|math|max-|min-|mix|object|offset-(?!path)|opacity|order$|orphans|outline|overflow|overlay|overscroll|padding|page$|paint|perspective-origin|pointer|position$|position-(?:try|vis)|print|quotes|reading|resize|right$|row|ruby|rule|scroll-|scrollbar-(?:color|width)|shape-(?:image|margin|rendering)|speak|stop|stroke|tab|text-(?:align$|anchor|autospace|combine|decoration|emphasis|justify|orientation|overflow|rendering|shadow|size|spacing|transform|underline|wrap-mode)|timeline|top$|touch|transform-|transition|trigger|user|vector|vertical|view-|visibility|widows|width|will|window|word-break|wrap|writing|z-index|(?:cx|cy|d|r|rx|ry|x|y)$)/u;

const ELSEWHERE = ["clear", "column-span", "content", "unicode-bidi"] as const;

const IN_LINES = [
  "hanging-punctuation",
  "text-align-last",
  "text-indent",
  "text-wrap-style",
  "white-space-collapse",
  "word-spacing",
] as const;

const PSEUDO_SPARE: ReadonlySet<string> = new Set([
  ...IN_LINES,
  "content",
  "justify-items",
  "unicode-bidi",
]);

const CLEARED_SPARE: ReadonlySet<string> = new Set([...PSEUDO_SPARE, "clear"]);

const MOVED_SPARE: ReadonlySet<string> = new Set([
  ...PSEUDO_SPARE,
  "perspective",
  "rotate",
  "scale",
  "transform",
  "translate",
]);

const LINE_SPARE: ReadonlySet<string> = new Set(ELSEWHERE);

const HOST_SPARE: ReadonlySet<string> = new Set([...ELSEWHERE, ...IN_LINES]);

const ROW_SPARE: ReadonlySet<string> = new Set([
  ...HOST_SPARE,
  "align-content",
  "justify-items",
]);

const NEAR_SPARE: ReadonlySet<string> = new Set([
  ...ROW_SPARE,
  "column-count",
  "column-width",
]);

const ONE_WAY: ReadonlySet<string> = new Set(["isolate", "normal"]);

const seatsKnown = (
  style: CSSStyleDeclaration,
  spare: ReadonlySet<string>
): boolean => ONE_WAY.has(style.unicodeBidi) && isInitial(style, SEATED, spare);

const unzoomed = (el: Element): boolean =>
  indexIn("fills:unzoomed", el, () => {
    const parent = flatParentOf(el);
    const { zoom } = getComputedStyle(el);

    return (
      (zoom === "" || zoom === "1") && (parent === null || unzoomed(parent))
    );
  });

const keepsStill = (
  kid: Element,
  style: CSSStyleDeclaration,
  last: boolean
): boolean =>
  atRest(style) && seatsKnown(style, NEAR_SPARE) && holdsMargins(kid, last);

const nearOf = (
  kid: Node,
  box: CSSStyleDeclaration,
  last: boolean
): Near | "none" | null => {
  if (isElementNode(kid)) {
    const style = getComputedStyle(kid);

    if (
      style.display === "none" ||
      style.float !== "none" ||
      style.position === "absolute" ||
      style.position === "fixed"
    ) {
      return "none";
    }

    const rects = [...kid.getClientRects()];
    const rect = rects.at(last ? -1 : 0);

    return rect !== undefined && rect.height > 0 && keepsStill(kid, style, last)
      ? {
          aside: [
            px(last ? style.marginRight : style.marginLeft),
            px(last ? style.marginBottom : style.marginTop),
          ],
          far: farthest(rects),
          rect,
          stacks: LEVEL.has(style.display) || style.display === "list-item",
          tight: style.display === "inline" && overlapsLines(style, rect),
          font: style.display === "inline" ? style : null,
        }
      : null;
  }

  if (!isTextNode(kid) || (kid.nodeValue ?? "").trim() === "") {
    return "none";
  }

  const range = DOC.createRange(document);

  range.selectNodeContents(kid);

  const rects = [...range.getClientRects()];
  const rect = rects.at(last ? -1 : 0);

  return rect === undefined
    ? null
    : {
        aside: [0, 0],
        far: farthest(rects),
        font: box,
        rect,
        stacks: false,
        tight: overlapsLines(box, rect),
      };
};

const nextKid = (
  host: Element,
  box: CSSStyleDeclaration,
  last: boolean
): Near | "none" | null => {
  for (
    let kid = last ? host.lastChild : host.firstChild;
    kid;
    kid = last ? nodeBefore(kid) : nodeAfter(kid)
  ) {
    const near = nearOf(kid, box, last);

    if (near !== "none") {
      return near;
    }
  }

  return "none";
};

const spanned = (
  left: number,
  top: number,
  right: number,
  bottom: number
): DOMRect =>
  new DOMRect(left, top, Math.max(0, right - left), Math.max(0, bottom - top));

const levelIn = (style: CSSStyleDeclaration): number =>
  style.zIndex === "auto" ? 0 : leadingNumber(style.zIndex);

const TYPED = "input, select, textarea";

const saysWords = (el: Element): boolean =>
  (el.textContent ?? "").trim() !== "" ||
  matchesOf(el, TYPED) ||
  el.querySelector(TYPED) !== null;

const highestIn = (host: Element): number =>
  indexIn("fills:highest", host, () => {
    let highest = 0;

    for (const el of host.querySelectorAll("*")) {
      if (el.shadowRoot !== null) {
        return Number.POSITIVE_INFINITY;
      }

      const level = levelIn(getComputedStyle(el));

      if (level > highest && saysWords(el)) {
        highest = level;
      }
    }

    return highest;
  });

const sticksLater = (host: Element, style: CSSStyleDeclaration): boolean =>
  style.position === "sticky" &&
  levelIn(style) > highestIn(host) &&
  stuck(style) &&
  host.getBoundingClientRect().top + WIN.scrollY >= px(style.top) &&
  MOVES.every((name) => style.getPropertyValue(name) === "none") &&
  px(style.marginTop) >= 0 &&
  ridesPage(host);

type Offset = { x: number; y: number };

const offAnchor = (style: CSSStyleDeclaration): Offset | null => {
  if (
    !ANCHORED.has(style.position) ||
    !MOVES.every((name) => style.getPropertyValue(name) === "none")
  ) {
    return null;
  }

  if (style.position === "static") {
    return { x: 0, y: 0 };
  }

  const x = nudge(style.left, style.right);
  const y = nudge(style.top, style.bottom);

  return x === null || y === null ? null : { x, y };
};

const IN_PLACE =
  /^(?:background\w*|border\w*Color|boxShadow|color|composite|computedOffset|easing|filter|offset|opacity|visibility)$/u;

const staysPainted = (
  host: Element,
  pseudo: (typeof PSEUDOS)[number],
  style: CSSStyleDeclaration
): boolean =>
  motionsOf(host, style, pseudo, false)
    .flat()
    .every((keys) => Object.keys(keys).every((name) => IN_PLACE.test(name)));

const keepsLook = (
  host: Element,
  pseudo: (typeof PSEUDOS)[number],
  style: CSSStyleDeclaration,
  casts: boolean
): boolean =>
  (offAnchor(style) !== null || sticksLater(host, style)) &&
  staysPainted(host, pseudo, style) &&
  seatsKnown(style, CLEARED_SPARE) &&
  (casts || !visibleShadow(style.boxShadow)) &&
  inertFilter(style.filter) &&
  !outlines(style);

const settled = (
  host: Element,
  pseudo: (typeof PSEUDOS)[number],
  style: CSSStyleDeclaration,
  casts: boolean
): boolean => style.clear === "none" && keepsLook(host, pseudo, style, casts);

const keepsPlace = (
  host: Element,
  pseudo: (typeof PSEUDOS)[number],
  style: CSSStyleDeclaration,
  casts: boolean
): boolean =>
  floatIn(host, style) === "none" && settled(host, pseudo, style, casts);

const inOneRow = (host: Element, box: CSSStyleDeclaration): boolean =>
  box.flexWrap === "nowrap" && !ordered(host) && !spillsOver(host, box);

const joinsFlow = (style: CSSStyleDeclaration): boolean =>
  style.display === "block" && style.overflowX === "visible";

const inOrder = (
  host: Element,
  box: CSSStyleDeclaration,
  style: CSSStyleDeclaration
): boolean =>
  FLEX.test(box.display)
    ? (box.flexDirection === "row" || box.flexDirection === "column") &&
      style.order === "0" &&
      px(box.textIndent) === 0 &&
      inOneRow(host, box)
    : STACKS.test(box.display) &&
      px(box.textIndent) === 0 &&
      !hasPrefix(box.textAlign, "-") &&
      (!LEVEL.has(style.display) || joinsFlow(style));

const unbroken = (host: Element, box: CSSStyleDeclaration): boolean => {
  const rects = [...host.getClientRects()];

  return box.display === "inline"
    ? rects.every((rect, at) => rect.top >= (rects[at - 1]?.top ?? rect.top))
    : rects.length === 1;
};

const readsPlainly = (host: Element, box: CSSStyleDeclaration): boolean =>
  host instanceof HTMLElement &&
  !(px(box.lineHeight) < px(box.fontSize) / 2) &&
  !REORDERED.has(host.localName) &&
  box.writingMode === "horizontal-tb" &&
  box.direction === "ltr" &&
  seatsKnown(box, FLEX.test(box.display) ? ROW_SPARE : HOST_SPARE) &&
  unzoomed(host) &&
  unbroken(host, box) &&
  !scrollsNow(host, box) &&
  upright(host) &&
  !stretches(scaleIn(host));

type Around = {
  box: CSSStyleDeclaration;
  centered: boolean;
  height: number;
  last: boolean;
  near: Near;
  outer: DOMRect;
  style: CSSStyleDeclaration;
  width: number;
};

const SEAT_SLACK = 0.5;

const TOP_ALIGNED: ReadonlySet<string> = new Set([
  "flex-start",
  "flow-start",
  "normal",
  "self-start",
  "start",
  "stretch",
]);

const BOTTOM_ALIGNED: ReadonlySet<string> = new Set([
  "end",
  "flex-end",
  "flow-end",
  "self-end",
]);

type Content = { bottom: number; left: number; right: number; top: number };

const contentIn = (box: CSSStyleDeclaration, outer: DOMRect): Content => ({
  bottom: outer.bottom - px(box.borderBottomWidth) - px(box.paddingBottom),
  left: outer.left + px(box.borderLeftWidth) + px(box.paddingLeft),
  right: outer.right - px(box.borderRightWidth) - px(box.paddingRight),
  top: outer.top + px(box.borderTopWidth) + px(box.paddingTop),
});

const seatInRow = ({
  box,
  height,
  outer,
  style,
}: Omit<Around, "near">): number | null => {
  const { bottom, top } = contentIn(box, outer);
  const above = px(style.marginTop);
  const spare = bottom - top - height - above - px(style.marginBottom);
  const align = style.alignSelf === "auto" ? box.alignItems : style.alignSelf;

  if (align === "center") {
    return top + spare / 2 + above;
  }

  if (TOP_ALIGNED.has(align)) {
    return top + above;
  }

  return BOTTOM_ALIGNED.has(align) ? top + spare + above : null;
};

const alongRow = (host: Element, around: Around): DOMRect => {
  const {
    box,
    height,
    last,
    near: {
      aside: [across],
      far,
      rect,
    },
    outer,
    style,
    width,
  } = around;
  const seat = seatInRow(around);
  const spill = Math.max(0, height - outer.height);
  const top = seat === null ? outer.top - spill : seat - SEAT_SLACK;
  const bottom =
    seat === null ? outer.bottom + spill : seat + height + SEAT_SLACK;
  const { left, right } = contentIn(box, outer);
  const gap = rowGap(host, box);

  if (last) {
    const from = rect.right + gap + px(style.marginLeft);

    return spanned(
      from,
      top,
      Math.max(right, from + far - rect.right + across + width),
      bottom
    );
  }

  const to = rect.left - gap - px(style.marginRight);

  return spanned(Math.min(left, to - across - width), top, to, bottom);
};

const fromLeft = (
  { box, outer, style, width }: Omit<Around, "near">,
  top: number,
  bottom: number
): DOMRect => {
  const { left, right } = contentIn(box, outer);
  const from = left + px(style.marginLeft);
  const spill = Math.max(
    0,
    width + px(style.marginLeft) + px(style.marginRight) - (right - left)
  );

  return style.display === "block" &&
    !FLEX.test(box.display) &&
    (style.justifySelf === "auto" || style.justifySelf === "normal") &&
    hasSuffix(style.width, "px") &&
    Number.isFinite(from + width)
    ? spanned(from, top, from + width, bottom)
    : spanned(outer.left - spill, top, outer.right + spill, bottom);
};

const seatedLeft = (style: CSSStyleDeclaration, width: number): boolean =>
  (style.justifySelf === "auto" || style.justifySelf === "normal") &&
  hasSuffix(style.width, "px") &&
  Number.isFinite(width + leadingNumber(style.marginLeft));

const atTop = (around: Omit<Around, "near">): DOMRect => {
  const { box, height, outer, style } = around;
  const top = outer.top + px(box.borderTopWidth) + px(box.paddingTop);
  const seat = top + px(style.marginTop);
  const held = top > outer.top;

  return fromLeft(
    around,
    held ? seat : Math.min(outer.top, seat),
    (held ? seat : Math.max(top, seat)) + height
  );
};

const edgeOfLine = ({ last, near: { rect, tight } }: Around): number => {
  if (tight) {
    return (rect.top + rect.bottom) / 2;
  }

  return last ? rect.bottom : rect.top;
};

const roomOf = ({
  height,
  near: {
    aside: [across, down],
  },
  style,
  width,
}: Around): readonly [number, number] => [
  width + px(style.marginLeft) + px(style.marginRight) + across,
  height +
    Math.max(0, px(style.marginTop)) +
    Math.max(0, px(style.marginBottom)) +
    down,
];

const outgrows = ({ height, near, outer, style }: Around): boolean =>
  near.rect.bottom +
    px(style.marginTop) +
    height +
    Math.min(0, px(style.marginBottom)) >
  outer.bottom + SEAT_SLACK;

const inColumn = (around: Around): DOMRect => {
  const { last, near, outer, style } = around;
  const [, room] = roomOf(around);
  const edge = edgeOfLine(around);

  return last
    ? fromLeft(
        around,
        edge + Math.min(0, px(style.marginTop)),
        Math.max(
          outer.bottom - Math.min(0, px(style.marginBottom)),
          near.rect.bottom + room
        )
      )
    : fromLeft(around, Math.min(outer.top, near.rect.top - room), edge);
};

const WITHIN = 0.5;

const LINE_SHARE = 0.9;

const SPACE = 0.3;

const endsIn = (
  box: CSSStyleDeclaration,
  outer: DOMRect,
  rect: DOMRect
): readonly [number, number] => [
  rect.top - outer.top - px(box.borderTopWidth) - px(box.paddingTop),
  outer.bottom -
    px(box.borderBottomWidth) -
    px(box.paddingBottom) -
    rect.bottom,
];

const overflowsLine = (
  { box, last, near: { rect }, outer, style, width }: Around,
  left: number
): boolean => {
  const room =
    contentIn(box, outer).right - left - width - px(style.marginRight);

  return (
    last && (room < -WITHIN || (room > WITHIN && room < rect.height * SPACE))
  );
};

const leavesLine = (around: Around, left: number): boolean => {
  const {
    box,
    centered,
    last,
    near: { rect },
    outer,
  } = around;
  const line = (px(box.lineHeight) || rect.height) * LINE_SHARE;
  const [above, below] = endsIn(box, outer, rect);
  const start = outer.left + px(box.borderLeftWidth) + px(box.paddingLeft);
  const wraps =
    (last ? below : above) >= line &&
    !(centered && Math.abs(above - below) < line / 2);

  return wraps || left < start - WITHIN || overflowsLine(around, left);
};

const onBaseline = (font: CSSStyleDeclaration): boolean =>
  font.verticalAlign === "baseline" && font.direction === "ltr";

const packed = (box: CSSStyleDeclaration): boolean =>
  box.textAlign !== "justify" && isInitial(box, SEATED, LINE_SPARE);

const byWords = (around: Around): DOMRect | null => {
  const {
    box,
    height,
    last,
    near: {
      aside: [across],
      font,
      rect,
    },
    style,
    width,
  } = around;
  const { verticalAlign } = style;
  const lift = verticalAlign === "baseline" ? 0 : px(verticalAlign);
  const middle = verticalAlign === "middle";
  const left = last
    ? rect.right + across + px(style.marginLeft)
    : rect.left - across - px(style.marginRight) - width;

  if (
    font === null ||
    !(font === box || onBaseline(font)) ||
    !packed(box) ||
    (middle && font.fontSize !== box.fontSize) ||
    style.display !== "inline-block" ||
    style.content !== '""' ||
    hasSuffix(verticalAlign, "%") ||
    document.compatMode !== "CSS1Compat" ||
    !(middle || Number.isFinite(lift)) ||
    leavesLine(around, left)
  ) {
    return null;
  }

  const seat = seatOf(rect, font);

  if (seat === null) {
    return null;
  }

  const bottom = middle
    ? seat.middle + (height + px(style.marginTop) - px(style.marginBottom)) / 2
    : seat.base - lift - px(style.marginBottom);
  const space = rect.height * SPACE;

  return new DOMRect(
    last ? left : left - space,
    bottom - height - SEAT_SLACK,
    width + space,
    height + SEAT_SLACK * 2
  );
};

const onLine = (around: Around): DOMRect[] => {
  const {
    box,
    last,
    near: { rect },
    outer,
    style,
  } = around;
  const [across, down] = roomOf(around);
  const rise = style.display === "inline" ? px(style.fontSize) : 0;
  const edge = edgeOfLine(around);
  const far = Math.max(outer.right, contentIn(box, outer).left + across);

  if (last) {
    const right = Math.max(far, rect.right + across);
    const bottom = Math.max(outer.bottom, rect.bottom + down) + rise;

    return [
      spanned(outer.left, edge - rise, right, bottom),
      spanned(rect.right, outer.top - rise, right, bottom),
    ];
  }

  const left = Math.min(outer.left, rect.left - across);
  const top = Math.min(outer.top, rect.top - down) - rise;

  return [
    spanned(left, top, far, edge + rise),
    spanned(left, top, rect.left, outer.bottom + rise),
  ];
};

const unmarked = (box: CSSStyleDeclaration): boolean =>
  box.listStyleType === "none" && box.listStyleImage === "none";

const leadsBlock = (host: Element, box: CSSStyleDeclaration): boolean =>
  STACKS.test(box.display) &&
  host.localName !== "button" &&
  (box.display !== "list-item" || unmarked(box));

const FROM_LEFT: ReadonlySet<string> = new Set([
  "flex-start",
  "flow-start",
  "left",
  "normal",
  "start",
  "stretch",
]);

const aloneInRow = (around: Omit<Around, "near">): DOMRect | null => {
  const { box, height, outer, style, width } = around;
  const from = contentIn(box, outer).left + px(style.marginLeft);

  if (
    box.flexDirection !== "row" ||
    !FROM_LEFT.has(box.justifyContent) ||
    !Number.isFinite(from + leadingNumber(style.marginRight))
  ) {
    return null;
  }

  const seat = seatInRow(around);
  const spill = Math.max(0, height - outer.height);

  return seat === null
    ? spanned(from, outer.top - spill, from + width, outer.bottom + spill)
    : spanned(
        from,
        seat - SEAT_SLACK,
        from + width,
        seat + height + SEAT_SLACK
      );
};

const besideKid = (host: Element, around: Around): DOMRect[] | null => {
  const { box, style } = around;
  const flex = FLEX.test(box.display);

  if (flex && box.flexDirection === "row") {
    return [alongRow(host, around)];
  }

  if (flex || LEVEL.has(style.display)) {
    return box.display === "inline" || (around.last && outgrows(around))
      ? null
      : [inColumn(around)];
  }

  const place = byWords(around);

  if (place !== null) {
    return [place];
  }

  return box.display === "inline" ? null : onLine(around);
};

const movedBy = (rect: DOMRect, { x, y }: Offset): DOMRect =>
  x === 0 && y === 0
    ? rect
    : new DOMRect(rect.x + x, rect.y + y, rect.width, rect.height);

const KEEPS_BLANKS = /^(?:pre|break-spaces)/u;

const BLANK = /^[\t\n\f\r ]*$/u;

const emptyHost = (
  host: Element,
  pseudo: (typeof PSEUDOS)[number]
): boolean => {
  const other = getComputedStyle(
    host,
    pseudo === "::after" ? "::before" : "::after"
  );

  const words = host.textContent ?? "";

  return (
    host.shadowRoot === null &&
    host.childElementCount === 0 &&
    (words === "" ||
      (BLANK.test(words) &&
        !KEEPS_BLANKS.test(getComputedStyle(host).whiteSpace))) &&
    (other.content === "none" ||
      other.content === "normal" ||
      other.display === "none" ||
      !IN_FLOW.has(other.position))
  );
};

const standsAlone = (
  host: Element,
  pseudo: (typeof PSEUDOS)[number]
): boolean => pseudo === "::before" || emptyHost(host, pseudo);

const besideNext = (
  host: Element,
  around: Omit<Around, "near">
): DOMRect[] | null => {
  const { box, last } = around;
  const near = nextKid(host, box, last);

  if (near !== null && near !== "none") {
    return besideKid(host, { ...around, near });
  }

  const alone =
    near === "none" &&
    FLEX.test(box.display) &&
    standsAlone(host, last ? "::after" : "::before")
      ? aloneInRow(around)
      : null;

  return alone === null ? null : [alone];
};

const besideWords = (
  host: Element,
  around: Omit<Around, "near">
): DOMRect[] | null => {
  const { box, height, last, style } = around;
  const near =
    height <= px(box.fontSize) &&
    FLOW_SIDES.every((side) => side === "marginTop" || px(style[side]) >= 0)
      ? nextKid(host, box, last)
      : null;
  const place =
    near === null || near === "none" ? null : byWords({ ...around, near });

  return place === null ? null : [place];
};

const seatsOf = (
  host: Element,
  pseudo: (typeof PSEUDOS)[number],
  style: CSSStyleDeclaration,
  casts: boolean
): DOMRect[] | null => {
  const outer = host.getBoundingClientRect();
  const box = getComputedStyle(host);
  const [width, height] = sizeOfPseudo(style);

  if (
    !Number.isFinite(height + width) ||
    !keepsPlace(host, pseudo, style, casts) ||
    !readsPlainly(host, box) ||
    !(box.display === "inline" || inOrder(host, box, style))
  ) {
    return null;
  }

  const last = pseudo === "::after";
  const around = {
    box,
    centered: host.localName === "button",
    height,
    last,
    outer,
    style,
    width,
  };

  if (
    leadsBlock(host, box) &&
    style.display === "block" &&
    standsAlone(host, pseudo)
  ) {
    return pushesOut(style) || seatedLeft(style, width)
      ? [atTop(around)]
      : null;
  }

  const pulled = last && STACKS.test(box.display) && seatedLeft(style, width);

  return pushesOut(style) || (pulled && style.display === "block")
    ? besideNext(host, around)
    : besideWords(host, around);
};

const floatSeats = (
  host: Element,
  pseudo: (typeof PSEUDOS)[number],
  style: CSSStyleDeclaration,
  casts: boolean
): DOMRect[] | null => {
  if (!settled(host, pseudo, style, casts)) {
    return null;
  }

  const rect =
    pseudo === "::after"
      ? trailingFloat(host, style)
      : floatRect(host, style, pseudo);

  return rect === null ? null : [rect];
};

const floatsEnd = (host: Element): number => {
  let end = -Infinity;

  for (const kid of host.children) {
    const style = getComputedStyle(kid);
    const by =
      style.float === "none" || kid.getClientRects().length === 0
        ? null
        : offAnchor(style);

    if (by !== null) {
      end = Math.max(
        end,
        kid.getBoundingClientRect().bottom -
          by.y +
          Math.min(0, px(style.marginBottom))
      );
    }
  }

  return end;
};

const underFloats = (
  host: Element,
  pseudo: (typeof PSEUDOS)[number],
  style: CSSStyleDeclaration,
  casts: boolean
): DOMRect[] | null => {
  if (
    pseudo !== "::after" ||
    style.clear !== "both" ||
    style.float !== "none" ||
    !LEVEL.has(style.display) ||
    offAnchor(style) === null ||
    !keepsLook(host, pseudo, style, casts)
  ) {
    return null;
  }

  const box = getComputedStyle(host);
  const end =
    STACKS.test(box.display) && readsPlainly(host, box)
      ? floatsEnd(host)
      : -Infinity;

  return Number.isFinite(end) ? [spanned(-FAR, end, FAR, FAR)] : null;
};

const blocksEnd = (host: Element): number => {
  for (let kid = host.lastElementChild; kid; kid = kid.previousElementSibling) {
    const style = getComputedStyle(kid);

    if (
      style.display === "none" ||
      style.float !== "none" ||
      style.position === "absolute" ||
      style.position === "fixed"
    ) {
      continue;
    }

    const by = offAnchor(style);

    return LEVEL.has(style.display) && by !== null && holdsMargins(kid, true)
      ? kid.getBoundingClientRect().bottom -
          by.y +
          Math.min(0, px(style.marginBottom))
      : -Infinity;
  }

  return -Infinity;
};

const underBlocks = (
  host: Element,
  pseudo: (typeof PSEUDOS)[number],
  style: CSSStyleDeclaration,
  casts: boolean
): DOMRect[] | null => {
  const box = getComputedStyle(host);

  if (
    pseudo !== "::after" ||
    !LEVEL.has(style.display) ||
    offAnchor(style) === null ||
    !STACKS.test(box.display) ||
    !keepsLook(host, pseudo, style, casts) ||
    !readsPlainly(host, box)
  ) {
    return null;
  }

  const end = blocksEnd(host) + Math.min(0, px(style.marginTop));

  return Number.isFinite(end) ? [spanned(-FAR, end, FAR, FAR)] : null;
};

const seatRects = (
  host: Element,
  pseudo: (typeof PSEUDOS)[number],
  style: CSSStyleDeclaration,
  casts = false
): DOMRect[] | null => {
  const seats =
    (floatIn(host, style) === "none"
      ? (seatsOf(host, pseudo, style, casts) ??
        underFloats(host, pseudo, style, casts))
      : floatSeats(host, pseudo, style, casts)) ??
    underBlocks(host, pseudo, style, casts);
  const by = offAnchor(style);

  return by === null
    ? seats
    : (seats?.map((seat) => movedBy(seat, by)) ?? null);
};

const slideOf = (style: CSSStyleDeclaration): Offset | null => {
  const [across = "0px", down = "0px", deep = "0px"] =
    style.translate === "none" ? [] : wordsOf(style.translate);
  const [width, height] = sizeOfPseudo(style);
  const nudged = style.position === "relative";
  const x = nudged ? nudge(style.left, style.right) : 0;
  const y = nudged ? nudge(style.top, style.bottom) : 0;

  return x === null || y === null || px(deep) !== 0
    ? null
    : { x: x + offsetIn(across, width), y: y + offsetIn(down, height) };
};

const strayRects = (style: CSSStyleDeclaration, box: DOMRect): DOMRect[] => {
  if (unposed(style) && style.position !== "relative") {
    return [box];
  }

  const pose = ownShift(style);
  const slide = slideOf(style);

  if (pose === null || slide === null) {
    return [box, widened(box, FAR)];
  }

  const [width, height] = sizeOfPseudo(style);
  const out = movedBy(
    moved(new DOMRect(0, 0, width, height), pose, style.transformOrigin),
    slide
  );
  const left = box.left + out.left;
  const top = box.top + out.top;
  const right = Math.max(box.right, box.left + width) + out.right - width;
  const bottom = Math.max(box.bottom, box.top + height) + out.bottom - height;

  return Number.isFinite(left + top + right + bottom)
    ? [box, new DOMRect(left, top, right - left, bottom - top)]
    : [box, widened(box, FAR)];
};

const besideRects = (
  host: Element,
  pseudo: (typeof PSEUDOS)[number],
  style: CSSStyleDeclaration,
  casts = false
): DOMRect[] =>
  seatRects(host, pseudo, style, casts) ??
  strayRects(style, host.getBoundingClientRect());

const fitsAlone = (
  host: Element,
  pseudo: (typeof PSEUDOS)[number],
  style: CSSStyleDeclaration
): boolean => {
  const box = getComputedStyle(host);
  const [width, height] = sizeOfPseudo(style);
  const margins = [
    style.marginTop,
    style.marginRight,
    style.marginBottom,
    style.marginLeft,
  ].map((margin) => leadingNumber(margin));
  const [top = 0, right = 0, bottom = 0, left = 0] = margins;

  return (
    emptyHost(host, pseudo) &&
    unzoomed(host) &&
    (FLEX.test(box.display) || STACKS.test(box.display)) &&
    joinsFlow(style) &&
    style.borderImageSource === "none" &&
    IN_FLOW.has(style.position) &&
    style.position !== "sticky" &&
    style.float === "none" &&
    wordless(style) &&
    staysPainted(host, pseudo, style) &&
    seatsKnown(style, MOVED_SPARE) &&
    margins.every((margin) => margin >= 0) &&
    left + width + right <=
      host.clientWidth - px(box.paddingLeft) - px(box.paddingRight) + SLACK &&
    top + height + bottom <=
      host.clientHeight - px(box.paddingTop) - px(box.paddingBottom) + SLACK
  );
};

const loneRects = (
  host: Element,
  pseudo: (typeof PSEUDOS)[number],
  style: CSSStyleDeclaration
): DOMRect[] | null =>
  fitsAlone(host, pseudo, style)
    ? strayRects(style, host.getBoundingClientRect())
    : null;

const seatClears = (
  host: Element,
  pseudo: (typeof PSEUDOS)[number],
  style: CSSStyleDeclaration
): Fill["clears"] => {
  const seats = seatRects(host, pseudo, style);

  return seats === null
    ? null
    : (text) => !seats.some((seat) => meets(seat, text));
};

const SHADOW_LENGTHS = /-?[\d.]+px/gu;

const ring = (rect: DOMRect, width: number): DOMRect[] =>
  BORDER_SIDES.map((side) =>
    stripOf(
      rect,
      side,
      Math.min(
        width,
        side === "Top" || side === "Bottom" ? rect.height : rect.width
      )
    )
  );

const outside = (
  rect: DOMRect,
  x: number,
  y: number,
  grow: number
): DOMRect[] => {
  const o = new DOMRect(
    rect.left + x - grow,
    rect.top + y - grow,
    rect.width + grow * 2,
    rect.height + grow * 2
  );
  const top = Math.max(o.top, rect.top);
  const high = Math.min(o.bottom, rect.bottom) - top;

  return [
    new DOMRect(o.left, o.top, o.width, rect.top - o.top),
    new DOMRect(o.left, rect.bottom, o.width, o.bottom - rect.bottom),
    new DOMRect(o.left, top, rect.left - o.left, high),
    new DOMRect(rect.right, top, o.right - rect.right, high),
  ].filter((band) => band.width > 0 && band.height > 0);
};

const insetEnds = (part: string): (Rgba | null)[] => {
  const tokens = part.match(COLOR_TOKEN) ?? [];
  const parsed = tokens.length === 1 ? parseColor(tokens[0] ?? "") : null;

  return parsed === null || parsed.outOfGamut ? [null] : endsOf(parsed.rgba);
};

const lengthsOf = (part: string): number[] =>
  (part.replace(COLOR_TOKEN, "").match(SHADOW_LENGTHS) ?? []).map((value) =>
    leadingNumber(value)
  );

const insetDepth = (part: string): number => {
  const [x = 0, y = 0, blur = 0, spread = 0] = lengthsOf(part);

  return Math.abs(spread) + blur + Math.max(Math.abs(x), Math.abs(y));
};

type Hollow = (depth: number) => Fill["curve"];

const shadowPatches = (
  shadow: string,
  rect: DOMRect,
  rim = 0,
  hollow: Hollow | null = null
): Patch[] =>
  shadow === "none"
    ? []
    : shadow.split(SHADOW_SPLIT).flatMap((part, shade): Patch[] => {
        if (!visibleShadow(part)) {
          return [];
        }

        if (part.includes("inset")) {
          const width = insetDepth(part);

          return width > 0
            ? insetEnds(part).flatMap((color, end) => [
                ...ring(rect, width + rim).map((band) => ({
                  color,
                  rect: band,
                  shade: shade * 2 + end,
                })),
                ...(hollow === null
                  ? []
                  : [
                      {
                        color,
                        curve: hollow(width + rim),
                        rect,
                        shade: shade * 2 + end,
                      },
                    ]),
              ])
            : [];
        }

        const [x = 0, y = 0, blur = 0, spread = 0] = lengthsOf(part);

        return outside(rect, x, y, spread + blur).map((band) => ({
          color: null,
          rect: band,
        }));
      });

const shadowBands = (shadow: string, rect: DOMRect, rim = 0): DOMRect[] =>
  shadowPatches(shadow, rect, rim).map((patch) => patch.rect);

const outlines = (style: CSSStyleDeclaration): boolean =>
  style.outlineStyle !== "none" &&
  leadingNumber(style.outlineWidth) > 0 &&
  parseColor(style.outlineColor)?.rgba.a !== 0;

const outlineBands = (
  el: Element,
  style: CSSStyleDeclaration,
  rect: DOMRect
): DOMRect[] => {
  if (!outlines(style) || focusRing(el)) {
    return [];
  }

  const offset = leadingNumber(style.outlineOffset) || 0;
  const left = rect.left - offset;
  const top = rect.top - offset;

  return outside(
    new DOMRect(
      left,
      top,
      Math.max(0, rect.right + offset - left),
      Math.max(0, rect.bottom + offset - top)
    ),
    0,
    0,
    leadingNumber(style.outlineWidth)
  );
};

const GROWN = 0.01;

const growthOf = (el: Element): number => {
  if (!(el instanceof HTMLElement)) {
    return 1;
  }

  const { offsetHeight, offsetWidth } = el;
  const { height, width } = el.getBoundingClientRect();
  const grown = Math.max(width / offsetWidth, height / offsetHeight);
  const rounding = 1 / Math.max(1, Math.min(offsetWidth, offsetHeight));

  return Number.isFinite(grown) && grown > 1 + GROWN + rounding ? grown : 1;
};

const castBy = (shadow: string, grown: number): string =>
  grown === 1
    ? shadow
    : shadow.replace(
        SHADOW_LENGTHS,
        (length) => `${leadingNumber(length) * grown}px`
      );

const castOf = (el: Element, shadow: string): string =>
  castBy(shadow, visibleShadow(shadow) ? growthOf(el) : 1);

const insetRoom = (
  el: Element,
  style: CSSStyleDeclaration,
  box: DOMRect,
  text: DOMRect
): number => {
  const grown = growthOf(el);
  const [top = 0, right = 0, bottom = 0, left = 0] = BORDER_SIDES.map(
    (side) => leadingNumber(style[`border${side}Width`]) * grown
  );
  const [rx, ry] = roundOf(style, box.width / grown, box.height / grown);
  const across = [text.left - box.left - left, box.right - right - text.right];
  const down = [text.top - box.top - top, box.bottom - bottom - text.bottom];
  const wide = rx * grown - Math.min(left, right);
  const tall = ry * grown - Math.min(top, bottom);
  const corners =
    wide <= 0 || tall <= 0
      ? []
      : across.flatMap((x) =>
          down.map((y) =>
            x < wide && y < tall
              ? Math.min(wide, tall) *
                (1 - Math.hypot((wide - x) / wide, (tall - y) / tall))
              : Number.POSITIVE_INFINITY
          )
        );

  return Math.min(...across, ...down, ...corners);
};

const rimIn = (
  el: Element,
  style: CSSStyleDeclaration,
  rect: DOMRect
): number =>
  style.boxShadow.includes("inset")
    ? growthOf(el) *
        Math.max(
          ...BORDER_SIDES.map((side) =>
            leadingNumber(style[`border${side}Width`])
          )
        ) +
      Math.max(...cornerInset(style, rect.width, rect.height))
    : 0;

const castBands = (
  el: Element,
  style: CSSStyleDeclaration,
  rect: DOMRect,
  shadow: string
): DOMRect[] => shadowBands(castOf(el, shadow), rect, rimIn(el, style, rect));

const haloBands = (
  el: Element,
  style: CSSStyleDeclaration,
  rect: DOMRect,
  frames: readonly string[]
): DOMRect[] => [
  ...(frames.length === 0 ? [style.boxShadow] : frames).flatMap((shadow) =>
    castBands(el, style, rect, shadow)
  ),
  ...outlineBands(el, style, rect),
];

const haloed = (style: CSSStyleDeclaration): boolean =>
  visibleShadow(style.boxShadow) || outlines(style);

const FILTER_FN =
  /(?<name>blur|drop-shadow)\((?<args>(?:[^()]|\([^()]*\))*)\)/gu;

type Tones = readonly Rgba[] | null;

const filterSpill = (filter: string): { by: number; tones: Tones } => {
  let by = 0;
  let tones: Rgba[] | null = [];

  for (const { groups } of filter.matchAll(FILTER_FN)) {
    const args = groups?.args ?? "";
    const [x = 0, y = 0, blur = 0] = (
      args.replace(COLOR_TOKEN, "").match(SHADOW_LENGTHS) ?? []
    ).map(leadingNumber);

    if (groups?.name === "blur") {
      by += x * 3;
      tones = x > 0 ? null : tones;
    } else {
      const color = parseColor(args.match(COLOR_TOKEN)?.[0] ?? "");

      by += Math.max(Math.abs(x), Math.abs(y)) + blur * 3;

      tones =
        tones === null || color === null || color.outOfGamut
          ? null
          : [...tones, color.rgba];
    }
  }

  return { by, tones };
};

const castsOver = (node: Element, el: Element): boolean => {
  for (
    let at: Element | null = node;
    at !== null && !holdsFlat(at, el);
    at = flatParentOf(at)
  ) {
    if (filterSpill(getComputedStyle(at).filter).by > 0) {
      return true;
    }
  }

  return false;
};

const SHADOW_TAIL = 1.5;

const capAt = (
  { blur, spread, x, y }: Drop,
  box: DOMRect,
  text: readonly Point[]
): number => {
  const left = box.left + x - spread;
  const top = box.top + y - spread;
  const right = box.right + x + spread;
  const bottom = box.bottom + y + spread;

  if (right <= left || bottom <= top) {
    return 0;
  }

  const within =
    left >= box.left &&
    top >= box.top &&
    right <= box.right &&
    bottom <= box.bottom;
  const away = gapTo(text, new DOMRect(left, top, right - left, bottom - top));

  if (away >= SHADOW_TAIL * blur && (blur > 0 || away > 0 || within)) {
    return 0;
  }

  if (away > 0) {
    return (1 - erf((Math.SQRT2 * away) / blur)) / 2;
  }

  return within ? 0.5 : 1;
};

const dropsOf = (shadow: string): Drop[] =>
  shadow
    .split(SHADOW_SPLIT)
    .filter((part) => part !== "none" && !part.includes("inset"))
    .map((part) => {
      const [x = 0, y = 0, blur = 0, spread = 0] = (
        part.replace(COLOR_TOKEN, "").match(SHADOW_LENGTHS) ?? []
      ).map(leadingNumber);

      return { blur, spread, x, y };
    });

const DROP_SHADOWS =
  /drop-shadow\((?<args>(?:[^()]|\([^()]*(?:\([^()]*\)[^()]*)*\))*)\)/gu;

const filterDrops = (filter: string): Drop[] | null => {
  if (filter.replace(DROP_SHADOWS, "").trim() !== "") {
    return null;
  }

  let blur = 0;
  let spread = 0;

  return [...filter.matchAll(DROP_SHADOWS)].flatMap(({ groups }) =>
    dropsOf((groups?.args ?? "").replace(COLOR_TOKEN, "")).map((drop) => {
      blur = Math.hypot(blur, drop.blur);

      const cast = { ...drop, blur: blur * 2, spread };

      spread += Math.max(Math.abs(drop.x), Math.abs(drop.y));

      return cast;
    })
  );
};

const dropReach = (
  casts: readonly Drop[],
  box: DOMRect,
  text: readonly Point[],
  grown = 1
): number[] =>
  casts.map(({ blur, spread, x, y }) =>
    capAt(
      {
        blur: blur * grown,
        spread: spread * grown,
        x: x * grown,
        y: y * grown,
      },
      box,
      text
    )
  );

const shadowTones = (
  shadow: string,
  wide: "mapped" | "rgba" | null = null
): Rgba[] | null => {
  const tones: Rgba[] = [];

  if (shadow === "none") {
    return tones;
  }

  for (const part of shadow.split(SHADOW_SPLIT)) {
    const colors = part.match(COLOR_TOKEN) ?? [];
    const parsed = colors.length === 1 ? parseColor(colors[0] ?? "") : null;

    if (parsed === null || (parsed.outOfGamut && wide === null)) {
      return null;
    }

    if (!part.includes("inset")) {
      tones.push(parsed[wide ?? "rgba"] ?? parsed.rgba);
    }
  }

  return tones;
};

const scrollsNow = (host: Element, style: CSSStyleDeclaration): boolean =>
  (SCROLLING.has(style.overflowX) && host.scrollWidth > host.clientWidth) ||
  (SCROLLING.has(style.overflowY) && host.scrollHeight > host.clientHeight);

const cut = (
  patches: readonly Patch[],
  clips: readonly DOMRect[] | null
): Patch[] =>
  clips === null
    ? [...patches]
    : patches.flatMap((patch) =>
        clips.flatMap((clip) => {
          const left = Math.max(patch.rect.left, clip.left);
          const top = Math.max(patch.rect.top, clip.top);
          const right = Math.min(patch.rect.right, clip.right);
          const bottom = Math.min(patch.rect.bottom, clip.bottom);

          return right > left && bottom > top
            ? [
                {
                  ...patch,
                  rect: new DOMRect(left, top, right - left, bottom - top),
                },
              ]
            : [];
        })
      );

const readable = (
  holder: Element | null,
  style: CSSStyleDeclaration,
  shift: Shift
): boolean =>
  (style.position === "absolute" || holder !== null) &&
  (holder === null || !scrollsNow(holder, getComputedStyle(holder))) &&
  !(
    stretched(shift) &&
    (style.clipPath !== "none" || visibleShadow(style.boxShadow))
  );

const AT_START: ReadonlySet<string> = new Set([
  "auto",
  "normal",
  "stretch",
  "start",
  "legacy",
]);

const lineAfter = (from: number, end: string, lines: number): number => {
  if (hasPrefix(end, "span ")) {
    return from + Number(end.slice(5));
  }

  const line = end === "auto" ? from + 1 : Number(end);

  return line < 0 ? lines + 1 + line : line;
};

const spanOf = (sizes: readonly number[], gap: number): number =>
  sizes.reduce((sum, size) => sum + size + gap, 0);

type Tracks = { sizes: readonly number[]; gap: number };

const onlyAt = (at: number, { gap, sizes }: Tracks, size: number): boolean => {
  const starts = sizes.flatMap((_, first) =>
    sizes.some(
      (__, last) =>
        last >= first &&
        Math.abs(spanOf(sizes.slice(first, last + 1), gap) - gap - size) <=
          SLACK
    )
      ? [spanOf(sizes.slice(0, first), gap)]
      : []
  );

  return (
    starts.length > 0 && starts.every((start) => Math.abs(start - at) <= SLACK)
  );
};

const placeIn = (
  start: string,
  end: string,
  { gap, sizes }: Tracks,
  size: number
): number | null => {
  const from = Number(start);
  const to = lineAfter(from, end, sizes.length + 1);

  if (
    !Number.isInteger(from) ||
    from < 1 ||
    to <= from ||
    to > sizes.length + 1
  ) {
    return null;
  }

  const at = spanOf(sizes.slice(0, from - 1), gap);

  return hasPrefix(end, "-") && !onlyAt(at, { gap, sizes }, size) ? null : at;
};

const leadsFrom = (
  align: string,
  sizes: readonly number[],
  gap: number,
  room: number
): boolean =>
  AT_START.has(align) || Math.abs(spanOf(sizes, gap) - gap - room) <= SLACK;

const WIDEST = 100_000;

const spread = (
  at: number | null,
  size: number,
  [start, end]: readonly [string, string],
  banded: boolean
): [at: number, size: number] | null => {
  if (at !== null) {
    return [at, size];
  }

  return banded && start === "auto" && end === "auto"
    ? [-WIDEST, WIDEST * 2]
    : null;
};

type Lines = { end: string; start: string };

const areaCells = (areas: string): string[][] =>
  [...areas.matchAll(/"(?<row>[^"]*)"/gu)].map((row) =>
    (row.groups?.row ?? "").trim().split(SPACES)
  );

const linesFor = (
  lines: Lines,
  names: readonly (readonly string[])[],
  tracks: string
): Lines => {
  const { end, start } = lines;
  const first = names.findIndex((cell) => cell.includes(start));

  return start !== end || first === -1 || tracks.includes(`${start}-`)
    ? lines
    : {
        end: String(names.findLastIndex((cell) => cell.includes(start)) + 2),
        start: String(first + 1),
      };
};

const FLOATS = /^(?:auto$|span )/u;

const COUNTED_BACK = /^-\d/u;

const AREA_LINE = /^(?<name>.+)-(?<side>start|end)$/u;

const lineNamed = (
  line: string,
  side: string,
  names: readonly (readonly string[])[]
): number | null => {
  const found = (cell: readonly string[]): boolean => cell.includes(line);
  const first = names.findIndex(found);
  const { name = "", side: edge = side } = AREA_LINE.exec(line)?.groups ?? {};

  if (first !== -1) {
    return side === "start" ? first + 1 : names.findLastIndex(found) + 2;
  }

  return name === "" ? null : lineNamed(name, edge, names);
};

const lineOn = (
  line: string,
  side: string,
  names: readonly (readonly string[])[]
): number | null => {
  const at = Number(line);

  if (Number.isNaN(at)) {
    return COUNTED_BACK.test(line) ? 0 : lineNamed(line, side, names);
  }

  return at < 0 ? names.length + 2 + at : at;
};

const leadsOut = (
  { end, start }: Lines,
  names: readonly (readonly string[])[]
): boolean => {
  if (FLOATS.test(start)) {
    const to = FLOATS.test(end) ? Infinity : lineOn(end, "end", names);
    const span = start === "auto" ? 1 : Number(start.slice(5));

    return to === null || !(to - span >= 1);
  }

  return [
    lineOn(start, "start", names),
    FLOATS.test(end) ? null : lineOn(end, "end", names),
  ].some((line) => line !== null && line < 1);
};

const itemsIn = (host: Element): CSSStyleDeclaration[] => {
  const items = [...host.children].flatMap((kid) => {
    const style = getComputedStyle(kid);

    return style.display === "contents" ? itemsIn(kid) : [style];
  });
  const drawn = PSEUDOS.map((pseudo) => getComputedStyle(host, pseudo)).filter(
    ({ content }) => content !== "none" && content !== "normal"
  );

  return [...items, ...drawn].filter(
    ({ display, position }) =>
      display !== "none" && position !== "absolute" && position !== "fixed"
  );
};

type Seat = {
  align: readonly string[];
  banded: boolean;
  lines: Lines;
  margin: number;
  outer: number;
  size: number;
  tracks: Tracks;
};

const seatIn = ({
  align,
  banded,
  lines: { end, start },
  margin,
  outer,
  size,
  tracks,
}: Seat): [at: number, size: number] | null => {
  const at = placeIn(start, end, tracks, outer);

  if (align.every((value) => AT_START.has(value))) {
    return spread(at, size, [start, end], banded);
  }

  if (!banded || at === null || margin < 0 || outer < size + margin) {
    return null;
  }

  const from = Number(start);
  const to = lineAfter(from, end, tracks.sizes.length + 1);
  const area = spanOf(tracks.sizes.slice(from - 1, to - 1), tracks.gap);

  return outer <= area - tracks.gap + SLACK
    ? [at - margin, area - tracks.gap]
    : null;
};

const gridRect = (
  host: Element,
  style: CSSStyleDeclaration,
  banded = false
): DOMRect | null => {
  const grid = getComputedStyle(host);
  const columns = tracksOf(grid.gridTemplateColumns);
  const rows = tracksOf(grid.gridTemplateRows);
  const cells = areaCells(grid.gridTemplateAreas);
  const [firstRow = []] = cells;
  const columnNames = firstRow.map((_, column) =>
    cells.map((row) => row[column] ?? "")
  );

  if (
    columns === null ||
    rows === null ||
    grid.direction !== "ltr" ||
    grid.writingMode !== "horizontal-tb" ||
    [grid.columnGap, grid.rowGap].some((gap) => hasSuffix(gap, "%")) ||
    scrollsNow(host, grid) ||
    itemsIn(host).some(
      (item) =>
        leadsOut(
          { end: item.gridColumnEnd, start: item.gridColumnStart },
          columnNames
        ) || leadsOut({ end: item.gridRowEnd, start: item.gridRowStart }, cells)
    ) ||
    !leadsFrom(
      grid.justifyContent,
      columns,
      gapOf(grid.columnGap),
      host.clientWidth - px(grid.paddingLeft) - px(grid.paddingRight)
    ) ||
    !leadsFrom(
      grid.alignContent,
      rows,
      gapOf(grid.rowGap),
      host.clientHeight - px(grid.paddingTop) - px(grid.paddingBottom)
    )
  ) {
    return null;
  }

  const box = host.getBoundingClientRect();
  const edges = (side: "Left" | "Top"): number =>
    px(grid[`border${side}Width`]) +
    px(grid[`padding${side}`]) +
    px(style[`margin${side}`]);
  const outer = (
    axis: "Width" | "Height",
    sides: readonly ["Left" | "Top", "Right" | "Bottom"]
  ): number =>
    px(style[axis === "Width" ? "width" : "height"]) +
    (style.boxSizing === "border-box"
      ? 0
      : sides.reduce(
          (sum, side) =>
            sum + px(style[`padding${side}`]) + px(style[`border${side}Width`]),
          0
        ));

  const width = outer("Width", ["Left", "Right"]);
  const height = outer("Height", ["Top", "Bottom"]);
  const x = seatIn({
    align: [style.justifySelf, grid.justifyItems],
    banded,
    lines: linesFor(
      { end: style.gridColumnEnd, start: style.gridColumnStart },
      columnNames,
      grid.gridTemplateColumns
    ),
    margin: px(style.marginLeft),
    outer: width + px(style.marginLeft) + px(style.marginRight),
    size: width,
    tracks: { gap: gapOf(grid.columnGap), sizes: columns },
  });
  const y = seatIn({
    align: [style.alignSelf, grid.alignItems],
    banded,
    lines: linesFor(
      { end: style.gridRowEnd, start: style.gridRowStart },
      cells,
      grid.gridTemplateRows
    ),
    margin: px(style.marginTop),
    outer: height + px(style.marginTop) + px(style.marginBottom),
    size: height,
    tracks: { gap: gapOf(grid.rowGap), sizes: rows },
  });

  return x === null || y === null
    ? null
    : new DOMRect(
        box.left + edges("Left") + x[0],
        box.top + edges("Top") + y[0],
        x[1],
        y[1]
      );
};

const FLOAT_HOSTS: ReadonlySet<string> = new Set([
  "block",
  "flow-root",
  "inline-block",
  "list-item",
]);

const CLIPS_FLOW: ReadonlySet<string> = new Set(["hidden", "auto", "scroll"]);

const LINES_UP: ReadonlySet<string> = new Set(["block", "list-item"]);

const THROUGH: ReadonlySet<string> = new Set(["contents", "inline"]);

const MAX_BEFORE = 200;

const floatsAt = (
  el: Element,
  names: readonly (typeof PSEUDOS)[number][]
): boolean =>
  names.some((name) => {
    const { content, float } = getComputedStyle(el, name);

    return float !== "none" && content !== "none" && content !== "normal";
  });

const ownsFloats = (block: CSSStyleDeclaration): boolean =>
  !LINES_UP.has(block.display) ||
  CLIPS_FLOW.has(block.overflowX) ||
  CLIPS_FLOW.has(block.overflowY) ||
  block.float !== "none" ||
  block.position === "absolute" ||
  block.position === "fixed";

const floatsIn = (el: Element, budget: { left: number }): boolean => {
  const style = getComputedStyle(el);

  budget.left -= 1;

  if (budget.left < 0) {
    return true;
  }

  if (
    style.display === "none" ||
    style.position === "absolute" ||
    style.position === "fixed"
  ) {
    return false;
  }

  return (
    style.float !== "none" ||
    ((!ownsFloats(style) || THROUGH.has(style.display)) &&
      (floatsAt(el, PSEUDOS) ||
        [...el.children].some((kid) => floatsIn(kid, budget))))
  );
};

const undisturbed = (host: Element): boolean => {
  const budget = { left: MAX_BEFORE };

  for (
    let above = flatParentOf(host), at: Element = host;
    above !== null;
    at = above, above = flatParentOf(above)
  ) {
    const style = getComputedStyle(above);

    if (THROUGH.has(style.display) || floatsAt(above, ["::before"])) {
      return false;
    }

    for (
      let kid = previousSiblingOf(at);
      kid !== null;
      kid = previousSiblingOf(kid)
    ) {
      if (floatsIn(kid, budget)) {
        return false;
      }
    }

    if (ownsFloats(style)) {
      return true;
    }
  }

  return true;
};

const startsLine = (
  host: Element,
  block: CSSStyleDeclaration,
  rect: DOMRect,
  style: CSSStyleDeclaration
): boolean => {
  if (
    style.float !== "left" ||
    block.direction !== "ltr" ||
    px(block.marginTop) < 0
  ) {
    return false;
  }

  const near = nextKid(host, block, false);

  return (
    near !== null &&
    near !== "none" &&
    near.font !== null &&
    near.rect.top < rect.bottom &&
    near.rect.bottom > rect.top &&
    Math.abs(near.rect.left - rect.right - px(style.marginRight)) < 1
  );
};

const floatsPlainly = (
  host: Element,
  block: CSSStyleDeclaration,
  style: CSSStyleDeclaration
): boolean =>
  (style.float === "left" || style.float === "right") &&
  hasSuffix(style.width, "px") &&
  hasSuffix(style.height, "px") &&
  FLOAT_HOSTS.has(block.display) &&
  !(REORDERED.has(host.localName) || host.localName === "button") &&
  (block.display !== "list-item" || block.listStylePosition === "outside") &&
  seatsKnown(style, MOVED_SPARE) &&
  seatsKnown(block, HOST_SPARE) &&
  unzoomed(host) &&
  unbroken(host, block) &&
  block.writingMode === "horizontal-tb" &&
  !scrollsNow(host, block);

const floatAtTop = (
  host: Element,
  block: CSSStyleDeclaration,
  style: CSSStyleDeclaration
): DOMRect => {
  const box = paddingBox(host);
  const [width, height] = sizeOfPseudo(style);
  const x = box.left - host.scrollLeft;
  const left = x + px(block.paddingLeft) + px(style.marginLeft);
  const right = x + box.width - px(block.paddingRight) - px(style.marginRight);

  return new DOMRect(
    style.float === "left" ? left : right - width,
    box.top - host.scrollTop + px(block.paddingTop) + px(style.marginTop),
    width,
    height
  );
};

const lastInFlow = (el: Element): Element | null => {
  for (let kid = el.lastElementChild; kid; kid = previousSiblingOf(kid)) {
    const { display, float, position } = getComputedStyle(kid);

    if (
      display !== "none" &&
      float === "none" &&
      position !== "absolute" &&
      position !== "fixed"
    ) {
      return kid;
    }
  }

  return null;
};

const trailingMargin = (host: Element): number => {
  let most = 0;

  for (let at = lastInFlow(host); at; at = lastInFlow(at)) {
    most = Math.max(most, px(getComputedStyle(at).marginBottom));
  }

  return most;
};

const oneType = (host: Element, block: CSSStyleDeclaration): boolean => {
  const kids = host.querySelectorAll("*");

  return (
    kids.length <= MAX_BEFORE &&
    [...kids].every((kid) => {
      const { display, fontFamily, fontSize, verticalAlign } =
        getComputedStyle(kid);

      return (
        display === "none" ||
        (display === "inline" &&
          verticalAlign === "baseline" &&
          fontFamily === block.fontFamily &&
          fontSize === block.fontSize &&
          !MEDIA.has(tagOf(kid)))
      );
    })
  );
};

const trailingFloat = (
  host: Element,
  style: CSSStyleDeclaration
): DOMRect | null => {
  const block = getComputedStyle(host);
  const near = floatsPlainly(host, block, style)
    ? nextKid(host, block, true)
    : null;

  if (
    near === null ||
    near === "none" ||
    !(ownsFloats(block) || undisturbed(host)) ||
    floatsAt(host, ["::before"]) ||
    [...host.children].some((kid) => floatsIn(kid, { left: MAX_BEFORE }))
  ) {
    return null;
  }

  const { height, left, width } = floatAtTop(host, block, style);
  const lead = Math.max(0, (px(block.lineHeight) - near.rect.height) / 2) || 0;
  const content = contentIn(block, host.getBoundingClientRect());
  const plain = near.stacks || oneType(host, block);
  const above = near.stacks ? near.rect.bottom : near.rect.top - lead;
  const below = near.rect.bottom + (near.stacks ? trailingMargin(host) : lead);
  const top = (plain ? above : content.top) + Math.min(0, px(style.marginTop));
  const bottom =
    (plain ? below : Math.max(below + near.rect.height, content.bottom)) +
    px(style.marginTop) +
    height;

  return new DOMRect(left, top, width, Math.max(height, bottom - top));
};

const floatRect = (
  host: Element,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number]
): DOMRect | null => {
  const block = getComputedStyle(host);

  if (pseudo !== "::before" || !floatsPlainly(host, block, style)) {
    return null;
  }

  const rect = floatAtTop(host, block, style);

  return ownsFloats(block) ||
    startsLine(host, block, rect, style) ||
    undisturbed(host)
    ? rect
    : null;
};

const HALF_EM = 0.5;

const LEADS: ReadonlySet<string> = new Set(["start", "left", "justify"]);

const leadRect = (
  host: Element,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number],
  shift: Shift
): DOMRect | null => {
  const block = getComputedStyle(host);

  if (
    pseudo !== "::before" ||
    style.display !== "inline-block" ||
    !hasSuffix(style.width, "px") ||
    !hasSuffix(style.height, "px") ||
    block.display === "list-item" ||
    !FLOAT_HOSTS.has(block.display) ||
    block.writingMode !== "horizontal-tb" ||
    block.direction !== "ltr" ||
    !LEADS.has(block.textAlign) ||
    !seatsKnown(style, MOVED_SPARE) ||
    !seatsKnown(block, LINE_SPARE) ||
    !unzoomed(host) ||
    scrollsNow(host, block)
  ) {
    return null;
  }

  const box = paddingBox(host);
  const [width, height] = sizeOfPseudo(style);
  const start = box.left - host.scrollLeft + px(block.paddingLeft);
  const left = start + px(style.marginLeft);
  const near = nextKid(host, block, false);
  const late =
    near === null || near === "none"
      ? Number.NaN
      : near.rect.left - near.aside[0] - (left + width + px(style.marginRight));

  if (!(late > -WITHIN && late < px(block.fontSize) * HALF_EM)) {
    return null;
  }

  const spun = moved(
    new DOMRect(left, box.top, width + Math.max(0, late), height),
    shift,
    style.transformOrigin
  );

  return new DOMRect(
    spun.left,
    box.top - spun.height,
    spun.width,
    box.height + spun.height * 2
  );
};

const flowRect = (
  host: Element,
  style: CSSStyleDeclaration,
  shift: Shift,
  pseudo: (typeof PSEUDOS)[number]
): DOMRect | null => {
  const area = gridRect(host, style) ?? floatRect(host, style, pseudo);

  return area === null
    ? leadRect(host, style, pseudo, shift)
    : moved(area, shift, style.transformOrigin);
};

const zoomed = (style: CSSStyleDeclaration): boolean =>
  !["", "1", "normal"].includes(style.getPropertyValue("zoom"));

const ridesPage = (host: Element): boolean => {
  const root = DOC.documentElement(document);
  const lent = getComputedStyle(root).overflowY === "visible";
  let node: Element | null = host;

  while (node !== null && node !== root) {
    const style = styleAt(node);

    if (
      style.position === "fixed" ||
      style.position === "sticky" ||
      zoomed(style) ||
      MOVES.some((name) => style.getPropertyValue(name) !== "none") ||
      (!(lent && node === DOC.body(document)) &&
        [style.overflowX, style.overflowY].some(
          (value) => value !== "visible" && value !== "clip"
        ))
    ) {
      return false;
    }

    node = flatParentOf(node);
  }

  return node !== null && !zoomed(getComputedStyle(root));
};

const stickyRect = (
  host: Element,
  style: CSSStyleDeclaration,
  shift: Shift
): DOMRect | null => {
  const area =
    stuck(style) && unmoved(shift) && ridesPage(host)
      ? gridRect(host, style)
      : null;

  return area !== null && area.top + WIN.scrollY >= px(style.top) - SLACK
    ? new DOMRect(
        area.left + WIN.scrollX,
        area.top + WIN.scrollY,
        area.width,
        area.height
      )
    : null;
};

const parkedBox = (
  host: Element,
  style: CSSStyleDeclaration
): DOMRect | null => {
  const shift = placedShift(style);

  return shift === null || style.position !== "sticky"
    ? null
    : stickyRect(host, style, shift);
};

const griddedBox = (
  host: Element,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number]
): DOMRect | null => {
  const shift = placedShift(style);

  if (shift === null || style.position !== "static") {
    return null;
  }

  const area = gridPlaced(host, getComputedStyle(host), style)
    ? gridRect(host, style, true)
    : floatRect(host, style, pseudo);

  return area === null ? null : moved(area, shift, style.transformOrigin);
};

const liftedBox = (
  host: Element,
  style: CSSStyleDeclaration,
  shift: Shift,
  free: "absolute" | "fixed"
): DOMRect | null => {
  const holder = holderOf(host, free);
  const by = scaleOver(host, holder);

  if (holder !== null && !upright(holder)) {
    return null;
  }

  if (stretches(by) && readable(holder, style, shift)) {
    return scaledFrom(
      boxOfBlock(holder, free, scaleIn(holder)),
      by,
      moved(pseudoBox(new DOMRect(), style), shift, style.transformOrigin)
    );
  }

  const placed = pseudoBox(boxOfBlock(holder, free), style);

  if (
    free === "fixed" &&
    holder === null &&
    fillsScreen(placed) &&
    style.borderRadius === "0px"
  ) {
    return new DOMRect(-FAR, -FAR, FAR * 2, FAR * 2);
  }

  if (free === "fixed" && holder === null && style.filter === "none") {
    return moved(placed, shift, style.transformOrigin);
  }

  return readable(holder, style, shift)
    ? moved(placed, shift, style.transformOrigin)
    : null;
};

const placeOf = (
  host: Element,
  style: CSSStyleDeclaration,
  shift: Shift,
  pseudo: (typeof PSEUDOS)[number]
): DOMRect | null => {
  if (style.position === "static") {
    return flowRect(host, style, shift, pseudo);
  }

  if (style.position === "relative") {
    const x = nudge(style.left, style.right);
    const y = nudge(style.top, style.bottom);
    const area =
      x === null || y === null ? null : flowRect(host, style, shift, pseudo);

    return area === null || x === null || y === null
      ? null
      : new DOMRect(area.x + x, area.y + y, area.width, area.height);
  }

  if (style.position === "sticky") {
    return stickyRect(host, style, shift);
  }

  if (style.position !== "absolute" && style.position !== "fixed") {
    return null;
  }

  return liftedBox(host, style, shift, style.position);
};

const pinnedAt = (
  host: Element,
  style: CSSStyleDeclaration,
  rect: DOMRect
): boolean =>
  style.position === "fixed" &&
  style.filter === "none" &&
  rect.width < FAR &&
  holderOf(host, "fixed") === null;

const looksOf = (
  style: CSSStyleDeclaration,
  rect: DOMRect,
  shift: Shift,
  ready: boolean
): { masked: boolean; plain: boolean } => {
  const shaped =
    ready &&
    silent(style.content) &&
    !turned(shift) &&
    !(stretched(shift) && strips(style, rect).length > 0);
  const plain = plainEffects(style) && shaped;

  return {
    masked:
      shaped &&
      !plain &&
      style.filter === "none" &&
      style.backgroundColor === "rgba(0, 0, 0, 0)",
    plain,
  };
};

const COLLAPSED = /^0(?: |$)|^\S+ 0(?: |$)/u;

const TRACE = 1 / 512;

const vanishes = ({ opacity }: CSSStyleDeclaration): boolean =>
  Number(opacity) < TRACE;

const unseen = (style: CSSStyleDeclaration): boolean => {
  if (
    vanishes(style) ||
    style.visibility === "hidden" ||
    COLLAPSED.test(style.scale)
  ) {
    return true;
  }

  const shift = placedShift(style);

  return shift !== null && flat(shift);
};

const MOVES = ["translate", "rotate", "scale", "transform"] as const;

const unmoved = (shift: Shift | null): boolean =>
  shift !== null && shift.every((value, index) => value === IDENTITY[index]);

const ACROSS = ["left", "right"] as const;

const rowHost = (style: CSSStyleDeclaration): boolean =>
  FLEX.test(style.display) &&
  style.flexDirection === "row" &&
  style.flexWrap === "nowrap" &&
  style.writingMode === "horizontal-tb";

const shiftsOff = (
  style: CSSStyleDeclaration,
  sides: readonly (typeof SIDES)[number][]
): boolean =>
  style.position === "absolute" ||
  style.position === "fixed" ||
  (style.position !== "static" &&
    sides.some((side) => {
      const offset = style.getPropertyValue(side);

      return offset !== "auto" && leadingNumber(offset) !== 0;
    })) ||
  MOVES.some(
    (name) =>
      style.getPropertyValue(name) !== "none" &&
      !(name === "transform" && unmoved(flattened(style.transform)))
  ) ||
  sides.some(
    (side) => leadingNumber(style.getPropertyValue(`margin-${side}`)) < 0
  );

const outOfFlow = (
  style: CSSStyleDeclaration,
  host: CSSStyleDeclaration | null = null
): boolean => shiftsOff(style, host !== null && rowHost(host) ? ACROSS : SIDES);

const NO_CONTENT: ReadonlySet<string> = new Set(["none", "normal"]);

const LINE_BREAK = /[\\\n\r\u2028\u2029]/u;

const sharesLine = (
  item: Element,
  host: Element,
  row: CSSStyleDeclaration
): boolean =>
  row.whiteSpace === "nowrap" &&
  row.writingMode === "horizontal-tb" &&
  STACKS.test(row.display) &&
  host.childElementCount === 1 &&
  item.childElementCount === 0 &&
  getComputedStyle(item).display === "inline" &&
  getComputedStyle(item).whiteSpace === "nowrap" &&
  PSEUDOS.every((pseudo) => {
    const { content, display, float, position } = getComputedStyle(
      host,
      pseudo
    );

    return (
      NO_CONTENT.has(getComputedStyle(item, pseudo).content) &&
      (NO_CONTENT.has(content) ||
        (!LINE_BREAK.test(content) &&
          hasPrefix(display, "inline") &&
          float === "none" &&
          position === "static"))
    );
  });

const staysInItem = (
  item: Element | undefined,
  host: Element,
  lines: readonly DOMRect[]
): boolean => {
  if (item === undefined || item.parentElement !== host) {
    return false;
  }

  const row = getComputedStyle(host);
  const style = getComputedStyle(item);

  if (
    !(rowHost(row) || sharesLine(item, host, row)) ||
    style.display === "contents" ||
    shiftsOff(style, ACROSS)
  ) {
    return false;
  }

  const box = item.getBoundingClientRect();

  return lines.every(
    (line) => line.left >= box.left - WITHIN && line.right <= box.right + WITHIN
  );
};

const wordless = (style: CSSStyleDeclaration): boolean =>
  style.content === '""' ||
  (silent(style.content) && style.textDecorationLine === "none");

const FAINT = 0.3;

const faintOf = (style: CSSStyleDeclaration): number => {
  const opacity = Number(style.opacity);

  return opacity <= FAINT &&
    (style.backdropFilter ?? "none") === "none" &&
    style.animationName === "none"
    ? opacity
    : 1;
};

const unplaced = (
  after: boolean,
  z: number | null,
  style: CSSStyleDeclaration
): Fill => ({
  after,
  clears: null,
  color: null,
  curve: null,
  faint: faintOf(style),
  flows: false,
  mark: null,
  masked: false,
  mode: "normal",
  pinned: false,
  pulse: null,
  rect: new DOMRect(-FAR, -FAR, FAR * 2, FAR * 2),
  shade: null,
  sticks: true,
  style: null,
  z,
});

const clearerOf = (
  host: Element,
  style: CSSStyleDeclaration
): ((text: DOMRect) => boolean) | null => {
  if (
    style.position !== "absolute" ||
    ["", "none"].includes(style.maskImage) ||
    style.filter !== "none" ||
    (style.backdropFilter ?? "none") !== "none" ||
    placedShift(style) !== IDENTITY
  ) {
    return null;
  }

  const holder = holderOf(host, "absolute");

  if (!upright(holder)) {
    return null;
  }

  const { box, by } = areaOfPseudo(host, "absolute", style);
  const own = new DOMRect(0, 0, box.width / by.x, box.height / by.y);

  return (text) =>
    maskClears(
      style,
      own,
      new DOMRect(
        (text.x - box.x) / by.x,
        (text.y - box.y) / by.y,
        text.width / by.x,
        text.height / by.y
      )
    );
};

const pseudoScale = (host: Element, { position }: CSSStyleDeclaration): Scale =>
  isFree(position) ? scaleOver(host, holderOf(host, position)) : UNSCALED;

const scaledPaint = (
  style: CSSStyleDeclaration,
  rect: DOMRect,
  by: Scale
): boolean =>
  stretches(by) &&
  (style.backgroundImage !== "none" ||
    style.clipPath !== "none" ||
    visibleShadow(style.boxShadow) ||
    (strips(style, rect).length > 0 &&
      parseColor(style.backgroundColor)?.rgba.a !== 0));

type Fakes = Map<Element, Animation[]>;

const FAKES = new Map<Node, Fakes>();

const fakesIn = (node: Node): Fakes => {
  const root = livingRoot(node);
  const known = FAKES.get(root);

  if (known !== undefined) {
    return known;
  }

  if (FAKES.size === 0) {
    queueMicrotask(() => {
      FAKES.clear();
    });
  }

  const fakes: Fakes = new Map();

  for (const animation of animationsIn(root)) {
    const { effect } = animation;
    const target =
      effect instanceof KeyframeEffect && effect.pseudoElement !== null
        ? effect.target
        : null;

    if (target !== null) {
      fakes.set(target, [...(fakes.get(target) ?? []), animation]);
    }
  }

  FAKES.set(root, fakes);

  return fakes;
};

const motionsOf = (
  host: Element,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number],
  endless = true
): Keys[][] => {
  if (style.animationName === "none") {
    return [];
  }

  const listed = (fakesIn(host.getRootNode()).get(host) ?? []).filter(
    ({ effect }) =>
      effect instanceof KeyframeEffect && effect.pseudoElement === pseudo
  );

  return listed.length === 0
    ? keysWritten(host, style)
    : keysIn(endless ? listed.filter(everlasting) : listed);
};

const pulsesIn = (
  host: Element,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number]
): Pulse[] => pulsesOf(style, motionsOf(host, style, pseudo));

const moves = (
  motions: readonly (readonly Keys[])[],
  names: readonly string[]
): boolean => motions.flat().some((keys) => names.some((name) => name in keys));

const blinks = (host: Element, style: CSSStyleDeclaration): boolean =>
  style.visibility !== "visible" &&
  PSEUDOS.some((pseudo) =>
    moves(motionsOf(host, style, pseudo), ["visibility"])
  );

const cornersIn = (rect: DOMRect): Point[] => [
  [rect.left, rect.top],
  [rect.right, rect.top],
  [rect.right, rect.bottom],
  [rect.left, rect.bottom],
];

const boundsOf = (rects: readonly DOMRect[]): DOMRect => {
  const left = Math.min(...rects.map((rect) => rect.left));
  const top = Math.min(...rects.map((rect) => rect.top));

  return new DOMRect(
    left,
    top,
    Math.max(...rects.map((rect) => rect.right)) - left,
    Math.max(...rects.map((rect) => rect.bottom)) - top
  );
};

const TRIMMED = ["Top", "Right", "Bottom", "Left"] as const;

type Trim = readonly [top: number, right: number, bottom: number, left: number];

const NO_TRIM: Trim = [0, 0, 0, 0];

const trimOf = (
  style: CSSStyleDeclaration,
  kind: "border" | "content"
): Trim => {
  const [top = 0, right = 0, bottom = 0, left = 0] = TRIMMED.map(
    (side) =>
      px(style[`border${side}Width`]) +
      (kind === "content" ? px(style[`padding${side}`]) : 0)
  );

  return [top, right, bottom, left];
};

const deepestClip = (style: CSSStyleDeclaration): Trim => {
  const clips = argsOfList(style.backgroundClip);

  if (clips.includes("content-box")) {
    return trimOf(style, "content");
  }

  return clips.includes("padding-box") ? trimOf(style, "border") : NO_TRIM;
};

const cornerTrims = ([top, right, bottom, left]: Trim): readonly Corner[] => [
  [left, top],
  [right, top],
  [right, bottom],
  [left, bottom],
];

type Curves = {
  fill: Fill["curve"];
  hollow: Hollow | null;
  rim: Fill["curve"];
};

const curvesOf = (
  style: CSSStyleDeclaration,
  rect: DOMRect,
  shift: Shift
): Curves => {
  if (style.borderRadius === "0px") {
    return { fill: null, hollow: null, rim: null };
  }

  if (turned(shift)) {
    return {
      fill: () => "edge",
      hollow: () => () => "edge",
      rim: () => "edge",
    };
  }

  const [width, height] = sizeOfPseudo(style);
  const corners = cornersOf(style, width, height);
  const [across, down] = zoomOfPseudo(style, rect);
  const mirrored = shift[0] < 0 || shift[3] < 0;

  const roundAt = (trim: Trim): Corner[] => {
    const trims = cornerTrims(trim);
    const round = corners.map(([rx, ry], index): Corner => {
      const [x, y] = trims[index] ?? SHARP;

      return [Math.max(0, rx - x) * across, Math.max(0, ry - y) * down];
    });
    const widest: Corner = [
      Math.max(0, ...round.map(([rx]) => rx)),
      Math.max(0, ...round.map(([, ry]) => ry)),
    ];

    return mirrored ? round.map(() => widest) : round;
  };

  const outer = roundAt(NO_TRIM);

  const trimmedAt = (trim: Trim): Trim => {
    const [top, right, bottom, left] = trim;
    const most = Math.max(...trim);

    return mirrored
      ? [most * down, most * across, most * down, most * across]
      : [top * down, right * across, bottom * down, left * across];
  };

  const holdsAt = (trim: Trim): ((text: DOMRect) => boolean) => {
    const box = shrink(rect, trimmedAt(trim));
    const round = roundAt(trim);

    return (text) => covers(box, text) && withinCorners(box, round, text);
  };

  const missed = (text: DOMRect): boolean =>
    !mirrored && outsideCorners(rect, outer, text);

  const bendAt = (trim: Trim): Fill["curve"] => {
    const box = shrink(rect, trimmedAt(trim));
    const round = roundAt(trim);

    return (text) => {
      const near = gapsTo(rect, text);
      const inner = gapsTo(box, text);
      const bent = outer.some(([rx, ry], index) => {
        const [x, y] = near[index] ?? SHARP;
        const [ix, iy] = inner[index] ?? SHARP;

        return (
          x < rx &&
          y < ry &&
          !(ix >= 0 && iy >= 0 && clearOfCorner(round[index] ?? SHARP, ix, iy))
        );
      });

      return bent && !missed(text) ? "edge" : "out";
    };
  };

  const onFill = holdsAt(deepestClip(style));
  const borders = trimOf(style, "border");

  return {
    fill: (text) => {
      if (missed(text)) {
        return "out";
      }

      return onFill(text) ? "in" : "edge";
    },
    hollow: (depth) => {
      const [top, right, bottom, left] = borders;

      return bendAt([top + depth, right + depth, bottom + depth, left + depth]);
    },
    rim: bendAt(borders),
  };
};

const castPatches = (
  style: CSSStyleDeclaration,
  rect: DOMRect,
  { hollow }: Curves,
  { plain, pulse }: { plain: boolean; pulse: Halo | null }
): Patch[] =>
  pulse === null
    ? shadowPatches(style.boxShadow, rect, 0, hollow).map((patch) => ({
        ...patch,
        color: plain ? patch.color : null,
      }))
    : [];

type Sweep = readonly [from: DOMRect, to: DOMRect];

type Halo = {
  exact: boolean;
  free: boolean;
  grown: number;
  moving: boolean;
  opacity: number;
  places: readonly DOMRect[];
  plain: boolean;
  pose: number;
  pulses: readonly Pulse[];
  roams: boolean;
  sweeps: readonly Sweep[];
  trim: ((place: DOMRect) => DOMRect) | null;
};

const PERCENT_MOVE = /translate(?<axis>[XY]?)\((?<args>[^()]*)\)/gu;

const poseOf = (
  transform: string,
  size: readonly [number, number]
): Shift | null => {
  const text = transform.replace(
    PERCENT_MOVE,
    (_, axis: string, args: string) =>
      `translate${axis}(${args
        .split(",")
        .map((arg, at) =>
          hasSuffix(arg.trim(), "%")
            ? `${offsetIn(arg.trim(), size[axis === "Y" ? 1 : at] ?? 0)}px`
            : arg
        )
        .join(",")})`
  );

  try {
    const { a, b, c, d, e, f, is2D } = new DOMMatrix(text);

    return is2D ? [a, b, c, d, e, f] : null;
  } catch {
    return null;
  }
};

const FREE: ReadonlySet<string> = new Set(["absolute", "fixed"]);

const isFree = (position: string): position is Free => FREE.has(position);

const turnText = (name: (typeof MOVES)[number], value: string): string => {
  if (value === "none" || value === "") {
    return "";
  }

  return name === "transform"
    ? value
    : `${name}${value.split(" ").length > 2 ? "3d" : ""}(${value.split(" ").join(",")})`;
};

const turnsAt = (keys: Keys, style: CSSStyleDeclaration): string =>
  MOVES.map((name) => {
    const value = keys[name] ?? style[name];

    return turnText(name, typeof value === "string" ? value : "");
  })
    .join(" ")
    .trim();

const TWISTS = /(?:rotate|skew|matrix)[^(]*\([^)]*\)/gu;

const UNTURNED = /^matrix\([^,]+, 0, 0, /u;

const twistOf = (text: string): string =>
  (text.match(TWISTS) ?? []).filter((part) => !UNTURNED.test(part)).join(" ");

const posesOf = (
  style: CSSStyleDeclaration,
  motions: readonly (readonly Keys[])[]
): Shift[] | null => {
  const turning = motions
    .map((keys) => keys.filter((key) => MOVES.some((name) => name in key)))
    .filter((keys) => keys.length > 0);

  if (turning.length === 0) {
    const shift = placedShift(style);

    return shift === null ? null : [shift];
  }

  const size = sizeOfPseudo(style);
  const open = turning.some(
    (keys) =>
      !(
        keys.some(({ computedOffset }) => computedOffset === 0) &&
        keys.some(({ computedOffset }) => computedOffset === 1)
      )
  );
  const texts = turning.flat().map((keys) => turnsAt(keys, style));
  const poses = texts.map((text) => poseOf(text, size));
  const twists = new Set([...texts, ...(open ? [""] : [])].map(twistOf));

  return twists.size === 1 && poses.every((pose) => pose !== null)
    ? [...poses, ...(open ? [IDENTITY] : [])]
    : null;
};

const INSETS = /^(?:top|right|bottom|left|inset\w*)$/u;

const SIZES =
  /^(?:(?:min|max)?(?:[wW]idth|[hH]eight|InlineSize|BlockSize)|inlineSize|blockSize)$/u;

const SHIFTS = /^margin\w*$/u;

const SIDEWAYS = /left|right|width|inline/iu;

const UPRIGHT = /top|bottom|height|block/iu;

const LENGTHS = /(?<count>[+-]?\s*[\d.]+(?:e[+-]?\d+)?)(?<unit>px|%)/giu;

const lengthsIn = (value: string, size: number): number[] => {
  const parts = [...value.matchAll(LENGTHS)].map(({ groups }) =>
    offsetIn(
      `${(groups?.count ?? "").replace(/\s/gu, "")}${groups?.unit ?? ""}`,
      size
    )
  );

  return value.includes("(")
    ? [parts.reduce((sum, part) => sum + part, 0)]
    : parts;
};

type Travel = readonly (readonly [name: string, value: string])[];

const travelsOf = (motions: readonly (readonly Keys[])[]): Travel =>
  motions
    .flat()
    .flatMap((keys) => Object.entries(keys))
    .filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === "string" &&
        [INSETS, SIZES, SHIFTS].some((names) => names.test(entry[0]))
    );

const overshoot = (
  travels: Travel,
  other: RegExp,
  {
    block,
    insets,
    own,
  }: { block: number; insets: readonly number[]; own: number }
): number => {
  const along = travels.filter(([name]) => !other.test(name));
  const grows = along.some(([name]) => SIZES.test(name));
  const size = grows ? 0 : own;

  return Math.max(
    0,
    ...insets.filter(Number.isFinite).map((inset) => -inset),
    ...along.flatMap(([name, value]) =>
      lengthsIn(value, block).map((length) => {
        if (SIZES.test(name)) {
          return length - block;
        }

        return INSETS.test(name)
          ? Math.max(-length, length + size - block)
          : Math.abs(length);
      })
    )
  );
};

const roamed = (
  host: Element,
  style: CSSStyleDeclaration,
  travels: Travel,
  poses: readonly Shift[] | null
): DOMRect => {
  const free = style.position;
  const holder = isFree(free) ? holderOf(host, free) : host;
  const by = scaleOver(host, holder);
  const block = isFree(free)
    ? boxOfBlock(holder, free, scaleIn(holder))
    : host.getBoundingClientRect();
  const [width, height] = sizeOfPseudo(style);
  const wide = block.width / by.x;
  const tall = block.height / by.y;
  const swing =
    poses === null
      ? [Math.hypot(width, height), Math.hypot(width, height)]
      : [4, 5].map((at) =>
          Math.max(...poses.map((pose) => Math.abs(pose[at] ?? 0)))
        );
  const reach = Math.max(
    1,
    ...(poses ?? []).flatMap(([a, b, c, d]) => [
      Math.hypot(a, b),
      Math.hypot(c, d),
    ])
  );
  const x =
    overshoot(travels, UPRIGHT, {
      block: wide,
      insets: [px(style.left), px(style.right)],
      own: width,
    }) + (swing[0] ?? 0);
  const y =
    overshoot(travels, SIDEWAYS, {
      block: tall,
      insets: [px(style.top), px(style.bottom)],
      own: height,
    }) + (swing[1] ?? 0);
  const spareX = (x + ((reach - 1) * wide) / 2) * by.x;
  const spareY = (y + ((reach - 1) * tall) / 2) * by.y;

  return new DOMRect(
    block.left - spareX,
    block.top - spareY,
    block.width + spareX * 2,
    block.height + spareY * 2
  );
};

const NUDGES = [
  ["left", 0, 1],
  ["right", 0, -1],
  ["top", 1, 1],
  ["bottom", 1, -1],
] as const;

const CARRIED: ReadonlySet<string> = new Set([
  ...MOVES,
  ...NUDGES.map(([side]) => side),
]);

const RIDES: ReadonlySet<string> = new Set([
  ...CARRIED,
  "composite",
  "computedOffset",
  "easing",
  "offset",
  "opacity",
]);

const BLEED = /^-?[0-2]px$/u;

const touchesFar = (
  { bottom, left, right, top }: CSSStyleDeclaration,
  paths: readonly string[]
): boolean =>
  (
    [
      ["left", right],
      ["right", left],
      ["top", bottom],
      ["bottom", top],
    ] as const
  ).some(([side, far]) => paths.includes(side) && BLEED.test(far));

const nudgeAt = (
  keys: Keys,
  style: CSSStyleDeclaration,
  { height, width }: DOMRect
): [number, number] => {
  const by: [number, number] = [0, 0];

  for (const [side, axis, turn] of NUDGES) {
    const value = keys[side];

    if (typeof value === "string") {
      by[axis] +=
        (offsetIn(value, axis === 0 ? width : height) - px(style[side])) * turn;
    }
  }

  return by;
};

const loopOf = (
  host: Element,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number]
): readonly Keys[] => {
  const [loop, ...others] = (
    fakesIn(host.getRootNode()).get(host) ?? []
  ).filter(
    (animation) =>
      animation.effect instanceof KeyframeEffect &&
      animation.effect.pseudoElement === pseudo &&
      animation.playState === "running" &&
      everlasting(animation)
  );
  const frames =
    loop === undefined || others.length > 0 ? [] : keysIn([loop]).flat();
  const names = new Set(frames.flatMap((keys) => Object.keys(keys)));

  return [...names].every((name) => RIDES.has(name)) &&
    !(names.has("left") && names.has("right")) &&
    !(names.has("top") && names.has("bottom")) &&
    [
      ...argsOfList(style.animationTimingFunction),
      ...frames.map(({ easing }) => easing),
    ].every(
      (easing) =>
        typeof easing !== "string" ||
        (calm(easing) && !hasPrefix(easing, "step"))
    )
    ? frames
    : [];
};

const CUTS: ReadonlySet<string> = new Set(["clip", "hidden"]);

const clipsAll = (host: HTMLElement): boolean => {
  const { overflowX, overflowY } = getComputedStyle(host);

  return [overflowX, overflowY].every((way) => CUTS.has(way));
};

const leavesHost = (
  host: Element,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number]
): boolean => {
  if (
    style.animationName === "none" ||
    style.position !== "absolute" ||
    visibleShadow(style.boxShadow) ||
    outlines(style) ||
    !(host instanceof HTMLElement) ||
    matchesOf(host, "html, body") ||
    !clipsAll(host) ||
    holderOf(host, "absolute") !== host
  ) {
    return false;
  }

  const twin = pseudo === "::after" ? "::before" : "::after";
  const frames = loopOf(host, style, pseudo);
  const paths = [...CARRIED].filter((name) =>
    frames.some((keys) => name in keys)
  );
  const box = new DOMRect(0, 0, host.clientWidth, host.clientHeight);

  const base = pseudoBox(new DOMRect(), style);

  if (
    paths.length === 0 ||
    box.width * box.height === 0 ||
    touchesFar(style, paths) ||
    (base.width >= box.width - 1 &&
      base.height >= box.height - 1 &&
      loopOf(host, getComputedStyle(host, twin), twin).length > 0)
  ) {
    return false;
  }

  const size = sizeOfPseudo(style);
  const haze = filterSpill(style.filter).by;

  const stops = frames
    .filter((keys) => paths.some((name) => name in keys))
    .map((keys) => {
      const whole = paths.every((name) => name in keys);
      const pose = whole ? poseOf(turnsAt(keys, style), size) : null;
      const [x, y] = nudgeAt(keys, style, box);

      if (pose === null || !Number.isFinite(x + y)) {
        return null;
      }

      const [a, b, c, d] = pose;
      const grown = Math.max(1, Math.hypot(a, b), Math.hypot(c, d));
      const place = moved(
        new DOMRect(base.x + x, base.y + y, base.width, base.height),
        pose,
        style.transformOrigin
      );

      return {
        at: keys.computedOffset,
        clear: !meets(
          place,
          widened(box, Number(keys.opacity ?? 1) === 0 ? 0 : haze * grown)
        ),
        place,
      };
    });

  return (
    [0, 1].every((end) =>
      stops.some((stop) => stop?.at === end && stop.clear)
    ) &&
    stops.every((stop, index) => {
      const next = stops[index + 1];

      return (
        stop !== null &&
        (stop.clear ||
          next === undefined ||
          next === null ||
          !(covers(stop.place, next.place) && covers(next.place, stop.place)))
      );
    })
  );
};

const haloPlaces = (
  host: Element,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number],
  poses: readonly Shift[] | null
): DOMRect[] | null => {
  const free = style.position;

  if (!isFree(free) || poses === null) {
    return null;
  }

  const base = placeOf(host, style, IDENTITY, pseudo);

  return base === null || base.width >= FAR
    ? null
    : poses.map((pose) => moved(base, pose, style.transformOrigin));
};

const DRIFTS = 1;

const swellsOf = (
  style: CSSStyleDeclaration,
  animations: readonly Animation[]
): Shift[] => {
  const motions = keysIn(animations.filter(everlasting)).filter((frames) =>
    frames.some((keys) => MOVES.some((name) => name in keys))
  );
  const poses = motions.length === 0 ? null : posesOf(style, motions);
  const [first] = poses ?? [];
  const x = first?.[4] ?? 0;
  const y = first?.[5] ?? 0;

  return poses?.every(
    ([, b, c, , e, f]) =>
      b === 0 && c === 0 && Math.abs(e - x) < DRIFTS && Math.abs(f - y) < DRIFTS
  ) === true
    ? poses
    : [];
};

const swollen = (el: Element, box: DOMRect): DOMRect => {
  const animations = playingOn(el);

  if (animations.length === 0 || !(el instanceof HTMLElement)) {
    return box;
  }

  const style = getComputedStyle(el);
  const poses = swellsOf(style, animations);
  const shift = placedShift(style);

  if (poses.length === 0 || shift === null) {
    return box;
  }

  const [ox = 0, oy = 0] = style.transformOrigin
    .split(" ")
    .map((part) => px(part));
  const { offsetHeight, offsetWidth } = el;
  const { 0: a, 3: d } = shift;
  const x = a === 0 ? 1 : box.width / (offsetWidth * a);
  const y = d === 0 ? 1 : box.height / (offsetHeight * d);
  const across = Math.max(a, ...poses.map((pose) => pose[0])) * x;
  const down = Math.max(d, ...poses.map((pose) => pose[3])) * y;

  return [across, down].every(Number.isFinite)
    ? new DOMRect(
        box.left + ox * (a * x - across),
        box.top + oy * (d * y - down),
        offsetWidth * across,
        offsetHeight * down
      )
    : box;
};

const swellsBeside = (
  host: Element,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number]
): DOMRect[] => {
  if (style.animationName === "none") {
    return [];
  }

  const poses = swellsOf(
    style,
    (fakesIn(host.getRootNode()).get(host) ?? []).filter(
      ({ effect }) =>
        effect instanceof KeyframeEffect && effect.pseudoElement === pseudo
    )
  );

  return poses.length === 0
    ? []
    : (haloPlaces(host, style, pseudo, poses) ?? []);
};

const stillPulse = (style: CSSStyleDeclaration): Pulse[] =>
  visibleShadow(style.boxShadow)
    ? [{ frames: [frameOf(style.boxShadow, style)], rims: [] }]
    : [];

const generated = (style: CSSStyleDeclaration): boolean =>
  style.content !== "none" &&
  style.content !== "normal" &&
  style.display !== "none";

const collapsed = (style: CSSStyleDeclaration): boolean =>
  wordless(style) &&
  style.animationName === "none" &&
  hasSuffix(style.width, "px") &&
  hasSuffix(style.height, "px") &&
  sizeOfPseudo(style).includes(0) &&
  !visibleShadow(style.boxShadow) &&
  !outlines(style);

const slidesBy = (
  poses: readonly Shift[] | null,
  size: readonly [number, number]
): boolean =>
  poses !== null &&
  ([4, 5] as const).some((at, axis) => {
    const stops = poses.map((pose) => pose[at]);

    return Math.max(...stops) - Math.min(...stops) > (size[axis] ?? 0);
  });

const FADING = ["opacity", "visibility"] as const;

const SIZING = ["scale", "transform"] as const;

const wakers = (style: CSSStyleDeclaration): readonly string[] =>
  vanishes(style) || style.visibility === "hidden" ? FADING : SIZING;

const dormant = (
  host: Element,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number]
): boolean =>
  unseen(style) &&
  !wakes(host, style, motionsOf(host, style, pseudo), wakers(style));

const placesFor = (
  host: Element,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number]
): DOMRect[] =>
  isFree(style.position)
    ? [reachOfPseudo(host, style.position, style)]
    : besideRects(host, pseudo, style, true);

const castsShadow = (
  host: Element,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number]
): boolean =>
  generated(style) &&
  (style.animationName !== "none" ||
    (style.visibility === "visible" && visibleShadow(style.boxShadow))) &&
  !dormant(host, style, pseudo);

const EDGES = ["left", "top", "right", "bottom"] as const;

const sweepsOf = (places: readonly DOMRect[]): Sweep[] =>
  places.slice(1).flatMap((to, at): Sweep[] => {
    const from = places[at];

    return from === undefined ||
      EDGES.every((edge) => Math.abs(from[edge] - to[edge]) < SLACK)
      ? []
      : [[from, to]];
  });

const midway = ([from, to]: Sweep, at: number): DOMRect => {
  const [left, top, right, bottom] = EDGES.map(
    (edge) => from[edge] + (to[edge] - from[edge]) * at
  );

  return new DOMRect(
    left,
    top,
    (right ?? 0) - (left ?? 0),
    (bottom ?? 0) - (top ?? 0)
  );
};

const passing = (sweep: Sweep, line: DOMRect): DOMRect[] => {
  const [from, to] = sweep;
  const meetings = EDGES.flatMap((edge, at) =>
    EDGES.filter((_, other) => other % 2 === at % 2).map(
      (side) => (line[side] - from[edge]) / (to[edge] - from[edge])
    )
  )
    .filter((at) => at > 0 && at < 1)
    .toSorted((one, other) => one - other);
  const stops = [0, ...meetings, 1];

  return stops
    .flatMap((stop, at) => [stop, (stop + (stops[at + 1] ?? stop)) / 2])
    .map((stop) => midway(sweep, stop));
};

const eased = (
  style: CSSStyleDeclaration,
  motions: readonly (readonly Keys[])[]
): boolean =>
  !moves(motions, MOVES) ||
  [
    ...argsOfList(style.animationTimingFunction),
    ...motions.flat().map(({ easing }) => easing),
  ].every((easing) => typeof easing !== "string" || calm(easing));

const stagesOf = (
  host: Element,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number],
  motions: readonly (readonly Keys[])[]
): Pick<Halo, "exact" | "places" | "roams" | "sweeps"> & {
  poses: Shift[] | null;
} => {
  const poses = eased(style, motions) ? posesOf(style, motions) : null;
  const travels = travelsOf(motions);

  if (travels.length > 0 || (poses === null && moves(motions, MOVES))) {
    return {
      exact: false,
      places: [roamed(host, style, travels, poses)],
      poses,
      roams: true,
      sweeps: [],
    };
  }

  const placed = haloPlaces(host, style, pseudo, poses);

  if (placed === null) {
    return {
      exact: false,
      places: placesFor(host, style, pseudo),
      poses,
      roams: false,
      sweeps: [],
    };
  }

  const roams = slidesBy(poses, sizeOfPseudo(style));

  return {
    exact: !roams,
    places: roams ? [boundsOf(placed)] : placed,
    poses,
    roams,
    sweeps: roams ? [] : sweepsOf(placed),
  };
};

const cutHalo = (clipPath: string, places: readonly DOMRect[]): Halo["trim"] =>
  clipPath.includes("round") ||
  places.some((place) => insetRect(clipPath, place) === null)
    ? null
    : (place) => insetRect(clipPath, place) ?? place;

const haloOf = (
  host: Element,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number]
): Halo | null => {
  if (!castsShadow(host, style, pseudo)) {
    return null;
  }

  const motions = motionsOf(host, style, pseudo);
  const beating = pulsesOf(style, motions);
  const pulses = beating.length > 0 ? beating : stillPulse(style);

  if (pulses.length === 0) {
    return null;
  }

  const { exact, places, poses, roams, sweeps } = stagesOf(
    host,
    style,
    pseudo,
    motions
  );
  const pose = Math.max(
    ...(poses ?? [IDENTITY]).flatMap(([a, b, c, d]) => [
      Math.hypot(a, b),
      Math.hypot(c, d),
    ])
  );

  const by = growthOf(host) * pose;
  const trim =
    motions.length === 0 &&
    by === 1 &&
    unposed(style) &&
    (exact ||
      (style.display === "block" &&
        !style.clipPath.includes("%") &&
        seatRects(host, pseudo, style, true) !== null))
      ? cutHalo(style.clipPath, places)
      : null;

  return {
    exact,
    free: isFree(style.position),
    grown: by,
    moving:
      beating.length > 0 || roams || moves(motions, [...FADING, ...MOVES]),
    opacity: moves(motions, ["opacity"]) ? 1 : Number(style.opacity),
    places,
    plain:
      !roams &&
      poses !== null &&
      modeOf(style) === "normal" &&
      (style.clipPath === "none" || trim !== null) &&
      inertFilter(style.filter),
    pose,
    pulses,
    roams,
    sweeps,
    trim,
  };
};

const sharedBy = (rects: readonly DOMRect[]): DOMRect => {
  const left = Math.max(...rects.map((rect) => rect.left));
  const top = Math.max(...rects.map((rect) => rect.top));
  const right = Math.min(...rects.map((rect) => rect.right));
  const bottom = Math.min(...rects.map((rect) => rect.bottom));

  return new DOMRect(
    left,
    top,
    Math.max(0, right - left),
    Math.max(0, bottom - top)
  );
};

const framed = (outer: DOMRect, inner: DOMRect): DOMRect[] =>
  inner.width * inner.height === 0
    ? [outer]
    : [
        new DOMRect(outer.x, outer.y, outer.width, inner.top - outer.top),
        new DOMRect(
          outer.x,
          inner.bottom,
          outer.width,
          outer.bottom - inner.bottom
        ),
        new DOMRect(outer.x, inner.y, inner.left - outer.left, inner.height),
        new DOMRect(
          inner.right,
          inner.y,
          outer.right - inner.right,
          inner.height
        ),
      ].filter(({ height, width }) => width > 0 && height > 0);

const haloBounds = ({
  grown,
  places,
  pulses,
  roams,
  sweeps,
  trim,
}: Halo): DOMRect[] => {
  const bands = shadowsOf(pulses).flatMap((shadow) =>
    places.flatMap((place) => {
      const cast = shadowBands(castBy(shadow, grown), place);

      return trim === null
        ? cast
        : cast
            .filter((band) => meets(band, trim(place)))
            .map((band) => sharedBy([band, trim(place)]));
    })
  );

  return sweeps.length === 0 || bands.length === 0
    ? [...(roams ? places : []), ...bands]
    : framed(boundsOf([...places, ...bands]), sharedBy(places));
};

const mostOf = (reaches: readonly (readonly number[])[]): number[] =>
  (reaches[0] ?? []).map((_, layer) =>
    Math.max(...reaches.map((reach) => reach[layer] ?? 0))
  );

const haloSheets = (
  { exact, grown, opacity, places, plain, pulses, sweeps, trim }: Halo,
  lines: readonly DOMRect[],
  room: ((casts: readonly Drop[]) => readonly number[]) | null = null
): Rgba[][] | null => {
  if (!plain) {
    return null;
  }

  const pairs = lines.flatMap((line) =>
    [...places, ...sweeps.flatMap((sweep) => passing(sweep, line))]
      .filter(
        (place) =>
          !(exact && covers(place, line)) &&
          (trim === null || meets(trim(place), line))
      )
      .map((place) => [place, cornersIn(line)] as const)
  );

  if (
    trim !== null &&
    lines.some((line) =>
      places.some(
        (place) =>
          meets(trim(place), line) && !(exact && covers(trim(place), line))
      )
    )
  ) {
    return null;
  }

  if (pairs.length === 0) {
    return [];
  }

  return (
    peaksOf(pulses, (casts) => {
      const near = mostOf(
        pairs.map(([place, corners]) => dropReach(casts, place, corners, grown))
      );
      const most = room?.(casts);

      return near.map((cap, layer) => Math.min(cap, most?.[layer] ?? 1));
    })?.map((sheet) =>
      sheet.map((tone) => ({ ...tone, a: tone.a * opacity }))
    ) ?? null
  );
};

const pseudoHalos = (host: Element): Halo[] =>
  PSEUDOS.flatMap((pseudo) => {
    const halo = haloOf(host, getComputedStyle(host, pseudo), pseudo);

    return halo === null ? [] : [halo];
  });

const flareOf = (el: Element): DOMRect[] => [
  ...haloBands(el, getComputedStyle(el), el.getBoundingClientRect(), []),
  ...pseudoHalos(el).flatMap(haloBounds),
];

const pulsing = (base: Fill, halo: Halo, rect: DOMRect): Fill[] => {
  const depth = Math.max(
    0,
    ...halo.pulses.flatMap(({ rims }) => rims.map(({ reach }) => reach))
  );

  return [
    {
      ...base,
      faint: 1,
      pulse: (text) => haloSheets(halo, [text]),
      rect: boundsOf([...halo.places, ...haloBounds(halo)]),
    },
    ...(depth > 0
      ? ring(rect, depth).map((band) => ({ ...base, faint: 1, rect: band }))
      : []),
  ];
};

const boxHeight = (host: Element, style: CSSStyleDeclaration): number =>
  host.clientHeight - px(style.paddingTop) - px(style.paddingBottom);

const onOneLine = (host: Element, style: CSSStyleDeclaration): boolean =>
  style.display === "inline"
    ? host.getClientRects().length === 1
    : document.compatMode === "CSS1Compat" &&
      boxHeight(host, style) <
        2 * (px(style.lineHeight) || px(style.fontSize)) - 1;

type Room = { across: number; down: number | null };

const pullsUp = (host: Element): boolean =>
  [...host.children].some((kid) => {
    const { marginBottom, marginTop } = getComputedStyle(kid);

    return px(marginBottom) < 0 || px(marginTop) < 0;
  });

const lineGap = (host: Element, style: CSSStyleDeclaration): number =>
  pullsUp(host) ? 0 : gapOf(style.rowGap);

const roomInFlex = (
  host: Element,
  hostStyle: CSSStyleDeclaration,
  style: CSSStyleDeclaration,
  after: boolean
): Room => {
  const { direction, flexDirection, flexWrap } = hostStyle;
  const row = hasPrefix(flexDirection, "row");
  const last = after !== hasSuffix(flexDirection, "-reverse");

  if (style.order !== "0" || ordered(host)) {
    return { across: 0, down: 0 };
  }

  if (flexWrap !== "nowrap") {
    return { across: rowGap(host, hostStyle), down: lineGap(host, hostStyle) };
  }

  if (!row) {
    return {
      across: Number.POSITIVE_INFINITY,
      down:
        Math.max(0, px(last ? style.marginTop : style.marginBottom)) +
        lineGap(host, hostStyle),
    };
  }

  return {
    across:
      Math.max(
        0,
        px(
          last === (direction !== "rtl") ? style.marginLeft : style.marginRight
        )
      ) + rowGap(host, hostStyle),
    down: null,
  };
};

const tracksIn = (tracks: string): number =>
  tracks === "none" ? 1 : wordsOf(tracks).length;

const roomInGrid = (host: Element, style: CSSStyleDeclaration): Room => ({
  across:
    tracksIn(style.gridTemplateColumns) === 1
      ? Number.POSITIVE_INFINITY
      : rowGap(host, style),
  down: tracksIn(style.gridTemplateRows) === 1 ? null : lineGap(host, style),
});

const roomBeside = (
  host: Element,
  hostStyle: CSSStyleDeclaration,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number]
): Room => {
  const after = pseudo === "::after";

  if (FLEX.test(hostStyle.display)) {
    return roomInFlex(host, hostStyle, style, after);
  }

  if (GRID.test(hostStyle.display)) {
    return roomInGrid(host, hostStyle);
  }

  if (LEVEL.has(style.display)) {
    return {
      across: Number.POSITIVE_INFINITY,
      down: Math.max(0, px(after ? style.marginTop : style.marginBottom)),
    };
  }

  return {
    across: Math.max(
      0,
      px(
        after === (hostStyle.direction !== "rtl")
          ? style.marginLeft
          : style.marginRight
      )
    ),
    down: onOneLine(host, hostStyle) ? null : 0,
  };
};

const wall = (
  left: number,
  top: number,
  right: number,
  bottom: number
): Point[] => cornersIn(spanned(left, top, right, bottom));

const roomCaps = (
  casts: readonly Drop[],
  [width, height]: readonly [number, number],
  { across, down }: Room,
  pose: number
): number[] => {
  const shape = new DOMRect(0, 0, width, height);
  const sides = [
    ...(Number.isFinite(across)
      ? [wall(width + across, -FAR, FAR, FAR), wall(-FAR, -FAR, -across, FAR)]
      : []),
    ...(down === null
      ? []
      : [wall(-FAR, height + down, FAR, FAR), wall(-FAR, -FAR, FAR, -down)]),
  ];

  return mostOf(sides.map((side) => dropReach(casts, shape, side, pose)));
};

const STILL_LAYER: ReadonlySet<string> = new Set([
  "backgroundColor",
  "boxShadow",
  "composite",
  "computedOffset",
  "easing",
  "offset",
]);

const flowsUnder = (
  host: Element,
  hostStyle: CSSStyleDeclaration,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number]
): boolean => {
  const item = ITEM.test(hostStyle.display);

  return (
    style.position === "static" &&
    !stacks(style, item) &&
    (pseudo === "::before" || (!item && LEVEL.has(style.display))) &&
    motionsOf(host, style, pseudo, false)
      .flat()
      .every((keys) => Object.keys(keys).every((key) => STILL_LAYER.has(key)))
  );
};

const MAX_LINES = 60;

const linesIn = (host: Element): DOMRect[] | null => {
  const range = DOC.createRange(document);
  const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
  const lines: DOMRect[] = [];

  while (walker.nextNode()) {
    range.selectNodeContents(walker.currentNode);

    lines.push(
      ...[...range.getClientRects()].filter(
        ({ height, width }) => height > 0 && width > 0
      )
    );

    if (lines.length > MAX_LINES) {
      return null;
    }
  }

  return lines;
};

const asideHalo = (
  host: Element,
  hostStyle: CSSStyleDeclaration,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number]
): Fill[] => {
  const halo = haloOf(host, style, pseudo);

  if (halo === null) {
    return [];
  }

  const size = sizeOfPseudo(style);
  const room = roomBeside(host, hostStyle, style, pseudo);
  const capsIn = (casts: readonly Drop[]): number[] =>
    roomCaps(casts, size, room, halo.pose);
  const known = size.every(Number.isFinite);
  const lines = lazy(() => linesIn(host));
  const clear =
    known &&
    halo.pulses.every(({ frames }) =>
      frames.every(
        (frame) => frame !== null && capsIn(frame).every((cap) => cap === 0)
      )
    );

  return [
    {
      ...unplaced(pseudo === "::after", zOf(style.zIndex), style),
      faint: 1,
      flows: flowsUnder(host, hostStyle, style, pseudo),
      pulse: (text, own) =>
        own && clear
          ? []
          : haloSheets(
              halo,
              (own ? lines() : null)?.filter((line) => meets(line, text)) ?? [
                text,
              ],
              own && known ? capsIn : null
            ),
      rect: boundsOf([...halo.places, ...haloBounds(halo)]),
      sticks: false,
    },
  ];
};

const pulseOf = (
  host: Element,
  style: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number]
): Halo | null => {
  const halo =
    style.animationName === "none" ? null : haloOf(host, style, pseudo);

  return halo?.moving === true ? halo : null;
};

const recolors = ({ backdropFilter }: CSSStyleDeclaration): boolean =>
  !(onlyBlurs(backdropFilter) || inertFilter(backdropFilter));

const DRAWN_CONTENT =
  /(?:^|[\s,])(?:url|image|image-set|-webkit-image-set|cross-fade|element|(?:repeating-)?(?:linear|radial|conic)-gradient)\(/u;

const drawsContent = ({ content }: CSSStyleDeclaration): boolean =>
  DRAWN_CONTENT.test(content.split(" / ")[0]?.replace(QUOTED, "") ?? "");

const arriving = (style: CSSStyleDeclaration): boolean =>
  drawsContent(style) &&
  (style.width === "0px" || style.height === "0px") &&
  awaitsPicture(style.content);

const IN_LINE: ReadonlySet<string> = new Set([
  "block",
  "inline",
  "inline-block",
]);

const WRAPS = /^(?:normal|pre-line|pre-wrap|break-spaces)$/u;

const SHIFT_SHARE = 0.25;

const spillsPicture = (style: CSSStyleDeclaration): boolean => {
  const [width, height] = drawsContent(style)
    ? (sizeOf(style.content.split(" / ")[0] ?? "") ?? [0, 0])
    : [0, 0];

  return width > px(style.width) + 1 || height > px(style.height) + 1;
};

const HOLDS_LINES = /^(?:block|flow-root|inline-block|list-item|table-cell)$/u;

type Pseudo = (typeof PSEUDOS)[number];

type Leeway = { bottom: number; left: number; right: number; top: number };

const STEADY = /^(?:none|rotate\([^()]*\))$/u;

const TURN_SLIP = 0.01;

const turnsInPlace = (style: CSSStyleDeclaration): boolean => {
  const [width, height] = sizeOfPseudo(style);
  const [x = Number.NaN, y = Number.NaN] = style.transformOrigin
    .split(" ")
    .map(leadingNumber);
  const shift = shiftOf(style.transform);

  if (shift === null) {
    return false;
  }

  const [a, b, c, d, e, f] = shift;

  return (
    style.translate === "none" &&
    style.scale === "none" &&
    [
      x - width / 2,
      y - height / 2,
      a - d,
      b + c,
      e,
      f,
      Math.hypot(a, b) - 1,
    ].every((slip) => Math.abs(slip) <= TURN_SLIP)
  );
};

const sweepOf = (style: CSSStyleDeclaration): Leeway | null => {
  if (!turnsInPlace(style)) {
    return null;
  }

  const [width, height] = sizeOfPseudo(style);
  const across = (Math.hypot(width, height) - width) / 2;
  const down = (Math.hypot(width, height) - height) / 2;

  return { bottom: down, left: -across, right: across, top: -down };
};

const shiftRoom = (
  host: Element,
  style: CSSStyleDeclaration,
  pseudo: Pseudo
): Leeway | null => {
  if (style.display === "inline") {
    return { bottom: 0, left: 0, right: 0, top: 0 };
  }

  if (!staysPainted(host, pseudo, style)) {
    return motionsOf(host, style, pseudo, false)
      .flat()
      .every((keys) =>
        Object.entries(keys).every(
          ([name, value]) =>
            IN_PLACE.test(name) ||
            name === "rotate" ||
            (name === "transform" && STEADY.test(String(value)))
        )
      )
      ? sweepOf(style)
      : null;
  }

  const shift = placedShift(style);

  if (shift === null) {
    return null;
  }

  const [width, height] = sizeOfPseudo(style);

  const { bottom, left, right, top } = moved(
    new DOMRect(0, 0, width, height),
    shift,
    style.transformOrigin
  );

  return { bottom: bottom - height, left, right: right - width, top };
};

const strayOf = (
  host: Element,
  style: CSSStyleDeclaration,
  pseudo: Pseudo
): Leeway | null => {
  const x = nudge(style.left, style.right);
  const y = nudge(style.top, style.bottom);
  const room = shiftRoom(host, style, pseudo);

  if (x === null || y === null || room === null) {
    return null;
  }

  const [byX, byY] = style.position === "relative" ? [x, y] : [0, 0];

  return {
    bottom: byY + room.bottom,
    left: byX + room.left,
    right: byX + room.right,
    top: byY + room.top,
  };
};

const wordsAfter = (style: CSSStyleDeclaration, pseudo: Pseudo): boolean =>
  style.float === "none" ? pseudo === "::before" : style.float === "left";

const staysAcross = (
  { left, right }: Leeway,
  style: CSSStyleDeclaration,
  { after, open, slack }: { after: boolean; open: boolean; slack: number }
): boolean => {
  const before = px(style.marginLeft);
  const behind = px(style.marginRight);

  return after
    ? right <= slack + behind &&
        (open || (before >= 0 && left >= -slack - before))
    : left >= -slack - before &&
        (open || (behind >= 0 && right <= slack + behind));
};

const DESCENT_SHARE = 0.3;

const headroom = (
  host: Element,
  box: CSSStyleDeclaration,
  style: CSSStyleDeclaration
): number => {
  if (
    style.float !== "none" ||
    style.verticalAlign !== "baseline" ||
    host.parentElement === null
  ) {
    return 0;
  }

  const [, height] = sizeOf(style.content.split(" / ")[0] ?? "") ?? [0, 0];
  const line = Math.min(
    px(box.lineHeight),
    px(getComputedStyle(host.parentElement).lineHeight)
  );

  return height > 0 && line > 0
    ? line -
        px(box.fontSize) * DESCENT_SHARE -
        Math.max(height, px(style.height) || 0)
    : 0;
};

const leavesRoom = (
  host: Element,
  box: CSSStyleDeclaration,
  style: CSSStyleDeclaration
): boolean => {
  const range = host.ownerDocument.createRange();

  range.selectNodeContents(host);

  const outer = host.getBoundingClientRect();
  const wide =
    sizeOfPseudo(style)[0] + px(style.marginLeft) + px(style.marginRight);
  const left = outer.left + px(box.borderLeftWidth) + px(box.paddingLeft);
  const right = outer.right - px(box.borderRightWidth) - px(box.paddingRight);

  return [...range.getClientRects()].every((line) =>
    style.float === "left"
      ? line.left >= left + wide - SLACK
      : line.right <= right - wide + SLACK
  );
};

const raisedClear = (
  host: Element,
  box: CSSStyleDeclaration,
  style: CSSStyleDeclaration,
  pseudo: Pseudo
): boolean =>
  (style.float === "left" || style.float === "right") &&
  pseudo === "::before" &&
  HOLDS_LINES.test(box.display) &&
  unzoomed(host) &&
  leavesRoom(host, box, style);

const staysBeside = (
  host: Element,
  box: CSSStyleDeclaration,
  style: CSSStyleDeclaration,
  { drawn, pseudo }: { drawn: boolean; pseudo: Pseudo }
): boolean => {
  const slack = drawn ? px(box.fontSize) * SHIFT_SHARE : 0;
  const stray = strayOf(host, style, pseudo);
  const above = px(style.marginTop);
  const below = px(style.marginBottom);

  return (
    stray !== null &&
    below >= 0 &&
    (above >= 0
      ? stray.top >=
        -Math.max(slack, drawn ? headroom(host, box, style) : 0) - above
      : raisedClear(host, box, style, pseudo)) &&
    stray.bottom <= slack + below &&
    staysAcross(stray, style, {
      after: wordsAfter(style, pseudo),
      open: style.float !== "none" || HOLDS_LINES.test(box.display),
      slack,
    })
  );
};

const seatsApart = (
  box: CSSStyleDeclaration,
  style: CSSStyleDeclaration
): boolean =>
  GRID.test(box.display)
    ? drawsContent(style) &&
      style.gridRowStart === "auto" &&
      style.gridColumnStart === "auto"
    : box.display === "inline" || HOLDS_LINES.test(box.display);

const paintedBeside = (
  host: Element,
  box: CSSStyleDeclaration,
  style: CSSStyleDeclaration,
  pseudo: Pseudo
): boolean =>
  pseudo === "::before" &&
  (style.float === "left" ||
    (style.float === "right" && leavesRoom(host, box, style)));

const flowsBeside = (
  host: Element,
  box: CSSStyleDeclaration,
  style: CSSStyleDeclaration,
  pseudo: Pseudo
): boolean => {
  const drawn = drawsContent(style) && !paintsBox(style);

  return (
    (drawn || paintedBeside(host, box, style, pseudo)) &&
    ANCHORED.has(style.position) &&
    (style.offsetPath ?? "none") === "none" &&
    (style.shapeOutside ?? "none") === "none" &&
    (style.float === "none"
      ? IN_LINE.has(style.display)
      : leadingNumber(box.textIndent) >= 0) &&
    (style.float !== "right" || WRAPS.test(box.whiteSpace)) &&
    seatsApart(box, style) &&
    !REORDERED.has(host.localName) &&
    box.writingMode === "horizontal-tb" &&
    box.direction === "ltr" &&
    !spillsPicture(style) &&
    staysBeside(host, box, style, { drawn, pseudo })
  );
};

const pullsBack = (
  { display, textIndent }: CSSStyleDeclaration,
  host: CSSStyleDeclaration
): boolean =>
  leadingNumber(textIndent) < 0 &&
  display !== "inline" &&
  display !== "contents" &&
  (hasPrefix(display, "inline") || textIndent !== host.textIndent);

const boxFills = (
  host: Element,
  style: CSSStyleDeclaration,
  base: Fill,
  {
    by,
    pulse,
    rect,
    shift,
  }: { by: Scale; pulse: Halo | null; rect: DOMRect; shift: Shift }
): Fill[] => {
  const mode = modeOf(style);
  const clips = clipRects(style.clipPath, rect);
  const { masked, plain } = looksOf(
    style,
    rect,
    shift,
    mode !== null && clips !== null
  );
  const sticks = style.position === "sticky";
  const pinned = sticks || pinnedAt(host, style, rect);
  const mark = plain ? null : markIn(style, shift, rect);
  const curves = curvesOf(style, rect, shift);
  const bands = strips(style, rect, by);
  const patches = patchesFor(
    style,
    rect,
    !frameFills(style) && (plain || mark !== null || masked)
  );

  const fills = cut(
    cut(
      [
        ...[
          ...patches,
          ...(recolors(style) ? [{ color: null, rect }] : []),
          ...bands.map((band) => ({ color: null, rect: band })),
        ].map((patch): Patch => ({ ...patch, curve: curves.fill })),
        ...(curves.rim !== null && bands.length > 0
          ? [{ color: null, curve: curves.rim, rect }]
          : []),
        ...castPatches(style, rect, curves, { plain, pulse }),
      ],
      (plain || masked) && style.clipPath !== "none" ? clips : null
    ),
    tilesOf(style, rect, shift)
  ).map((patch): Fill => ({
    ...base,
    color: patch.color,
    curve: patch.curve ?? null,
    mark,
    masked,
    mode: mode ?? "normal",
    pinned,
    rect: patch.rect,
    shade: patch.shade ?? null,
    sticks,
    style: plain || masked ? style : null,
  }));

  return pulse === null
    ? fills
    : [...fills, ...pulsing({ ...base, pinned, sticks }, pulse, rect)];
};

const rests = (host: Element, pseudo: (typeof PSEUDOS)[number]): boolean =>
  !moves(motionsOf(host, getComputedStyle(host, pseudo), pseudo, false), [
    ...MOVED,
    "opacity",
  ]);

const ridesClear = (
  host: Element,
  pseudo: (typeof PSEUDOS)[number],
  style: CSSStyleDeclaration,
  shift: Shift
): Fill["clears"] => {
  if (
    style.position !== "absolute" ||
    style.filter !== "none" ||
    visibleShadow(style.boxShadow) ||
    outlines(style) ||
    holderOf(host, "absolute") !== host ||
    !upright(host) ||
    !rests(host, pseudo)
  ) {
    return null;
  }

  const rect = moved(
    pseudoBox(boxOfBlock(host, "absolute"), style),
    shift,
    style.transformOrigin
  );

  return (text) => !meets(rect, text);
};

const fillsOf = (
  host: Element,
  hostStyle: CSSStyleDeclaration,
  pseudo: (typeof PSEUDOS)[number]
): Fill[] | "aside" => {
  const style = getComputedStyle(host, pseudo);

  if (!generated(style) || leavesHost(host, style, pseudo)) {
    return [];
  }

  const pulse = pulseOf(host, style, pseudo);

  if (
    pulse === null &&
    (!(paintsBox(style) || (drawsContent(style) && !arriving(style))) ||
      collapsed(style) ||
      dormant(host, style, pseudo))
  ) {
    return [];
  }

  if (
    staysAside(host, hostStyle, style, pseudo) ||
    (drawsContent(style) && flowsBeside(host, hostStyle, style, pseudo))
  ) {
    return "aside";
  }

  const base = unplaced(pseudo === "::after", zOf(style.zIndex), style);
  const shift = placedShift(style);
  const rect = shift === null ? null : placeOf(host, style, shift, pseudo);

  if (shift === null || rect === null) {
    return [
      {
        ...base,
        clears:
          seatClears(host, pseudo, style) ??
          (shift === null ? null : ridesClear(host, pseudo, style, shift)),
      },
    ];
  }

  const by = pseudoScale(host, style);

  return scaledPaint(style, rect, by)
    ? [{ ...base, clears: clearerOf(host, style) }]
    : boxFills(host, style, base, { by, pulse, rect, shift });
};

const tilesOf = (
  style: CSSStyleDeclaration,
  rect: DOMRect,
  shift: Shift
): DOMRect[] | null => {
  const [x, y] = cornerInset(style, rect.width, rect.height);

  return plainEffects(style) || stretched(shift) || x > 0 || y > 0
    ? null
    : maskBounds(style, rect);
};

const MARK_URL = /^url\("[^"]+"\)$/u;

const markOf = (style: CSSStyleDeclaration, shift: Shift): string | null => {
  const layers = argsOfList(style.maskImage);
  const [layer] = layers;

  return layers.length === 1 &&
    layer !== undefined &&
    MARK_URL.test(layer.trim()) &&
    style.filter === "none" &&
    style.clipPath === "none" &&
    shift.slice(0, 4).every((value, index) => value === IDENTITY[index]) &&
    style.maskSize.trim() === "100% 100%" &&
    ["0% 0%", "0px 0px"].includes(style.maskPosition.trim()) &&
    ["match-source", "alpha"].includes(style.maskMode.trim()) &&
    [style.maskOrigin, style.maskClip].every(
      (box) => box === undefined || box === "" || box === "border-box"
    )
    ? layer.trim()
    : null;
};

const patchesFor = (
  style: CSSStyleDeclaration,
  rect: DOMRect,
  known: boolean
): Patch[] =>
  known && (plainEffects(style) || style.backgroundImage === "none")
    ? patchesOf(style, rect)
    : [{ color: null, rect }];

const markIn = (
  style: CSSStyleDeclaration,
  shift: Shift,
  box: DOMRect
): Mark | null => {
  const layer = style.mixBlendMode === "normal" ? markOf(style, shift) : null;

  return layer === null ? null : { box, layer };
};

const pseudoLook = (host: Element, style: CSSStyleDeclaration): Look => {
  const fills: Fill[] = [];
  let aside = false;

  for (const pseudo of PSEUDOS) {
    const found = fillsOf(host, style, pseudo);

    if (found === "aside") {
      aside = true;

      fills.push(
        ...asideHalo(host, style, getComputedStyle(host, pseudo), pseudo)
      );
    } else {
      fills.push(...found);
    }
  }

  return { aside, context: fills.length > 0 && isolates(host), fills };
};

const covers = (outer: DOMRect, inner: DOMRect): boolean =>
  outer.left <= inner.left + SLACK &&
  outer.right >= inner.right - SLACK &&
  outer.top <= inner.top + SLACK &&
  outer.bottom >= inner.bottom - SLACK;

type Step = {
  node: Element;
  style: CSSStyleDeclaration;
  look: Look | null;
  scroller: { rect: DOMRect; x: boolean; y: boolean } | null;
};

const EDGE = 2;

const BAND_SHARE = 1 / 3;

const atEdge = (fill: DOMRect, box: DOMRect, along: "x" | "y"): boolean => {
  const [start, end, size, low, high, length] =
    along === "x"
      ? [fill.left, fill.right, fill.width, box.left, box.right, box.width]
      : [fill.top, fill.bottom, fill.height, box.top, box.bottom, box.height];

  return (
    size <= length * BAND_SHARE && (start <= low + EDGE || end >= high - EDGE)
  );
};

const scrollsAway = (fill: Fill, steps: readonly Step[], at: number): boolean =>
  steps
    .slice(0, at + 1)
    .some(({ scroller }) =>
      scroller === null
        ? false
        : (scroller.x && atEdge(fill.rect, scroller.rect, "x")) ||
          (scroller.y && atEdge(fill.rect, scroller.rect, "y"))
    );

const raisedAbove = (
  fill: Fill,
  steps: readonly Step[],
  at: number
): number | null => {
  const level = fill.z ?? 0;

  for (let index = at - 1; index >= 0; index -= 1) {
    const step = steps[index];

    if (!step) {
      return null;
    }

    const { node, style } = step;
    const context = isolates(node);

    if (style.position !== "static" || context) {
      const z = levelOf(node);

      if (z > level || (z === level && !fill.after)) {
        return steps
          .slice(index + 1, at)
          .some((between) => paintsBox(between.style))
          ? index + 1
          : at;
      }

      if (context) {
        return null;
      }
    }
  }

  return null;
};

const sunk = (fill: Fill): boolean => fill.z !== null && fill.z < 0;

const contextAbove = (steps: readonly Step[], at: number): number => {
  for (let index = at + 1; index < steps.length; index += 1) {
    const step = steps[index];

    if (step && isolates(step.node)) {
      return index;
    }
  }

  return steps.length - 1;
};

const paintsPast = (
  fill: Fill,
  steps: readonly Step[],
  at: number
): boolean => {
  const level = fill.z ?? 0;

  for (const { node, style } of steps.slice(0, at).toReversed()) {
    const context = isolates(node);

    if (style.position !== "static" || context) {
      const z = levelOf(node);

      if (z < level || (z === level && fill.after)) {
        return true;
      }

      if (context) {
        return false;
      }
    }
  }

  return false;
};

const slotOf = (
  fill: Fill,
  steps: readonly Step[],
  { at, context }: { at: number; context: boolean }
): number | null => {
  if (fill.flows) {
    return at;
  }

  if (!sunk(fill)) {
    return raisedAbove(fill, steps, at);
  }

  if (paintsPast(fill, steps, at)) {
    return null;
  }

  if (!context) {
    return contextAbove(steps, at);
  }

  const host = steps[at];

  return host === undefined || holdsSunk(host.node)
    ? at
    : Math.min(at + 1, steps.length - 1);
};

type Maybe = {
  slot: number;
  color: Rgba;
  above: boolean;
  front?: Rgba | null;
  grain?: true;
  inset?: true;
  only?: object;
  part?: true;
  top?: string;
};

type Tint = { color: Rgba; mode: Mode; slot: number | null };

type Veil = { color: Rgba; slot: number };

type Painted = {
  under: Rgba[][];
  over: Veil[];
  maybe: Maybe[];
  tints: Tint[];
};

const MAX_MAYBE = 8;

const MAX_SOLE = 48;

const KEY_SCALE = 10_000;

const alphaEnds = (colors: readonly Rgba[]): Rgba[] => {
  const ends = new Map<string, { low: Rgba; high: Rgba }>();

  for (const color of colors) {
    const key = [color.r, color.g, color.b]
      .map((channel) => Math.round(channel * KEY_SCALE))
      .join(",");
    const known = ends.get(key);

    if (color.a > 0) {
      ends.set(key, {
        high: known && known.high.a > color.a ? known.high : color,
        low: known && known.low.a < color.a ? known.low : color,
      });
    }
  }

  return [...ends.values()].flatMap(({ high, low }) =>
    low === high ? [low] : [low, { ...high, a: (low.a + high.a) / 2 }, high]
  );
};

const frontOf = (
  painted: Painted,
  { above, slot }: { above: boolean; slot: number }
): Rgba | null =>
  (above ? painted.over.at(-1)?.color : painted.under[slot]?.at(-1)) ?? null;

const guess = (painted: Painted, item: Maybe): void => {
  painted.maybe.push({ ...item, front: frontOf(painted, item) });
};

const SHUT = 0.98;

const shuts = (hull: readonly Rgba[]): boolean =>
  hull.length > 0 && hull.every((color) => color.a >= SHUT);

const hullPlaced = (
  painted: Painted,
  fill: Fill,
  {
    above,
    only,
    rides,
    slot,
  }: { above: boolean; only: boolean; rides: boolean; slot: number },
  text: DOMRect
): boolean => {
  const hull =
    fill.mode === "normal" &&
    fill.style !== null &&
    fill.style.backgroundImage !== "none"
      ? gradientSamples(
          fill.style,
          fill.rect.width < FAR ? fill.rect : null,
          text
        )
      : null;

  if (hull === null || (above && rides && !fill.masked && shuts(hull))) {
    return false;
  }

  const front = frontOf(painted, { above, slot });
  const part = hull.some((color) => color.a === 0);
  const sole =
    only &&
    front === null &&
    !fill.masked &&
    hull.every((color) => color.a > 0);

  for (const color of alphaEnds(
    fill.masked
      ? [...hull, ...hull.map((item) => ({ ...item, a: item.a / 2 }))]
      : hull
  )) {
    if (
      !painted.maybe.some(
        (item) =>
          item.slot === slot &&
          item.above === above &&
          item.front === front &&
          same(item.color, color)
      )
    ) {
      guess(painted, {
        above,
        color,
        slot,
        ...(part && { part }),
        ...(sole && { only: fill }),
      });
    }
  }

  return (
    painted.maybe.length <=
    (painted.maybe.every((item) => item.only === fill) ? MAX_SOLE : MAX_MAYBE)
  );
};

const softPlaced = (
  painted: Painted,
  fill: Fill,
  color: Rgba,
  { above, slot }: { above: boolean; slot: number }
): boolean => {
  const top = `${fill.after ? "after" : "before"}:${fill.shade}`;

  if (
    !painted.maybe.some(
      (item) => item.slot === slot && item.above === above && item.top === top
    )
  ) {
    painted.maybe.push({ above, color, slot, top });
  }

  return painted.maybe.length <= MAX_MAYBE;
};

const MARK_SHARE = 0.1;

const MARK_INK = 0;

const markShare = (mark: Mark, text: DOMRect): number | null => {
  const width = Math.round(mark.box.width);
  const height = Math.round(mark.box.height);
  const alphas = markAlpha(mark.layer, width, height);

  if (alphas === null || alphas === undefined) {
    return null;
  }

  const x0 = Math.floor(text.left - mark.box.left);
  const x1 = Math.ceil(text.right - mark.box.left);
  const y0 = Math.floor(text.top - mark.box.top);
  const y1 = Math.ceil(text.bottom - mark.box.top);
  const total = Math.max(0, x1 - x0) * Math.max(0, y1 - y0);
  let covered = 0;

  for (let y = Math.max(y0, 0); y < Math.min(y1, height); y += 1) {
    for (let x = Math.max(x0, 0); x < Math.min(x1, width); x += 1) {
      if ((alphas[y * width + x] ?? 0) > MARK_INK) {
        covered += 1;
      }
    }
  }

  return total === 0 ? null : covered / total;
};

const glimmers = (fill: Fill): boolean => fill.color === null && fill.faint < 1;

const EXTREMES: readonly Rgba[] = [
  { a: 1, b: 0, g: 0, r: 0 },
  { a: 1, b: 1, g: 1, r: 1 },
];

const pulsePlaced = (
  painted: Painted,
  sheets: readonly (readonly Rgba[])[] | null,
  spot: { above: boolean; slot: number }
): boolean => {
  if (sheets === null) {
    return false;
  }

  for (const color of sheets.flat()) {
    if (color.a > 0) {
      guess(painted, { ...spot, color });
    }
  }

  return painted.maybe.length <= MAX_MAYBE;
};

const plainPlaced = (
  painted: Painted,
  color: Rgba,
  slot: number | null,
  { at, whole }: { at: number; whole: boolean }
): boolean => {
  if (slot !== null && whole) {
    painted.under[slot]?.push(color);

    return true;
  }

  if (slot === null && color.a >= 1) {
    return false;
  }

  if (slot === null && whole) {
    painted.over.push({ color, slot: at });

    return true;
  }

  guess(painted, { above: slot === null, color, slot: slot ?? at });

  return painted.maybe.length <= MAX_MAYBE;
};

const place = (
  painted: Painted,
  fill: Fill,
  slot: number | null,
  {
    at,
    rides,
    text,
    whole,
  }: { at: number; rides: boolean; text: DOMRect; whole: boolean }
): boolean => {
  const { color, mark } = fill;

  if (fill.pulse !== null) {
    return pulsePlaced(painted, fill.pulse(text, true), {
      above: slot === null,
      slot: slot ?? at,
    });
  }

  if (mark !== null) {
    const share = slot === null ? markShare(mark, text) : null;

    return share !== null && share <= MARK_SHARE;
  }

  if (glimmers(fill)) {
    for (const tone of EXTREMES) {
      guess(painted, {
        above: slot === null,
        color: { ...tone, a: fill.faint },
        grain: true,
        slot: slot ?? at,
      });
    }

    return painted.maybe.length <= MAX_MAYBE;
  }

  if (color === null) {
    return hullPlaced(
      painted,
      fill,
      {
        above: slot === null,
        only: whole && slot !== null,
        rides,
        slot: slot ?? at,
      },
      text
    );
  }

  if (fill.mode !== "normal") {
    painted.tints.push({ color, mode: fill.mode, slot });

    return whole;
  }

  if (fill.shade !== null) {
    return softPlaced(painted, fill, color, {
      above: slot === null,
      slot: slot ?? at,
    });
  }

  return plainPlaced(painted, color, slot, { at, whole });
};

type Placed = {
  fill: Fill;
  at: number;
  seen?: DOMRect | undefined;
  slot: number | null;
};

const sweptOf = (text: DOMRect): DOMRect => {
  const root = DOC.page(document);
  const x = Math.max(0, root.scrollWidth - WIN.innerWidth);
  const y = Math.max(0, root.scrollHeight - WIN.innerHeight);

  return new DOMRect(
    text.left + WIN.scrollX - x,
    text.top + WIN.scrollY - y,
    text.width + x,
    text.height + y
  );
};

const stuck = (style: CSSStyleDeclaration): boolean =>
  hasSuffix(style.top, "px") &&
  style.bottom === "auto" &&
  style.left === "auto" &&
  style.right === "auto";

const outerOf = (steps: readonly Step[]): number => {
  let outer = -1;

  for (const [at, { scroller }] of indexed(steps)) {
    outer = scroller === null ? outer : at;
  }

  return outer;
};

const restOf = (
  steps: readonly Step[],
  box: DOMRect,
  from: number
): DOMRect | null => {
  for (const { node, style } of steps.slice(from)) {
    if (style.position === "fixed") {
      return holderOf(node, "fixed") === null ? box : null;
    }

    if (style.position === "sticky") {
      return stuck(style)
        ? new DOMRect(
            box.left,
            box.top - node.getBoundingClientRect().top + px(style.top),
            box.width,
            FAR
          )
        : null;
    }
  }

  return new DOMRect(
    box.left + WIN.scrollX,
    box.top + WIN.scrollY,
    box.width,
    box.height
  );
};

const clipsFlow = (node: Element, style: CSSStyleDeclaration): boolean =>
  canClip(node, style) &&
  (style.overflowX !== "visible" || style.overflowY !== "visible");

const clipBoxOf = (node: Element, style: CSSStyleDeclaration): DOMRect => {
  const box = node.getBoundingClientRect();
  const x = style.overflowX === "visible";
  const y = style.overflowY === "visible";

  return new DOMRect(
    x ? -FAR : box.left,
    y ? -FAR : box.top,
    x ? FAR * 2 : box.width,
    y ? FAR * 2 : box.height
  );
};

type Ridden = { at: number; rect: DOMRect };

type Spot = {
  text: DOMRect;
  raw: DOMRect | null;
  stops: readonly Ridden[];
};

const seenFrom = (
  stops: readonly Ridden[],
  holder: number
): DOMRect | undefined => stops.find((stop) => stop.at >= holder)?.rect;

type Rest = DOMRect | false | null;

const unscrolled = (
  steps: readonly Step[],
  { raw, text }: Spot,
  outer: number
): Rest => {
  if (outer === -1) {
    return text;
  }

  if (raw === null) {
    return null;
  }

  const shifts: { box: DOMRect; x: number; y: number }[] = [];
  let x = 0;
  let y = 0;
  let free: Free = "";

  for (const [at, { node, scroller, style }] of indexed(
    steps.slice(0, outer + 1)
  )) {
    if (free === "" || holds(free, style)) {
      if (
        at < outer &&
        (style.position === "fixed" || style.position === "sticky")
      ) {
        return null;
      }

      if (scroller !== null) {
        x += node.scrollLeft;
        y += node.scrollTop;
      }

      if (scroller !== null || clipsFlow(node, style)) {
        shifts.push({ box: clipBoxOf(node, style), x, y });
      }

      free = style.position === "absolute" ? "absolute" : "";
    }
  }

  let rest: DOMRect | null = new DOMRect(
    raw.left + x,
    raw.top + y,
    raw.width,
    raw.height
  );

  for (const { box, x: left, y: top } of shifts) {
    rest &&= partOf(
      new DOMRect(
        box.left + x - left,
        box.top + y - top,
        box.width,
        box.height
      ),
      rest
    );
  }

  return rest ?? false;
};

const restBox = (steps: readonly Step[], text: Spot): Rest => {
  const outer = outerOf(steps);
  const still = unscrolled(steps, text, outer);

  return still === null || still === false
    ? still
    : restOf(steps, still, Math.max(outer, 0));
};

const pinnedMeets = (
  fill: Fill,
  slot: number | null,
  steps: readonly Step[],
  { rest, text }: { rest: Rest; text: DOMRect }
): boolean => {
  const outer = outerOf(steps);
  const box = steps[outer]?.scroller?.rect ?? text;

  if (slot !== null) {
    return fill.sticks || meets(fill.rect, sweptOf(box));
  }

  if (rest === false) {
    return false;
  }

  return meets(
    fill.rect,
    rest ?? restOf(steps, box, Math.max(outer, 0)) ?? sweptOf(box)
  );
};

const restingAt = (
  fill: Fill,
  slot: number | null,
  rest: Rest
): DOMRect | null => {
  if (
    slot !== null ||
    fill.mark !== null ||
    rest === null ||
    rest === false ||
    rest.height >= FAR ||
    !meets(fill.rect, rest)
  ) {
    return null;
  }

  return covers(fill.rect, rest) ? rest : partOf(fill.rect, rest);
};

const partOf = (outer: DOMRect, inner: DOMRect): DOMRect | null => {
  const left = Math.max(outer.left, inner.left);
  const top = Math.max(outer.top, inner.top);
  const right = Math.min(outer.right, inner.right);
  const bottom = Math.min(outer.bottom, inner.bottom);

  return right > left && bottom > top
    ? new DOMRect(left, top, right - left, bottom - top)
    : null;
};

const MOVED: ReadonlySet<string> = new Set([
  "bottom",
  "left",
  "right",
  "rotate",
  "scale",
  "top",
  "transform",
  "translate",
]);

const ridesHost = (steps: readonly Step[], at: number): boolean =>
  steps
    .slice(0, at)
    .every(
      ({ node, scroller, style }) =>
        scroller === null && !pinsAt(style) && !animates(node, MOVED)
    );

const cleared = (
  fill: Fill,
  steps: readonly Step[],
  at: number,
  text: DOMRect
): boolean =>
  (fill.clears?.(text) === true && ridesHost(steps, at)) ||
  (fill.masked &&
    fill.style !== null &&
    maskClears(fill.style, fill.rect, text));

const reaches = (
  fill: Fill,
  steps: readonly Step[],
  at: number,
  text: DOMRect
): boolean =>
  meets(fill.rect, text) &&
  fill.curve?.(text) !== "out" &&
  !scrollsAway(fill, steps, at) &&
  !cleared(fill, steps, at, text);

const topFirst = (fills: readonly Fill[]): Fill[] =>
  fills.toSorted((a, b) => (a.z ?? 0) - (b.z ?? 0)).toReversed();

const keptAt = (fill: Fill, steps: readonly Step[], at: number): number => {
  if (fill.style !== null && fill.style.position !== "absolute") {
    return at;
  }

  const holder = steps.findIndex(
    ({ style }, index) => index >= at && holds("absolute", style)
  );

  return holder === -1 ? steps.length : holder;
};

const placedOf = (
  steps: readonly Step[],
  seen: Spot,
  solid: number
): Placed[] | null => {
  const out: Placed[] = [];
  const { text } = seen;
  let rest: Rest | undefined;

  for (const [at, step] of indexed(steps)) {
    const { look } = step;

    for (const fill of topFirst(look?.fills ?? [])) {
      const slot = slotOf(fill, steps, {
        at,
        context: look?.context ?? false,
      });
      const near = seenFrom(seen.stops, keptAt(fill, steps, at));

      if (fill.pinned && slot !== null && solid !== -1 && slot > solid) {
        continue;
      }

      if (fill.pinned && !glimmers(fill)) {
        if (rest === undefined) {
          rest = restBox(steps, seen);
        }

        const part = restingAt(fill, slot, rest);

        if (part !== null) {
          out.push({ at, fill, seen: part, slot });
        } else if (pinnedMeets(fill, slot, steps, { rest, text })) {
          return null;
        }
      } else if (fill.pinned) {
        out.push({ at, fill, slot });
      } else if (reaches(fill, steps, at, near ?? text)) {
        out.push({ at, fill, seen: near, slot });
      }
    }
  }

  return out;
};

const groupOf = (
  fill: Fill,
  steps: readonly Pick<Step, "look" | "node" | "style">[],
  at: number
): number => {
  if (fill.mode === "normal") {
    return -1;
  }

  const root = DOC.documentElement(document);

  for (let index = 0; index < steps.length; index += 1) {
    const step = steps[index];

    if (
      step === undefined ||
      paintsBox(step.style) ||
      (step.look?.fills ?? []).some((other) => other !== fill)
    ) {
      return -1;
    }

    if (step.node === root || (index >= at && isolates(step.node))) {
      return index;
    }
  }

  return -1;
};

const blendsAlone = (
  fill: Fill,
  steps: readonly Pick<Step, "look" | "node" | "style">[],
  at: number
): number =>
  fill.color === null || fill.color.a < 1 ? -1 : groupOf(fill, steps, at);

const isolated = (placed: Placed, steps: readonly Step[]): Placed =>
  placed.slot === placed.at && groupOf(placed.fill, steps, placed.at) !== -1
    ? { ...placed, fill: { ...placed.fill, mode: "normal" } }
    : placed;

const fillsWhole = ({ curve, rect }: Fill, text: DOMRect): boolean =>
  covers(rect, text) && (curve === null || curve(text) === "in");

const isFloor = ({ fill, slot }: Placed, text: DOMRect): boolean =>
  slot !== null &&
  fill.mode === "normal" &&
  fill.color !== null &&
  fill.color.a >= 1 &&
  fillsWhole(fill, text);

const underTwin = (
  { at, fill, slot }: Placed,
  host: Element | undefined,
  { before, text }: { before: readonly Placed[]; text: DOMRect }
): boolean =>
  host !== undefined &&
  before.some(
    (item) =>
      item.at === at &&
      item.slot === slot &&
      item.fill.after !== fill.after &&
      item.fill.pulse === null &&
      item.fill.shade === null &&
      item.fill.mark === null &&
      isFloor(item, item.seen ?? text) &&
      rests(host, item.fill.after ? "::after" : "::before")
  );

const opaqueFloor = (placed: readonly Placed[], text: DOMRect): number => {
  let floor = Number.POSITIVE_INFINITY;

  for (const item of placed) {
    const { slot } = item;

    if (slot !== null && isFloor(item, item.seen ?? text)) {
      floor = Math.min(floor, slot);
    }
  }

  return floor;
};

const tintsHold = (
  painted: Painted,
  steps: readonly Step[],
  floor: number
): boolean => {
  const slot = painted.tints[0]?.slot ?? null;
  const from = slot ?? 0;

  return (
    painted.maybe.length === 0 &&
    painted.tints.every((tint) => tint.slot === slot) &&
    (slot === null
      ? painted.over.length === 0
      : (painted.under[slot]?.length ?? 0) === 0) &&
    steps.every(
      ({ node, style }, index) =>
        index < from ||
        (style.opacity === "1" && (index >= floor || !isolates(node)))
    )
  );
};

const fillsUnder = (
  steps: readonly Step[],
  spot: Spot,
  solid: number
): Painted | null => {
  const { text } = spot;
  const found = placedOf(steps, spot, solid);

  if (found === null) {
    return null;
  }

  const placed = found.map((item) => isolated(item, steps));

  const floor = Math.min(
    opaqueFloor(placed, text),
    solid === -1 ? Number.POSITIVE_INFINITY : solid
  );
  const painted: Painted = {
    maybe: [],
    over: [],
    tints: [],
    under: steps.map(() => []),
  };

  for (const [index, item] of indexed(placed)) {
    const { at, fill, seen = text, slot } = item;

    if (
      !(slot !== null && slot > floor) &&
      !underTwin(item, steps[at]?.node, {
        before: placed.slice(0, index),
        text,
      }) &&
      !place(painted, fill, slot, {
        at,
        rides: !fill.pinned && ridesHost(steps, keptAt(fill, steps, at)),
        text: seen,
        whole: fillsWhole(fill, seen),
      })
    ) {
      return null;
    }
  }

  return painted.tints.length === 0 || tintsHold(painted, steps, floor)
    ? painted
    : null;
};

export type {
  Ridden,
  Halo,
  Fill,
  Free,
  Look,
  Maybe,
  Painted,
  Tint,
  Tones,
  Torn,
  Veil,
  View,
};
export {
  offsetIn,
  cornersOf,
  clearOfCorner,
  topRims,
  TABLES,
  filledBox,
  insideCorners,
  legendOf,
  boundsOf,
  stretches,
  stripOf,
  areaOfPseudo,
  blinks,
  flareOf,
  GRADIENT_LAYER,
  blendsAlone,
  blockOf,
  castsOver,
  cornerInset,
  FAR,
  fillsUnder,
  scrollsAway,
  seenFrom,
  collapsed,
  filterDrops,
  filterSpill,
  holderOf,
  holds,
  imageMisses,
  imagesSized,
  inertFilter,
  lensed,
  lensKeeps,
  onlyBlurs,
  outOfFlow,
  griddedBox,
  flowsBeside,
  pullsBack,
  seatRects,
  parkedBox,
  staysInItem,
  paintedBox,
  paintsAcross,
  paintedNear,
  paintsBox,
  arriving,
  drawsContent,
  haloBounds,
  haloSheets,
  stillPulse,
  pseudoHalos,
  clearerOf,
  pseudoBox,
  pseudoLook,
  pulsesIn,
  wordless,
  same,
  scrollsNow,
  SHADOW_SPLIT,
  staysAside,
  sweptPseudo,
  dormant,
  swellsBeside,
  swollen,
  tornOf,
  unseen,
  wakers,
  vanishes,
  haloBands,
  castBands,
  castOf,
  growthOf,
  insetRoom,
  besideRects,
  loneRects,
  leavesHost,
  reachOfPseudo,
  haloed,
  outlines,
  shadowBands,
  dropReach,
  dropsOf,
  shadowTones,
  visibleShadow,
  sizeOfPseudo,
};
