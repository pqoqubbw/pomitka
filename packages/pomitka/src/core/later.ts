import type { LiveContext, RuleContext } from "../types";

type Batch = { due: number; els: Set<Element> | null };

const SLACK_MS = 100;

const DUE = new Map<number, number>();

const PENDING = new WeakMap<RuleContext, Batch>();

const settle = (due: number): void => {
  const left = (DUE.get(due) ?? 1) - 1;

  if (left > 0) {
    DUE.set(due, left);
  } else {
    DUE.delete(due);
  }
};

const guarded = (ctx: RuleContext, run: () => void): (() => void) => {
  const { guard } = ctx as Partial<LiveContext>;

  if (typeof guard === "function") {
    return guard(run);
  }

  return () => {
    try {
      run();
    } catch {
      PENDING.delete(ctx);
    }
  };
};

const fire = (ctx: RuleContext, els: Set<Element> | null): void => {
  const { recheck, rescan } = ctx;

  if (els === null || recheck === undefined) {
    rescan?.();

    return;
  }

  for (const el of els) {
    recheck(el);
  }
};

const recheckLater = (
  ctx: RuleContext,
  wait: number,
  el: Element | null = null
): void => {
  const due = performance.now() + wait;
  const pending = PENDING.get(ctx);

  if (pending !== undefined && pending.due >= due) {
    if (el === null) {
      pending.els = null;
    } else {
      pending.els?.add(el);
    }

    return;
  }

  const batch: Batch = { due, els: el === null ? null : new Set([el]) };
  const until = due + SLACK_MS;

  PENDING.set(ctx, batch);
  DUE.set(until, (DUE.get(until) ?? 0) + 1);

  window.setTimeout(
    guarded(ctx, () => {
      if (PENDING.get(ctx) === batch) {
        PENDING.delete(ctx);
      }

      try {
        fire(ctx, batch.els);
      } finally {
        window.setTimeout(() => {
          settle(until);
        }, SLACK_MS);
      }
    }),
    wait
  );
};

const rechecksPending = (): boolean => {
  const now = performance.now();

  for (const due of DUE.keys()) {
    if (due > now) {
      return true;
    }
  }

  return false;
};

export { recheckLater, rechecksPending };
