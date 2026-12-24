import type { RuleContext } from "../types";
import { recheckQuietly } from "./later";

type Watched = {
  opened: number[];
  room: number;
  shut: boolean | null;
  texts: Set<WeakRef<Element>>;
};

type Openings = {
  boxes: WeakMap<Element, Watched>;
  holders: WeakMap<Element, Element>;
  observer: ResizeObserver;
};

const OPEN_MS = 100;

const MAX_OPENINGS = 3;

const OPENINGS_MS = 15_000;

const ROOM = 64;

const OPENINGS = new WeakMap<RuleContext, Openings>();

const prune = (watched: Watched): void => {
  for (const ref of watched.texts) {
    if (ref.deref()?.isConnected !== true) {
      watched.texts.delete(ref);
    }
  }

  watched.room = Math.max(ROOM, watched.texts.size * 2);
};

const restless = (watched: Watched, shut: boolean): boolean => {
  if (shut || watched.shut !== true) {
    return false;
  }

  const now = performance.now();

  watched.opened = [
    ...watched.opened.filter((at) => now - at < OPENINGS_MS),
    now,
  ];

  return watched.opened.length >= MAX_OPENINGS;
};

const wake = (
  ctx: RuleContext,
  { boxes, holders, observer }: Openings,
  box: Element
): void => {
  const watched = boxes.get(box);

  if (watched === undefined) {
    observer.unobserve(box);

    return;
  }

  const shut = box.clientHeight === 0 || box.clientWidth === 0;
  const first = watched.shut === null;
  const done = restless(watched, shut);

  watched.shut = shut;

  if (first && shut) {
    return;
  }

  prune(watched);

  for (const ref of watched.texts) {
    const text = ref.deref();

    if (text !== undefined && holders.get(text) === box) {
      recheckQuietly(ctx, OPEN_MS, text);
    }
  }

  if (done || watched.texts.size === 0) {
    observer.unobserve(box);
  }

  if (watched.texts.size === 0) {
    boxes.delete(box);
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
  };

  OPENINGS.set(ctx, made);

  return made;
};

const wakeOnOpen = (ctx: RuleContext, box: Element, text: Element): void => {
  const { boxes, holders, observer } = openingsOf(ctx);

  if (holders.get(text) === box && boxes.has(box)) {
    return;
  }

  const known = boxes.get(box);
  const watched = known ?? {
    opened: [],
    room: ROOM,
    shut: null,
    texts: new Set(),
  };

  if (watched.texts.size >= watched.room) {
    prune(watched);
  }

  watched.texts.add(new WeakRef(text));
  holders.set(text, box);

  if (known === undefined) {
    boxes.set(box, watched);
    observer.observe(box);
  }
};

export { wakeOnOpen };
