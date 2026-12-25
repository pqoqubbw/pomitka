import type { RuleContext } from "../types";
import { flatParentOf } from "./el";
import { recheckQuietly } from "./later";
import { everlasting } from "./pulse";

type Watched = {
  room: number;
  shut: boolean | null;
  texts: Set<WeakRef<Element>>;
};

type Openings = {
  boxes: WeakMap<Element, Watched>;
  holders: WeakMap<Element, Element>;
  observer: ResizeObserver;
  refs: WeakMap<Element, WeakRef<Element>>;
};

const OPEN_MS = 100;

const ROOM = 64;

const SIZES =
  /width|height|(?:block|inline)size|padding|margin|inset|flex|grid|gap|zoom|fontsize|^(?:top|right|bottom|left)$/iu;

const OPENINGS = new WeakMap<RuleContext, Openings>();

const prune = (watched: Watched): void => {
  for (const ref of watched.texts) {
    if (ref.deref()?.isConnected !== true) {
      watched.texts.delete(ref);
    }
  }

  watched.room = Math.max(ROOM, watched.texts.size * 2);
};

const loops = (box: Element): boolean => {
  for (let node: Element | null = box; node; node = flatParentOf(node)) {
    const resized = Element.prototype.getAnimations
      .call(node)
      .some(
        (animation) =>
          everlasting(animation) &&
          animation.effect instanceof KeyframeEffect &&
          animation.effect
            .getKeyframes()
            .some((keys) => Object.keys(keys).some((name) => SIZES.test(name)))
      );

    if (resized) {
      return true;
    }
  }

  return false;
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

  watched.shut = shut;

  if (first && shut) {
    return;
  }

  prune(watched);

  if (watched.texts.size === 0 || loops(box)) {
    observer.unobserve(box);
    boxes.delete(box);

    return;
  }

  for (const ref of watched.texts) {
    const text = ref.deref();

    if (text !== undefined && holders.get(text) === box) {
      recheckQuietly(ctx, OPEN_MS, text);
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

export { OPEN_MS, wakeOnOpen };
