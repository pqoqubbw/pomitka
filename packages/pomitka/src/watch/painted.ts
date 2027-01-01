import { matchesOf, nodeAfter, parentOf } from "../core/el";
import { filterSpill, flareOf } from "../core/fills";

type Box = {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
};

const NON_SPACE = /\S/u;

const EDGE_SLACK = 1;

const FIELDS: ReadonlySet<string> = new Set(["input", "select", "textarea"]);

const PRESSABLE = 'a[href], button, [role="button" i], [role="link" i]';

const STATEFUL =
  '[aria-pressed], [role="checkbox" i], [role="radio" i], [role="switch" i], [role="slider" i], [role="tab" i]';

const ICONS = "svg, img, i";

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

const FLARED = 200;

type Room = { left: number };

const flaresIn = (el: Element, room: Room): DOMRect[] => {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT);
  const flares: DOMRect[] = [];

  for (let at = 0; at < FLARED; at += 1) {
    if (walker.currentNode instanceof Element) {
      flares.push(...flareOf(walker.currentNode));
    }

    if (room.left <= 0 || walker.nextNode() === null) {
      break;
    }

    room.left -= 1;
  }

  return flares.filter(({ height, width }) => width * height > 0);
};

const paintOf = (el: Element, room: Room): Box | null => {
  const box = boxOf(el);

  if (box === null) {
    return null;
  }

  const rect = el.getBoundingClientRect();
  const x = box.left - rect.left;
  const y = box.top - rect.top;
  const flares = flaresIn(el, room);
  const { by } = filterSpill(getComputedStyle(el).filter);

  return {
    bottom:
      Math.max(box.bottom, ...flares.map((flare) => flare.bottom + y)) + by,
    left: Math.min(box.left, ...flares.map((flare) => flare.left + x)) - by,
    right: Math.max(box.right, ...flares.map((flare) => flare.right + x)) + by,
    top: Math.min(box.top, ...flares.map((flare) => flare.top + y)) - by,
  };
};

const reachOf = (el: Element, room: Room): Box | null => {
  const own = paintOf(el, room);

  if (own !== null) {
    return own;
  }

  const walker = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT);
  const boxes: Box[] = [];

  for (let at = 0; at < FLARED && room.left > 0; at += 1) {
    const inner = walker.nextNode();

    if (!(inner instanceof Element)) {
      break;
    }

    const box = boxOf(inner);

    room.left -= 1;

    if (box !== null) {
      boxes.push(box);
    }
  }

  return boxes.length === 0
    ? null
    : {
        bottom: Math.max(...boxes.map(({ bottom }) => bottom)),
        left: Math.min(...boxes.map(({ left }) => left)),
        right: Math.max(...boxes.map(({ right }) => right)),
        top: Math.min(...boxes.map(({ top }) => top)),
      };
};

const FLARE = 48;

const spreadOf = ({ bottom, left, right, top }: Box): Box => ({
  bottom: bottom + FLARE,
  left: left - FLARE,
  right: right + FLARE,
  top: top - FLARE,
});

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

const inkBox = (el: Element): Box | null => {
  const box = boxOf(el);

  if (box !== null || !matchesOf(el, PRESSABLE)) {
    return box;
  }

  for (const icon of el.querySelectorAll(ICONS)) {
    const inner = boxOf(icon);

    if (inner !== null) {
      return inner;
    }
  }

  return null;
};

const bearsInk = (el: Element): boolean => {
  if (
    FIELDS.has(el.localName) ||
    matchesOf(el, STATEFUL) ||
    matchesOf(el, PRESSABLE)
  ) {
    return true;
  }

  for (let node = el.firstChild; node; node = nodeAfter(node)) {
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
export {
  bearsInk,
  boxOf,
  encloses,
  inkBox,
  meets,
  OUT_OF_FLOW,
  reachOf,
  spreadOf,
  upOf,
};
