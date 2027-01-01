import { copyOf } from "./copies";
import { DOC } from "./doc";
import { loadFrom } from "./el";
import { pageOrigin } from "./here";
import { SIDES, WEB_PROTOCOLS, BOXES, TILING } from "./keywords";
import { argsOfList, unblended } from "./layers";
import { times } from "./native";
import { leadingNumber } from "./number";
import { bitmapOf, encoded, regionOf, rimAt, sampled, see } from "./picture";
import type { Bounds, Box, Picture, Size, Source } from "./picture";
import { pageCopy, soleUrl, stillAt, stillLoading } from "./pixels";
import { shadesOf } from "./shades";
import type { Shades } from "./shades";
import { unposedUp } from "./unposed";

type Layer = {
  image: string;
  size: string;
  x: string;
  y: string;
  repeat: string;
  origin: string;
  clip: string;
  attachment: string;
};

type Span = { from: number; to: number };

type Axis = {
  origin: number;
  tile: number;
  repeat: boolean;
  margin: number;
};

type Backdrop = Picture | HTMLImageElement | "absent" | "polling" | "sampling";

type Made = Picture | "absent" | null;

type Seen = { bounds: Bounds; box: Box };

type Extent = { height: number; width: number };

type Art = { image: CanvasImageSource; wide: number; tall: number };

const OPAQUE = /^rgb\(\d+, \d+, \d+\)$/u;

const PX = /^(?<value>-?[\d.]+(?:e-?\d+)?)px$/u;

const PERCENT = /^(?<value>-?[\d.]+(?:e-?\d+)?)%$/u;

const MIXED =
  /^calc\((?<part>-?[\d.]+(?:e-?\d+)?)% (?<sign>[+-]) (?<value>-?[\d.]+(?:e-?\d+)?)px\)$/u;

const REPEATS: ReadonlySet<string> = new Set(["repeat", "no-repeat"]);

const FIXED_BYTES: ReadonlySet<string> = new Set(["data:", "blob:"]);

const BYTE = 255;

const MARGIN = 1;

const FRINGE = 4;

const GRAIN = 1e-6;

const MAX_SLIP = 8;

const SEEN = 2;

const MAX_MOSAIC = 4_000_000;

const MAX_FRINGED = MAX_MOSAIC * 2;

const MAX_IMAGES = 256;

const MAX_KEPT = 8;

const CROP_PAD = 4;

const WAIT_MS = 10_000;

const IMAGES = new Map<string, HTMLImageElement>();

const MISSING = new Map<string, number>();

const KEPT = new WeakMap<Element, Map<string, Made>>();

const amountOf = (match: RegExpExecArray | null): number =>
  Number(match?.groups?.value ?? Number.NaN);

const lengthIn = (value: string, whole: number): number | null => {
  const px = amountOf(PX.exec(value));

  if (Number.isFinite(px)) {
    return px;
  }

  const part = amountOf(PERCENT.exec(value));

  return Number.isFinite(part) ? (whole * part) / 100 : null;
};

const offsetIn = (value: string, spare: number): number | null => {
  const plain = lengthIn(value, spare);

  if (plain !== null) {
    return plain;
  }

  const mixed = MIXED.exec(value)?.groups;

  if (mixed === undefined) {
    return null;
  }

  const shift = Number(mixed.value) * (mixed.sign === "-" ? -1 : 1);
  const offset = (spare * Number(mixed.part)) / 100 + shift;

  return Number.isFinite(offset) ? offset : null;
};

const tileOf = (
  size: string,
  area: Box,
  wide: number,
  tall: number
): { width: number; height: number } | null => {
  if (size === "cover" || size === "contain") {
    const fit = size === "cover" ? Math.max : Math.min;
    const scale = fit(area.width / wide, area.height / tall);

    return { height: tall * scale, width: wide * scale };
  }

  const [across = "auto", down = "auto", ...rest] = size.split(" ");

  if (rest.length > 0) {
    return null;
  }

  const width = across === "auto" ? null : lengthIn(across, area.width);
  const height = down === "auto" ? null : lengthIn(down, area.height);

  if (
    (across !== "auto" && width === null) ||
    (down !== "auto" && height === null)
  ) {
    return null;
  }

  if (width !== null && height !== null) {
    return { height, width };
  }

  if (width !== null) {
    return { height: (width * tall) / wide, width };
  }

  if (height !== null) {
    return { height, width: (height * wide) / tall };
  }

  return { height: tall, width: wide };
};

const repeatOf = (value: string): readonly [boolean, boolean] | null => {
  const words = value.split(" ");
  const [across = "", down = across] = TILING[value] ?? words;

  if (words.length > 2) {
    return null;
  }

  const kinds = [across, down].map((word) =>
    REPEATS.has(word) ? word === "repeat" : null
  );
  const [x = null, y = null] = kinds;

  return x === null || y === null ? null : [x, y];
};

const inset = (box: Box, edges: readonly number[]): Box => {
  const [top = 0, right = 0, bottom = 0, left = 0] = edges;

  return {
    height: box.height - top - bottom,
    left: box.left + left,
    top: box.top + top,
    width: box.width - left - right,
  };
};

const boxIn = (
  rect: Box,
  style: CSSStyleDeclaration,
  kind: string
): Box | null => {
  if (!BOXES.has(kind)) {
    return null;
  }

  if (kind === "border-box") {
    return rect;
  }

  const padding = inset(
    rect,
    SIDES.map(
      (side) =>
        leadingNumber(style.getPropertyValue(`border-${side}-width`)) || 0
    )
  );

  return kind === "padding-box"
    ? padding
    : inset(
        padding,
        SIDES.map(
          (side) =>
            leadingNumber(style.getPropertyValue(`padding-${side}`)) || 0
        )
      );
};

const kindOf = (pixel: number, axis: Axis): number => {
  if (axis.repeat) {
    return SEEN;
  }

  const end = axis.origin + axis.tile;
  const { margin } = axis;

  if (pixel - margin >= axis.origin && pixel + 1 + margin <= end) {
    return SEEN;
  }

  return pixel + 1 + margin <= axis.origin || pixel - margin >= end ? 0 : 1;
};

const seenSpan = (from: number, count: number, axis: Axis): Span | null => {
  let first = -1;
  let last = -1;

  for (let at = 0; at < count; at += 1) {
    if (kindOf(from + at, axis) > 0) {
      first = first === -1 ? at : first;
      last = at;
    }
  }

  return first === -1 ? null : { from: from + first, to: from + last + 1 };
};

type Tiles = { first: number; count: number };

const tilesOver = (span: Span, axis: Axis, slip = 0): Tiles => {
  if (!axis.repeat) {
    return { count: 1, first: 0 };
  }

  const first = Math.floor((span.from - SEEN - slip - axis.origin) / axis.tile);
  const last = Math.floor((span.to + SEEN + slip - axis.origin) / axis.tile);

  return { count: last - first + 1, first };
};

const steady = ({ count, first }: Tiles, axis: Axis): boolean => {
  const device = axis.tile * globalThis.devicePixelRatio;

  return (
    (count === 1 && first === 0) ||
    Math.abs(device - Math.round(device)) < GRAIN
  );
};

const slipOf = (tiles: Tiles, axis: Axis): number =>
  steady(tiles, axis)
    ? 0
    : Math.max(Math.abs(tiles.first), Math.abs(tiles.first + tiles.count)) + 1;

type Slips = readonly [number, number];

const spreadAt = (
  data: Uint8ClampedArray,
  at: number,
  step: number,
  { pick, slip }: { pick: (a: number, b: number) => number; slip: number }
): number => {
  let value = data[at] ?? 0;

  for (let by = -slip; by <= slip; by += 1) {
    value = pick(value, data[at + by * step] ?? value);
  }

  return value;
};

const pooled = (
  data: Uint8ClampedArray,
  { height, width }: Extent,
  [slipX, slipY]: Slips,
  pick: (a: number, b: number) => number
): Uint8ClampedArray => {
  const inner = width - slipX * 2;
  const rows = new Uint8ClampedArray(inner * height * 4);
  const all = new Uint8ClampedArray(inner * (height - slipY * 2) * 4);

  for (let y = 0; y < height; y += 1) {
    for (let at = 0; at < inner * 4; at += 1) {
      rows[y * inner * 4 + at] = spreadAt(
        data,
        (y * width + slipX) * 4 + at,
        4,
        { pick, slip: slipX }
      );
    }
  }

  for (let at = 0; at < all.length; at += 1) {
    all[at] = spreadAt(rows, slipY * inner * 4 + at, inner * 4, {
      pick,
      slip: slipY,
    });
  }

  return all;
};

const slidBounds = (
  { high, low }: Bounds,
  size: Extent,
  slips: Slips
): Bounds | null =>
  see(low) || see(high)
    ? null
    : {
        high: pooled(high, size, slips, Math.max),
        low: pooled(low, size, slips, Math.min),
      };

const fringeOf = (axis: Axis, size: number, floor: string | null): number =>
  axis.repeat || floor === null ? 0 : Math.ceil((FRINGE * size) / axis.tile);

const mosaicOf = (
  art: Art,
  [across, down]: readonly [number, number],
  [padX, padY]: readonly [number, number],
  floor: string | null
): Source | null => {
  const { image } = art;
  const wide = art.wide * across + padX * 2;
  const tall = art.tall * down + padY * 2;

  if (across === 1 && down === 1 && floor === null) {
    return { image, tall, upright: true, wide };
  }

  if (wide * tall > MAX_FRINGED) {
    return null;
  }

  const canvas = DOC.createTag(document, "canvas");

  canvas.width = wide;
  canvas.height = tall;

  const paint = canvas.getContext("2d");

  if (paint === null) {
    return null;
  }

  if (floor !== null) {
    paint.fillStyle = floor;
    paint.fillRect(0, 0, wide, tall);
  }

  for (let col = 0; col < across; col += 1) {
    for (let row = 0; row < down; row += 1) {
      paint.drawImage(
        image,
        padX + col * art.wide,
        padY + row * art.tall,
        art.wide,
        art.tall
      );
    }
  }

  return { image: canvas, tall, upright: true, wide };
};

const periodOf = (span: Span, axis: Axis): Span => {
  const tile = Math.round(axis.tile);

  return axis.repeat &&
    tile > 0 &&
    Math.abs(axis.tile - tile) < GRAIN &&
    span.to - span.from > tile
    ? { from: span.from, to: span.from + tile }
    : span;
};

const seenIn = (
  art: Art,
  spans: readonly [Span, Span],
  [across, down]: readonly [Axis, Axis],
  floor: string | null
): Seen | null => {
  const spanX = periodOf(spans[0], across);
  const spanY = periodOf(spans[1], down);
  const padX = fringeOf(across, art.wide, floor);
  const padY = fringeOf(down, art.tall, floor);
  const slips: Slips = [
    slipOf(tilesOver(spanX, across), across),
    slipOf(tilesOver(spanY, down), down),
  ];
  const [slipX, slipY] = slips;
  const cols = tilesOver(spanX, across, slipX);
  const rows = tilesOver(spanY, down, slipY);
  const source =
    Math.max(slipX, slipY) <= MAX_SLIP
      ? mosaicOf(art, [cols.count, rows.count], [padX, padY], floor)
      : null;
  const wide = across.tile / art.wide;
  const tall = down.tile / art.tall;
  const box = {
    height: spanY.to - spanY.from,
    left: spanX.from,
    top: spanY.from,
    width: spanX.to - spanX.from,
  };
  const wider = {
    height: box.height + slipY * 2,
    left: box.left - slipX,
    top: box.top - slipY,
    width: box.width + slipX * 2,
  };
  const bounds =
    source === null
      ? null
      : sampled(
          { ...source, whole: across.margin === 0 },
          {
            height: rows.count * down.tile + padY * 2 * tall,
            left: across.origin + cols.first * across.tile - padX * wide,
            top: down.origin + rows.first * down.tile - padY * tall,
            width: cols.count * across.tile + padX * 2 * wide,
          },
          wider,
          floor === null
        );

  if (bounds === null || bounds === "tainted") {
    return null;
  }

  const slid = slipX + slipY === 0 ? bounds : slidBounds(bounds, wider, slips);

  return slid === null ? null : { bounds: slid, box };
};

const laid = (
  region: Box,
  kinds: readonly [readonly number[], readonly number[]],
  seen: Seen | null,
  open: boolean
): Bounds => {
  const { height, left, top, width } = region;
  const [xs, ys] = kinds;
  const low = new Uint8ClampedArray(width * height * 4);
  const high = new Uint8ClampedArray(width * height * 4);
  const bounds = { high, low };

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const kind = Math.min(xs[x] ?? 0, ys[y] ?? 0);
      const to = (y * width + x) * 4;

      if (kind > 0 && seen !== null) {
        const { box } = seen;
        const from =
          (((top + y - box.top) % box.height) * box.width +
            ((left + x - box.left) % box.width)) *
          4;

        low.set(seen.bounds.low.subarray(from, from + 4), to);
        high.set(seen.bounds.high.subarray(from, from + 4), to);

        if (open && kind < SEEN) {
          rimAt(bounds, to);
        }
      } else if (kind > 0) {
        high.fill(BYTE, to, to + 4);
        low[to + 3] = BYTE;
      }
    }
  }

  return bounds;
};

const boundsIn = (
  art: Art,
  region: Box,
  axes: readonly [Axis, Axis],
  floor: string | null
): Bounds | "absent" | null => {
  const { height, left, top, width } = region;
  const [across, down] = axes;
  const xs = times(width, (at) => kindOf(left + at, across));
  const ys = times(height, (at) => kindOf(top + at, down));

  if (xs.every((kind) => kind === 0) || ys.every((kind) => kind === 0)) {
    return "absent";
  }

  const spanX = seenSpan(left, width, across);
  const spanY = seenSpan(top, height, down);
  const seen =
    spanX === null || spanY === null
      ? null
      : seenIn(art, [spanX, spanY], axes, floor);

  if (spanX !== null && spanY !== null && seen === null) {
    return null;
  }

  return laid(region, [xs, ys], seen, floor === null);
};

const schemeOf = (url: string): string => {
  try {
    return new URL(url).protocol;
  } catch {
    return "";
  }
};

const foreign = (url: string): boolean =>
  WEB_PROTOCOLS.has(schemeOf(url)) && new URL(url).origin !== pageOrigin();

const imageOf = (url: string): HTMLImageElement | null => {
  const scheme = schemeOf(url);

  if (WEB_PROTOCOLS.has(scheme)) {
    return pageCopy(url);
  }

  const kept = IMAGES.get(url);

  if (kept !== undefined || !FIXED_BYTES.has(scheme)) {
    return kept ?? null;
  }

  const img = DOC.createTag(document, "img");

  loadFrom(img, url);

  if (IMAGES.size >= MAX_IMAGES) {
    IMAGES.clear();
  }

  IMAGES.set(url, img);

  return img;
};

const waiting = (url: string): "polling" | null => {
  const since = MISSING.get(url) ?? performance.now();

  MISSING.set(url, since);

  return since + WAIT_MS > performance.now() ? "polling" : null;
};

const axesOf = (
  layer: Layer,
  {
    area,
    natural,
    still,
  }: { area: Box; natural: readonly [number, number]; still: () => boolean }
): readonly [Axis, Axis] | "absent" | null => {
  const [wide, tall] = natural;
  const tile = tileOf(layer.size, area, wide, tall);
  const repeat = repeatOf(layer.repeat);

  if (
    tile === null ||
    repeat === null ||
    !Number.isFinite(tile.width) ||
    !Number.isFinite(tile.height)
  ) {
    return null;
  }

  if (tile.width <= 0 || tile.height <= 0) {
    return "absent";
  }

  const x = offsetIn(layer.x, area.width - tile.width);
  const y = offsetIn(layer.y, area.height - tile.height);

  if (x === null || y === null) {
    return null;
  }

  const left = area.left + x;
  const top = area.top + y;
  const margin =
    globalThis.devicePixelRatio === 1 &&
    [left, top, tile.width, tile.height].every(Number.isInteger) &&
    still()
      ? 0
      : MARGIN;

  return [
    { margin, origin: left, repeat: repeat[0], tile: tile.width },
    { margin, origin: top, repeat: repeat[1], tile: tile.height },
  ];
};

const madeIn = (el: Element, token: string, make: () => Made): Made => {
  const kept = KEPT.get(el) ?? new Map<string, Made>();
  let made = kept.get(token);

  if (made === undefined) {
    if (kept.size >= MAX_KEPT) {
      kept.clear();
    }

    made = make();
    kept.set(token, made);
    KEPT.set(el, kept);
  }

  return made;
};

const pictureOf = (
  art: Art,
  region: Box,
  axes: readonly [Axis, Axis],
  {
    blended,
    floor,
    token,
  }: { blended: boolean; floor: string | null; token: string }
): Made => {
  const bounds = boundsIn(art, region, axes, floor);

  if (bounds === null || bounds === "absent") {
    return bounds;
  }

  const low = encoded(
    new Uint8ClampedArray(bounds.low),
    region.width,
    region.height
  );
  const high = encoded(
    new Uint8ClampedArray(bounds.high),
    region.width,
    region.height
  );

  const open = see(bounds.low) || see(bounds.high);

  return low === null || high === null || (open && blended)
    ? null
    : {
        ...region,
        bounds: open ? null : bounds,
        box: region,
        high,
        low,
        open,
        sheer: open,
        token,
      };
};

const floorOf = (style: CSSStyleDeclaration, layer: Layer): string | null => {
  const images = argsOfList(style.backgroundImage).filter(
    (image) => image !== "none"
  );

  return OPAQUE.test(style.backgroundColor) &&
    images.at(-1) === layer.image &&
    images.indexOf(layer.image) === images.length - 1 &&
    unblended(style)
    ? style.backgroundColor
    : null;
};

const finite = ({ height, left, top, width }: Box): boolean =>
  [left, top, width, height].every(Number.isFinite);

const sourceOf = (
  url: string,
  image: HTMLImageElement,
  { bitmap, wake }: { bitmap: Size; wake: (() => void) | undefined }
): CanvasImageSource | "sampling" | null =>
  foreign(url) ? copyOf({ referrer: "", url }, bitmap, wake) : image;

type Place = {
  rect: Box;
  reach: Box;
  spread?: boolean;
  style: CSSStyleDeclaration;
};

const placeOf = (
  layer: Layer,
  { naturalHeight, naturalWidth }: HTMLImageElement,
  { rect, reach, spread = false, style }: Place,
  still: () => boolean
): { axes: readonly [Axis, Axis]; region: Box } | "absent" | null => {
  const shifted = {
    height: rect.height,
    left: rect.left - reach.left,
    top: rect.top - reach.top,
    width: rect.width,
  };
  const area = boxIn(shifted, style, layer.origin);
  const frame = { height: reach.height, left: 0, top: 0, width: reach.width };
  const clip = spread ? frame : boxIn(shifted, style, layer.clip);

  if (
    naturalWidth === 0 ||
    naturalHeight === 0 ||
    area === null ||
    clip === null ||
    !finite(clip) ||
    !finite(frame)
  ) {
    return null;
  }

  const region = regionOf(clip, frame);

  if (region === null) {
    return "absent";
  }

  const axes = axesOf(layer, {
    area,
    natural: [naturalWidth, naturalHeight],
    still,
  });

  return axes === null || axes === "absent" ? axes : { axes, region };
};

type Laid = {
  url: string;
  art: Art;
  axes: readonly [Axis, Axis];
  floor: string | null;
  region: Box;
  token: string;
};

type Unready = Exclude<Backdrop, Picture>;

const laidIn = (
  el: Element,
  layer: Layer,
  place: Place,
  wake?: () => void
): Laid | Unready | null => {
  const { style } = place;
  const url = soleUrl(layer.image);

  if (
    url === undefined ||
    layer.attachment !== "scroll" ||
    style.imageOrientation !== "from-image"
  ) {
    return null;
  }

  const still = stillAt(url);

  if (still !== true) {
    return still === undefined && stillLoading(url) ? waiting(url) : null;
  }

  const image = imageOf(url);

  if (image === null || !image.complete) {
    return image;
  }

  const bitmap = bitmapOf(image, wake);

  if (bitmap === undefined || bitmap === null) {
    return bitmap === undefined ? "sampling" : null;
  }

  const placed = placeOf(layer, image, place, () => unposedUp(el, style));

  if (placed === null || placed === "absent") {
    return placed;
  }

  const source = sourceOf(url, image, { bitmap, wake });

  if (source === null || source === "sampling") {
    return source;
  }

  const { axes, region } = placed;
  const { naturalHeight, naturalWidth } = image;
  const floor =
    bitmap[0] * bitmap[1] > MAX_MOSAIC ? null : floorOf(style, layer);
  const token = [
    url,
    floor,
    style.backgroundBlendMode,
    naturalWidth,
    naturalHeight,
    ...bitmap,
    region.left,
    region.top,
    region.width,
    region.height,
    ...axes.flatMap((axis) => [
      axis.origin,
      axis.tile,
      axis.repeat,
      axis.margin,
    ]),
  ].join("|");

  return {
    art: { image: source, tall: bitmap[1], wide: bitmap[0] },
    url,
    axes,
    floor,
    region,
    token,
  };
};

const isLaid = (put: Laid | Unready | null): put is Laid =>
  put !== null && typeof put !== "string" && "axes" in put;

const backdropIn = (
  el: Element,
  layer: Layer,
  place: Place,
  wake?: () => void
): Backdrop | null => {
  const put = laidIn(el, layer, place, wake);

  if (!isLaid(put)) {
    return put;
  }

  const { art, axes, floor, region, token } = put;

  return madeIn(el, token, () =>
    pictureOf(art, region, axes, {
      blended: !unblended(place.style),
      floor,
      token,
    })
  );
};

const cropOf = (
  from: number,
  count: number,
  { origin, repeat, tile }: Axis,
  size: number
): Span | null => {
  if (repeat) {
    return { from: 0, to: size };
  }

  const scale = size / tile;
  const pad = CROP_PAD * Math.max(1, scale);
  const start = Math.max(0, Math.floor((from - origin) * scale - pad));
  const end = Math.min(size, Math.ceil((from + count - origin) * scale + pad));

  return end > start ? { from: start, to: end } : null;
};

const NOTHING: Shades = {
  alpha: 0,
  tones: [
    [0, 0, 0],
    [0, 0, 0],
  ],
};

const stripIn = (
  el: Element,
  layer: Layer,
  place: Place,
  wake?: () => void
): Shades | Exclude<Unready, "absent"> | null => {
  const put = laidIn(el, layer, place, wake);

  if (put === "absent") {
    return NOTHING;
  }

  if (!isLaid(put)) {
    return put;
  }

  const { art, axes, region, url } = put;
  const across = cropOf(region.left, region.width, axes[0], art.wide);
  const down = cropOf(region.top, region.height, axes[1], art.tall);

  if (across === null || down === null) {
    return NOTHING;
  }

  const shades = shadesOf(url, art.image, [art.wide, art.tall], wake, {
    height: down.to - down.from,
    left: across.from,
    top: down.from,
    width: across.to - across.from,
  });

  return shades === undefined ? "sampling" : shades;
};

const rangeIn = (
  el: Element,
  url: string,
  wake?: () => void
): Shades | HTMLImageElement | "polling" | "sampling" | null => {
  const still = stillAt(url);

  if (still !== true) {
    return still === undefined && stillLoading(url) ? waiting(url) : null;
  }

  const image = imageOf(url);

  if (image === null || !image.complete) {
    return image;
  }

  const bitmap = bitmapOf(image, wake);

  if (bitmap === undefined || bitmap === null) {
    return bitmap === undefined ? "sampling" : null;
  }

  if (bitmap[0] !== image.naturalWidth || bitmap[1] !== image.naturalHeight) {
    return null;
  }

  const source = sourceOf(url, image, { bitmap, wake });

  if (source === null || source === "sampling") {
    return source;
  }

  const shades = shadesOf(url, source, bitmap, wake);

  return shades === undefined ? "sampling" : shades;
};

export type { Backdrop, Layer };
export { backdropIn, rangeIn, stripIn };
