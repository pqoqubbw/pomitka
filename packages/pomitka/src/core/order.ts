import { animates } from "./animated";
import { DOC } from "./doc";
import { tagOf } from "./dom";
import { flatParentOf } from "./el";
import { epochMemo, inEpoch, indexIn } from "./epoch";
import { CONTAINED } from "./holds";

type Rank = {
  layer: number;
  z: number;
  node: Element;
  order: number;
  last: boolean | null;
};

type Fore = { style: CSSStyleDeclaration; last: boolean };

type Painter = { el: Element; fore: Fore | null };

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

const OUT: ReadonlySet<string> = new Set(["absolute", "fixed"]);

const APPLE_VENDOR = "Apple";

const ITEM: Readonly<RegExp> = /^(?:inline-)?(?:flex|grid)$/u;

const WILL =
  /transform|translate|rotate|scale|perspective|opacity|filter|mask|mix-blend-mode|clip-path|isolation|z-index|view-transition-name/u;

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
  CONTAINED.test(s.contain) ||
  WILL.test(s.willChange);

const turned = (s: CSSStyleDeclaration): boolean =>
  s.transform !== "none" ||
  s.translate !== "none" ||
  s.scale !== "none" ||
  s.rotate !== "none";

const stacks = (
  s: CSSStyleDeclaration,
  item: boolean,
  inline = false
): boolean =>
  s.position === "fixed" ||
  s.position === "sticky" ||
  ((s.position !== "static" || item) && s.zIndex !== "auto") ||
  s.opacity !== "1" ||
  (!inline && turned(s)) ||
  s.filter !== "none" ||
  (s.backdropFilter ?? "none") !== "none" ||
  s.isolation === "isolate" ||
  s.mixBlendMode !== "normal" ||
  (s.maskImage !== "" && s.maskImage !== "none") ||
  s.clipPath !== "none" ||
  groups(s);

const PAINTED_KEYS: ReadonlySet<string> = new Set([
  "backdropFilter",
  "filter",
  "opacity",
]);

const STACKED_KEYS: ReadonlySet<string> = new Set([
  ...PAINTED_KEYS,
  "rotate",
  "scale",
  "transform",
  "translate",
]);

const CLIPPED_KEYS: ReadonlySet<string> = new Set(["clipPath"]);

const inGecko = (): boolean => CSS.supports("-moz-appearance", "none");

const flowsInline = (el: Element): boolean =>
  !MEDIA.has(tagOf(el)) && getComputedStyle(el).display === "inline";

const layered = (el: Element): boolean =>
  flowsInline(el)
    ? animates(el, PAINTED_KEYS) && inGecko()
    : animates(el, STACKED_KEYS) || (animates(el, CLIPPED_KEYS) && !inGecko());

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

const stepFrom = (
  s: CSSStyleDeclaration,
  item: boolean,
  inline = false
): Step => ({
  floats: s.float !== "none",
  flow: item || s.display.startsWith("inline-") || s.float !== "none",
  order: item && !OUT.has(s.position) ? Math.trunc(Number(s.order)) || 0 : 0,
  placed: s.position !== "static",
  stacks: stacks(s, item, inline),
  z: s.position !== "static" || item ? zOf(s) : 0,
});

const stepOf = (at: Element, parent: Element | null): Step =>
  indexIn("order:steps", at, () => {
    const step = stepFrom(
      getComputedStyle(at),
      parent !== null && ITEM.test(getComputedStyle(parent).display),
      flowsInline(at)
    );

    return step.stacks || !layered(at) ? step : { ...step, stacks: true };
  });

const isolates = (el: Element): boolean => stepOf(el, flatParentOf(el)).stacks;

const levelOf = (el: Element): number => stepOf(el, flatParentOf(el)).z;

const readRank = (
  node: Element,
  top: Element | null,
  text: boolean,
  fore: Fore | null
): Rank => {
  let context: Element | null = null;
  let z = 0;
  let placed: Element | null = null;
  let flow: Element | null = null;
  let floats = false;
  let order = 0;
  const mine = { context: false, flow: false, placed: false };

  const take = (at: Element, step: Step, pseudo: boolean): void => {
    ({ order } = step);

    if (step.stacks) {
      context = at;
      ({ z } = step);
      mine.context = pseudo;
    } else if (step.placed) {
      placed = at;
      mine.placed = pseudo;
    }

    if (step.flow) {
      flow = at;
      ({ floats } = step);
      mine.flow = pseudo;
    }
  };

  if (fore !== null) {
    take(
      node,
      stepFrom(fore.style, ITEM.test(getComputedStyle(node).display)),
      true
    );
  }

  for (let at: Element | null = node; at && at !== top;) {
    const parent = flatParentOf(at);

    take(at, stepOf(at, parent), false);
    at = parent;
  }

  const edge = fore === null ? null : fore.last;

  if (context !== null) {
    return {
      last: mine.context ? edge : null,
      layer: layerOf(z),
      node: context,
      order,
      z,
    };
  }

  if (placed !== null) {
    return {
      last: mine.placed ? edge : null,
      layer: PLACED,
      node: placed,
      order,
      z: 0,
    };
  }

  if (flow !== null) {
    return {
      last: mine.flow ? edge : null,
      layer: floats ? FLOAT : INLINE,
      node: flow,
      order,
      z: 0,
    };
  }

  return {
    last: edge,
    layer: own(node, fore?.style ?? getComputedStyle(node), text),
    node,
    order,
    z: 0,
  };
};

type Ranks = { ink: Map<Element, Rank>; paint: Map<Element, Rank> };

const newRanks = (): Ranks => ({ ink: new Map(), paint: new Map() });

const newRanksByTop = (): Map<Element | null, Ranks> => new Map();

const rankOf = (
  node: Element,
  top: Element | null,
  text: boolean,
  fore: Fore | null = null
): Rank => {
  if (fore !== null || !inEpoch()) {
    return readRank(node, top, text, fore);
  }

  const tops = epochMemo("order:ranks", newRanksByTop);
  let ranks = tops.get(top);

  if (ranks === undefined) {
    ranks = newRanks();
    tops.set(top, ranks);
  }

  const known = text ? ranks.ink : ranks.paint;
  let rank = known.get(node);

  if (rank === undefined) {
    rank = readRank(node, top, text, null);
    known.set(node, rank);
  }

  return rank;
};

type Meeting = { of: Element | null; tops: Map<Element, Element | null> };

const newMeeting = (): Meeting => ({ of: null, tops: new Map() });

const commonOf = (a: Element, b: Element): Element | null => {
  const meeting = epochMemo("order:meeting", newMeeting);
  const { tops } = meeting;

  if (meeting.of !== b) {
    meeting.of = b;
    tops.clear();

    for (let at: Element | null = b; at; at = flatParentOf(at)) {
      tops.set(at, at);
    }
  }

  const line: Element[] = [];
  let top: Element | null = null;

  for (let at: Element | null = a; at; at = flatParentOf(at)) {
    const known = tops.get(at);

    if (known !== undefined) {
      top = known;

      break;
    }

    line.push(at);
  }

  for (const at of line) {
    tops.set(at, top);
  }

  return top;
};

const precedes = (a: Element, b: Element): boolean =>
  Math.floor(a.compareDocumentPosition(b) / Node.DOCUMENT_POSITION_FOLLOWING) %
    2 ===
  1;

const ENGINE: { apple: boolean | null } = { apple: null };

const appleEngine = (): boolean => {
  ENGINE.apple ??=
    globalThis.navigator?.vendor?.startsWith(APPLE_VENDOR) ?? false;

  return ENGINE.apple;
};

const stacked = (layer: number): boolean => layer === SUNK || layer >= PLACED;

const inside = (inner: Element, outer: Element): boolean => {
  for (let at = flatParentOf(inner); at; at = flatParentOf(at)) {
    if (at === outer) {
      return true;
    }
  }

  return false;
};

const ahead = (a: Rank, b: Rank): boolean => {
  if (a.node === b.node) {
    return a.last === null ? b.last !== null : b.last === true && !a.last;
  }

  if (a.last !== null && inside(b.node, a.node)) {
    return !a.last;
  }

  if (b.last !== null && inside(a.node, b.node)) {
    return b.last;
  }

  return precedes(a.node, b.node);
};

const lower = (a: Rank, b: Rank): boolean => {
  if (a.layer !== b.layer) {
    return a.layer < b.layer;
  }

  if (a.z !== b.z) {
    return a.z < b.z;
  }

  return a.order === b.order || (stacked(a.layer) && appleEngine())
    ? ahead(a, b)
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

  return (
    rank.layer !== SUNK ||
    stacks(getComputedStyle(floor), false, flowsInline(floor)) ||
    layered(floor)
  );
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

const buriedUnder = (painter: Element, floor: Element): boolean => {
  const top = commonOf(painter, floor);

  if (canvasOf(floor)) {
    return false;
  }

  if (top === floor) {
    return painter !== floor && !overFloor(painter, floor);
  }

  return (
    top !== painter &&
    lower(rankOf(painter, top, true), rankOf(floor, top, false))
  );
};

const sunkBelow = (
  text: Element,
  paints: (owner: Element) => boolean
): boolean => {
  let sunk = false;

  for (let at: Element | null = text; at;) {
    const parent = flatParentOf(at);
    const step = stepOf(at, parent);

    if (step.stacks) {
      sunk = step.z < 0;
    }

    if (
      sunk &&
      parent !== null &&
      !canvasOf(parent) &&
      !isolates(parent) &&
      paints(parent)
    ) {
      return true;
    }

    at = parent;
  }

  return false;
};

const GAUGES: ReadonlySet<string> = new Set(["meter", "progress"]);

const raisedIn = (painter: Element, owner: Element): boolean =>
  rankOf(painter, owner, false).layer >= PLACED;

const sinks = (painter: Painter, owner: Element): boolean =>
  rankOf(painter.el, owner, false, painter.fore).layer === SUNK &&
  !isolates(owner);

const beforeEither = (a: Painter, b: Painter): boolean => {
  const top = a.el === b.el ? a.el : commonOf(a.el, b.el);

  if (top === a.el && a.fore === null) {
    return !sinks(b, a.el);
  }

  if (top === b.el && b.fore === null) {
    return sinks(a, b.el);
  }

  return lower(
    rankOf(a.el, top, false, a.fore),
    rankOf(b.el, top, false, b.fore)
  );
};

const sinksUnder = (
  painter: Element,
  owner: Element,
  fore: Fore | null = null
): boolean => sinks({ el: painter, fore }, owner);

const paintsBefore = (a: Element, b: Element): boolean =>
  beforeEither({ el: a, fore: null }, { el: b, fore: null });

const foreAbove = (host: Element, fore: Fore, text: Element): boolean => {
  const top = commonOf(host, text);

  return !lower(rankOf(host, top, false, fore), rankOf(text, top, true));
};

export type { Fore, Painter };

export {
  appleEngine,
  beforeEither,
  buriedUnder,
  canvasOf,
  foreAbove,
  namedForTransition,
  CLEAR,
  GAUGES,
  ITEM,
  MEDIA,
  isolates,
  levelOf,
  paintsAbove,
  paintsBefore,
  sinksUnder,
  paintsBelow,
  paintsBetween,
  paintsOver,
  raisedIn,
  stacks,
  sunkBelow,
};
