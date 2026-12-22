import type { LiveContext, RuleContext } from "../types";

type Batch = { due: number; els: Set<WeakRef<Element>> | null };

const SLACK_MS = 100;

const DUE = new Map<number, number>();

const PENDING = new WeakMap<RuleContext, Set<Batch>>();

const HOLDS = { count: 0, released: 0 };

const holdRechecks = (): (() => void) => {
  let held = true;

  HOLDS.count += 1;

  return () => {
    if (held) {
      held = false;
      HOLDS.count -= 1;
      HOLDS.released += 1;
    }
  };
};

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

const fire = (ctx: RuleContext, els: Set<WeakRef<Element>> | null): void => {
  const { recheck, rescan } = ctx;

  if (els === null || recheck === undefined) {
    rescan?.();

    return;
  }

  for (const ref of els) {
    const el = ref.deref();

    if (el?.isConnected === true) {
      recheck(el);
    }
  }
};

const recheckLater = (
  ctx: RuleContext,
  wait: number,
  el: Element | null = null
): void => {
  const due = performance.now() + wait;
  const batches = PENDING.get(ctx) ?? new Set<Batch>();
  const pending = [...batches].find(
    (batch) => batch.due >= due && batch.due <= due + SLACK_MS
  );

  if (pending !== undefined) {
    if (el === null) {
      pending.els = null;
    } else {
      pending.els?.add(new WeakRef(el));
    }

    return;
  }

  const batch: Batch = {
    due,
    els: el === null ? null : new Set([new WeakRef(el)]),
  };
  const until = due + SLACK_MS;

  batches.add(batch);
  PENDING.set(ctx, batches);
  DUE.set(until, (DUE.get(until) ?? 0) + 1);

  window.setTimeout(
    guarded(ctx, () => {
      batches.delete(batch);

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

const QUIET = new WeakMap<Element, number>();

const recheckQuietly = (ctx: RuleContext, wait: number, el: Element): void => {
  window.clearTimeout(QUIET.get(el));

  const ref = new WeakRef(el);

  QUIET.set(
    el,
    window.setTimeout(
      guarded(ctx, () => {
        const target = ref.deref();

        if (target !== undefined) {
          QUIET.delete(target);
          fire(ctx, new Set([ref]));
        }
      }),
      wait
    )
  );
};

const rechecksPending = (): boolean => {
  if (HOLDS.count > 0) {
    return true;
  }

  const now = performance.now();

  for (const due of DUE.keys()) {
    if (due > now) {
      return true;
    }
  }

  return false;
};

const holdsReleased = (): number => HOLDS.released;

export {
  holdRechecks,
  holdsReleased,
  recheckLater,
  recheckQuietly,
  rechecksPending,
};
