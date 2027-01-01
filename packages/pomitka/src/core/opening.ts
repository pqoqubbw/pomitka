import type { Finding, RuleContext } from "../types";
import { flatParentOf } from "./el";
import { recheckIn, recheckQuietly } from "./later";
import { hasSuffix } from "./native";
import { animatesForever } from "./pulse";

type Watched = {
  room: number;
  shut: boolean | null;
  texts: Set<WeakRef<Element>>;
};

type Seen = { color: string; found: Finding | null };

type Openings = {
  boxes: WeakMap<Element, Watched>;
  holders: WeakMap<Element, Element>;
  observer: ResizeObserver;
  refs: WeakMap<Element, WeakRef<Element>>;
  seen: WeakMap<Element, Seen>;
  waiting: WeakSet<Element>;
};

const OPEN_MS = 100;

const ROOM = 64;

const WIDE = /^(?:max)?(?:width|inlinesize)$|^gridtemplatecolumns$/iu;

const TALL = /^(?:max)?(?:height|blocksize)$|^gridtemplaterows$/iu;

const OPENINGS = new WeakMap<RuleContext, Openings>();

const prune = (watched: Watched): void => {
  for (const ref of watched.texts) {
    if (ref.deref()?.isConnected !== true) {
      watched.texts.delete(ref);
    }
  }

  watched.room = Math.max(ROOM, watched.texts.size * 2);
};

const loopsOver = (box: Element, sizes: RegExp): boolean => {
  const holder = flatParentOf(box);

  return (
    animatesForever(box, sizes) ||
    (holder !== null &&
      hasSuffix(getComputedStyle(holder).display, "grid") &&
      animatesForever(holder, sizes))
  );
};

const shuts = (box: Element): boolean =>
  box.clientHeight === 0 || box.clientWidth === 0;

const loops = (box: Element): boolean =>
  shuts(box)
    ? (box.clientWidth > 0 || loopsOver(box, WIDE)) &&
      (box.clientHeight > 0 || loopsOver(box, TALL))
    : loopsOver(box, WIDE) || loopsOver(box, TALL);

const wake = (
  ctx: RuleContext,
  { boxes, holders, observer, seen, waiting }: Openings,
  box: Element
): void => {
  const watched = boxes.get(box);

  if (watched === undefined) {
    observer.unobserve(box);

    return;
  }

  const shut = shuts(box);
  const before = watched.shut;

  watched.shut = shut;

  if (shut && (before !== false || loops(box))) {
    return;
  }

  prune(watched);

  if (watched.texts.size === 0) {
    observer.unobserve(box);
    boxes.delete(box);

    return;
  }

  const looped = loops(box);

  for (const ref of watched.texts) {
    const text = ref.deref();

    if (text === undefined || holders.get(text) !== box) {
      continue;
    }

    if (!looped) {
      recheckQuietly(ctx, OPEN_MS, text);
    } else if (!(waiting.has(text) || (before === false && seen.has(text)))) {
      waiting.add(text);
      recheckIn(ctx, OPEN_MS, text, false);
    }
  }
};

const openingsOf = (ctx: RuleContext): Openings => {
  const known = OPENINGS.get(ctx);

  if (known !== undefined) {
    return known;
  }

  const home = new WeakRef(ctx);

  const observer = new ResizeObserver((entries, self) => {
    const at = home.deref();
    const openings = at && OPENINGS.get(at);

    if (!(at && openings)) {
      self.disconnect();

      return;
    }

    for (const { target } of entries) {
      wake(at, openings, target);
    }
  });
  const made = {
    boxes: new WeakMap(),
    holders: new WeakMap(),
    observer,
    refs: new WeakMap(),
    seen: new WeakMap(),
    waiting: new WeakSet<Element>(),
  };

  OPENINGS.set(ctx, made);

  return made;
};

const wakeOnOpen = (ctx: RuleContext, box: Element, text: Element): void => {
  const { boxes, holders, observer, refs } = openingsOf(ctx);

  if (holders.get(text) === box && boxes.has(box)) {
    return;
  }

  const known = boxes.get(box);
  const watched = known ?? {
    room: ROOM,
    shut: null,
    texts: new Set(),
  };

  if (watched.texts.size >= watched.room) {
    prune(watched);
  }

  const ref = refs.get(text) ?? new WeakRef(text);

  refs.set(text, ref);
  watched.texts.add(ref);
  holders.set(text, box);

  if (known === undefined) {
    boxes.set(box, watched);
    observer.observe(box);
  }
};

const throughLoop = (
  ctx: RuleContext,
  text: Element,
  found: Finding | null,
  away: (box: Element) => boolean
): Finding | null => {
  const openings = OPENINGS.get(ctx);
  const box = openings?.holders.get(text);

  if (openings === undefined || box === undefined) {
    return found;
  }

  openings.waiting.delete(text);

  if (!loops(box)) {
    return found;
  }

  const { color } = getComputedStyle(text);

  if (found === null && away(box)) {
    const seen = openings.seen.get(text);

    return seen?.color === color ? seen.found : null;
  }

  openings.seen.set(text, { color, found });

  return found;
};

export { OPEN_MS, throughLoop, wakeOnOpen };
