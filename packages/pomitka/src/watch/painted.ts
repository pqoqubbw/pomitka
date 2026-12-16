import { parentOf } from "../core/el";

type Box = {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
};

const NON_SPACE = /\S/u;

const EDGE_SLACK = 1;

const FIELDS: ReadonlySet<string> = new Set(["input", "select", "textarea"]);

const OUT_OF_FLOW: ReadonlySet<string> = new Set([
  "absolute",
  "fixed",
  "sticky",
]);

const boxOf = (el: Element): Box | null => {
  if (!el.isConnected) {
    return null;
  }

  const rect = el.getBoundingClientRect();

  if (rect.width <= 0 || rect.height <= 0) {
    return null;
  }

  const view = el.ownerDocument.defaultView;
  const x = view?.scrollX ?? 0;
  const y = view?.scrollY ?? 0;

  return {
    bottom: rect.bottom + y,
    left: rect.left + x,
    right: rect.right + x,
    top: rect.top + y,
  };
};

const meets = (box: Box, areas: readonly Box[]): boolean =>
  areas.some(
    (area) =>
      box.left < area.right &&
      area.left < box.right &&
      box.top < area.bottom &&
      area.top < box.bottom
  );

const encloses = (outer: Box, inner: Box): boolean =>
  outer.left - EDGE_SLACK <= inner.left &&
  outer.top - EDGE_SLACK <= inner.top &&
  outer.right + EDGE_SLACK >= inner.right &&
  outer.bottom + EDGE_SLACK >= inner.bottom;

const upOf = (el: Element): Element | null => {
  const parent = parentOf(el);

  if (parent !== null) {
    return parent;
  }

  const top = el.getRootNode();

  return top instanceof ShadowRoot ? top.host : null;
};

const bearsText = (el: Element): boolean => {
  if (FIELDS.has(el.localName)) {
    return true;
  }

  for (let node = el.firstChild; node; node = node.nextSibling) {
    if (
      node.nodeType === Node.TEXT_NODE &&
      NON_SPACE.test(node.nodeValue ?? "")
    ) {
      return true;
    }
  }

  return false;
};

export type { Box };
export { bearsText, boxOf, encloses, meets, OUT_OF_FLOW, upOf };
