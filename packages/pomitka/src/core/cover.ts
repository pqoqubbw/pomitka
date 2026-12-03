import type { RuleContext } from "../types";
import { DOC } from "./doc";
import { flatParentOf } from "./el";
import { epochMemo, inEpoch } from "./epoch";
import { shadowBands, visibleShadow } from "./fills";
import { mayHavePseudos } from "./pseudo";

type Box = { left: number; top: number; right: number; bottom: number };

type Island = Element | null;

type Painter = {
  el: Element;
  box: Box;
  island: Island;
  order: number;
  style: CSSStyleDeclaration;
  plain?: boolean;
};

type Kin = {
  above: Map<Element, boolean>;
  related: (el: Element) => boolean;
};

type Pinned = { el: Element; box: Box; below: boolean; full: boolean };

type Index = {
  bands: Map<Island, Map<number, Painter[]>>;
  pinned: Pinned[];
  islands: Set<Element>;
  orders: Map<Element, number>;
  origins: Map<Island, { x: number; y: number }>;
};

const BAND = 256;

const SLACK = 1;

const SCROLLING: ReadonlySet<string> = new Set(["auto", "scroll"]);

const PINNED: ReadonlySet<string> = new Set(["fixed", "sticky"]);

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

const CLEAR = new Set(["rgba(0, 0, 0, 0)", "transparent"]);

const PSEUDOS = ["::before", "::after"] as const;

const plainOf = (s: CSSStyleDeclaration): boolean =>
  s.position === "static" &&
  s.float === "none" &&
  s.zIndex === "auto" &&
  s.opacity === "1" &&
  s.transform === "none" &&
  s.filter === "none" &&
  s.backdropFilter === "none" &&
  s.isolation === "auto" &&
  s.mixBlendMode === "normal" &&
  s.willChange === "auto" &&
  s.clipPath === "none" &&
  s.order === "0";

const boxOf = (r: DOMRect): Box => ({
  bottom: r.bottom,
  left: r.left,
  right: r.right,
  top: r.top,
});

const shift = (b: Box, x: number, y: number): Box => ({
  bottom: b.bottom + y,
  left: b.left + x,
  right: b.right + x,
  top: b.top + y,
});

const meets = (a: Box, b: Box): boolean =>
  a.left < b.right - SLACK &&
  a.right > b.left + SLACK &&
  a.top < b.bottom - SLACK &&
  a.bottom > b.top + SLACK;

const scrolls = (s: CSSStyleDeclaration): boolean =>
  SCROLLING.has(s.overflowX) || SCROLLING.has(s.overflowY);

const bordered = (s: CSSStyleDeclaration): boolean =>
  s.borderStyle !== "none" &&
  [
    s.borderTopWidth,
    s.borderRightWidth,
    s.borderBottomWidth,
    s.borderLeftWidth,
  ].some((width) => width !== "0px");

const NON_SPACE = /\S/u;

const ownText = (el: Element): boolean => {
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

const placedPseudo = (el: Element, ctx: RuleContext): boolean => {
  if (!mayHavePseudos(el, ctx)) {
    return false;
  }

  return PSEUDOS.some((pseudo) => {
    const p = getComputedStyle(el, pseudo);

    return (
      p.content !== "none" &&
      p.content !== "normal" &&
      p.display !== "none" &&
      p.position !== "static"
    );
  });
};

const paints = (
  el: Element,
  s: CSSStyleDeclaration,
  ctx: RuleContext
): boolean =>
  MEDIA.has(el.localName) ||
  ownText(el) ||
  !CLEAR.has(s.backgroundColor) ||
  s.backgroundImage !== "none" ||
  s.filter !== "none" ||
  bordered(s) ||
  placedPseudo(el, ctx);

const SHOWN = { opacityProperty: true, visibilityProperty: true } as const;

const showsPaint = (
  el: Element,
  s: CSSStyleDeclaration,
  ctx: RuleContext
): boolean => {
  if (s.opacity === "0") {
    return false;
  }

  if (el.checkVisibility(SHOWN) && paints(el, s, ctx)) {
    return true;
  }

  for (const inner of el.querySelectorAll("*")) {
    const box = inner.getBoundingClientRect();

    if (ctx.shadowRootOf(inner) !== null) {
      return true;
    }

    if (
      box.width > 0 &&
      box.height > 0 &&
      inner.checkVisibility(SHOWN) &&
      paints(inner, getComputedStyle(inner), ctx)
    ) {
      return true;
    }
  }

  return false;
};

const islandOrigin = (island: Island): { x: number; y: number } => {
  if (island === null) {
    return { x: scrollX, y: scrollY };
  }

  const r = island.getBoundingClientRect();

  return {
    x: island.scrollLeft - r.left - island.clientLeft,
    y: island.scrollTop - r.top - island.clientTop,
  };
};

const placed = (r: DOMRect, island: Island, index: Index): Box => {
  let o = index.origins.get(island);

  if (o === undefined) {
    o = islandOrigin(island);
    index.origins.set(island, o);
  }

  return shift(boxOf(r), o.x, o.y);
};

const inIsland = (r: DOMRect, island: Island): Box => {
  const o = islandOrigin(island);

  return shift(boxOf(r), o.x, o.y);
};

const reachOf = (el: Element, s: CSSStyleDeclaration): Element => {
  if (s.position !== "absolute") {
    return el;
  }

  for (let p = el.parentElement; p; p = p.parentElement) {
    if (getComputedStyle(p).position !== "static") {
      return p;
    }
  }

  return el;
};

const pushChildren = (
  stack: Visit[],
  el: Element,
  walk: Walk,
  ctx: RuleContext
): void => {
  const root = ctx.shadowRootOf(el);

  for (const parent of root ? [el, root] : [el]) {
    const { children } = parent;

    for (let at = children.length - 1; at >= 0; at -= 1) {
      const child = children[at];

      if (child) {
        stack.push({ el: child, walk });
      }
    }
  }
};

const addPainter = (index: Index, painter: Painter): void => {
  let bands = index.bands.get(painter.island);

  if (!bands) {
    bands = new Map();
    index.bands.set(painter.island, bands);
  }

  const first = Math.floor(painter.box.top / BAND);
  const last = Math.floor(painter.box.bottom / BAND);

  for (let band = first; band <= last; band += 1) {
    const list = bands.get(band) ?? [];

    list.push(painter);
    bands.set(band, list);
  }
};

type Walk = { island: Island; pinned: Element | null };

type Visit = { el: Element; walk: Walk };

const addPaint = (
  el: Element,
  s: CSSStyleDeclaration,
  walk: Walk,
  index: Index,
  order: number,
  ctx: RuleContext
): void => {
  const whole = paints(el, s, ctx);

  if (!whole && !visibleShadow(s.boxShadow)) {
    return;
  }

  const rect = reachOf(el, s).getBoundingClientRect();
  const pieces =
    s.display === "inline" && s.position === "static"
      ? [...el.getClientRects()]
      : [rect];
  const boxes = whole
    ? pieces
    : pieces.flatMap((piece) => shadowBands(s.boxShadow, piece));

  for (const box of boxes) {
    addPainter(index, {
      box: placed(box, walk.island, index),
      el,
      island: walk.island,
      order,
      style: s,
    });
  }
};

const visit = (
  el: Element,
  walk: Walk,
  index: Index,
  ctx: RuleContext
): Walk | null => {
  if (ctx.isOwn(el) || el.localName.startsWith("pomitka")) {
    return null;
  }

  const s = getComputedStyle(el);

  if (s.display === "none") {
    return null;
  }

  const order = index.orders.size;

  index.orders.set(el, order);

  const pinnedHere = walk.pinned === null && PINNED.has(s.position);
  const pinned = pinnedHere ? el : walk.pinned;

  if (pinnedHere) {
    const r = el.getBoundingClientRect();

    index.islands.add(el);

    index.pinned.push({
      below: s.zIndex.startsWith("-"),
      box: boxOf(r),
      el,
      full:
        r.width >= ctx.win.innerWidth - SLACK &&
        r.height >= ctx.win.innerHeight - SLACK &&
        showsPaint(el, s, ctx),
    });
  } else if (s.display !== "contents") {
    addPaint(el, s, walk, index, order, ctx);
  }

  const inner =
    !pinnedHere && scrolls(s) && el !== DOC.documentElement(document);

  if (inner) {
    index.islands.add(el);

    addPainter(index, {
      box: placed(el.getBoundingClientRect(), walk.island, index),
      el,
      island: walk.island,
      order,
      style: s,
    });
  }

  return inner || pinnedHere ? { island: el, pinned } : walk;
};

const indexSteps = function* indexSteps(
  ctx: RuleContext
): Generator<undefined, Index, undefined> {
  const index: Index = {
    bands: new Map(),
    islands: new Set(),
    orders: new Map(),
    origins: new Map(),
    pinned: [],
  };
  const stack: Visit[] = [
    { el: DOC.documentElement(document), walk: { island: null, pinned: null } },
  ];

  for (let top = stack.pop(); top; top = stack.pop()) {
    const next = visit(top.el, top.walk, index, ctx);

    if (next) {
      pushChildren(stack, top.el, next, ctx);
    }

    yield;
  }

  return index;
};

type Built = { index: Index | null; defer: boolean };

const UNBUILT = new Error("pomitka: cover index not built");

const boxOfPass = (ctx: RuleContext): Built =>
  ctx.pass("cover:index", (): Built => ({ defer: false, index: null }));

const indexOf = (ctx: RuleContext): Index => {
  const box = boxOfPass(ctx);

  if (box.index === null) {
    if (box.defer) {
      throw UNBUILT;
    }

    const steps = indexSteps(ctx);
    let step = steps.next();

    while (step.done !== true) {
      step = steps.next();
    }

    box.index = step.value;
  }

  return box.index;
};

const originsHold = (index: Index): boolean => {
  for (const [island, origin] of index.origins) {
    const now = islandOrigin(island);

    if (now.x !== origin.x || now.y !== origin.y) {
      return false;
    }
  }

  return true;
};

const buildSliced = function* buildSliced(
  ctx: RuleContext,
  box: Built
): Generator<undefined, void, undefined> {
  const mark = {};

  epochMemo("cover:build", () => mark);

  const index = yield* indexSteps(ctx);

  if (
    box.index === null &&
    epochMemo("cover:build", () => null) === mark &&
    originsHold(index)
  ) {
    box.index = index;
  }
};

const withCover = function* withCover<T>(
  ctx: RuleContext,
  run: () => T
): Generator<undefined, T, undefined> {
  const box = boxOfPass(ctx);

  if (box.index !== null || !inEpoch()) {
    return run();
  }

  box.defer = true;

  try {
    return run();
  } catch (error) {
    if (error !== UNBUILT) {
      throw error;
    }
  } finally {
    box.defer = false;
  }

  yield* buildSliced(ctx, box);

  return run();
};

const prepareCover = function* prepareCover(
  ctx: RuleContext
): Generator<undefined, () => void, undefined> {
  const box = boxOfPass(ctx);
  const index = box.index ?? (yield* indexSteps(ctx));

  return () => {
    box.index ??= index;
  };
};

const kinOf = (owners: readonly Element[]): Kin => {
  const above = new Map<Element, boolean>();
  const own = new Set(owners);

  for (const owner of owners) {
    const line: Element[] = [];
    let top = -1;

    for (let node: Element | null = owner; node; node = flatParentOf(node)) {
      if (own.has(node)) {
        top = line.length;
      }

      line.push(node);
    }

    for (const [at, node] of line.entries()) {
      if (at <= top) {
        above.set(node, true);
      } else if (!above.has(node)) {
        above.set(node, false);
      }
    }
  }

  const related = (el: Element): boolean => {
    for (let node: Element | null = el; node; node = flatParentOf(node)) {
      const under = above.get(node);

      if (under !== undefined) {
        return node === el || under;
      }
    }

    return false;
  };

  return { above, related };
};

const chainOf = (el: Element, kin: Kin, index: Index): Element[] => {
  const chain: Element[] = [];

  for (const node of kin.above.keys()) {
    if (node !== el && index.islands.has(node)) {
      chain.unshift(node);
    }
  }

  return chain;
};

const pinnedRootOf = (kin: Kin, index: Index): Element | null =>
  index.pinned.find((pin) => kin.above.has(pin.el))?.el ?? null;

const contains = (outer: Box, inner: Box): boolean =>
  outer.left <= inner.left + SLACK &&
  outer.right >= inner.right - SLACK &&
  outer.top <= inner.top + SLACK &&
  outer.bottom >= inner.bottom - SLACK;

const fitSpan = (
  start: number,
  size: number,
  from: number,
  to: number
): [number, number] => {
  if (size > to - from) {
    return [from, to];
  }

  const at = Math.min(Math.max(start, from), to - size);

  return [at, at + size];
};

const projectInto = (text: DOMRect, box: DOMRect): DOMRect => {
  const [left, right] = fitSpan(text.left, text.width, box.left, box.right);
  const [top, bottom] = fitSpan(text.top, text.height, box.top, box.bottom);

  return new DOMRect(left, top, right - left, bottom - top);
};

const opaqueWithin = (
  el: Element,
  root: Element,
  text: DOMRect,
  index: Index
): boolean => {
  let rect = text;

  for (let p: Element | null = el; p; p = flatParentOf(p)) {
    const s = getComputedStyle(p);
    const box = p.getBoundingClientRect();

    if (
      s.backgroundImage === "none" &&
      s.backgroundColor.startsWith("rgb(") &&
      contains(boxOf(box), boxOf(rect))
    ) {
      return true;
    }

    if (p === root) {
      return false;
    }

    if (index.islands.has(p)) {
      rect = projectInto(rect, box);
    }
  }

  return false;
};

const inOrder = (el: Element, memo: Map<Element, boolean>): boolean => {
  const line: Element[] = [];
  let result = true;

  for (let node: Element | null = el; node; node = flatParentOf(node)) {
    const known = memo.get(node);

    if (known !== undefined) {
      result = known;

      break;
    }

    line.push(node);

    const s = getComputedStyle(node);

    if (
      s.order !== "0" ||
      (s.position !== "static" && s.zIndex.startsWith("-"))
    ) {
      result = false;

      break;
    }
  }

  for (const node of line) {
    memo.set(node, result);
  }

  return result;
};

type Query = {
  kin: Kin;
  skip: Element | null;
  after: number;
};

const below = (painter: Painter, query: Query): boolean =>
  painter.order < query.after && (painter.plain ??= plainOf(painter.style));

const hitsIsland = (
  index: Index,
  island: Island,
  region: Box,
  query: Query
): boolean => {
  const bands = index.bands.get(island);

  if (!bands) {
    return false;
  }

  const first = Math.floor(region.top / BAND);
  const last = Math.floor(region.bottom / BAND);

  for (let band = first; band <= last; band += 1) {
    for (const painter of bands.get(band) ?? []) {
      if (
        painter.el !== query.skip &&
        meets(painter.box, region) &&
        !below(painter, query) &&
        !query.kin.related(painter.el)
      ) {
        return true;
      }
    }
  }

  return false;
};

type Level = { el: Element; z: number };

const contextual = (s: CSSStyleDeclaration): boolean =>
  (s.position !== "static" && s.zIndex !== "auto") ||
  s.position === "fixed" ||
  s.position === "sticky" ||
  s.opacity !== "1" ||
  s.transform !== "none" ||
  s.filter !== "none" ||
  s.isolation === "isolate" ||
  s.mixBlendMode !== "normal" ||
  (s.maskImage !== "" && s.maskImage !== "none") ||
  s.clipPath !== "none" ||
  s.willChange !== "auto" ||
  s.contain.includes("paint");

const levelOf = (node: Element): Level | null => {
  const html = DOC.documentElement(document);
  let context: Element | null = null;
  let positioned: Element | null = null;

  for (
    let at: Element | null = node;
    at && at !== html;
    at = at.parentElement
  ) {
    const s = getComputedStyle(at);

    if (contextual(s)) {
      context = at;
    } else if (s.position !== "static") {
      positioned = at;
    }
  }

  const top = context ?? positioned;

  if (top === null) {
    return null;
  }

  const z = getComputedStyle(top).zIndex;

  return { el: top, z: z === "auto" ? 0 : Number(z) };
};

const underneath = (index: Index, pin: Element, el: Element): boolean => {
  const own = levelOf(el);
  const theirs = levelOf(pin);

  if (own === null || theirs === null || theirs.el !== pin) {
    return false;
  }

  return (
    own.z > theirs.z ||
    (own.z === theirs.z &&
      (index.orders.get(pin) ?? Number.POSITIVE_INFINITY) <
        (index.orders.get(own.el) ?? Number.NEGATIVE_INFINITY))
  );
};

const pinnedCover = (
  index: Index,
  el: Element,
  kin: Kin,
  root: Element | null
): boolean =>
  index.pinned.some(
    (pin) =>
      pin.el !== root &&
      !kin.related(pin.el) &&
      (pin.below || (pin.full && !underneath(index, pin.el, el)))
  );

const CLIPS: ReadonlySet<string> = new Set(["hidden", "clip"]);

const outOfReach = (el: Element, text: DOMRect): boolean => {
  let rect = text;

  for (let node = flatParentOf(el); node; node = flatParentOf(node)) {
    const s = getComputedStyle(node);
    const box = node.getBoundingClientRect();

    if (SCROLLING.has(s.overflowX) || SCROLLING.has(s.overflowY)) {
      rect = projectInto(rect, box);
    } else if (
      CLIPS.has(s.overflowX) &&
      CLIPS.has(s.overflowY) &&
      (rect.right <= box.left ||
        rect.left >= box.right ||
        rect.bottom <= box.top ||
        rect.top >= box.bottom)
    ) {
      return true;
    }
  }

  return rect.right + scrollX <= 0 || rect.bottom + scrollY <= 0;
};

const pinnedAt = (el: Element, ctx: RuleContext): boolean =>
  pinnedRootOf(kinOf([el]), indexOf(ctx)) !== null;

const pinnedRoots = (ctx: RuleContext): Element[] =>
  indexOf(ctx).pinned.map((pin) => pin.el);

const overlapped = (
  el: Element,
  rect: DOMRect,
  ctx: RuleContext,
  allowed: readonly Element[],
  onTop: boolean
): boolean => {
  const self = kinOf([el]);
  const kin = allowed.length === 0 ? self : kinOf([el, ...allowed]);
  const index = indexOf(ctx);
  const root = pinnedRootOf(self, index);

  if (pinnedCover(index, el, self, root)) {
    return true;
  }

  const chain = chainOf(el, self, index);
  const deepest = chain.at(-1) ?? null;
  const memo = ctx.pass("cover:order", () => new Map<Element, boolean>());
  const orderOf = (node: Element): number =>
    onTop && inOrder(node, memo) ? (index.orders.get(node) ?? -1) : -1;
  const after = orderOf(el);

  if (
    hitsIsland(index, deepest, inIsland(rect, deepest), {
      after,
      kin,
      skip: null,
    })
  ) {
    return true;
  }

  for (let level = chain.length - 1; level >= 0; level -= 1) {
    const scroller = chain[level] ?? null;
    const outer = level === 0 ? null : (chain[level - 1] ?? null);

    if (scroller !== null && scroller === root) {
      return !opaqueWithin(el, scroller, rect, index);
    }

    if (
      scroller !== null &&
      hitsIsland(
        index,
        outer,
        inIsland(scroller.getBoundingClientRect(), outer),
        {
          after: orderOf(scroller),
          kin,
          skip: scroller,
        }
      )
    ) {
      return true;
    }
  }

  return false;
};

const mightBeCovered = (
  el: Element,
  rect: DOMRect,
  ctx: RuleContext,
  allowed: readonly Element[] = []
): boolean => overlapped(el, rect, ctx, allowed, false);

const mightBeHidden = (
  el: Element,
  rect: DOMRect,
  ctx: RuleContext,
  allowed: readonly Element[] = []
): boolean => overlapped(el, rect, ctx, allowed, true);

export {
  mightBeCovered,
  mightBeHidden,
  outOfReach,
  pinnedAt,
  pinnedRoots,
  prepareCover,
  projectInto,
  withCover,
};
