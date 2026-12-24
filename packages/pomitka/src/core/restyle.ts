import type { RuleContext } from "../types";

type Watch = {
  at: number;
  high: number;
  lease: number;
  low: number;
  observer: MutationObserver;
  value: string;
};

const LEASE_MS = 30_000;

const OPTIONS: MutationObserverInit = {
  attributeFilter: ["class", "style"],
};

const WATCHES = new WeakMap<RuleContext, WeakMap<Element, Watch>>();

const watchesOf = (ctx: RuleContext): WeakMap<Element, Watch> => {
  let watches = WATCHES.get(ctx);

  if (watches === undefined) {
    watches = new WeakMap();
    WATCHES.set(ctx, watches);
  }

  return watches;
};

const compare = (watch: Watch, el: Element): void => {
  const { opacity } = getComputedStyle(el);

  if (opacity !== watch.value) {
    watch.value = opacity;
    watch.at = performance.now();
    watch.high = Math.max(watch.high, Number(opacity));
    watch.low = Math.min(watch.low, Number(opacity));
  }
};

const stop = (ctx: RuleContext, el: Element, watch: Watch): void => {
  watch.observer.disconnect();
  window.clearTimeout(watch.lease);
  WATCHES.get(ctx)?.delete(el);
};

const watchRestyle = (
  ctx: RuleContext,
  el: Element,
  value: string,
  driver: Element
): void => {
  const watches = watchesOf(ctx);
  let watch = watches.get(el);

  if (watch === undefined) {
    const ref = new WeakRef(el);
    const created: Watch = {
      at: 0,
      high: Number(value),
      lease: 0,
      low: Number(value),
      observer: new MutationObserver(() => {
        const target = ref.deref();

        try {
          if (target !== undefined) {
            compare(created, target);
          }
        } catch {
          created.observer.disconnect();

          if (target !== undefined) {
            WATCHES.get(ctx)?.delete(target);
          }
        }
      }),
      value,
    };

    created.observer.observe(el, OPTIONS);
    created.observer.observe(driver, OPTIONS);
    watches.set(el, created);
    watch = created;
  }

  watch.value = value;

  const ref = new WeakRef(el);
  const current = watch;

  window.clearTimeout(current.lease);

  current.lease = window.setTimeout(() => {
    const target = ref.deref();

    current.observer.disconnect();

    if (target !== undefined) {
      WATCHES.get(ctx)?.delete(target);
    }
  }, LEASE_MS);
};

const restyledAt = (ctx: RuleContext, el: Element): number | null => {
  const watch = WATCHES.get(ctx)?.get(el);

  if (watch === undefined) {
    return null;
  }

  if (watch.observer.takeRecords().length > 0) {
    compare(watch, el);
  }

  return watch.at;
};

const unwatchRestyle = (ctx: RuleContext, el: Element): void => {
  const watch = WATCHES.get(ctx)?.get(el);

  if (watch !== undefined) {
    stop(ctx, el, watch);
  }
};

const swungIn = (
  ctx: RuleContext,
  el: Element
): { high: number; low: number } | null => WATCHES.get(ctx)?.get(el) ?? null;

export { restyledAt, swungIn, unwatchRestyle, watchRestyle };
