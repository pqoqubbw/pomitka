import { DOC } from "./doc";
import { holdRechecks } from "./later";
import { indexed, NATIVE_PROMISE } from "./native";
import {
  encoded,
  framed,
  grown,
  objectOf,
  reachOf,
  regionOf,
  sampled,
  scratch,
} from "./picture";
import type { Bounds, Box, Picture } from "./picture";
import { signed } from "./sign";

type Span = { x0: number; y0: number; x1: number; y1: number };

type Snap = {
  span: Span;
  black: Uint8ClampedArray<ArrayBuffer>;
  white: Uint8ClampedArray<ArrayBuffer>;
};

type Tones = {
  low: number[];
  high: number[];
  under: number[];
  over: number[];
};

type Print = { sign: number; tones: Tones; inked: boolean };

type Tiles = {
  span: Span;
  cols: number;
  low: Uint8Array;
  high: Uint8Array;
  under: Uint8Array;
  over: Uint8Array;
};

type Watch = {
  canvas: HTMLCanvasElement;
  object: Box;
  span: Span;
  region: Box;
  box: Box;
  token: string;
  flat: boolean;
  open: boolean;
  state: "sampling" | "done" | "failed";
  sign: number | null;
  moving: boolean;
  tones: Tones | null;
  samples: number;
  since: number;
  grew: number;
  asked: number;
  born: number;
  seen: number;
  checked: number;
  turn: number;
  tries: number;
  picture: Picture | null;
  wakes: Map<Element, () => void>;
  release: (() => void) | null;
};

type Held = {
  asks: WeakMap<Element, number>;
  checked: number;
  watches: Map<string, Watch>;
};

const BYTE = 255;

const MARGIN = 4;

const GAP = 100;

const STILL_MS = 1000;

const MOVING_MS = 2000;

const QUIET_MS = 1000;

const MOVING_MAX = 4000;

const TRAIL_MS = 60_000;

const TRAIL_SOON = 10_000;

const TRAIL_GAP = 500;

const TRAIL_SLOW = 2000;

const TRAIL_REST = 10;

const TILE = 8;

const HEADROOM = 3;

const BLANK_MS = 1500;

const GIVE_UP = 5000;

const CHECK_MS = 1000;

const RETRY_MS = 5000;

const MAX_TRIES = 3;

const MIN_SAMPLES = 3;

const MAX_WATCHES = 64;

const MAX_FLAT = 1024;

const LEFT_MS = 1000;

const MAX_SNAP = 4_194_304;

const TRAIL_SNAP = 524_288;

const PROBE = 256;

const RADIX = BYTE + 1;

const CHANNELS = [0, 1, 2] as const;

const packed = (a: number, b: number, c: number): number =>
  (a * RADIX + b) * RADIX + c;

const HELD = new WeakMap<HTMLCanvasElement, Held>();

const TURNS = new WeakMap<HTMLCanvasElement, number>();

const OPAQUE = new WeakSet<HTMLCanvasElement>();

const ACTIVE = new Set<Watch>();

const TRAILING = new Set<Watch>();

const LOOP = { cost: 0, timer: 0 };

const IDLE: (() => void)[] = [];

const within = (value: number, most: number): number =>
  Math.max(0, Math.min(most, value));

const spanOf = (canvas: HTMLCanvasElement, object: Box, region: Box): Span => {
  const sx = canvas.width / object.width;
  const sy = canvas.height / object.height;
  const reach = reachOf(sx, sy) + 1;

  return {
    x0: within(
      Math.floor((region.left - 1 - object.left) * sx) - reach,
      canvas.width
    ),
    x1: within(
      Math.ceil((region.left + region.width + 1 - object.left) * sx) + reach,
      canvas.width
    ),
    y0: within(
      Math.floor((region.top - 1 - object.top) * sy) - reach,
      canvas.height
    ),
    y1: within(
      Math.ceil((region.top + region.height + 1 - object.top) * sy) + reach,
      canvas.height
    ),
  };
};

const around = (spans: readonly Span[]): Span => ({
  x0: Math.min(...spans.map((span) => span.x0)),
  x1: Math.max(...spans.map((span) => span.x1)),
  y0: Math.min(...spans.map((span) => span.y0)),
  y1: Math.max(...spans.map((span) => span.y1)),
});

const shotIn = (
  canvas: HTMLCanvasElement,
  span: Span,
  fill: string | null
): Uint8ClampedArray<ArrayBuffer> | null => {
  const wide = span.x1 - span.x0;
  const tall = span.y1 - span.y0;
  const paint = scratch(wide, tall);

  if (paint === null) {
    return null;
  }

  paint.imageSmoothingEnabled = false;

  if (fill !== null) {
    paint.fillStyle = fill;
    paint.fillRect(0, 0, wide, tall);
  }

  paint.drawImage(canvas, span.x0, span.y0, wide, tall, 0, 0, wide, tall);

  return paint.getImageData(0, 0, wide, tall).data;
};

const solid = (data: Uint8ClampedArray): boolean => {
  for (let at = 3; at < data.length; at += 4) {
    if (data[at] !== BYTE) {
      return false;
    }
  }

  return true;
};

const alike = (a: Uint8ClampedArray, b: Uint8ClampedArray): boolean => {
  for (let at = 0; at < a.length; at += 1) {
    if (a[at] !== b[at]) {
      return false;
    }
  }

  return true;
};

const snapOf = (canvas: HTMLCanvasElement, span: Span): Snap | null => {
  const wide = span.x1 - span.x0;
  const tall = span.y1 - span.y0;

  if (wide <= 0 || tall <= 0 || wide * tall > MAX_SNAP) {
    return null;
  }

  try {
    if (OPAQUE.has(canvas)) {
      const raw = shotIn(canvas, span, null);

      if (raw === null) {
        return null;
      }

      if (solid(raw)) {
        return { black: raw, span, white: raw };
      }

      OPAQUE.delete(canvas);
    }

    const black = shotIn(canvas, span, "#000");
    const white = black === null ? null : shotIn(canvas, span, "#fff");

    if (black === null || white === null) {
      return null;
    }

    if (alike(black, white)) {
      OPAQUE.add(canvas);
    }

    return { black, span, white };
  } catch {
    return null;
  }
};

const drawnAnywhere = (canvas: HTMLCanvasElement): boolean => {
  const scale = Math.min(1, PROBE / Math.max(canvas.width, canvas.height));
  const wide = Math.max(1, Math.ceil(canvas.width * scale));
  const tall = Math.max(1, Math.ceil(canvas.height * scale));

  try {
    const probe = DOC.createTag(document, "canvas");

    probe.width = wide;
    probe.height = tall;

    const paint = probe.getContext("2d", { willReadFrequently: true });

    if (paint === null) {
      return false;
    }

    paint.imageSmoothingQuality = "high";
    paint.drawImage(canvas, 0, 0, wide, tall);

    const { data } = paint.getImageData(0, 0, wide, tall);

    for (let at = 3; at < data.length; at += 4) {
      if ((data[at] ?? 0) > 0) {
        return true;
      }
    }

    return false;
  } catch {
    return false;
  }
};

const printOf = ({ black, span, white }: Snap, part: Span): Print => {
  const wide = span.x1 - span.x0;
  let low0 = BYTE;
  let low1 = BYTE;
  let low2 = BYTE;
  let under0 = BYTE;
  let under1 = BYTE;
  let under2 = BYTE;
  let high0 = 0;
  let high1 = 0;
  let high2 = 0;
  let over0 = 0;
  let over1 = 0;
  let over2 = 0;
  let sign = 0;

  for (let y = part.y0; y < part.y1; y += 1) {
    let from = ((y - span.y0) * wide + (part.x0 - span.x0)) * 4;

    for (let x = part.x0; x < part.x1; x += 1) {
      const dark0 = black[from] ?? 0;
      const dark1 = black[from + 1] ?? 0;
      const dark2 = black[from + 2] ?? 0;
      const light0 = white[from] ?? 0;
      const light1 = white[from + 1] ?? 0;
      const light2 = white[from + 2] ?? 0;

      low0 = Math.min(low0, dark0);
      low1 = Math.min(low1, dark1);
      low2 = Math.min(low2, dark2);
      high0 = Math.max(high0, dark0);
      high1 = Math.max(high1, dark1);
      high2 = Math.max(high2, dark2);
      under0 = Math.min(under0, light0);
      under1 = Math.min(under1, light1);
      under2 = Math.min(under2, light2);
      over0 = Math.max(over0, light0);
      over1 = Math.max(over1, light1);
      over2 = Math.max(over2, light2);
      sign = signed(sign, packed(dark0, dark1, dark2));
      sign = signed(sign, packed(light0, light1, light2));
      from += 4;
    }
  }

  return {
    inked:
      high0 > 0 ||
      high1 > 0 ||
      high2 > 0 ||
      under0 < BYTE ||
      under1 < BYTE ||
      under2 < BYTE,
    sign,
    tones: {
      high: [high0, high1, high2],
      low: [low0, low1, low2],
      over: [over0, over1, over2],
      under: [under0, under1, under2],
    },
  };
};

const merged = (a: Tones | null, b: Tones): Tones =>
  a === null
    ? b
    : {
        high: a.high.map((value, at) => Math.max(value, b.high[at] ?? 0)),
        low: a.low.map((value, at) => Math.min(value, b.low[at] ?? 0)),
        over: a.over.map((value, at) => Math.max(value, b.over[at] ?? 0)),
        under: a.under.map((value, at) => Math.min(value, b.under[at] ?? 0)),
      };

const joined = (a: Print, b: Print): Print => ({
  inked: a.inked || b.inked,
  sign: signed(a.sign, b.sign),
  tones: merged(a.tones, b.tones),
});

const unseen = (): Print => ({
  inked: false,
  sign: 0,
  tones: {
    high: [0, 0, 0],
    low: [BYTE, BYTE, BYTE],
    over: [0, 0, 0],
    under: [BYTE, BYTE, BYTE],
  },
});

const tilesOf = ({ black, span, white }: Snap): Tiles => {
  const wide = span.x1 - span.x0;
  const tall = span.y1 - span.y0;
  const cols = Math.ceil(wide / TILE);
  const size = cols * Math.ceil(tall / TILE) * 3;
  const low = new Uint8Array(size).fill(BYTE);
  const high = new Uint8Array(size);
  const under = new Uint8Array(size).fill(BYTE);
  const over = new Uint8Array(size);

  for (let y = 0; y < tall; y += 1) {
    const row = Math.floor(y / TILE) * cols;
    let from = y * wide * 4;

    for (let x = 0; x < wide; x += 1) {
      const to = (row + Math.floor(x / TILE)) * 3;

      for (let channel = 0; channel < 3; channel += 1) {
        const dark = black[from + channel] ?? 0;
        const light = white[from + channel] ?? 0;
        const at = to + channel;

        low[at] = Math.min(low[at] ?? 0, dark);
        high[at] = Math.max(high[at] ?? 0, dark);
        under[at] = Math.min(under[at] ?? 0, light);
        over[at] = Math.max(over[at] ?? 0, light);
      }

      from += 4;
    }
  }

  return { cols, high, low, over, span, under };
};

const pooled = (first: Tiles, second: Tiles): Tiles | null =>
  first.cols === second.cols && first.low.length === second.low.length
    ? {
        cols: first.cols,
        high: first.high.map((tone, at) =>
          Math.max(tone, second.high[at] ?? 0)
        ),
        low: first.low.map((tone, at) => Math.min(tone, second.low[at] ?? 0)),
        over: first.over.map((tone, at) =>
          Math.max(tone, second.over[at] ?? 0)
        ),
        span: first.span,
        under: first.under.map((tone, at) =>
          Math.min(tone, second.under[at] ?? 0)
        ),
      }
    : null;

const coarse = (tiles: Tiles, part: Span): Print => {
  const { cols, span } = tiles;
  const print = unseen();
  const { tones } = print;
  const to = {
    x: Math.ceil((part.x1 - span.x0) / TILE),
    y: Math.ceil((part.y1 - span.y0) / TILE),
  };
  let { sign } = print;

  for (let y = Math.floor((part.y0 - span.y0) / TILE); y < to.y; y += 1) {
    for (let x = Math.floor((part.x0 - span.x0) / TILE); x < to.x; x += 1) {
      for (let channel = 0; channel < 3; channel += 1) {
        const at = (y * cols + x) * 3 + channel;
        const low = tiles.low[at] ?? 0;
        const high = tiles.high[at] ?? 0;
        const under = tiles.under[at] ?? 0;
        const over = tiles.over[at] ?? 0;

        tones.low[channel] = Math.min(tones.low[channel] ?? 0, low);
        tones.high[channel] = Math.max(tones.high[channel] ?? 0, high);
        tones.under[channel] = Math.min(tones.under[channel] ?? 0, under);
        tones.over[channel] = Math.max(tones.over[channel] ?? 0, over);

        sign = signed(sign, low * RADIX ** 3 + packed(high, under, over));
      }
    }
  }

  print.sign = sign;

  print.inked =
    tones.high.some((value) => value > 0) ||
    tones.under.some((value) => value < BYTE);

  return print;
};

const bandsOf = (span: Span, most: number): Span[] => {
  const rows = Math.max(1, Math.floor(most / Math.max(1, span.x1 - span.x0)));
  const bands: Span[] = [];

  for (let top = span.y0; top < span.y1; top += rows) {
    bands.push({ ...span, y0: top, y1: Math.min(span.y1, top + rows) });
  }

  return bands;
};

const cut = (span: Span, band: Span): Span | null => {
  const y0 = Math.max(span.y0, band.y0);
  const y1 = Math.min(span.y1, band.y1);

  return y1 > y0 && span.x1 > span.x0 ? { ...span, y0, y1 } : null;
};

type Shot = { prints: Print[]; whole: Snap | null };

const ranged = (watch: Watch): boolean => watch.flat || watch.moving;

const drifting = (watches: readonly Watch[]): boolean =>
  watches.every(
    (watch) => watch.state === "done" && ranged(watch) && TRAILING.has(watch)
  );

const nextOf = (canvas: HTMLCanvasElement, bands: readonly Span[]): Span[] => {
  const turn = TURNS.get(canvas) ?? 0;
  const band = bands[turn % bands.length];

  TURNS.set(canvas, turn + 1);

  return band === undefined ? [] : [band];
};

const shotOf = (
  canvas: HTMLCanvasElement,
  watches: readonly Watch[]
): Shot | null => {
  const span = around(watches.map((watch) => watch.span));
  const bands = drifting(watches)
    ? nextOf(canvas, bandsOf(span, TRAIL_SNAP))
    : bandsOf(span, MAX_SNAP);
  const prints = watches.map(() => unseen());
  let whole: Snap | null = null;

  for (const band of bands) {
    const snap = snapOf(canvas, band);

    if (snap === null) {
      return null;
    }

    const tiles = watches.some((watch) => watch.flat) ? tilesOf(snap) : null;

    whole = bands.length === 1 ? snap : null;

    for (const [at, watch] of indexed(watches)) {
      const part = cut(watch.span, band);
      const print = prints[at];

      if (part !== null && print !== undefined) {
        prints[at] = joined(
          print,
          tiles !== null && watch.flat
            ? coarse(tiles, part)
            : printOf(snap, part)
        );
      }
    }
  }

  return bands.length === 0 ? null : { prints, whole };
};

const roomy = (tones: Tones, by = HEADROOM): Tones => ({
  high: tones.high.map((value) => Math.min(BYTE, value + by)),
  low: tones.low.map((value) => Math.max(0, value - by)),
  over: tones.over.map((value) => Math.min(BYTE, value + by)),
  under: tones.under.map((value) => Math.max(0, value - by)),
});

const exceeds = (a: Tones, b: Tones): boolean =>
  CHANNELS.some(
    (at) =>
      (b.high[at] ?? 0) > (a.high[at] ?? 0) ||
      (b.low[at] ?? 0) < (a.low[at] ?? 0) ||
      (b.over[at] ?? 0) > (a.over[at] ?? 0) ||
      (b.under[at] ?? 0) < (a.under[at] ?? 0)
  );

const lightestInto = (
  high: ArrayLike<number>,
  over: ArrayLike<number>,
  at: number,
  out: Uint8ClampedArray
): void => {
  const top0 = Math.min(BYTE, (high[at] ?? 0) + 1);
  const top1 = Math.min(BYTE, (high[at + 1] ?? 0) + 1);
  const top2 = Math.min(BYTE, (high[at + 2] ?? 0) + 1);
  const cap0 = Math.min(BYTE, (over[at] ?? 0) + 1);
  const cap1 = Math.min(BYTE, (over[at + 1] ?? 0) + 1);
  const cap2 = Math.min(BYTE, (over[at + 2] ?? 0) + 1);
  const room = BYTE - Math.max(top0, top1, top2);
  const gap = Math.max(
    0,
    Math.min(room, Math.max(cap0 - top0, cap1 - top1, cap2 - top2))
  );
  const alpha = BYTE - gap;
  const lift = (top: number, cap: number): number =>
    alpha === 0
      ? 0
      : Math.min(BYTE, Math.ceil((Math.max(top, cap - gap) * BYTE) / alpha));

  out[at] = lift(top0, cap0);
  out[at + 1] = lift(top1, cap1);
  out[at + 2] = lift(top2, cap2);
  out[at + 3] = alpha;
};

const darkestInto = (
  low: ArrayLike<number>,
  under: ArrayLike<number>,
  at: number,
  out: Uint8ClampedArray
): void => {
  const floor0 = Math.max(0, (low[at] ?? 0) - 1);
  const floor1 = Math.max(0, (low[at + 1] ?? 0) - 1);
  const floor2 = Math.max(0, (low[at + 2] ?? 0) - 1);
  const gap = Math.max(
    0,
    Math.min(
      Math.max(0, (under[at] ?? 0) - 1) - floor0,
      Math.max(0, (under[at + 1] ?? 0) - 1) - floor1,
      Math.max(0, (under[at + 2] ?? 0) - 1) - floor2
    )
  );
  const alpha = BYTE - gap;

  out[at] = alpha === 0 ? 0 : Math.floor((floor0 * BYTE) / alpha);
  out[at + 1] = alpha === 0 ? 0 : Math.floor((floor1 * BYTE) / alpha);
  out[at + 2] = alpha === 0 ? 0 : Math.floor((floor2 * BYTE) / alpha);
  out[at + 3] = alpha;
};

const pictured = (
  watch: Watch,
  low: string | null,
  high: string | null
): Picture | null =>
  low === null || high === null
    ? null
    : {
        ...watch.region,
        bounds: null,
        box: watch.box,
        high,
        low,
        sheer: true,
        token: `${watch.token}|${watch.turn}`,
      };

const shadesOf = (tones: Tones): [string | null, string | null] => {
  const low = new Uint8ClampedArray(4);
  const high = new Uint8ClampedArray(4);

  darkestInto(tones.low, tones.under, 0, low);
  lightestInto(tones.high, tones.over, 0, high);

  return [encoded(low, 1, 1), encoded(high, 1, 1)];
};

const CLEAR: Tones = {
  high: [0, 0, 0],
  low: [0, 0, 0],
  over: [BYTE, BYTE, BYTE],
  under: [BYTE, BYTE, BYTE],
};

const flat = (watch: Watch, seen: Tones): Picture | null => {
  const levels = watch.open ? merged(roomy(seen), CLEAR) : roomy(seen);
  const [low, high] = shadesOf(levels);
  const picture = pictured(watch, low, high);

  return picture === null ? null : { ...picture, levels };
};

const exact = (watch: Watch, black: Bounds, white: Bounds): Picture | null => {
  const { height, width } = watch.region;
  const low = new Uint8ClampedArray(width * height * 4);
  const high = new Uint8ClampedArray(width * height * 4);

  for (let at = 0; at < low.length; at += 4) {
    darkestInto(black.low, white.low, at, low);
    lightestInto(black.high, white.high, at, high);
  }

  return pictured(
    watch,
    encoded(low, width, height),
    encoded(high, width, height)
  );
};

const boundsIn = (
  watch: Watch,
  { span }: Snap,
  data: Uint8ClampedArray<ArrayBuffer>
): Bounds | null => {
  const { canvas, object, region } = watch;
  const wide = span.x1 - span.x0;
  const tall = span.y1 - span.y0;
  const sx = canvas.width / object.width;
  const sy = canvas.height / object.height;
  const sheet = DOC.createTag(document, "canvas");

  sheet.width = wide;
  sheet.height = tall;
  sheet.getContext("2d")?.putImageData(new ImageData(data, wide, tall), 0, 0);

  const bounds = sampled(
    {
      cut: {
        bottom: span.y1 < canvas.height,
        left: span.x0 > 0,
        right: span.x1 < canvas.width,
        top: span.y0 > 0,
      },
      image: sheet,
      smooth: true,
      tall,
      wide,
    },
    {
      height: tall / sy,
      left: object.left + span.x0 / sx,
      top: object.top + span.y0 / sy,
      width: wide / sx,
    },
    region
  );

  return bounds === "tainted" ? null : bounds;
};

const still = (watch: Watch, snap: Snap): Picture | null => {
  const black = boundsIn(watch, snap, snap.black);
  const white =
    black === null || snap.white === snap.black
      ? black
      : boundsIn(watch, snap, snap.white);

  return black === null || white === null ? null : exact(watch, black, white);
};

const woken = (watch: Watch): void => {
  for (const [text, wake] of watch.wakes) {
    if (text.isConnected) {
      wake();
    } else {
      watch.wakes.delete(text);
    }
  }
};

const finish = (watch: Watch, picture: Picture | null): void => {
  watch.state = picture === null ? "failed" : "done";
  watch.picture = picture;
  watch.seen = performance.now();
  ACTIVE.delete(watch);
  watch.release?.();
  watch.release = null;

  if (picture === null) {
    TRAILING.delete(watch);
  } else {
    TRAILING.add(watch);
  }

  woken(watch);

  if (ACTIVE.size === 0) {
    for (const idle of IDLE.splice(0)) {
      idle();
    }
  }
};

const expired = (watch: Watch, now: number): boolean =>
  now - watch.born > (watch.samples === 0 ? BLANK_MS : GIVE_UP);

const rested = (watch: Watch, whole: Snap | null): Picture | null => {
  if (watch.flat) {
    return watch.tones === null ? null : flat(watch, watch.tones);
  }

  const snap = whole ?? snapOf(watch.canvas, watch.span);

  return snap === null ? null : still(watch, snap);
};

const sample = (watch: Watch, print: Print, whole: Snap | null): void => {
  const now = performance.now();

  if (watch.samples === 0) {
    watch.since = now;
  }

  if (watch.tones === null || exceeds(watch.tones, print.tones)) {
    watch.grew = now;
  }

  watch.moving ||= watch.sign !== null && watch.sign !== print.sign;
  watch.sign = print.sign;
  watch.tones = merged(watch.tones, print.tones);
  watch.samples += 1;

  const age = now - watch.since;

  if (watch.samples < MIN_SAMPLES) {
    if (now - watch.born > GIVE_UP) {
      finish(watch, null);
    }
  } else if (watch.moving) {
    if (
      age >= MOVING_MAX ||
      (age >= MOVING_MS && now - watch.grew >= QUIET_MS)
    ) {
      finish(watch, flat(watch, watch.tones));
    }
  } else if (age >= STILL_MS) {
    finish(watch, rested(watch, whole));
  }
};

const stale = (watch: Watch, print: Print): boolean =>
  ranged(watch)
    ? watch.tones !== null && exceeds(roomy(watch.tones), print.tones)
    : print.sign !== watch.sign;

const trail = (watch: Watch, print: Print): void => {
  if (!stale(watch, print)) {
    return;
  }

  if (watch.moving) {
    watch.tones = merged(watch.tones, print.tones);
    watch.turn += 1;

    watch.picture =
      watch.tones === null ? watch.picture : flat(watch, watch.tones);

    woken(watch);

    return;
  }

  watch.moving = !watch.flat;
  watch.tones = watch.flat ? null : merged(watch.tones, print.tones);
  TRAILING.delete(watch);
  start(watch);
};

const shoot = (canvas: HTMLCanvasElement, watches: readonly Watch[]): void => {
  const shot = shotOf(canvas, watches);

  if (shot === null) {
    for (const watch of watches) {
      finish(watch, null);
    }

    return;
  }

  const { prints, whole } = shot;
  const sure = prints.some((print) => print.inked) || drawnAnywhere(canvas);
  const now = performance.now();

  for (const [at, watch] of indexed(watches)) {
    const print = prints[at];

    if (watch.state === "done") {
      if (sure && print !== undefined) {
        trail(watch, print);
      }
    } else if (sure && print !== undefined) {
      sample(watch, print, whole);
    } else if (expired(watch, now)) {
      finish(watch, null);
    }
  }
};

const due = (watch: Watch, now: number): boolean =>
  ACTIVE.has(watch) ||
  now - watch.checked >=
    (now - watch.seen < TRAIL_SOON ? TRAIL_GAP : TRAIL_SLOW);

const grouped = (watches: Iterable<Watch>): Map<HTMLCanvasElement, Watch[]> => {
  const groups = new Map<HTMLCanvasElement, Watch[]>();

  for (const watch of watches) {
    const group = groups.get(watch.canvas) ?? [];

    group.push(watch);
    groups.set(watch.canvas, group);
  }

  return groups;
};

const tick = (): void => {
  const from = performance.now();

  LOOP.timer = 0;

  for (const watch of TRAILING) {
    if (from - watch.seen > TRAIL_MS) {
      TRAILING.delete(watch);
    }
  }

  for (const [canvas, all] of grouped([...ACTIVE, ...TRAILING])) {
    const ready = all.filter((watch) => due(watch, from));
    const fresh = ready.filter((watch) => !drifting([watch]));
    const rest =
      ready.length > 0 ? all.filter((watch) => drifting([watch])) : [];
    const watches = fresh.length > 0 ? fresh : rest;

    for (const watch of watches) {
      watch.checked = from;
    }

    try {
      if (watches.length > 0) {
        shoot(canvas, watches);
      }
    } catch {
      for (const watch of watches) {
        finish(watch, null);
      }
    }
  }

  LOOP.cost = performance.now() - from;
};

const plan = (): void => {
  if (ACTIVE.size + TRAILING.size > 0 && LOOP.timer === 0) {
    LOOP.timer = window.setTimeout(
      () => {
        requestAnimationFrame(() => {
          tick();
          plan();
        });
      },
      ACTIVE.size > 0
        ? Math.max(GAP, LOOP.cost * 2)
        : Math.max(TRAIL_GAP, LOOP.cost * TRAIL_REST)
    );
  }
};

const start = (watch: Watch): void => {
  const born = performance.now();

  watch.state = "sampling";
  watch.samples = 0;
  watch.born = born;
  watch.turn += 1;
  watch.tries += 1;
  watch.release = holdRechecks();
  TRAILING.delete(watch);
  ACTIVE.add(watch);

  window.setTimeout(() => {
    if (watch.state === "sampling" && watch.born === born) {
      finish(watch, null);
    }
  }, GIVE_UP * 2);

  plan();
};

const recheck = (canvas: HTMLCanvasElement, held: Held): void => {
  const now = performance.now();
  const done = [...held.watches.values()].filter(
    (watch) => watch.state === "done"
  );

  if (now - held.checked < CHECK_MS || done.length === 0) {
    return;
  }

  held.checked = now;

  const prints = shotOf(canvas, done)?.prints ?? [];

  if (!(prints.some((print) => print.inked) || drawnAnywhere(canvas))) {
    return;
  }

  for (const [at, watch] of indexed(done)) {
    const print = prints[at];

    if (print !== undefined && stale(watch, print)) {
      if (!watch.moving) {
        watch.tones = null;
      }

      start(watch);
    }
  }
};

const retry = (watch: Watch): void => {
  if (
    watch.tries < MAX_TRIES &&
    performance.now() - watch.born > RETRY_MS + GIVE_UP
  ) {
    watch.sign = null;
    watch.tones = null;
    watch.moving = false;
    start(watch);
  }
};

const heldOf = (canvas: HTMLCanvasElement): Held => {
  let held = HELD.get(canvas);

  if (held === undefined) {
    held = { asks: new WeakMap(), checked: 0, watches: new Map() };
    HELD.set(canvas, held);
  }

  return held;
};

const idle = (
  { asked, state, wakes }: Watch,
  asks: WeakMap<Element, number>,
  now: number
): boolean =>
  state !== "sampling" &&
  (now - asked > TRAIL_MS ||
    [...wakes.keys()].every(
      (text) => !text.isConnected || (asks.get(text) ?? 0) - asked > LEFT_MS
    ));

const roomFor = ({ asks, watches }: Held, even: boolean): boolean => {
  const same = [...watches].filter(([, watch]) => watch.flat === even);
  const most = even ? MAX_FLAT : MAX_WATCHES;

  if (same.length < most) {
    return true;
  }

  const now = performance.now();
  const gone = same.filter(([, watch]) => idle(watch, asks, now));

  for (const [token, watch] of gone) {
    watches.delete(token);
    TRAILING.delete(watch);
  }

  return same.length - gone.length < most;
};

const watchOf = (
  held: Held,
  token: string,
  even: boolean,
  make: () => Watch
): Watch | null => {
  const { watches } = held;
  const known = watches.get(token);

  if (known !== undefined) {
    return known;
  }

  if (!roomFor(held, even)) {
    return null;
  }

  const watch = make();

  watches.set(token, watch);
  start(watch);

  return watch;
};

type Shown = {
  box: Box;
  reach: Box;
  style: CSSStyleDeclaration;
  swept?: boolean;
  even?: boolean;
  kept?: boolean;
};

const framesIn = (
  canvas: HTMLCanvasElement,
  { box, even = false, kept = false, reach, style, swept = false }: Shown,
  text: Element,
  wake: () => void
): Picture | "sampling" | null => {
  if (canvas.width === 0 || canvas.height === 0) {
    return null;
  }

  const { frame, inner } = framed(box, reach);
  const object = objectOf(style, inner, canvas.width, canvas.height);
  const region = regionOf(inner, frame);
  const wide = regionOf(inner, grown(frame, MARGIN));

  if (object === null || region === null || wide === null) {
    return null;
  }

  const held = heldOf(canvas);
  const token = [
    canvas.width,
    canvas.height,
    inner.left,
    inner.top,
    inner.width,
    inner.height,
    style.objectFit,
    style.objectPosition,
    frame.width,
    frame.height,
    swept,
    even,
  ].join("|");
  const watch = watchOf(held, token, swept || even, () => ({
    asked: 0,
    born: 0,
    box: inner,
    canvas,
    checked: 0,
    flat: swept || even,
    grew: 0,
    moving: false,
    object,
    open: swept && region.width * region.height < frame.width * frame.height,
    picture: null,
    region,
    release: null,
    samples: 0,
    seen: 0,
    sign: null,
    since: 0,
    span: spanOf(canvas, object, wide),
    state: "sampling",
    token,
    tones: null,
    tries: 0,
    turn: 0,
    wakes: new Map(),
  }));

  if (watch === null) {
    return null;
  }

  if (watch.state === "done" && !TRAILING.has(watch)) {
    recheck(canvas, held);
  } else if (watch.state === "failed") {
    retry(watch);
  }

  watch.asked = performance.now();
  held.asks.set(text, watch.asked);
  watch.wakes.set(text, wake);

  if (watch.state === "sampling") {
    return kept && watch.picture !== null ? watch.picture : "sampling";
  }

  return watch.picture;
};

const framesBusy = (): boolean => ACTIVE.size > 0;

const framesIdle = async (): Promise<void> => {
  if (framesBusy()) {
    await new NATIVE_PROMISE<void>((resolve) => {
      IDLE.push(resolve);
    });
  }
};

const shadesIn = (
  tiles: Tiles,
  box: Box,
  slack: number
): [string, string] | null => {
  const [low, high] = shadesOf(
    roomy(
      coarse(tiles, {
        x0: box.left,
        x1: box.left + box.width,
        y0: box.top,
        y1: box.top + box.height,
      }).tones,
      slack
    )
  );

  return low === null || high === null ? null : [low, high];
};

export type { Snap, Tiles };
export {
  framesBusy,
  framesIdle,
  framesIn,
  LEFT_MS,
  MAX_SNAP,
  pooled,
  shadesIn,
  tilesOf,
};
