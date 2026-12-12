import { DOC } from "./doc";
import { tagOf } from "./dom";
import { flatParentOf } from "./el";
import { indexIn } from "./epoch";
import { HOLDS } from "./fills";

type Rank = { layer: number; z: number; node: Element; order: number };

type Step = {
  stacks: boolean;
  placed: boolean;
  flow: boolean;
  floats: boolean;
  z: number;
  order: number;
};

const SUNK = 0;
const BLOCK = 1;
const FLOAT = 2;
const INLINE = 3;
const PLACED = 4;
const RAISED = 5;

const APPLE_VENDOR = "Apple";

const ITEM = /^(?:inline-)?(?:flex|grid)$/u;

const WILL =
  /transform|perspective|opacity|filter|mask|clip-path|isolation|z-index|view-transition-name/u;

const MEDIA: ReadonlySet<string> = new Set([
  "canvas",
  "embed",
  "iframe",
  "img",
  "object",
  "picture",
  "svg",
  "video",
]);

const UNNAMED: ReadonlySet<string> = new Set(["none", "root"]);

const namedForTransition = (s: CSSStyleDeclaration): boolean =>
  !UNNAMED.has(
    (s as { viewTransitionName?: string }).viewTransitionName ?? "none"
  );

const groups = (s: CSSStyleDeclaration): boolean =>
  s.perspective !== "none" ||
  s.transformStyle === "preserve-3d" ||
  (s.contentVisibility ?? "visible") !== "visible" ||
  namedForTransition(s) ||
  HOLDS.test(s.contain) ||
  WILL.test(s.willChange);

const stacks = (s: CSSStyleDeclaration, item: boolean): boolean =>
  s.position === "fixed" ||
  s.position === "sticky" ||
  ((s.position !== "static" || item) && s.zIndex !== "auto") ||
  s.opacity !== "1" ||
  s.transform !== "none" ||
  s.translate !== "none" ||
  s.scale !== "none" ||
  s.rotate !== "none" ||
  s.filter !== "none" ||
  (s.backdropFilter ?? "none") !== "none" ||
  s.isolation === "isolate" ||
  s.mixBlendMode !== "normal" ||
  (s.maskImage !== "" && s.maskImage !== "none") ||
  s.clipPath !== "none" ||
  groups(s);

const zOf = (s: CSSStyleDeclaration): number =>
  s.zIndex === "auto" ? 0 : Math.trunc(Number(s.zIndex)) || 0;

const layerOf = (z: number): number => {
  if (z < 0) {
    return SUNK;
  }

  return z > 0 ? RAISED : PLACED;
};

const own = (node: Element, s: CSSStyleDeclaration, text: boolean): number =>
  text || MEDIA.has(tagOf(node)) || s.display.startsWith("inline")
    ? INLINE
    : BLOCK;

const stepOf = (at: Element, parent: Element | null): Step =>
  indexIn("order:steps", at, () => {
    const s = getComputedStyle(at);
    const item = parent !== null && ITEM.test(getComputedStyle(parent).display);

    return {
      floats: s.float !== "none",
      flow: item || s.display.startsWith("inline-") || s.float !== "none",
      order: item ? Math.trunc(Number(s.order)) || 0 : 0,
      placed: s.position !== "static",
      stacks: stacks(s, item),
      z: zOf(s),
    };
  });

const isolates = (el: Element): boolean => stepOf(el, flatParentOf(el)).stacks;

const rankOf = (node: Element, top: Element | null, text: boolean): Rank => {
  let context: Element | null = null;
  let z = 0;
  let placed: Element | null = null;
  let flow: Element | null = null;
  let floats = false;
  let order = 0;

  for (let at: Element | null = node; at && at !== top;) {
    const parent = flatParentOf(at);
    const step = stepOf(at, parent);

    ({ order } = step);

    if (step.stacks) {
      context = at;
      ({ z } = step);
    } else if (step.placed) {
      placed = at;
    }

    if (step.flow) {
      flow = at;
      ({ floats } = step);
    }

    at = parent;
  }

  if (context !== null) {
    return { layer: layerOf(z), node: context, order, z };
  }

  if (placed !== null) {
    return { layer: PLACED, node: placed, order, z: 0 };
  }

  if (flow !== null) {
    return { layer: floats ? FLOAT : INLINE, node: flow, order, z: 0 };
  }

  return { layer: own(node, getComputedStyle(node), text), node, order, z: 0 };
};

const commonOf = (a: Element, b: Element): Element | null => {
  const line = new Set<Element>();

  for (let at: Element | null = b; at; at = flatParentOf(at)) {
    line.add(at);
  }

  for (let at: Element | null = a; at; at = flatParentOf(at)) {
    if (line.has(at)) {
      return at;
    }
  }

  return null;
};

const precedes = (a: Element, b: Element): boolean =>
  Math.floor(a.compareDocumentPosition(b) / Node.DOCUMENT_POSITION_FOLLOWING) %
    2 ===
  1;

const ENGINE: { unordered: boolean | null } = { unordered: null };

const unordered = (): boolean => {
  ENGINE.unordered ??=
    globalThis.navigator?.vendor?.startsWith(APPLE_VENDOR) ?? false;

  return ENGINE.unordered;
};

const stacked = (layer: number): boolean => layer === SUNK || layer >= PLACED;

const lower = (a: Rank, b: Rank): boolean => {
  if (a.layer !== b.layer) {
    return a.layer < b.layer;
  }

  if (a.z !== b.z) {
    return a.z < b.z;
  }

  return a.order === b.order || (stacked(a.layer) && unordered())
    ? precedes(a.node, b.node)
    : a.order < b.order;
};

const CLEAR: ReadonlySet<string> = new Set(["rgba(0, 0, 0, 0)", "transparent"]);

const canvasOf = (floor: Element): boolean => {
  const root = DOC.documentElement(floor.ownerDocument);

  return (
    floor === root ||
    (floor === DOC.body(floor.ownerDocument) &&
      CLEAR.has(getComputedStyle(root).backgroundColor) &&
      getComputedStyle(root).backgroundImage === "none")
  );
};

const overFloor = (painter: Element, floor: Element | null): boolean => {
  if (floor === null || canvasOf(floor)) {
    return true;
  }

  const rank = rankOf(painter, floor, false);

  return rank.layer !== SUNK || stacks(getComputedStyle(floor), false);
};

const paintsBetween = (
  painter: Element,
  text: Element,
  floor: Element | null
): boolean => {
  const top = commonOf(painter, text);

  return (
    overFloor(painter, floor) &&
    lower(rankOf(painter, top, false), rankOf(text, top, true))
  );
};

const paintsAbove = (painter: Element, text: Element): boolean => {
  const top = commonOf(painter, text);

  return (
    top !== painter &&
    !lower(rankOf(painter, top, false), rankOf(text, top, true))
  );
};

const paintsOver = (painter: Element, text: Element): boolean => {
  const top = commonOf(painter, text);

  return (
    top !== painter &&
    top !== text &&
    lower(rankOf(text, top, true), rankOf(painter, top, false))
  );
};

const paintsBelow = (painter: Element, floor: Element): boolean => {
  const top = commonOf(painter, floor);

  if (top === floor) {
    return painter !== floor && !overFloor(painter, floor);
  }

  return (
    top !== painter &&
    lower(rankOf(painter, top, false), rankOf(floor, top, false))
  );
};

const sinksUnder = (painter: Element, owner: Element): boolean =>
  rankOf(painter, owner, false).layer === SUNK && !isolates(owner);

const paintsBefore = (a: Element, b: Element): boolean => {
  const top = commonOf(a, b);

  if (top === a) {
    return !sinksUnder(b, a);
  }

  if (top === b) {
    return sinksUnder(a, b);
  }

  return lower(rankOf(a, top, false), rankOf(b, top, false));
};

const GAUGES: ReadonlySet<string> = new Set(["meter", "progress"]);

const raisedIn = (painter: Element, owner: Element): boolean =>
  rankOf(painter, owner, false).layer >= PLACED;

export {
  namedForTransition,
  CLEAR,
  GAUGES,
  MEDIA,
  isolates,
  paintsAbove,
  paintsBefore,
  sinksUnder,
  paintsBelow,
  paintsBetween,
  paintsOver,
  raisedIn,
};
