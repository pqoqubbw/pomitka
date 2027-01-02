import type { RuleContext } from "../types";
import { bare, isCanvas } from "./canvas-box";
import { DOC } from "./doc";
import { holdRechecks } from "./later";
import { WIN } from "./win";

type Frame = { drawn: Uint8Array; grown: number; tall: number; wide: number };

type Look = "blank" | "other" | "specks";

type State = "blank" | "falling" | "other" | "reading" | "resting";

type Sky = {
  asked: number;
  before: Uint8Array;
  gap: number;
  hits: Uint8Array;
  last: number;
  live: boolean;
  looks: number;
  odd: number;
  reads: number;
  release: (() => void) | null;
  state: State;
  still: number;
  tries: number;
  turns: number;
};

const CELL = 4;

const MAX_CELLS = 400_000;

const SPECK = 10;

const CLUMP = 16;

const MAX_CLUMPS = 0.1;

const MAX_DRAWN = 0.1;

const MAX_RESTING = 0.01;

const READS = 8;

const READ_MS = 300;

const MAX_LOOKS = 20;

const BLANK_TRIES = 6;

const STILL_READS = 2;

const MAX_ODD = 2;

const MAX_TURNS = 8;

const TRAIL_MS = 2000;

const REST_MS = 10_000;

const FORGET_MS = 60_000;

const ALPHA = 3;

const SKIES = new WeakMap<RuleContext, WeakMap<HTMLCanvasElement, Sky>>();

const BUSY = new WeakMap<RuleContext, Set<Sky>>();

const skiesOf = (ctx: RuleContext): WeakMap<HTMLCanvasElement, Sky> => {
  const known = SKIES.get(ctx) ?? new WeakMap<HTMLCanvasElement, Sky>();

  SKIES.set(ctx, known);

  return known;
};

const busyOf = (ctx: RuleContext): Set<Sky> => {
  const known = BUSY.get(ctx) ?? new Set<Sky>();

  BUSY.set(ctx, known);

  return known;
};

const frameOf = (canvas: HTMLCanvasElement, rect: DOMRect): Frame | null => {
  const { offsetHeight: height, offsetWidth: width } = canvas;
  const zoom = Math.max(rect.width / width, rect.height / height);
  const fine = Math.max(1, Math.floor(zoom));
  const wide = Math.ceil((width * fine) / CELL);
  const tall = Math.ceil((height * fine) / CELL);

  if (
    wide * tall === 0 ||
    wide * tall > MAX_CELLS ||
    canvas.width * canvas.height === 0
  ) {
    return null;
  }

  try {
    const small = DOC.createTag(document, "canvas");

    small.width = wide;
    small.height = tall;

    const paint = small.getContext("2d", { willReadFrequently: true });

    if (paint === null) {
      return null;
    }

    paint.imageSmoothingQuality = "high";
    paint.drawImage(canvas, 0, 0, wide, tall);

    const { data } = paint.getImageData(0, 0, wide, tall);
    const drawn = new Uint8Array(wide * tall);

    for (let at = 0; at < drawn.length; at += 1) {
      drawn[at] = (data[at * 4 + ALPHA] ?? 0) > 0 ? 1 : 0;
    }

    return {
      drawn,
      grown: zoom / fine,
      tall,
      wide,
    };
  } catch {
    return null;
  }
};

const sideFrom = (
  start: number,
  left: Uint8Array,
  wide: number,
  most: number
): number => {
  const stack = [start];
  let x0 = start % wide;
  let x1 = x0;
  let y0 = Math.floor(start / wide);
  let y1 = y0;

  left[start] = 0;

  for (let at = stack.pop(); at !== undefined; at = stack.pop()) {
    const x = at % wide;
    const y = Math.floor(at / wide);

    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);

    if (Math.max(x1 - x0, y1 - y0) >= most) {
      return Number.POSITIVE_INFINITY;
    }

    for (const next of [
      x > 0 ? at - 1 : -1,
      x < wide - 1 ? at + 1 : -1,
      at - wide,
      at + wide,
    ]) {
      if (left[next] === 1) {
        left[next] = 0;
        stack.push(next);
      }
    }
  }

  return Math.max(x1 - x0, y1 - y0) + 1;
};

const looksOf = ({ drawn, grown, wide }: Frame): Look => {
  const most = (CLUMP - 1) / grown + 1;
  const total = drawn.reduce((sum, one) => sum + one, 0);

  if (total === 0) {
    return "blank";
  }

  if (total > drawn.length * MAX_DRAWN) {
    return "other";
  }

  const left = new Uint8Array(drawn);
  let clumps = 0;
  let parts = 0;

  for (let at = left.indexOf(1); at !== -1; at = left.indexOf(1, at + 1)) {
    const side = sideFrom(at, left, wide, most);

    if (side > most) {
      return "other";
    }

    parts += 1;
    clumps += (side - 1) * grown + 1 > SPECK ? 1 : 0;
  }

  return clumps > Math.max(1, parts * MAX_CLUMPS) ? "other" : "specks";
};

const keepsMoving = ({ hits, reads }: Sky): boolean => {
  const met = hits.reduce((sum, count) => sum + (count > 0 ? 1 : 0), 0);
  const resting = hits.reduce(
    (sum, count) => sum + (count > reads / 2 ? 1 : 0),
    0
  );

  return resting <= met * MAX_RESTING;
};

const newSky = (): Sky => ({
  asked: 0,
  before: new Uint8Array(),
  gap: TRAIL_MS,
  hits: new Uint8Array(),
  last: Number.NEGATIVE_INFINITY,
  live: false,
  looks: 0,
  odd: 0,
  reads: 0,
  release: null,
  state: "blank",
  still: 0,
  tries: 0,
  turns: 0,
});

const letGo = (sky: Sky, ctx: RuleContext): void => {
  sky.release?.();
  sky.release = null;
  busyOf(ctx).delete(sky);
};

const turn = (sky: Sky, state: State, ctx: RuleContext): number | null => {
  sky.turns += 1;
  sky.state = sky.turns > MAX_TURNS ? "other" : state;
  sky.gap = TRAIL_MS;
  letGo(sky, ctx);
  ctx.rescan?.();

  return sky.state === "other" ? null : TRAIL_MS;
};

const sameFrame = (a: Uint8Array, b: Uint8Array): boolean =>
  a.length === b.length && a.every((drawn, at) => drawn === b[at]);

const note = (sky: Sky, { drawn }: Frame): void => {
  if (sky.hits.length !== drawn.length) {
    sky.hits = new Uint8Array(drawn.length);
    sky.reads = 0;
  }

  for (let at = 0; at < drawn.length; at += 1) {
    sky.hits[at] = (sky.hits[at] ?? 0) + (drawn[at] ?? 0);
  }

  sky.reads += 1;
};

const read = (sky: Sky, frame: Frame, ctx: RuleContext): number | null => {
  if (sky.state !== "reading") {
    sky.state = "reading";
    sky.hits = new Uint8Array();
    sky.looks = 0;
    sky.odd = 0;
    sky.still = 0;
    sky.release = holdRechecks();
    busyOf(ctx).add(sky);
  } else if (sameFrame(sky.before, frame.drawn)) {
    sky.still += 1;

    if (sky.still >= STILL_READS) {
      return turn(sky, "resting", ctx);
    }
  } else {
    sky.still = 0;
  }

  note(sky, frame);

  sky.looks += 1;

  if (sky.reads < READS) {
    return sky.looks < MAX_LOOKS ? READ_MS : turn(sky, "other", ctx);
  }

  return turn(sky, keepsMoving(sky) ? "falling" : "other", ctx);
};

const trail = (sky: Sky): number | null =>
  performance.now() - sky.asked < FORGET_MS ? TRAIL_MS : null;

const asleep = (sky: Sky, ctx: RuleContext): number | null =>
  sky.state === "reading"
    ? turn(sky, "blank", ctx)
    : (trail(sky) ?? (sky.state === "falling" ? null : REST_MS));

const empty = (sky: Sky, ctx: RuleContext): number | null => {
  if (sky.state === "falling") {
    return trail(sky);
  }

  if (sky.state !== "blank" && turn(sky, "blank", ctx) === null) {
    return null;
  }

  sky.tries += 1;

  return sky.tries < BLANK_TRIES ? READ_MS : null;
};

const large = (sky: Sky, ctx: RuleContext): null => {
  if (sky.state === "blank" && sky.tries === 0) {
    sky.state = "other";
  } else {
    turn(sky, "other", ctx);
  }

  return null;
};

const flukes = (sky: Sky): boolean => {
  if (sky.state !== "falling" && sky.state !== "reading") {
    return false;
  }

  sky.odd += 1;

  return sky.odd <= MAX_ODD;
};

const outOfSight = ({ bottom, left, right, top }: DOMRect): boolean =>
  bottom <= 0 || right <= 0 || top >= WIN.innerHeight || left >= WIN.innerWidth;

const step = (
  canvas: HTMLCanvasElement,
  sky: Sky,
  ctx: RuleContext
): number | null => {
  const rect = canvas.getBoundingClientRect();

  if (
    DOC.visibilityState(document) === "hidden" ||
    rect.width === 0 ||
    rect.height === 0
  ) {
    return asleep(sky, ctx);
  }

  if (sky.state === "resting" && outOfSight(rect)) {
    return TRAIL_MS;
  }

  const frame = frameOf(canvas, rect);

  if (frame === null) {
    return large(sky, ctx);
  }

  const { before } = sky;
  const look = looksOf(frame);

  if (look === "other") {
    return flukes(sky) ? READ_MS : large(sky, ctx);
  }

  if (look === "blank") {
    return empty(sky, ctx);
  }

  if (sky.state === "falling") {
    sky.odd = 0;

    return trail(sky);
  }

  if (sky.state === "resting" && sameFrame(before, frame.drawn)) {
    sky.gap = Math.min(REST_MS, sky.gap * 2);

    return sky.gap;
  }

  const wait = read(sky, frame, ctx);

  sky.before = frame.drawn;

  return wait;
};

const watch = (canvas: HTMLCanvasElement, sky: Sky, ctx: RuleContext): void => {
  sky.live = false;

  if (ctx.over?.() === true) {
    letGo(sky, ctx);

    return;
  }

  if (!canvas.isConnected) {
    sky.last = Number.NEGATIVE_INFINITY;

    if (sky.state === "reading") {
      turn(sky, "blank", ctx);
    }

    return;
  }

  sky.last = performance.now();

  const wait = step(canvas, sky, ctx);

  if (wait !== null) {
    sky.live = true;

    window.setTimeout(() => {
      watch(canvas, sky, ctx);
    }, wait);
  }
};

const snows = (el: Element, ctx: RuleContext): boolean => {
  if (!isCanvas(el)) {
    return false;
  }

  const skies = skiesOf(ctx);
  const known = skies.get(el);
  const sky = known ?? newSky();
  const now = performance.now();

  sky.asked = now;

  if (known === undefined) {
    const style = getComputedStyle(el);

    skies.set(el, sky);

    if (!bare(style) || style.mixBlendMode !== "normal") {
      sky.state = "other";
    }
  }

  if (!sky.live && sky.state !== "other" && now - sky.last > TRAIL_MS) {
    watch(el, sky, ctx);
  }

  return sky.state === "falling";
};

const maySnow = (ctx: RuleContext): boolean => busyOf(ctx).size > 0;

export { maySnow, snows };
