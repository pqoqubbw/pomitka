import { closestOf } from "../core/el";

type Left = { fixed: string[]; removed: string[]; closed: string[] };

type Seen = { el: WeakRef<Element>; layer: WeakRef<Element> | null };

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

const createMemory = (): Memory => {
  const names = new WeakMap<Element, Map<string, string>>();
  const memo: {
    count: number;
    seen: Map<string, Seen>;
    now: Map<string, Seen>;
  } = { count: 0, now: new Map(), seen: new Map() };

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
        layer: layer === null ? null : new WeakRef(layer),
      });

      return key;
    });
  };

  const look = (): Left => {
    const left: Left = { closed: [], fixed: [], removed: [] };

    for (const [key, { el, layer }] of memo.seen) {
      if (memo.now.has(key)) {
        continue;
      }

      const target = el.deref();

      if (target !== undefined && rendered(target)) {
        left.fixed.push(key);
      } else {
        left.removed.push(key);

        if (layer !== null && shut(layer.deref())) {
          left.closed.push(key);
        }
      }
    }

    memo.seen = memo.now;

    return left;
  };

  return { keysOf, look };
};

export type { Left };
export { createMemory };
