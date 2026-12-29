import type { RuleContext } from "../types";
import { boxedBy } from "./dom";
import { recheckQuietly } from "./later";

type Watch = {
  boxless: WeakMap<Element, Set<Element>>;
  door: IntersectionObserver;
  since: WeakMap<Element, number>;
};

const ARRIVE_MS = 1500;

const WATCHES = new WeakMap<RuleContext, Watch>();

const watchOf = (ctx: RuleContext): Watch => {
  const known = WATCHES.get(ctx);

  if (known !== undefined) {
    return known;
  }

  const home = new WeakRef(ctx);
  const since = new WeakMap<Element, number>();

  const boxless = new WeakMap<Element, Set<Element>>();

  const door = new IntersectionObserver((entries, self) => {
    const at = home.deref();

    for (const { isIntersecting, target } of entries) {
      if (isIntersecting) {
        self.unobserve(target);
        since.set(target, performance.now());

        if (at !== undefined) {
          recheckQuietly(at, ARRIVE_MS, target);

          for (const el of boxless.get(target) ?? []) {
            recheckQuietly(at, ARRIVE_MS, el);
          }

          boxless.delete(target);
        }
      }
    }
  });

  const watch = { boxless, door, since };

  WATCHES.set(ctx, watch);

  return watch;
};

const onScreen = (
  el: Element,
  { innerHeight, innerWidth }: Window
): boolean => {
  const { bottom, left, right, top } = el.getBoundingClientRect();

  return bottom > 0 && right > 0 && top < innerHeight && left < innerWidth;
};

const noteSeen = (text: Element, ctx: RuleContext): void => {
  const { since } = watchOf(ctx);
  const el = boxedBy(text);

  if (!since.has(el) && onScreen(el, ctx.win)) {
    since.set(el, Number.NEGATIVE_INFINITY);
  }
};

const wasSeen = (text: Element, ctx: RuleContext): boolean => {
  const { boxless, door, since } = watchOf(ctx);
  const el = boxedBy(text);
  const at = since.get(el);

  if (at === undefined && onScreen(el, ctx.win)) {
    since.set(el, Number.NEGATIVE_INFINITY);

    return true;
  }

  if (at === undefined || at === Number.POSITIVE_INFINITY) {
    since.set(el, Number.POSITIVE_INFINITY);
    door.observe(el);

    if (el !== text) {
      boxless.set(el, (boxless.get(el) ?? new Set()).add(text));
    }

    return false;
  }

  return performance.now() - at >= ARRIVE_MS;
};

export { noteSeen, wasSeen };
