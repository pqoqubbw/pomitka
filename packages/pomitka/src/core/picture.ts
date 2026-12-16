import { DOC } from "./doc";
import { holdRechecks } from "./later";
import { drawingAt, stillAt, stillLoading } from "./pixels";
import { freshPaint } from "./scratch";
import type { Paint } from "./scratch";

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
  sigma: number;
};

type Overshoot = { share: number; levels: number };

type Twin = {
  img: HTMLImageElement;
  state: "loading" | "ready" | "failed";
  wakes: Set<() => void>;
};

type Cut = { left: boolean; top: boolean; right: boolean; bottom: boolean };

type Source = {
  image: CanvasImageSource;
  wide: number;
  tall: number;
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

const KEPT = new WeakMap<Element, Map<string, Picture | "tainted" | null>>();

const MARK: { url: string | null | undefined } = { url: undefined };

const TWINS = new Map<string, Twin>();

const MAX_TWINS = 16;

const TWIN_MS = 8000;

const SCALED_FITS: ReadonlySet<string> = new Set(["contain", "cover", "fill"]);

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

const encoded = (
  data: Uint8ClampedArray<ArrayBuffer>,
  width: number,
  height: number
): string | null => {
  try {
    const canvas = DOC.createTag(document, "canvas");

    canvas.width = width;
    canvas.height = height;

    const paint = canvas.getContext("2d");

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

const objectOf = (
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

  return left <= box.left + SLIP &&
    top <= box.top + SLIP &&
    left + width >= box.left + box.width - SLIP &&
    top + height >= box.top + box.height - SLIP
    ? { height, left, top, width }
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
    SCRATCH.paint = null;

    return error instanceof DOMException && error.name === "SecurityError"
      ? "tainted"
      : null;
  }
};

type Lane = { data: Uint8ClampedArray; base: number; step: number };

type Spans = { low: Int32Array; high: Int32Array; first: number };

const QUEUE: { at: Int32Array } = { at: new Int32Array(256) };

const queueOf = (size: number): Int32Array => {
  if (QUEUE.at.length < size) {
    QUEUE.at = new Int32Array(size * 2);
  }

  return QUEUE.at;
};

const slide = (from: Lane, to: Lane, spans: Spans, sign: number): void => {
  const { base, data, step } = from;
  const count = spans.low.length;
  const queue = queueOf((spans.high[count - 1] ?? 0) - spans.first + 1);
  let head = 0;
  let tail = 0;
  let next = 0;

  for (let at = 0; at < count; at += 1) {
    const end = (spans.high[at] ?? 0) - spans.first;

    for (; next <= end; next += 1) {
      const value = (data[base + next * step] ?? 0) * sign;

      while (
        tail > head &&
        (data[base + (queue[tail - 1] ?? 0) * step] ?? 0) * sign >= value
      ) {
        tail -= 1;
      }

      queue[tail] = next;
      tail += 1;
    }

    const start = (spans.low[at] ?? 0) - spans.first;

    while ((queue[head] ?? 0) < start) {
      head += 1;
    }

    to.data[to.base + at * to.step] =
      data[base + (queue[head] ?? 0) * step] ?? 0;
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

const foldedRows = (
  bounds: Bounds,
  spans: Spans,
  band: { data: Uint8ClampedArray; start: number; count: number; cols: number }
): void => {
  const width = spans.low.length;
  const row = {
    high: new Uint8ClampedArray(band.cols * STRIDE),
    low: new Uint8ClampedArray(band.cols * STRIDE),
  };

  for (let at = 0; at < band.count; at += 1) {
    const base = (band.start + at) * width * STRIDE;

    foldRow(band.data, at * band.cols * 4, band.cols, row);

    for (let channel = 0; channel < STRIDE - 1; channel += 1) {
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
  }
};

const across = (
  source: Source,
  xs: { low: Int32Array; high: Int32Array },
  rows: { from: number; count: number },
  sheer: boolean
): Bounds | "tainted" | null => {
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

  for (let start = 0; start < rows.count; start += band) {
    const count = Math.min(band, rows.count - start);
    const data = rowsIn(source, cols, { count, from: rows.from + start });

    if (data === null || data === "tainted") {
      return data;
    }

    if (!sheer && !solid(data)) {
      return null;
    }

    foldedRows({ high, low }, spans, {
      cols: cols.count,
      count,
      data,
      start,
    });
  }

  return { high, low };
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
  lines: Bounds,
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

  for (let at = 0; at < step; at += 1) {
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

  for (let at = 0; at < width * height; at += 1) {
    for (let channel = 0; channel < STRIDE; channel += 1) {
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
  const object = objectOf(style, box, source.wide, source.tall);
  const region = regionOf(box, reach);
  const bounds =
    object === null || region === null
      ? null
      : sampled(source, object, region, true);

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
  el: Element,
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

const frameIn = (
  el: Element,
  source: Source,
  { box, reach, style }: { box: Box; reach: Box; style: CSSStyleDeclaration },
  stamp: string
): Picture | "tainted" | null => {
  const { frame, inner } = framed(box, reach);
  const token = [
    stamp,
    source.wide,
    source.tall,
    inner.left,
    inner.top,
    inner.width,
    inner.height,
    style.objectFit,
    style.objectPosition,
    frame.width,
    frame.height,
  ].join("|");

  return keptIn(el, token, () => drawn(source, inner, style, frame, token));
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
    (drawing.view === null && style.objectFit !== "fill") ||
    (drawing.blur > 0 && style.objectFit === "cover")
  ) {
    return null;
  }

  const [wide, tall] = drawing.view ?? [box.width, box.height];

  return {
    box,
    data: drawing.data,
    position: style.objectPosition,
    strength: drawing.strength,
    sigma: drawing.blur * Math.max(box.width / wide, box.height / tall),
    size,
  };
};

const twinOf = (url: string, referrer: string): Twin => {
  const known = TWINS.get(url);

  if (known !== undefined) {
    return known;
  }

  if (TWINS.size >= MAX_TWINS) {
    TWINS.clear();
  }

  const img = DOC.createTag(document, "img");
  const twin: Twin = { img, state: "loading", wakes: new Set() };
  const release = holdRechecks();

  const settle = (state: Twin["state"]): void => {
    if (twin.state !== "loading") {
      return;
    }

    twin.state = state;
    release();

    const { wakes } = twin;

    twin.wakes = new Set();

    for (const wake of wakes) {
      wake();
    }
  };

  img.addEventListener("load", () => {
    settle("ready");
  });

  img.addEventListener("error", () => {
    settle("failed");
  });

  window.setTimeout(() => {
    settle("failed");
  }, TWIN_MS);

  img.crossOrigin = "anonymous";
  img.referrerPolicy = referrer;
  img.src = url;
  TWINS.set(url, twin);

  return twin;
};

const sameImage = (
  twin: HTMLImageElement,
  el: HTMLImageElement,
  style: CSSStyleDeclaration
): boolean => {
  const { naturalHeight: tall, naturalWidth: wide } = el;

  if (twin.naturalWidth === wide && twin.naturalHeight === tall) {
    return true;
  }

  const scale = twin.naturalWidth / wide;

  return (
    SCALED_FITS.has(style.objectFit) &&
    Math.abs(twin.naturalHeight - tall * scale) <= scale
  );
};

const twinIn = (
  el: HTMLImageElement,
  place: { box: Box; reach: Box; style: CSSStyleDeclaration },
  wake: (() => void) | undefined
): Picture | "sampling" | null => {
  if (place.style.imageOrientation !== "from-image") {
    return null;
  }

  const twin = twinOf(el.currentSrc, el.referrerPolicy);

  if (twin.state === "loading") {
    if (wake !== undefined) {
      twin.wakes.add(wake);
    }

    return "sampling";
  }

  const { img } = twin;

  if (twin.state === "failed" || !sameImage(img, el, place.style)) {
    return null;
  }

  const copied = frameIn(
    img,
    { image: img, tall: img.naturalHeight, wide: img.naturalWidth },
    place,
    `${el.currentSrc}|twin`
  );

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

  const place = { box, reach, style };
  const picture = frameIn(
    el,
    {
      image: el,
      tall: el.naturalHeight,
      turned:
        style.transform !== "none" ||
        style.scale !== "none" ||
        style.rotate !== "none",
      wide: el.naturalWidth,
    },
    place,
    el.currentSrc
  );

  return picture === "tainted" ? twinIn(el, place, wake) : picture;
};

export type { Bounds, Box, Cut, Drawn, Levels, Picture, Source };
export {
  encoded,
  frameIn,
  framed,
  grown,
  mixOf,
  objectOf,
  pictureIn,
  pictureMark,
  reachOf,
  regionOf,
  sampled,
  scratch,
};
