import type { RuleContext } from "../types";
import { bare, isCanvas } from "./canvas-box";
import { DOC } from "./doc";
import { holdRechecks } from "./later";

type Frame = { drawn: Uint8Array; tall: number; wide: number };

type Look = "blank" | "other" | "specks";

type Sky = {
  asked: number;
  hits: Uint8Array;
  last: number;
  live: boolean;
  reads: number;
  release: (() => void) | null;
  state: "blank" | "falling" | "other" | "reading";
  tries: number;
};

const CELL = 4;

const MAX_CELLS = 400_000;

const SPECK = 6;

const CLUMP = 12;

const MAX_CLUMPS = 0.1;

const MAX_DRAWN = 0.1;

const MAX_RESTING = 0.01;

const READS = 8;

const READ_MS = 300;

const BLANK_TRIES = 6;

const TRAIL_MS = 2000;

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

const frameOf = (canvas: HTMLCanvasElement): Frame | null => {
  const { height, width } = canvas.getBoundingClientRect();
  const wide = Math.ceil(width / CELL);
  const tall = Math.ceil(height / CELL);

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

    return { drawn, tall, wide };
  } catch {
    return null;
  }
};

const sideFrom = (start: number, left: Uint8Array, wide: number): number => {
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

    if (Math.max(x1 - x0, y1 - y0) >= CLUMP) {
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

const looksOf = ({ drawn, wide }: Frame): Look => {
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
    const side = sideFrom(at, left, wide);

    if (side > CLUMP) {
      return "other";
    }

    parts += 1;
    clumps += side > SPECK ? 1 : 0;
  }

  return clumps > parts * MAX_CLUMPS ? "other" : "specks";
};

const keepsMoving = ({ hits, reads }: Sky): boolean => {
  const met = hits.reduce((sum, count) => sum + (count > 0 ? 1 : 0), 0);
  const resting = hits.reduce(
    (sum, count) => sum + (count > reads / 2 ? 1 : 0),
    0
  );

  return resting <= met * MAX_RESTING;
};

const leave = (sky: Sky, state: Sky["state"], ctx: RuleContext): void => {
  sky.state = state;
  sky.release?.();
  sky.release = null;
  busyOf(ctx).delete(sky);
  ctx.rescan?.();
};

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

const readOn = (
  canvas: HTMLCanvasElement,
  sky: Sky,
  look: Look,
  frame: Frame | null,
  ctx: RuleContext
): number | null => {
  if (sky.state === "falling") {
    if (look === "other") {
      leave(sky, "other", ctx);

      return null;
    }

    return performance.now() - sky.asked < FORGET_MS && canvas.isConnected
      ? TRAIL_MS
      : null;
  }

  if (look === "other" || (look === "blank" && sky.state === "reading")) {
    if (sky.state === "reading" || sky.tries > 0) {
      leave(sky, "other", ctx);
    } else {
      sky.state = "other";
    }

    return null;
  }

  if (look === "blank" || frame === null) {
    sky.tries += 1;

    return sky.tries < BLANK_TRIES ? READ_MS : null;
  }

  if (sky.state === "blank") {
    sky.state = "reading";
    sky.release = holdRechecks();
    busyOf(ctx).add(sky);
  }

  note(sky, frame);

  if (sky.reads < READS) {
    return READ_MS;
  }

  const falls = keepsMoving(sky);

  leave(sky, falls ? "falling" : "other", ctx);

  return falls ? TRAIL_MS : null;
};

const watch = (canvas: HTMLCanvasElement, sky: Sky, ctx: RuleContext): void => {
  if (ctx.over?.() === true) {
    sky.release?.();
    sky.release = null;

    return;
  }

  sky.last = performance.now();

  const frame = frameOf(canvas);
  const wait = readOn(
    canvas,
    sky,
    frame === null ? "other" : looksOf(frame),
    frame,
    ctx
  );

  sky.live = wait !== null;

  if (wait !== null) {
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
  let sky = skies.get(el);

  if (sky === undefined) {
    const style = getComputedStyle(el);

    sky = {
      asked: 0,
      hits: new Uint8Array(),
      last: 0,
      live: false,
      reads: 0,
      release: null,
      state: "blank",
      tries: 0,
    };

    skies.set(el, sky);

    if (bare(style) && style.mixBlendMode === "normal") {
      watch(el, sky, ctx);
    } else {
      sky.state = "other";
    }
  }

  const now = performance.now();

  sky.asked = now;

  if (!sky.live && sky.state !== "other" && now - sky.last > TRAIL_MS) {
    watch(el, sky, ctx);
  }

  return sky.state === "falling";
};

const maySnow = (ctx: RuleContext): boolean => busyOf(ctx).size > 0;

export { maySnow, snows };
