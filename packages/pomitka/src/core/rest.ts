import type { RuleContext } from "../types";
import { nudged } from "./awaited";
import { WIN } from "./win";

type Waiting = { els: Set<WeakRef<Element>>; page: boolean };

const UNRESTED = new Map<WeakRef<RuleContext>, Waiting>();

const SEEN = new WeakMap<
  RuleContext,
  { els: WeakSet<Element>; waiting: Waiting }
>();

const atRest = (): boolean =>
  Math.abs(WIN.scrollX) < 1 && Math.abs(WIN.scrollY) < 1;

const wakeRested = (): void => {
  if (!atRest()) {
    return;
  }

  window.removeEventListener("scroll", wakeRested);

  const woken = [...UNRESTED];

  UNRESTED.clear();

  for (const [ref, { els, page }] of woken) {
    const ctx = ref.deref();

    if (ctx !== undefined) {
      SEEN.delete(ctx);

      for (const el of els) {
        const text = el.deref();

        if (text !== undefined) {
          nudged(text, ctx);
        }
      }

      if (page) {
        ctx.rescan?.();
      }
    }
  }
};

const waitingOf = (
  ctx: RuleContext
): { els: WeakSet<Element>; waiting: Waiting } => {
  const known = SEEN.get(ctx);

  if (known !== undefined) {
    return known;
  }

  const made = {
    els: new WeakSet<Element>(),
    waiting: { els: new Set<WeakRef<Element>>(), page: false },
  };

  if (UNRESTED.size === 0) {
    window.addEventListener("scroll", wakeRested, { passive: true });
  }

  SEEN.set(ctx, made);
  UNRESTED.set(new WeakRef(ctx), made.waiting);

  return made;
};

const wakeAtRest = (el: Element, ctx: RuleContext): void => {
  const { els, waiting } = waitingOf(ctx);

  if (!els.has(el)) {
    els.add(el);
    waiting.els.add(new WeakRef(el));
  }
};

const rescanAtRest = (ctx: RuleContext): void => {
  waitingOf(ctx).waiting.page = true;
};

export { atRest, rescanAtRest, wakeAtRest };
