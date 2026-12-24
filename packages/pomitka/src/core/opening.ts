import type { RuleContext } from "../types";
import { recheckQuietly } from "./later";

type Openings = {
  boxes: WeakMap<Element, Set<WeakRef<Element>>>;
  holders: WeakMap<Element, Element>;
  observer: ResizeObserver;
};

const OPEN_MS = 100;

const OPENINGS = new WeakMap<RuleContext, Openings>();

const wake = (
  ctx: RuleContext,
  { boxes, observer }: Openings,
  box: Element
): void => {
  const texts = boxes.get(box);

  for (const ref of texts ?? []) {
    const text = ref.deref();

    if (text?.isConnected === true) {
      recheckQuietly(ctx, OPEN_MS, text);
    } else {
      texts?.delete(ref);
    }
  }

  if (texts === undefined || texts.size === 0) {
    boxes.delete(box);
    observer.unobserve(box);
  }
};

const openingsOf = (ctx: RuleContext): Openings => {
  const known = OPENINGS.get(ctx);

  if (known !== undefined) {
    return known;
  }

  const home = new WeakRef(ctx);
  const met = new WeakSet<Element>();

  const observer = new ResizeObserver((entries, self) => {
    const at = home.deref();
    const openings = at && OPENINGS.get(at);

    if (!(at && openings)) {
      self.disconnect();

      return;
    }

    for (const { target } of entries) {
      const shut = target.clientHeight === 0 || target.clientWidth === 0;

      if (!shut || met.has(target)) {
        wake(at, openings, target);
      }

      met.add(target);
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
  const known = boxes.get(box);

  if (known === undefined) {
    boxes.set(box, new Set([new WeakRef(text)]));
    observer.observe(box);
  } else if (holders.get(text) !== box) {
    known.add(new WeakRef(text));
  }

  holders.set(text, box);
};

export { wakeOnOpen };
