import type { RuleContext } from "../types";

const SLACK_MS = 500;

const DUE = new Set<number>();

const PENDING = new WeakMap<RuleContext, number>();

const recheckLater = (ctx: RuleContext, wait: number): void => {
  const due = performance.now() + wait;
  const pending = PENDING.get(ctx);

  if (pending !== undefined && pending >= due) {
    return;
  }

  PENDING.set(ctx, due);
  DUE.add(due + SLACK_MS);

  window.setTimeout(() => {
    if (PENDING.get(ctx) === due) {
      PENDING.delete(ctx);
    }

    try {
      ctx.rescan?.();
    } finally {
      window.setTimeout(() => {
        DUE.delete(due + SLACK_MS);
      }, SLACK_MS);
    }
  }, wait);
};

const rechecksPending = (): boolean => {
  const now = performance.now();

  for (const due of DUE) {
    if (due > now) {
      return true;
    }
  }

  return false;
};

export { recheckLater, rechecksPending };
