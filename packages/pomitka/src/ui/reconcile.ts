type Item = { key: string; sig: string; build: () => HTMLElement };

type Rows = Map<string, { sig: string; node: HTMLElement }>;

const reconcile = (
  parent: HTMLElement,
  items: readonly Item[],
  cache: Rows
): boolean => {
  const next: Rows = new Map();
  let cursor = parent.firstElementChild;
  let changed = false;

  for (const item of items) {
    const known = cache.get(item.key);
    const node =
      known !== undefined && known.sig === item.sig ? known.node : item.build();

    next.set(item.key, { node, sig: item.sig });

    if (node === cursor) {
      cursor = cursor.nextElementSibling;
    } else {
      if (cursor) {
        cursor.before(node);
      } else {
        parent.append(node);
      }

      changed = true;
    }
  }

  while (cursor) {
    const after = cursor.nextElementSibling;

    cursor.remove();
    cursor = after;
    changed = true;
  }

  cache.clear();

  for (const [key, value] of next) {
    cache.set(key, value);
  }

  return changed;
};

const keyOfNode = (node: Node, index: number): string =>
  node instanceof HTMLElement && node.dataset.key !== undefined
    ? `k:${node.dataset.key}`
    : `i:${index}:${node.nodeName}`;

const syncAttributes = (from: Element, to: Element): void => {
  for (const name of from.getAttributeNames()) {
    if (name !== "style" && name !== "data-pressed" && !to.hasAttribute(name)) {
      from.removeAttribute(name);
    }
  }

  for (const name of to.getAttributeNames()) {
    const value = to.getAttribute(name) ?? "";

    if (from.getAttribute(name) !== value) {
      from.setAttribute(name, value);
    }
  }
};

const MORPH: { node: (from: Node, to: Node) => boolean } = {
  node: () => false,
};

const morphInto = (parent: Element, next: readonly Node[]): boolean => {
  const old = new Map<string, Node>();
  let changed = false;

  for (const [index, child] of [...parent.childNodes].entries()) {
    old.set(keyOfNode(child, index), child);
  }

  let cursor = parent.firstChild;

  for (const [index, node] of next.entries()) {
    const known = old.get(keyOfNode(node, index));
    let kept: Node = node;

    if (known !== undefined && known.nodeName === node.nodeName) {
      old.delete(keyOfNode(node, index));
      kept = known;
      changed = MORPH.node(known, node) || changed;
    }

    if (kept === cursor) {
      cursor = cursor.nextSibling;
    } else {
      if (cursor) {
        cursor.before(kept);
      } else {
        parent.append(kept);
      }

      changed = true;
    }
  }

  while (cursor) {
    const after = cursor.nextSibling;

    cursor.remove();
    cursor = after;
    changed = true;
  }

  return changed;
};

const morphNode = (from: Node, to: Node): boolean => {
  if (from.nodeType === Node.TEXT_NODE) {
    if (from.nodeValue !== to.nodeValue) {
      from.nodeValue = to.nodeValue;

      return true;
    }

    return false;
  }

  if (from instanceof Element && to instanceof Element) {
    if (from.isEqualNode(to)) {
      return false;
    }

    syncAttributes(from, to);
    morphInto(from, [...to.childNodes]);

    return true;
  }

  return false;
};

MORPH.node = morphNode;

export type { Item, Rows };
export { morphInto, reconcile };
