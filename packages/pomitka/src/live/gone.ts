import { isUnexposed } from "../core/dom";
import { closestOf } from "../core/el";

type Left = { fixed: string[]; removed: string[]; closed: string[] };

type Seen = {
  el: WeakRef<Element>;
  exposed: boolean;
  layer: WeakRef<Element> | null;
};

type Found = { el: Element; slot: string };

type Memory = {
  keysOf: (found: readonly Found[]) => string[];
  look: () => Left;
};

const LAYER =
  'dialog, [popover], [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [aria-modal="true"]';

const rendered = (el: Element): boolean =>
  el.isConnected && el.getClientRects().length > 0;

const shut = (layer: Element | undefined): boolean => {
  if (layer === undefined || !rendered(layer)) {
    return true;
  }

  if (layer instanceof HTMLDialogElement) {
    return !layer.open;
  }

  if (layer.hasAttribute("popover")) {
    try {
      return !layer.matches(":popover-open");
    } catch {
      return false;
    }
  }

  return false;
};

const MAX_AWAY = 2000;

const createMemory = (): Memory => {
  const names = new WeakMap<Element, Map<string, string>>();
  const memo: {
    count: number;
    seen: Map<string, Seen>;
    now: Map<string, Seen>;
    away: Map<string, Seen>;
  } = { away: new Map(), count: 0, now: new Map(), seen: new Map() };

  const keyOf = (el: Element, slot: string): string => {
    const own = names.get(el) ?? new Map<string, string>();
    const known = own.get(slot);

    if (known !== undefined) {
      return known;
    }

    memo.count += 1;

    const key = `k${memo.count}`;

    own.set(slot, key);
    names.set(el, own);

    return key;
  };

  const keysOf = (found: readonly Found[]): string[] => {
    memo.now = new Map();

    return found.map(({ el, slot }) => {
      const key = keyOf(el, slot);
      const layer = closestOf(el, LAYER);

      memo.now.set(key, {
        el: new WeakRef(el),
        exposed: !isUnexposed(el),
        layer: layer === null ? null : new WeakRef(layer),
      });

      return key;
    });
  };

  const sort = (
    left: Left,
    away: Map<string, Seen>,
    key: string,
    seen: Seen
  ): void => {
    const target = seen.el.deref();

    if (
      target !== undefined &&
      rendered(target) &&
      !(seen.exposed && isUnexposed(target))
    ) {
      left.fixed.push(key);

      return;
    }

    left.removed.push(key);
    away.set(key, seen);

    if (seen.layer !== null && shut(seen.layer.deref())) {
      left.closed.push(key);
    }
  };

  const look = (): Left => {
    const left: Left = { closed: [], fixed: [], removed: [] };
    const away = new Map<string, Seen>();

    for (const [key, seen] of memo.away) {
      if (!memo.now.has(key)) {
        sort(left, away, key, seen);
      }
    }

    for (const [key, seen] of memo.seen) {
      if (!memo.now.has(key) && !memo.away.has(key)) {
        sort(left, away, key, seen);
      }
    }

    for (const key of away.keys()) {
      if (away.size <= MAX_AWAY) {
        break;
      }

      away.delete(key);
    }

    memo.away = away;
    memo.seen = memo.now;

    return left;
  };

  return { keysOf, look };
};

export type { Left };
export { createMemory };
