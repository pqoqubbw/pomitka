import type { RuleContext } from "../types";
import { attrOf, isElementNode } from "./el";

type Watcher = {
  changed: Map<Element, number>;
  lease: number;
  observer: MutationObserver;
};

const LEASE_MS = 5000;

const OPTIONS: MutationObserverInit = {
  attributeFilter: ["class", "style"],
  attributeOldValue: true,
};

const OPACITY = /(?:^|;)\s*opacity\s*:(?<value>[^;]*)/giu;

const WATCHERS = new WeakMap<RuleContext, Watcher>();

const opacityOf = (style: string | null): string =>
  [...(style ?? "").matchAll(OPACITY)].at(-1)?.groups?.value?.trim() ?? "";

const valueOf = (name: string, text: string | null): string =>
  name === "style" ? opacityOf(text) : (text ?? "");

const moved = (el: Element, name: string, olds: readonly string[]): boolean => {
  const values = [...olds, valueOf(name, attrOf(el, name))];

  return values.some(
    (value, index) => index > 0 && value !== values[index - 1]
  );
};

const note = (watcher: Watcher, records: readonly MutationRecord[]): void => {
  const olds = new Map<Element, Map<string, string[]>>();

  for (const { attributeName, oldValue, target } of records) {
    if (
      attributeName !== null &&
      isElementNode(target) &&
      watcher.changed.has(target)
    ) {
      const byName = olds.get(target) ?? new Map<string, string[]>();
      const list = byName.get(attributeName) ?? [];

      list.push(valueOf(attributeName, oldValue));
      byName.set(attributeName, list);
      olds.set(target, byName);
    }
  }

  const now = performance.now();

  for (const [el, byName] of olds) {
    if ([...byName].some(([name, list]) => moved(el, name, list))) {
      watcher.changed.set(el, now);
    }
  }
};

const drop = (ctx: RuleContext): void => {
  const watcher = WATCHERS.get(ctx);

  if (watcher !== undefined) {
    watcher.observer.disconnect();
    window.clearTimeout(watcher.lease);
    WATCHERS.delete(ctx);
  }
};

const drain = (ctx: RuleContext, watcher: Watcher): void => {
  try {
    note(watcher, watcher.observer.takeRecords());
  } catch {
    drop(ctx);
  }
};

const watcherOf = (ctx: RuleContext): Watcher => {
  const known = WATCHERS.get(ctx);

  if (known !== undefined) {
    return known;
  }

  const watcher: Watcher = {
    changed: new Map(),
    lease: 0,
    observer: new MutationObserver((records) => {
      try {
        note(watcher, records);
      } catch {
        drop(ctx);
      }
    }),
  };

  WATCHERS.set(ctx, watcher);

  return watcher;
};

const watchRestyle = (ctx: RuleContext, el: Element): void => {
  const watcher = watcherOf(ctx);

  if (!watcher.changed.has(el)) {
    watcher.changed.set(el, 0);
    watcher.observer.observe(el, OPTIONS);
  }

  window.clearTimeout(watcher.lease);

  watcher.lease = window.setTimeout(() => {
    drop(ctx);
  }, LEASE_MS);
};

const restyledAt = (ctx: RuleContext, el: Element): number => {
  const watcher = WATCHERS.get(ctx);

  if (watcher === undefined) {
    return Number.POSITIVE_INFINITY;
  }

  drain(ctx, watcher);

  return WATCHERS.has(ctx)
    ? (watcher.changed.get(el) ?? Number.POSITIVE_INFINITY)
    : Number.POSITIVE_INFINITY;
};

const unwatchRestyle = (ctx: RuleContext, el: Element): void => {
  const watcher = WATCHERS.get(ctx);

  if (watcher === undefined || !watcher.changed.has(el)) {
    return;
  }

  drain(ctx, watcher);
  watcher.changed.delete(el);

  if (!WATCHERS.has(ctx)) {
    return;
  }

  if (watcher.changed.size === 0) {
    drop(ctx);

    return;
  }

  watcher.observer.disconnect();

  for (const node of watcher.changed.keys()) {
    watcher.observer.observe(node, OPTIONS);
  }
};

export { restyledAt, unwatchRestyle, watchRestyle };
