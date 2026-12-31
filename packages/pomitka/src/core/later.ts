import type { LiveContext, RuleContext } from "../types";

type Batch = { due: number; els: Set<WeakRef<Element>> | null };

const SLACK_MS = 100;

const DUE = new Map<number, number>();

const PENDING = new WeakMap<RuleContext, Batch>();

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

const fireLater = (
  batches: WeakMap<RuleContext, Batch>,
  run: typeof fire,
  ctx: RuleContext,
  wait: number,
  el: Element | null
): void => {
  const due = performance.now() + wait;
  const pending = batches.get(ctx);

  if (pending !== undefined && pending.due >= due) {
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

  batches.set(ctx, batch);
  DUE.set(until, (DUE.get(until) ?? 0) + 1);

  window.setTimeout(
    guarded(ctx, () => {
      if (batches.get(ctx) === batch) {
        batches.delete(ctx);
      }

      try {
        run(ctx, batch.els);
      } finally {
        window.setTimeout(() => {
          settle(until);
        }, SLACK_MS);
      }
    }),
    wait
  );
};

const recheckLater = (
  ctx: RuleContext,
  wait: number,
  el: Element | null = null
): void => {
  fireLater(PENDING, fire, ctx, wait, el);
};

const MEASURES = new WeakMap<RuleContext, Batch>();

const remeasure: typeof fire = (ctx, els) => {
  for (const ref of els ?? []) {
    const el = ref.deref();

    if (el?.isConnected === true) {
      ctx.remeasure?.(el);
    }
  }
};

const remeasureLater = (ctx: RuleContext, wait: number, el: Element): void => {
  fireLater(MEASURES, remeasure, ctx, wait, el);
};

const QUIET = new WeakMap<RuleContext, WeakMap<Element, number>>();

const recheckQuietly = (ctx: RuleContext, wait: number, el: Element): void => {
  const timers = QUIET.get(ctx) ?? new WeakMap<Element, number>();

  QUIET.set(ctx, timers);
  window.clearTimeout(timers.get(el));

  const ref = new WeakRef(el);

  timers.set(
    el,
    window.setTimeout(
      guarded(ctx, () => {
        const target = ref.deref();

        if (target !== undefined) {
          timers.delete(target);
          fire(ctx, new Set([ref]));
        }
      }),
      wait
    )
  );
};

const recheckIn = (
  ctx: RuleContext,
  wait: number,
  el: Element,
  open: boolean
): (() => void) => {
  const release = open ? holdRechecks() : null;
  const ref = new WeakRef(el);

  const timer = window.setTimeout(
    guarded(ctx, () => {
      try {
        fire(ctx, new Set([ref]));
      } finally {
        window.setTimeout(() => {
          release?.();
        }, SLACK_MS);
      }
    }),
    wait
  );

  return () => {
    window.clearTimeout(timer);
    release?.();
  };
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
  guarded,
  holdRechecks,
  holdsReleased,
  recheckIn,
  recheckLater,
  recheckQuietly,
  remeasureLater,
  rechecksPending,
};
