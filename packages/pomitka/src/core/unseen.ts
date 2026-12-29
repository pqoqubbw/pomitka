import type { RuleContext } from "../types";
import { recheckQuietly } from "./later";

type Watch = {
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

  const door = new IntersectionObserver((entries, self) => {
    const at = home.deref();

    for (const { isIntersecting, target } of entries) {
      if (isIntersecting) {
        self.unobserve(target);
        since.set(target, performance.now());

        if (at !== undefined) {
          recheckQuietly(at, ARRIVE_MS, target);
        }
      }
    }
  });

  const watch = { door, since };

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

const noteSeen = (el: Element, ctx: RuleContext): void => {
  const { since } = watchOf(ctx);

  if (!since.has(el) && onScreen(el, ctx.win)) {
    since.set(el, Number.NEGATIVE_INFINITY);
  }
};

const wasSeen = (el: Element, ctx: RuleContext): boolean => {
  const { door, since } = watchOf(ctx);
  const at = since.get(el);

  if (at === undefined && onScreen(el, ctx.win)) {
    since.set(el, Number.NEGATIVE_INFINITY);

    return true;
  }

  if (at === undefined || at === Number.POSITIVE_INFINITY) {
    since.set(el, Number.POSITIVE_INFINITY);
    door.observe(el);

    return false;
  }

  return performance.now() - at >= ARRIVE_MS;
};

export { noteSeen, wasSeen };
