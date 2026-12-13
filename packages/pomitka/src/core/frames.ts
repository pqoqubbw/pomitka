import { DOC } from "./doc";
import { holdRechecks } from "./later";
import { NATIVE_PROMISE } from "./native";
import {
  encoded,
  framed,
  objectOf,
  regionOf,
  sampled,
  scratch,
} from "./picture";
import type { Bounds, Box, Picture } from "./picture";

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

type Watch = {
  canvas: HTMLCanvasElement;
  object: Box;
  span: Span;
  region: Box;
  box: Box;
  token: string;
  state: "sampling" | "done" | "failed";
  sign: number | null;
  moving: boolean;
  tones: Tones | null;
  samples: number;
  since: number;
  grew: number;
  born: number;
  seen: number;
  checked: number;
  turn: number;
  tries: number;
  picture: Picture | null;
  wakes: Map<Element, () => void>;
  release: (() => void) | null;
};

type Held = { watches: Map<string, Watch>; checked: number };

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

const HEADROOM = 3;

const BLANK_MS = 1500;

const GIVE_UP = 5000;

const CHECK_MS = 1000;

const RETRY_MS = 5000;

const MAX_TRIES = 3;

const MIN_SAMPLES = 3;

const MAX_WATCHES = 64;

const MAX_SNAP = 4_194_304;

const PROBE = 256;

const SIGN_BASE = 257;

const SIGN_PRIME = 4_294_967_291;

const CHANNELS = [0, 1, 2] as const;

const HELD = new WeakMap<HTMLCanvasElement, Held>();

const ACTIVE = new Set<Watch>();

const TRAILING = new Set<Watch>();

const LOOP = { cost: 0, timer: 0 };

const IDLE: (() => void)[] = [];

const grown = (box: Box, by: number): Box => ({
  height: box.height + by * 2,
  left: box.left - by,
  top: box.top - by,
  width: box.width + by * 2,
});

const within = (value: number, most: number): number =>
  Math.max(0, Math.min(most, value));

const spanOf = (canvas: HTMLCanvasElement, object: Box, region: Box): Span => {
  const sx = canvas.width / object.width;
  const sy = canvas.height / object.height;

  return {
    x0: within(Math.floor((region.left - 1 - object.left) * sx), canvas.width),
    x1: within(
      Math.ceil((region.left + region.width + 1 - object.left) * sx),
      canvas.width
    ),
    y0: within(Math.floor((region.top - 1 - object.top) * sy), canvas.height),
    y1: within(
      Math.ceil((region.top + region.height + 1 - object.top) * sy),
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

const snapOf = (canvas: HTMLCanvasElement, span: Span): Snap | null => {
  const wide = span.x1 - span.x0;
  const tall = span.y1 - span.y0;

  if (wide <= 0 || tall <= 0 || wide * tall > MAX_SNAP) {
    return null;
  }

  try {
    const shots = ["#000", "#fff"].map((fill) => {
      const paint = scratch(wide, tall);

      if (paint === null) {
        return null;
      }

      paint.imageSmoothingEnabled = false;
      paint.fillStyle = fill;
      paint.fillRect(0, 0, wide, tall);
      paint.drawImage(canvas, span.x0, span.y0, wide, tall, 0, 0, wide, tall);

      return paint.getImageData(0, 0, wide, tall).data;
    });
    const [black, white] = shots;

    return black === null ||
      black === undefined ||
      white === null ||
      white === undefined
      ? null
      : { black, span, white };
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
  const tones: Tones = {
    high: [0, 0, 0],
    low: [BYTE, BYTE, BYTE],
    over: [0, 0, 0],
    under: [BYTE, BYTE, BYTE],
  };
  let sign = 0;

  for (let y = part.y0; y < part.y1; y += 1) {
    for (let x = part.x0; x < part.x1; x += 1) {
      const from = ((y - span.y0) * wide + (x - span.x0)) * 4;

      for (const channel of CHANNELS) {
        const dark = black[from + channel] ?? 0;
        const light = white[from + channel] ?? 0;

        tones.low[channel] = Math.min(tones.low[channel] ?? 0, dark);
        tones.high[channel] = Math.max(tones.high[channel] ?? 0, dark);
        tones.under[channel] = Math.min(tones.under[channel] ?? 0, light);
        tones.over[channel] = Math.max(tones.over[channel] ?? 0, light);
        sign = (sign * SIGN_BASE + dark * (BYTE + 1) + light + 1) % SIGN_PRIME;
      }
    }
  }

  return {
    inked:
      tones.high.some((value) => value > 0) ||
      tones.under.some((value) => value < BYTE),
    sign,
    tones,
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

const roomy = (tones: Tones): Tones => ({
  high: tones.high.map((value) => Math.min(BYTE, value + HEADROOM)),
  low: tones.low.map((value) => Math.max(0, value - HEADROOM)),
  over: tones.over.map((value) => Math.min(BYTE, value + HEADROOM)),
  under: tones.under.map((value) => Math.max(0, value - HEADROOM)),
});

const exceeds = (a: Tones, b: Tones): boolean =>
  CHANNELS.some(
    (at) =>
      (b.high[at] ?? 0) > (a.high[at] ?? 0) ||
      (b.low[at] ?? 0) < (a.low[at] ?? 0) ||
      (b.over[at] ?? 0) > (a.over[at] ?? 0) ||
      (b.under[at] ?? 0) < (a.under[at] ?? 0)
  );

const lightest = (
  high: readonly number[],
  over: readonly number[]
): number[] => {
  const top = high.map((value) => Math.min(BYTE, value + 1));
  const cap = over.map((value) => Math.min(BYTE, value + 1));
  const room = BYTE - Math.max(...top);
  const gap = Math.max(
    0,
    Math.min(room, Math.max(...cap.map((value, at) => value - (top[at] ?? 0))))
  );
  const alpha = BYTE - gap;

  return [
    ...top.map((value, at) =>
      alpha === 0
        ? 0
        : Math.min(
            BYTE,
            Math.ceil((Math.max(value, (cap[at] ?? 0) - gap) * BYTE) / alpha)
          )
    ),
    alpha,
  ];
};

const darkest = (
  low: readonly number[],
  under: readonly number[]
): number[] => {
  const floor = low.map((value) => Math.max(0, value - 1));
  const base = under.map((value) => Math.max(0, value - 1));
  const gap = Math.max(
    0,
    Math.min(...base.map((value, at) => value - (floor[at] ?? 0)))
  );
  const alpha = BYTE - gap;

  return [
    ...floor.map((value) =>
      alpha === 0 ? 0 : Math.floor((value * BYTE) / alpha)
    ),
    alpha,
  ];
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

const flat = (watch: Watch, seen: Tones): Picture | null => {
  const tones = roomy(seen);

  return pictured(
    watch,
    encoded(new Uint8ClampedArray(darkest(tones.low, tones.under)), 1, 1),
    encoded(new Uint8ClampedArray(lightest(tones.high, tones.over)), 1, 1)
  );
};

const triple = (data: Uint8ClampedArray, at: number): number[] => [
  data[at] ?? 0,
  data[at + 1] ?? 0,
  data[at + 2] ?? 0,
];

const exact = (watch: Watch, black: Bounds, white: Bounds): Picture | null => {
  const { height, width } = watch.region;
  const low = new Uint8ClampedArray(width * height * 4);
  const high = new Uint8ClampedArray(width * height * 4);

  for (let at = 0; at < low.length; at += 4) {
    low.set(darkest(triple(black.low, at), triple(white.low, at)), at);
    high.set(lightest(triple(black.high, at), triple(white.high, at)), at);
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
    { fill: null, image: sheet, tall, wide },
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
  const white = black === null ? null : boundsIn(watch, snap, snap.white);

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

const sample = (watch: Watch, snap: Snap, print: Print): void => {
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
    finish(watch, still(watch, snap));
  }
};

const trail = (watch: Watch, print: Print): void => {
  if (!watch.moving && print.sign !== watch.sign) {
    watch.moving = true;
    watch.tones = merged(watch.tones, print.tones);
    TRAILING.delete(watch);
    start(watch);
  } else if (
    watch.moving &&
    watch.tones !== null &&
    exceeds(roomy(watch.tones), print.tones)
  ) {
    watch.tones = merged(watch.tones, print.tones);
    watch.turn += 1;
    watch.picture = flat(watch, watch.tones);
    woken(watch);
  }
};

const shoot = (canvas: HTMLCanvasElement, watches: readonly Watch[]): void => {
  const snap = snapOf(canvas, around(watches.map((watch) => watch.span)));

  if (snap === null) {
    for (const watch of watches) {
      finish(watch, null);
    }

    return;
  }

  const prints = watches.map((watch) => printOf(snap, watch.span));
  const sure = prints.some((print) => print.inked) || drawnAnywhere(canvas);
  const now = performance.now();

  for (const [at, watch] of watches.entries()) {
    const print = prints[at];

    if (watch.state === "done") {
      if (sure && print !== undefined) {
        trail(watch, print);
      }
    } else if (sure && print !== undefined) {
      sample(watch, snap, print);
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
    const watches = all.filter((watch) => due(watch, from));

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
      Math.max(ACTIVE.size > 0 ? GAP : TRAIL_GAP, LOOP.cost * 2)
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

const stale = (watch: Watch, print: Print): boolean =>
  watch.moving
    ? watch.tones !== null && exceeds(roomy(watch.tones), print.tones)
    : print.sign !== watch.sign;

const recheck = (canvas: HTMLCanvasElement, held: Held): void => {
  const now = performance.now();
  const done = [...held.watches.values()].filter(
    (watch) => watch.state === "done"
  );

  if (now - held.checked < CHECK_MS || done.length === 0) {
    return;
  }

  held.checked = now;

  const snap = snapOf(canvas, around(done.map((watch) => watch.span)));
  const prints =
    snap === null ? [] : done.map((watch) => printOf(snap, watch.span));

  if (!(prints.some((print) => print.inked) || drawnAnywhere(canvas))) {
    return;
  }

  for (const [at, watch] of done.entries()) {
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
    held = { checked: 0, watches: new Map() };
    HELD.set(canvas, held);
  }

  return held;
};

const watchOf = (
  { watches }: Held,
  token: string,
  make: () => Watch
): Watch | null => {
  const known = watches.get(token);

  if (known !== undefined) {
    return known;
  }

  if (watches.size >= MAX_WATCHES) {
    for (const [key, watch] of watches) {
      if (watch.state !== "sampling") {
        watches.delete(key);
      }
    }
  }

  if (watches.size >= MAX_WATCHES) {
    return null;
  }

  const watch = make();

  watches.set(token, watch);
  start(watch);

  return watch;
};

const framesIn = (
  canvas: HTMLCanvasElement,
  { box, reach, style }: { box: Box; reach: Box; style: CSSStyleDeclaration },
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
  ].join("|");
  const watch = watchOf(held, token, () => ({
    born: 0,
    box: inner,
    canvas,
    checked: 0,
    grew: 0,
    moving: false,
    object,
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

  watch.wakes.set(text, wake);

  return watch.state === "sampling" ? "sampling" : watch.picture;
};

const framesBusy = (): boolean => ACTIVE.size > 0;

const framesIdle = async (): Promise<void> => {
  if (framesBusy()) {
    await new NATIVE_PROMISE<void>((resolve) => {
      IDLE.push(resolve);
    });
  }
};

export { framesBusy, framesIdle, framesIn };
