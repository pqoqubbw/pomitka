import type { RuleContext } from "../types";
import { nudged } from "./awaited";
import { holdRechecks } from "./later";

type Ground = {
  held: (() => void) | null;
  last: number;
  left: number;
  room: number;
  seen: WeakSet<Element>;
  since: number | null;
  size: string;
  texts: Set<WeakRef<Element>>;
  timer: number;
};

type Grounds = { known: WeakMap<Element, Ground>; observer: ResizeObserver };

const QUIET_MS = 200;

const LONGEST_MS = 1000;

const HOLDS = 4;

const ROOM = 64;

const GROUNDS = new WeakMap<RuleContext, Grounds>();

const sizeOf = (el: Element): string =>
  el instanceof HTMLElement ? `${el.offsetWidth} ${el.offsetHeight}` : "";

const release = (ground: Ground): void => {
  ground.held?.();
  ground.held = null;
  ground.since = null;
};

const recheckOn = (ground: Ground, home: WeakRef<RuleContext>): void => {
  const ctx = home.deref();
  const texts = [...ground.texts];

  ground.texts.clear();
  ground.seen = new WeakSet();

  if (ctx !== undefined) {
    for (const ref of texts) {
      const text = ref.deref();

      if (text !== undefined) {
        nudged(text, ctx);
      }
    }
  }

  release(ground);
};

const resized = (
  ground: Ground,
  size: string,
  home: WeakRef<RuleContext>
): void => {
  if (ground.size === size) {
    return;
  }

  const now = performance.now();

  if (now - ground.last > LONGEST_MS) {
    ground.left = HOLDS;
  }

  ground.last = now;
  ground.size = size;
  ground.since ??= now;

  if (ground.held === null && ground.left > 0) {
    ground.left -= 1;
    ground.held = holdRechecks();
  }

  window.clearTimeout(ground.timer);

  ground.timer = window.setTimeout(
    () => {
      recheckOn(ground, home);
    },
    Math.min(QUIET_MS, Math.max(0, ground.since + LONGEST_MS - now))
  );
};

const groundsOf = (ctx: RuleContext): Grounds => {
  const made = GROUNDS.get(ctx);

  if (made !== undefined) {
    return made;
  }

  const home = new WeakRef(ctx);
  const known = new WeakMap<Element, Ground>();
  const observer = new ResizeObserver((entries, self) => {
    if (home.deref() === undefined) {
      self.disconnect();

      return;
    }

    for (const { target } of entries) {
      const ground = known.get(target);

      if (ground !== undefined) {
        resized(ground, sizeOf(target), home);
      }
    }
  });
  const grounds = { known, observer };

  GROUNDS.set(ctx, grounds);

  return grounds;
};

const prune = (ground: Ground): void => {
  for (const ref of ground.texts) {
    const text = ref.deref();

    if (text?.isConnected !== true) {
      ground.texts.delete(ref);

      if (text !== undefined) {
        ground.seen.delete(text);
      }
    }
  }

  ground.room = Math.max(ROOM, ground.texts.size * 2);
};

const wakeOnSwell = (box: Element, text: Element, ctx: RuleContext): void => {
  const { known, observer } = groundsOf(ctx);
  const ground = known.get(box) ?? {
    held: null,
    last: 0,
    left: HOLDS,
    room: ROOM,
    seen: new WeakSet(),
    since: null,
    size: sizeOf(box),
    texts: new Set(),
    timer: 0,
  };

  if (!known.has(box)) {
    known.set(box, ground);
    observer.observe(box);
  }

  if (ground.texts.size >= ground.room) {
    prune(ground);
  }

  if (!ground.seen.has(text)) {
    ground.seen.add(text);
    ground.texts.add(new WeakRef(text));
  }
};

const SCALED = /cover|contain|%/u;

const SHIFTED = /(?:[1-9]|\.\d*[1-9])[\d.]*%/u;

const scalesPaint = (style: CSSStyleDeclaration): boolean => {
  const { backgroundImage, backgroundPosition, backgroundSize } = style;

  return (
    backgroundImage !== "none" &&
    (SCALED.test(backgroundSize) ||
      SHIFTED.test(backgroundPosition) ||
      (backgroundImage.includes("gradient(") &&
        backgroundSize.includes("auto")))
  );
};

export { scalesPaint, wakeOnSwell };
