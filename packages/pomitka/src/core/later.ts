import type { LiveContext, RuleContext } from "../types";

const SLACK_MS = 500;

const DUE = new Map<number, number>();

const PENDING = new WeakMap<RuleContext, number>();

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

const recheckLater = (ctx: RuleContext, wait: number): void => {
  const due = performance.now() + wait;
  const pending = PENDING.get(ctx);

  if (pending !== undefined && pending >= due) {
    return;
  }

  const until = due + SLACK_MS;

  PENDING.set(ctx, due);
  DUE.set(until, (DUE.get(until) ?? 0) + 1);

  window.setTimeout(
    guarded(ctx, () => {
      if (PENDING.get(ctx) === due) {
        PENDING.delete(ctx);
      }

      try {
        ctx.rescan?.();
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
