import type { Mark, World } from "../types";

type Ledger = World & {
  bump: () => void;
  note: (record: MutationRecord) => void;
  hover: (el: Element | null) => void;
  shift: () => void;
  stir: (el: Element | null) => void;
};

const MAX_STIRRED = 400;

const TEXT_LOG = 256;

const NON_SPACE = /\S/u;

const UNSAFE_TEXT = "head, style, bdi, [dir=auto i]";

const solid = (node: Node): boolean =>
  node.nodeType === Node.TEXT_NODE && NON_SPACE.test(node.nodeValue ?? "");

const quiet = (node: Node): boolean =>
  node.nodeType === Node.TEXT_NODE || node.nodeType === Node.COMMENT_NODE;

const plainParent = (node: Node | null): boolean =>
  !(node instanceof Element) || node.closest(UNSAFE_TEXT) === null;

const textSafe = (record: MutationRecord): boolean => {
  const { target } = record;

  if (record.type === "characterData") {
    return (
      target.nodeType === Node.COMMENT_NODE ||
      (NON_SPACE.test(record.oldValue ?? "") &&
        solid(target) &&
        plainParent(target.parentNode))
    );
  }

  if (record.type !== "childList") {
    return false;
  }

  const nodes = [...record.addedNodes, ...record.removedNodes];

  if (!nodes.every(quiet)) {
    return false;
  }

  return (
    (!nodes.some((node) => node.nodeType === Node.TEXT_NODE) ||
      ([...record.addedNodes].some(solid) &&
        [...record.removedNodes].some(solid))) &&
    plainParent(target)
  );
};

const parentOfText = (record: MutationRecord): Element | null => {
  const node =
    record.type === "characterData" ? record.target.parentNode : record.target;

  return node instanceof Element ? node : null;
};

const createStirs = (): Pick<Ledger, "stir" | "stirredSince" | "turn"> => {
  const refs = new WeakMap<Element, WeakRef<Element>>();
  const stirred = new Map<WeakRef<Element>, number>();
  let turn = 0;
  let floor = 0;

  const stir = (el: Element | null): void => {
    turn += 1;

    if (el === null) {
      stirred.clear();
      floor = turn;

      return;
    }

    const ref = refs.get(el) ?? new WeakRef(el);

    refs.set(el, ref);
    stirred.delete(ref);
    stirred.set(ref, turn);

    const [oldest] = stirred;

    if (stirred.size > MAX_STIRRED && oldest !== undefined) {
      const [past, at] = oldest;

      stirred.delete(past);
      floor = at;
    }
  };

  const stirredSince = (since: number): readonly Element[] | null => {
    if (since < floor) {
      return null;
    }

    const found: Element[] = [];

    for (const [ref, at] of stirred) {
      const el = at > since ? ref.deref() : undefined;

      if (el !== undefined) {
        found.push(el);
      }
    }

    return found;
  };

  return { stir, stirredSince, turn: () => turn };
};

const createWorld = (watches: (root: ShadowRoot) => boolean): Ledger => {
  let stamp = 0;
  let text = 0;
  let base = 0;
  let log: (Element | null)[] = [];
  let hovered: WeakRef<Element> | null = null;
  let era = {};

  const bump = (): void => {
    stamp += 1;
    base = text;
    log = [];
    era = {};
  };

  const touch = (el: Element | null): void => {
    if (log.length >= TEXT_LOG) {
      bump();

      return;
    }

    log.push(el);
    text += 1;
  };

  const note = (record: MutationRecord): void => {
    if (textSafe(record)) {
      touch(parentOfText(record));
    } else {
      bump();
    }
  };

  const shift = (): void => {
    touch(null);
  };

  const hover = (el: Element | null): void => {
    if (el !== (hovered?.deref() ?? null)) {
      hovered = el ? new WeakRef(el) : null;
      bump();
    }
  };

  const mark = (): Mark => ({ stamp, text });

  const touched = (since: Mark): readonly (Element | null)[] | null =>
    since.stamp !== stamp || since.text < base
      ? null
      : log.slice(since.text - base);

  return {
    bump,
    era: () => era,
    hover,
    mark,
    note,
    shift,
    ...createStirs(),
    touched,
    watches,
  };
};

export type { Ledger };
export { createWorld };
