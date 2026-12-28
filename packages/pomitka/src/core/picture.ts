import { DOC } from "./doc";
import { holdRechecks } from "./later";
import { NATIVE_PROMISE } from "./native";
import {
  drawingAt,
  schemesFollowed,
  servedTwice,
  stillAt,
  stillLoading,
} from "./pixels";
import type { Drawing } from "./pixels";
import { freshPaint } from "./scratch";
import type { Paint } from "./scratch";
import { isRead } from "./shades";

type Box = { left: number; top: number; width: number; height: number };

type Bounds = { low: Uint8ClampedArray; high: Uint8ClampedArray };

const grown = (box: Box, by: number): Box => ({
  height: box.height + by * 2,
  left: box.left - by,
  top: box.top - by,
  width: box.width + by * 2,
});

type Picture = Box & {
  box: Box;
  low: string;
  high: string;
  token: string;
  sheer: boolean;
  bounds: Bounds | null;
  open?: boolean;
  levels?: Levels;
};

type Levels = {
  low: number[];
  high: number[];
  under: number[];
  over: number[];
};

type Drawn = {
  box: Box;
  strength: number;
  data: string;
  size: string;
  position: string;
  blur: number;
  stretch: number;
};

type Overshoot = { share: number; levels: number };

type Twin = {
  bitmap: ImageBitmap | null;
  failed: boolean;
  file: Blob | null;
  opened: number;
  release: (() => void) | null;
  used: number;
  wakes: Set<() => void>;
};

type Size = readonly [number, number];

type Sizing = { size: Size | null | undefined; wakes: Set<() => void> };

type Cut = { left: boolean; top: boolean; right: boolean; bottom: boolean };

type Source = {
  image: CanvasImageSource;
  wide: number;
  tall: number;
  natural?: readonly [number, number];
  cut?: Cut;
  turned?: boolean;
  smooth?: boolean;
};

const MAX_SCRATCH = 1_048_576;

const KERNEL = 2;

const LOBES = 3;

const UPSCALED = 0.5;

const HALF = 0.5;

const CUBIC: Overshoot = { levels: 0, share: 0.29 };

const LANCZOS: Overshoot = { levels: 1, share: 0.72 };

const STRIDE = 8;

const MAX_KEPT = 8;

const BYTE = 255;

const SLIP = 0.01;

const PNG = "data:image/png;base64,";

const PLACE = /^(?<x>-?[\d.]+)(?<xu>%|px) (?<y>-?[\d.]+)(?<yu>%|px)$/u;

const FITS: Readonly<Record<string, string>> = {
  contain: "contain",
  cover: "cover",
  fill: "100% 100%",
};

const KEPT = new WeakMap<object, Map<string, Picture | "tainted" | null>>();

const MARK: { url: string | null | undefined } = { url: undefined };

const TWINS = new Map<string, Twin>();

const MAX_TWINS = 256;

const TWIN_MS = 8000;

const OPEN_TWINS = new Set<Twin>();

const MAX_OPEN = 16;

const REST_MS = 500;

const TWIN_QUEUE: { jobs: (() => void)[]; timer: number } = {
  jobs: [],
  timer: 0,
};

const BITMAPS = new Map<string, Sizing>();

const MAX_BITMAPS = 1024;

const MEASURING: { count: number; idle: (() => void)[] } = {
  count: 0,
  idle: [],
};

const SCRATCH: { paint: Paint | null } = { paint: null };

const scratch = (width: number, height: number): Paint | null => {
  SCRATCH.paint ??= freshPaint();

  const { paint } = SCRATCH;

  if (paint === null) {
    return null;
  }

  if (paint.canvas.width === width && paint.canvas.height === height) {
    paint.clearRect(0, 0, width, height);
  } else {
    paint.canvas.width = width;
    paint.canvas.height = height;
  }

  return paint;
};

const dropScratch = (): void => {
  SCRATCH.paint = null;
};

const encoded = (
  data: Uint8ClampedArray<ArrayBuffer>,
  width: number,
  height: number
): string | null => {
  try {
    const canvas = DOC.createTag(document, "canvas");

    canvas.width = width;
    canvas.height = height;

    const paint = canvas.getContext("2d", { willReadFrequently: true });

    if (paint === null) {
      return null;
    }

    paint.putImageData(new ImageData(data, width, height), 0, 0);

    const url = canvas.toDataURL("image/png");

    return url.startsWith(PNG) ? url : null;
  } catch {
    return null;
  }
};

const pictureMark = (): string | null => {
  if (MARK.url === undefined) {
    MARK.url = encoded(
      new Uint8ClampedArray([0, 0, 0, BYTE, BYTE, BYTE, BYTE, BYTE]),
      2,
      1
    );
  }

  return MARK.url;
};

const shift = (value = "", unit = "", spare = 0): number =>
  unit === "%" ? (spare * Number(value)) / 100 : Number(value);

const covers = (outer: Box, inner: Box): boolean =>
  outer.left <= inner.left + SLIP &&
  outer.top <= inner.top + SLIP &&
  outer.left + outer.width >= inner.left + inner.width - SLIP &&
  outer.top + outer.height >= inner.top + inner.height - SLIP;

const placedIn = (
  style: CSSStyleDeclaration,
  box: Box,
  wide: number,
  tall: number
): Box | null => {
  const place = PLACE.exec(style.objectPosition)?.groups;
  const view = style.getPropertyValue("object-view-box");
  const contain = Math.min(box.width / wide, box.height / tall);
  const scales: Readonly<Record<string, number>> = {
    contain,
    cover: Math.max(box.width / wide, box.height / tall),
    none: 1,
    "scale-down": Math.min(1, contain),
  };
  const scale = scales[style.objectFit];

  if (
    place === undefined ||
    !(view === "" || view === "none") ||
    (scale === undefined && style.objectFit !== "fill")
  ) {
    return null;
  }

  const width = scale === undefined ? box.width : wide * scale;
  const height = scale === undefined ? box.height : tall * scale;
  const left = box.left + shift(place.x, place.xu, box.width - width);
  const top = box.top + shift(place.y, place.yu, box.height - height);

  return { height, left, top, width };
};

const objectOf = (
  style: CSSStyleDeclaration,
  box: Box,
  wide: number,
  tall: number
): Box | null => {
  const object = placedIn(style, box, wide, tall);

  return object !== null && covers(object, box) ? object : null;
};

const letterboxed = (object: Box, box: Box, region: Box): Bounds | null => {
  const near = grown(object, 1);
  const missed =
    near.left >= region.left + region.width ||
    near.top >= region.top + region.height ||
    near.left + near.width <= region.left ||
    near.top + near.height <= region.top;
  const size = region.width * region.height * 4;

  return missed && !covers(object, box)
    ? { high: new Uint8ClampedArray(size), low: new Uint8ClampedArray(size) }
    : null;
};

const regionOf = (box: Box, reach: Box): Box | null => {
  const left = Math.max(Math.floor(box.left + SLIP), reach.left);
  const top = Math.max(Math.floor(box.top + SLIP), reach.top);
  const right = Math.min(
    Math.ceil(box.left + box.width - SLIP),
    reach.left + reach.width
  );
  const bottom = Math.min(
    Math.ceil(box.top + box.height - SLIP),
    reach.top + reach.height
  );

  return right > left && bottom > top
    ? { height: bottom - top, left, top, width: right - left }
    : null;
};

const spanOf = (
  at: number,
  offset: number,
  scale: number,
  reach: number
): [number, number] => [
  Math.floor((at - 1 - offset) * scale - HALF) - reach + 1,
  Math.floor((at + 2 - offset) * scale - HALF) + reach,
];

const spansOf = (
  count: number,
  from: number,
  offset: number,
  scale: number,
  { reach, size }: { reach: number; size: number }
): { low: Int32Array; high: Int32Array; reached: boolean[] } | null => {
  const low = new Int32Array(count);
  const high = new Int32Array(count);
  const reached = [false, false];

  for (let at = 0; at < count; at += 1) {
    const [start, end] = spanOf(from + at, offset, scale, reach);

    reached[0] = reached[0] === true || start < 0;
    reached[1] = reached[1] === true || end > size - 1;
    low[at] = Math.max(0, Math.min(size - 1, start));
    high[at] = Math.max(0, Math.min(size - 1, end));
  }

  return count > 0 ? { high, low, reached } : null;
};

const reachOf = (sx: number, sy: number): number =>
  Math.ceil(LOBES * Math.max(1, sx, sy)) + 1;

const cubicOf = (most: number): number =>
  KERNEL + (most > 1 ? KERNEL * Math.ceil(most) : 0);

const ringsAt = (source: Source, most: number): boolean =>
  source.smooth !== true &&
  (source.turned === true ||
    most > UPSCALED * Math.min(1, globalThis.devicePixelRatio || 1));

const opened = (cut: Cut | undefined, xs: boolean[], ys: boolean[]): boolean =>
  cut !== undefined &&
  ((cut.left && xs[0] === true) ||
    (cut.right && xs[1] === true) ||
    (cut.top && ys[0] === true) ||
    (cut.bottom && ys[1] === true));

const rowsIn = (
  { image }: Source,
  cols: { from: number; count: number },
  rows: { from: number; count: number }
): Uint8ClampedArray | "tainted" | null => {
  const paint = scratch(cols.count, rows.count);

  if (paint === null) {
    return null;
  }

  paint.imageSmoothingEnabled = false;

  try {
    paint.drawImage(
      image,
      cols.from,
      rows.from,
      cols.count,
      rows.count,
      0,
      0,
      cols.count,
      rows.count
    );

    return paint.getImageData(0, 0, cols.count, rows.count).data;
  } catch (error) {
    dropScratch();

    return error instanceof DOMException && error.name === "SecurityError"
      ? "tainted"
      : null;
  }
};

type Lane = { data: Uint8ClampedArray; base: number; step: number };

type Spans = { low: Int32Array; high: Int32Array; first: number };

const QUEUE: { at: Int32Array } = { at: new Int32Array(256) };

const LEVELS: { at: Int32Array } = { at: new Int32Array(256) };

const queueOf = (size: number): Int32Array => {
  if (QUEUE.at.length < size) {
    QUEUE.at = new Int32Array(size * 2);
    LEVELS.at = new Int32Array(size * 2);
  }

  return QUEUE.at;
};

const slide = (from: Lane, to: Lane, spans: Spans, sign: number): void => {
  const { data, step } = from;
  const { first, high, low } = spans;
  const { data: out, step: stride } = to;
  const count = low.length;
  const size = (high[count - 1] ?? 0) - first + 1;
  const queue = queueOf(size);
  const levels = LEVELS.at;
  let head = 0;
  let tail = 0;
  let next = 0;
  let read = from.base;
  let write = to.base;

  for (let at = 0; at < count; at += 1) {
    const end = (high[at] ?? 0) - first;

    for (; next <= end; next += 1) {
      const value = (data[read] ?? 0) * sign;

      while (tail > head && (levels[tail - 1] ?? 0) >= value) {
        tail -= 1;
      }

      queue[tail] = next;
      levels[tail] = value;
      tail += 1;
      read += step;
    }

    const start = (low[at] ?? 0) - first;

    while ((queue[head] ?? 0) < start) {
      head += 1;
    }

    out[write] = (levels[head] ?? 0) * sign;
    write += stride;
  }
};

const foldRow = (
  data: Uint8ClampedArray,
  from: number,
  count: number,
  { high, low }: Bounds
): void => {
  for (let col = 0; col < count; col += 1) {
    const at = from + col * 4;
    const to = col * STRIDE;
    const alpha = data[at + 3] ?? 0;
    const rest = BYTE - alpha;

    for (let channel = 0; channel < 3; channel += 1) {
      const value = ((data[at + channel] ?? 0) * alpha) / BYTE;
      const down = Math.floor(value);
      const up = Math.ceil(value);

      low[to + channel] = down;
      high[to + channel] = up;
      low[to + channel + 4] = down + rest;
      high[to + channel + 4] = up + rest;
    }

    low[to + 3] = alpha;
    high[to + 3] = alpha;
  }
};

const solid = (data: Uint8ClampedArray): boolean => {
  for (let at = 3; at < data.length; at += 4) {
    if (data[at] !== BYTE) {
      return false;
    }
  }

  return true;
};

const mirrored = ({ high, low }: Bounds, from: number, to: number): void => {
  for (let at = from; at < to; at += STRIDE) {
    low[at + 3] = BYTE;
    high[at + 3] = BYTE;

    for (let channel = at; channel < at + 3; channel += 1) {
      low[channel + 4] = low[channel] ?? 0;
      high[channel + 4] = high[channel] ?? 0;
    }
  }
};

const foldedRows = (
  bounds: Bounds,
  spans: Spans,
  band: {
    cols: number;
    count: number;
    data: Uint8ClampedArray;
    start: number;
    whole: boolean;
  }
): void => {
  const width = spans.low.length;
  const row = {
    high: new Uint8ClampedArray(band.cols * STRIDE),
    low: new Uint8ClampedArray(band.cols * STRIDE),
  };

  for (let at = 0; at < band.count; at += 1) {
    const base = (band.start + at) * width * STRIDE;

    foldRow(band.data, at * band.cols * 4, band.cols, row);

    for (
      let channel = 0;
      channel < (band.whole ? 3 : STRIDE - 1);
      channel += 1
    ) {
      slide(
        { base: channel, data: row.low, step: STRIDE },
        { base: base + channel, data: bounds.low, step: STRIDE },
        spans,
        1
      );

      slide(
        { base: channel, data: row.high, step: STRIDE },
        { base: base + channel, data: bounds.high, step: STRIDE },
        spans,
        -1
      );
    }

    if (band.whole) {
      mirrored(bounds, base, base + width * STRIDE);
    }
  }
};

type Lines = Bounds & { whole: boolean };

const across = (
  source: Source,
  xs: { low: Int32Array; high: Int32Array },
  rows: { from: number; count: number },
  sheer: boolean
): Lines | "tainted" | null => {
  const width = xs.low.length;
  const first = xs.low[0] ?? 0;
  const cols = { count: (xs.high[width - 1] ?? 0) - first + 1, from: first };
  const low = new Uint8ClampedArray(rows.count * width * STRIDE).fill(BYTE);
  const high = new Uint8ClampedArray(rows.count * width * STRIDE);

  if (cols.count > MAX_SCRATCH) {
    return null;
  }

  const band = Math.max(1, Math.floor(MAX_SCRATCH / cols.count));
  const spans = { first, high: xs.high, low: xs.low };
  let every = true;

  for (let start = 0; start < rows.count; start += band) {
    const count = Math.min(band, rows.count - start);
    const data = rowsIn(source, cols, { count, from: rows.from + start });

    if (data === null || data === "tainted") {
      return data;
    }

    const whole = solid(data);

    if (!sheer && !whole) {
      return null;
    }

    every &&= whole;

    foldedRows({ high, low }, spans, {
      cols: cols.count,
      count,
      data,
      start,
      whole,
    });
  }

  return { high, low, whole: every };
};

const ENDS = new Float64Array(STRIDE * 2);

const DARKS = new Float64Array(3);

const LIGHTS = new Float64Array(3);

const BLACKS = new Float64Array(3);

const WHITES = new Float64Array(3);

const spreadEnds = (ends: Float64Array, least: number, most: number): void => {
  const floor = Math.max(0, least);
  const excess = Math.max(
    0,
    Math.min(
      Math.max(
        (ends[9] ?? 0) - BYTE,
        (ends[11] ?? 0) - BYTE,
        (ends[13] ?? 0) - BYTE
      ),
      BYTE - floor
    )
  );

  for (let channel = 0; channel < 3; channel += 1) {
    const dark = ends[channel * 2] ?? 0;
    const light = Math.min(BYTE, Math.max(0, ends[channel * 2 + 1] ?? 0));
    const white = ends[channel * 2 + 9] ?? 0;

    DARKS[channel] = Math.max(
      0,
      Math.min(dark, Math.max(least, dark - excess))
    );

    LIGHTS[channel] = light;
    BLACKS[channel] = Math.max(0, (ends[channel * 2 + 8] ?? 0) - excess);

    WHITES[channel] = Math.min(
      BYTE,
      Math.max(
        white,
        dark < 0 ? Math.min(BYTE - floor, white - dark) : 0,
        most > BYTE ? Math.min(light, white + most - BYTE) : 0
      )
    );
  }
};

const unmixed = (
  ends: Float64Array,
  low: Uint8ClampedArray,
  high: Uint8ClampedArray,
  to: number
): void => {
  spreadEnds(ends, ends[6] ?? BYTE, ends[7] ?? BYTE);

  let deep = -Infinity;
  let shallow = Infinity;
  let top = -Infinity;

  for (let channel = 0; channel < 3; channel += 1) {
    const light = LIGHTS[channel] ?? 0;

    deep = Math.max(
      deep,
      BYTE - (BLACKS[channel] ?? 0) + (DARKS[channel] ?? 0)
    );

    shallow = Math.min(shallow, BYTE - (WHITES[channel] ?? 0) + light);
    top = Math.max(top, light);
  }

  const under = Math.min(BYTE, Math.ceil(deep));
  const roof = Math.floor(shallow);
  const over = roof >= top ? roof : Math.min(BYTE, Math.ceil(top));

  for (let channel = 0; channel < 3; channel += 1) {
    const dark = Math.max(
      0,
      Math.min(DARKS[channel] ?? 0, (BLACKS[channel] ?? 0) - BYTE + under)
    );
    const light = Math.max(
      LIGHTS[channel] ?? 0,
      (WHITES[channel] ?? 0) - BYTE + over
    );

    low[to + channel] = under === 0 ? 0 : Math.floor((dark * BYTE) / under);
    high[to + channel] = over === 0 ? 0 : Math.ceil((light * BYTE) / over);
  }

  low[to + 3] = under;
  high[to + 3] = over;
};

const downward = (
  lines: Lines,
  ys: { low: Int32Array; high: Int32Array },
  { height, width }: Box,
  { levels, share }: Overshoot
): Bounds => {
  const low = new Uint8ClampedArray(width * height * 4);
  const high = new Uint8ClampedArray(width * height * 4);
  const least = new Uint8ClampedArray(width * height * STRIDE);
  const most = new Uint8ClampedArray(width * height * STRIDE);
  const spans = { first: ys.low[0] ?? 0, high: ys.high, low: ys.low };
  const step = width * STRIDE;

  const kept = lines.whole ? 3 : STRIDE - 1;

  for (let at = 0; at < step; at += 1) {
    if (at % STRIDE >= kept) {
      continue;
    }

    slide(
      { base: at, data: lines.low, step },
      { base: at, data: least, step },
      spans,
      1
    );

    slide(
      { base: at, data: lines.high, step },
      { base: at, data: most, step },
      spans,
      -1
    );
  }

  if (lines.whole) {
    mirrored({ high: most, low: least }, 0, least.length);
  }

  for (let at = 0; at < width * height; at += 1) {
    for (let channel = 0; channel < STRIDE - 1; channel += 1) {
      const down = least[at * STRIDE + channel] ?? 0;
      const up = most[at * STRIDE + channel] ?? 0;
      const spread = up > down ? (up - down) * share + levels : 0;

      ENDS[channel * 2] = down - spread;
      ENDS[channel * 2 + 1] = up + spread;
    }

    unmixed(ENDS, low, high, at * 4);
  }

  return { high, low };
};

const sampled = (
  source: Source,
  object: Box,
  region: Box,
  sheer = false
): Bounds | "tainted" | null => {
  const sx = source.wide / object.width;
  const sy = source.tall / object.height;
  const most = Math.max(sx, sy);
  const ringing = ringsAt(source, most);
  const reach = ringing ? reachOf(sx, sy) : cubicOf(most);
  const xs = spansOf(region.width, region.left, object.left, sx, {
    reach,
    size: source.wide,
  });
  const ys = spansOf(region.height, region.top, object.top, sy, {
    reach,
    size: source.tall,
  });

  if (
    xs === null ||
    ys === null ||
    opened(source.cut, xs.reached, ys.reached)
  ) {
    return null;
  }

  const top = ys.low[0] ?? 0;
  const lines = across(
    source,
    xs,
    {
      count: (ys.high[region.height - 1] ?? 0) - top + 1,
      from: top,
    },
    sheer
  );

  if (lines === null || lines === "tainted") {
    return lines;
  }

  return downward(lines, ys, region, ringing ? LANCZOS : CUBIC);
};

const RIM = 1;

const kindAt = (at: number, from: number, size: number): number => {
  if (at - RIM >= from && at + 1 + RIM <= from + size) {
    return 2;
  }

  return at + 1 + RIM <= from || at - RIM >= from + size ? 0 : 1;
};

const rimAt = ({ high, low }: Bounds, at: number): void => {
  const light = Math.max(high[at] ?? 0, high[at + 1] ?? 0, high[at + 2] ?? 0);

  low.fill(0, at, at + 3);
  high[at + 3] = Math.ceil((light * (high[at + 3] ?? 0)) / BYTE);
  high.fill(BYTE, at, at + 3);
};

const edged = (
  source: Source,
  object: Box,
  region: Box
): Bounds | "tainted" | null => {
  const bounds = sampled(source, object, region, true);

  if (bounds === null || bounds === "tainted") {
    return bounds;
  }

  const { high, low } = bounds;

  for (let y = 0; y < region.height; y += 1) {
    const row = kindAt(region.top + y, object.top, object.height);

    for (let x = 0; x < region.width; x += 1) {
      const kind = Math.min(
        row,
        kindAt(region.left + x, object.left, object.width)
      );
      const at = (y * region.width + x) * 4;

      if (kind === 0) {
        low.fill(0, at, at + 4);
        high.fill(0, at, at + 4);
      } else if (kind === 1) {
        rimAt(bounds, at);
      }
    }
  }

  return bounds;
};

const see = (data: Uint8ClampedArray): boolean => {
  for (let at = 3; at < data.length; at += 4) {
    if (data[at] !== BYTE) {
      return true;
    }
  }

  return false;
};

const drawn = (
  source: Source,
  box: Box,
  style: CSSStyleDeclaration,
  reach: Box,
  token: string
): Picture | "tainted" | null => {
  const [wide, tall] = source.natural ?? [source.wide, source.tall];
  const object = placedIn(style, box, wide, tall);
  const region = regionOf(box, reach);
  const readable =
    object !== null &&
    region !== null &&
    (covers(object, box) || covers(object, grown(region, 1)));
  const bounds =
    object === null || region === null
      ? null
      : (letterboxed(object, box, region) ??
        (readable
          ? sampled(source, object, region, true)
          : edged(source, object, region)));

  if (region === null || bounds === null || bounds === "tainted") {
    return bounds === "tainted" ? bounds : null;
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

  const sheer = see(bounds.low) || see(bounds.high);

  return low === null || high === null
    ? null
    : {
        ...region,
        bounds: sheer ? null : bounds,
        box,
        high,
        low,
        open: sheer,
        sheer,
        token,
      };
};

const MIXES = new WeakMap<Picture, Map<number, string | null>>();

const mixOf = (picture: Picture, mask: number): string | null => {
  const { bounds, height, width } = picture;
  const mixes = MIXES.get(picture) ?? new Map<number, string | null>();
  let mix = mixes.get(mask);

  if (mix === undefined && bounds !== null) {
    const data = new Uint8ClampedArray(bounds.low);

    for (let at = 0; at < data.length; at += 4) {
      for (let channel = 0; channel < 3; channel += 1) {
        if (Math.floor(mask / 2 ** channel) % 2 === 1) {
          data[at + channel] = bounds.high[at + channel] ?? 0;
        }
      }
    }

    mix = encoded(data, width, height);
    mixes.set(mask, mix);
    MIXES.set(picture, mixes);
  }

  return mix ?? null;
};

const keptIn = (
  el: object,
  token: string,
  make: () => Picture | "tainted" | null
): Picture | "tainted" | null => {
  const kept = KEPT.get(el) ?? new Map<string, Picture | "tainted" | null>();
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

const framed = (box: Box, reach: Box): { inner: Box; frame: Box } => ({
  frame: { ...reach, left: 0, top: 0 },
  inner: { ...box, left: box.left - reach.left, top: box.top - reach.top },
});

type Sides = Pick<Source, "natural" | "tall" | "wide">;

const tokenOf = (
  { natural, tall, wide }: Sides,
  { box, reach, style }: { box: Box; reach: Box; style: CSSStyleDeclaration },
  stamp: string
): string => {
  const { frame, inner } = framed(box, reach);

  return [
    stamp,
    wide,
    tall,
    ...(natural ?? []),
    inner.left,
    inner.top,
    inner.width,
    inner.height,
    style.objectFit,
    style.objectPosition,
    frame.width,
    frame.height,
  ].join("|");
};

const frameIn = (
  el: object,
  source: Source,
  place: { box: Box; reach: Box; style: CSSStyleDeclaration },
  stamp: string
): Picture | "tainted" | null => {
  const { frame, inner } = framed(place.box, place.reach);
  const token = tokenOf(source, place, stamp);

  return keptIn(el, token, () =>
    drawn(source, inner, place.style, frame, token)
  );
};

const schemeOf = ({ colorScheme }: CSSStyleDeclaration): string | null => {
  const asked = matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";

  if (
    colorScheme === "normal" &&
    DOC.querySelector(document, 'meta[name="color-scheme" i]') !== null
  ) {
    return null;
  }

  const names = colorScheme.split(" ");
  const own = names.includes("dark") ? "dark" : "light";

  if (own === asked || (names.includes("light") && own === "dark")) {
    return asked;
  }

  return colorScheme !== "normal" && schemesFollowed() ? own : null;
};

const LENGTH = /^(?<amount>[\d.]+)(?<unit>px|%)$/u;

const stretchOf = (
  { sides, view }: Pick<Drawing, "sides" | "view">,
  size: string,
  box: Pick<Box, "height" | "width">
): number => {
  const [wide, tall] = view ?? sides ?? [box.width, box.height];
  const [x = "auto", y = "auto"] = size.split(" ");
  const by = [
    [x, box.width, wide],
    [y, box.height, tall],
  ] as const;
  const set = by.flatMap(([value, room, own]) => {
    const { amount, unit } = LENGTH.exec(value)?.groups ?? {};

    return amount === undefined
      ? []
      : [(unit === "%" ? (Number(amount) * room) / 100 : Number(amount)) / own];
  });

  return set.length > 0
    ? Math.max(...set)
    : Math.max(
        box.width / wide,
        box.height / tall,
        (sides?.[0] ?? 0) / wide,
        (sides?.[1] ?? 0) / tall
      );
};

const drawnIn = (
  url: string,
  box: Box,
  style: CSSStyleDeclaration
): Drawn | "loading" | null => {
  const drawing = drawingAt(url);
  const size = FITS[style.objectFit];
  const view = style.getPropertyValue("object-view-box");

  if (drawing === undefined) {
    return stillLoading(url) ? "loading" : null;
  }

  if (
    drawing === null ||
    size === undefined ||
    !(view === "" || view === "none") ||
    !PLACE.test(style.objectPosition) ||
    (drawing.view === null && style.objectFit !== "fill")
  ) {
    return null;
  }

  const scheme = drawing.dark === null ? "light" : schemeOf(style);

  if (scheme === null) {
    return null;
  }

  return {
    box,
    data: scheme === "dark" ? (drawing.dark ?? drawing.data) : drawing.data,
    position: style.objectPosition,
    strength: drawing.strength,
    blur: drawing.blur,
    size,
    stretch: stretchOf(drawing, "cover", box),
  };
};

const measured = async (img: HTMLImageElement): Promise<Size | null> => {
  const bitmap = await createImageBitmap(img);

  try {
    return bitmap.width > 0 && bitmap.height > 0
      ? [bitmap.width, bitmap.height]
      : null;
  } finally {
    bitmap.close();
  }
};

const sizeInto = async (
  sizing: Sizing,
  img: HTMLImageElement,
  release: () => void
): Promise<void> => {
  sizing.size = await measured(img).catch(() => null);
  release();

  const { wakes } = sizing;

  sizing.wakes = new Set();
  MEASURING.count -= 1;

  for (const wake of wakes) {
    wake();
  }

  if (MEASURING.count === 0) {
    for (const resolve of MEASURING.idle.splice(0)) {
      resolve();
    }
  }
};

const picturesBusy = (): boolean => MEASURING.count > 0;

const picturesIdle = async (): Promise<void> => {
  if (picturesBusy()) {
    await new NATIVE_PROMISE<void>((resolve) => {
      MEASURING.idle.push(resolve);
    });
  }
};

const roomFor = (): void => {
  for (const [url, known] of BITMAPS) {
    if (BITMAPS.size < MAX_BITMAPS) {
      return;
    }

    if (known.size !== undefined) {
      BITMAPS.delete(url);
    }
  }
};

const bitmapOf = (
  img: HTMLImageElement,
  wake?: () => void
): Size | null | undefined => {
  const url = img.currentSrc || img.src;
  const known = BITMAPS.get(url);

  if (known !== undefined) {
    if (known.size === undefined && wake !== undefined) {
      known.wakes.add(wake);
    }

    return known.size;
  }

  roomFor();

  const sizing: Sizing = { size: undefined, wakes: new Set() };
  const release = holdRechecks();

  if (wake !== undefined) {
    sizing.wakes.add(wake);
  }

  BITMAPS.set(url, sizing);
  MEASURING.count += 1;

  void sizeInto(sizing, img, release);

  return undefined;
};

const closable = (twin: Twin, now: number): boolean =>
  twin.bitmap !== null &&
  !isRead(twin.bitmap) &&
  (twin.used + REST_MS < now || twin.opened + TWIN_MS < now);

const roomToOpen = (now: number): boolean => {
  if (OPEN_TWINS.size < MAX_OPEN) {
    return true;
  }

  for (const twin of OPEN_TWINS) {
    if (closable(twin, now)) {
      OPEN_TWINS.delete(twin);
      twin.bitmap?.close();
      twin.bitmap = null;

      return true;
    }
  }

  return false;
};

const openNext = (): void => {
  while (TWIN_QUEUE.jobs.length > 0 && roomToOpen(performance.now())) {
    TWIN_QUEUE.jobs.shift()?.();
  }

  if (TWIN_QUEUE.jobs.length > 0 && TWIN_QUEUE.timer === 0) {
    TWIN_QUEUE.timer = window.setTimeout(() => {
      TWIN_QUEUE.timer = 0;
      openNext();
    }, REST_MS);
  }
};

const settleTwin = (twin: Twin, bitmap: ImageBitmap | null): void => {
  const { release, wakes } = twin;

  if (release === null) {
    bitmap?.close();

    return;
  }

  const now = performance.now();

  twin.bitmap = bitmap;
  twin.failed = bitmap === null;
  twin.opened = now;
  twin.release = null;
  twin.used = now;
  twin.wakes = new Set();
  release();

  if (bitmap === null) {
    OPEN_TWINS.delete(twin);
  }

  for (const wake of wakes) {
    wake();
  }

  openNext();
};

const fileOf = async (url: string, referrer: string): Promise<Blob | null> => {
  const bytes = await servedTwice(url, referrer).catch(() => null);

  return bytes === null ? null : new Blob([bytes]);
};

const openTwin = async (
  twin: Twin,
  url: string,
  referrer: string
): Promise<void> => {
  const timer = window.setTimeout(() => {
    settleTwin(twin, null);
  }, TWIN_MS);
  const file = twin.file ?? (await fileOf(url, referrer));
  const bitmap =
    file === null
      ? null
      : await createImageBitmap(file, {
          imageOrientation: "from-image",
        }).catch(() => null);

  clearTimeout(timer);
  twin.file = file;
  settleTwin(twin, bitmap);
};

const queueTwin = (twin: Twin, url: string, referrer: string): void => {
  twin.release = holdRechecks();

  TWIN_QUEUE.jobs.push(() => {
    OPEN_TWINS.add(twin);
    void openTwin(twin, url, referrer);
  });

  openNext();
};

const forgetTwin = (): void => {
  if (TWINS.size < MAX_TWINS) {
    return;
  }

  for (const [url, twin] of TWINS) {
    if (twin.bitmap === null && twin.release === null) {
      TWINS.delete(url);

      return;
    }
  }
};

const newTwin = (url: string): Twin => {
  const twin: Twin = {
    bitmap: null,
    failed: false,
    file: null,
    opened: 0,
    release: null,
    used: 0,
    wakes: new Set(),
  };

  forgetTwin();
  TWINS.set(url, twin);

  return twin;
};

const copyOf = (
  { referrer, url }: { referrer: string; url: string },
  bitmap: Size,
  wake: (() => void) | undefined
): ImageBitmap | "sampling" | null => {
  const twin = TWINS.get(url) ?? newTwin(url);

  if (twin.failed) {
    return null;
  }

  const copy = twin.bitmap;

  if (copy === null) {
    if (wake !== undefined) {
      twin.wakes.add(wake);
    }

    if (twin.release === null) {
      queueTwin(twin, url, referrer);
    }

    return "sampling";
  }

  twin.used = performance.now();

  return copy.width !== bitmap[0] || copy.height !== bitmap[1] ? null : copy;
};

const twinIn = (
  el: HTMLImageElement,
  bitmap: Size,
  place: { box: Box; reach: Box; style: CSSStyleDeclaration },
  wake: (() => void) | undefined
): Picture | "sampling" | null => {
  if (place.style.imageOrientation !== "from-image") {
    return null;
  }

  const stamp = `${el.currentSrc}|twin`;
  const sides: Sides = {
    natural: [el.naturalWidth, el.naturalHeight],
    tall: bitmap[1],
    wide: bitmap[0],
  };
  const kept = KEPT.get(el)?.get(tokenOf(sides, place, stamp));

  if (kept !== undefined) {
    return kept === "tainted" ? null : kept;
  }

  const copy = copyOf(
    { referrer: el.referrerPolicy, url: el.currentSrc },
    bitmap,
    wake
  );

  if (copy === null || copy === "sampling") {
    return copy;
  }

  const copied = frameIn(el, { image: copy, ...sides }, place, stamp);

  return copied === "tainted" ? null : copied;
};

const pictureIn = (
  el: Element,
  box: Box,
  style: CSSStyleDeclaration,
  reach: Box,
  wake?: () => void
): Picture | Drawn | "blank" | "loading" | "sampling" | null => {
  if (!(el instanceof HTMLImageElement)) {
    return null;
  }

  if (!el.complete) {
    return el.naturalWidth === 0 && el.alt === "" ? "blank" : "loading";
  }

  if (el.naturalWidth === 0 || el.naturalHeight === 0 || el.currentSrc === "") {
    return null;
  }

  const still = stillAt(el.currentSrc);

  if (still === false) {
    return drawnIn(el.currentSrc, box, style);
  }

  if (still === undefined) {
    return stillLoading(el.currentSrc) ? "loading" : null;
  }

  const bitmap = bitmapOf(el, wake);

  if (bitmap === undefined || bitmap === null) {
    return bitmap === undefined ? "sampling" : null;
  }

  const place = { box, reach, style };
  const picture = frameIn(
    el,
    {
      image: el,
      natural: [el.naturalWidth, el.naturalHeight],
      tall: bitmap[1],
      turned:
        style.transform !== "none" ||
        style.scale !== "none" ||
        style.rotate !== "none",
      wide: bitmap[0],
    },
    place,
    el.currentSrc
  );

  return picture === "tainted" ? twinIn(el, bitmap, place, wake) : picture;
};

export type { Bounds, Box, Cut, Drawn, Levels, Picture, Size, Source };
export {
  stretchOf,
  bitmapOf,
  copyOf,
  dropScratch,
  encoded,
  frameIn,
  framed,
  grown,
  mixOf,
  objectOf,
  pictureIn,
  pictureMark,
  picturesBusy,
  picturesIdle,
  placedIn,
  reachOf,
  regionOf,
  rimAt,
  sampled,
  see,
  scratch,
};
