import type { RuleContext } from "../types";

const again = (el: Element, ctx: RuleContext): void => {
  if (el.isConnected) {
    if (ctx.recheck === undefined) {
      ctx.rescan?.();
    } else {
      ctx.recheck(el);
    }
  }
};

const nudged = (el: Element, ctx: RuleContext): boolean => {
  try {
    again(el, ctx);

    return true;
  } catch {
    return false;
  }
};

const LOADING = new WeakMap<Element, Map<Element, WeakRef<RuleContext>>>();

const WAKES = new WeakMap<Element, () => void>();

const AWAITED = new Set<WeakRef<Element>>();

const LOADS = ["load", "error"];

const SHOWS = ["contentvisibilityautostatechange"];

const wakeOn = (
  from: Element,
  names: readonly string[],
  el: Element,
  ctx: RuleContext
): void => {
  const waiting = LOADING.get(from);

  if (waiting !== undefined) {
    waiting.set(el, new WeakRef(ctx));

    return;
  }

  const texts = new Map([[el, new WeakRef(ctx)]]);
  const ref = new WeakRef(from);

  const wake = (): void => {
    for (const name of names) {
      from.removeEventListener(name, wake);
    }

    LOADING.delete(from);
    WAKES.delete(from);
    AWAITED.delete(ref);

    for (const [text, asked] of texts) {
      const live = asked.deref();

      if (live !== undefined) {
        nudged(text, live);
      }
    }
  };

  LOADING.set(from, texts);
  WAKES.set(from, wake);
  AWAITED.add(ref);

  for (const name of names) {
    from.addEventListener(name, wake);
  }
};

const wakeOnShown = (section: Element, el: Element, ctx: RuleContext): void => {
  wakeOn(section, SHOWS, el, ctx);
};

const wakeOnLoad = (img: Element, el: Element, ctx: RuleContext): void => {
  wakeOn(img, LOADS, el, ctx);
};

const SOURCES: ReadonlySet<string | null> = new Set([
  "data-src",
  "data-srcset",
  "src",
  "srcset",
]);

const wakeLeft = (records: readonly MutationRecord[]): void => {
  if (AWAITED.size === 0) {
    return;
  }

  for (const { attributeName, target } of records) {
    if (target instanceof Element && SOURCES.has(attributeName)) {
      WAKES.get(target)?.();
    }
  }

  if (records.every(({ removedNodes }) => removedNodes.length === 0)) {
    return;
  }

  for (const ref of AWAITED) {
    const from = ref.deref();

    if (from === undefined) {
      AWAITED.delete(ref);
    } else if (!from.isConnected) {
      WAKES.get(from)?.();
    }
  }
};

export { nudged, wakeLeft, wakeOnLoad, wakeOnShown };
