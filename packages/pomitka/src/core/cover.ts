import type { Mark, RuleContext } from "../types";
import { hasPrefix, hasSuffix } from "./affix";
import { playingOn } from "./animated";
import { clipBounds, clipRects, clipShare, clipsAway, insetRect } from "./clip";
import { COLOR_TOKEN, parseColor, piled, tonesIn } from "./color";
import type { Rgba } from "./color";
import { hidesBack } from "./depth";
import { DOC } from "./doc";
import {
  TOP_LAYER,
  clippedAway,
  isFirstSummary,
  isInert,
  isUnexposed,
  tagOf,
  visuallyHidden,
} from "./dom";
import {
  attrOf,
  checkVisibilityOf,
  closestOf,
  firstChildOf,
  flatClosestOf,
  flatParentOf,
  holdsFlat,
  isPicture,
  isStubbed,
  matchesOf,
  nextSiblingOf,
  nodeAfter,
  nodeBefore,
  parentOf,
  previousSiblingOf,
} from "./el";
import { epochMemo, indexIn, inEpoch, laneNow, sliceIn } from "./epoch";
import {
  scrollsNow,
  dropsOf,
  areaOfPseudo,
  filterSpill,
  haloBands,
  haloBounds,
  castBands,
  haloed,
  holds,
  inertFilter,
  paintedNear,
  filledBox,
  paintsBox as boxPaints,
  SHADOW_SPLIT,
  dormant,
  leavesHost,
  pseudoHalos,
  reachOfPseudo,
  swellsBeside,
  swollen,
  unseen,
  vanishes,
  visibleShadow,
  holderOf,
} from "./fills";
import type { Free, Tones } from "./fills";
import { passing } from "./flakes";
import { FOREIGN } from "./foreign";
import { pageHeight, pageLift, styleAt } from "./held-page";
import { frosted, canClip, holdsAbsolute, holdsFixed } from "./holds";
import { gradientHull, stopTones } from "./hull";
import { CLIPS, PSEUDOS, SCROLLING, SILENT } from "./keywords";
import { argsOfList, frameFills, hasFrame } from "./layers";
import { maskClears, maskIsInert } from "./mask";
import { scrubbed } from "./motion";
import { indexed, times } from "./native";
import { erf, leadingNumber } from "./number";
import {
  beforeEither,
  boxedApart,
  foreAbove,
  CLEAR,
  commonOf,
  isGauge,
  holdsSunk,
  isolates,
  MEDIA,
  namedForTransition,
  paintsAbove,
  paintsBelow,
  paintsOver,
  raisedIn,
  precedes,
} from "./order";
import type { Fore } from "./order";
import { pinsAt } from "./pinned";
import { noteImages, toneSamples } from "./pixels";
import {
  isSpared,
  mayHavePseudos,
  mayPicturePseudos,
  mayPlacePseudos,
  sparing,
} from "./pseudo";
import {
  animatesForever,
  everlasting,
  keysIn,
  pulsesOf,
  shadowsOf,
} from "./pulse";
import { ownAnimations } from "./shadow";
import { outgrown, skippedIn } from "./skipped";
import { snows } from "./snow";
import { scalesPaint, wakeOnSwell } from "./swelling";
import { SVG_NS } from "./text";
import { planeOf, steadyBox } from "./tilt";
import { WIN } from "./win";

type Box = { left: number; top: number; right: number; bottom: number };

type Island = Element | null;

type Bar = { box: Box; side: "::after" | "::before" };

type Painter = {
  el: Element;
  box: Box;
  island: Island;
  order: number;
  style: CSSStyleDeclaration;
  text: boolean;
  hosts?: boolean;
  shadow: boolean;
  fore: boolean;
  spill: Tones | undefined;
  plain?: boolean;
  view?: Bar | undefined;
};

type Kin = {
  above: Map<Element, boolean>;
  related: (el: Element) => boolean;
  spread: boolean;
};

type Look = "clear" | "none" | "solid" | "whole";

type Pinned = {
  el: Element;
  box: Box;
  cut?: Box | undefined;
  below: boolean;
  full: boolean;
  fixed: boolean;
  look: Look;
  outer: Island;
  seat: string;
  veil: boolean;
};

type Glaze = { by: Element; el: Element; fore: Fore | null; low: boolean };

type Hold = "around" | "free" | "inside";

type Holds = Readonly<Record<Hold, readonly Clip[]>>;

type Paint = {
  el: Element;
  at: { x: number; y: number };
  clips: readonly Clip[];
  spill: Spill | undefined;
  reach: Holds;
  inline: boolean;
  hosts: boolean;
  pseudo: boolean;
  whole: boolean;
  style: CSSStyleDeclaration;
  island: Island;
  painters: Painter[];
};

type Index = {
  bands: Map<Island, Map<number, Painter[]>>;
  clips: Map<Element, { box: Box; island: Island }>;
  pinned: Pinned[];
  glazes: Glaze[];
  islands: Set<Element>;
  orders: Map<Element, number>;
  origins: Map<Island, { x: number; y: number }>;
  paints: Paint[];
  lazy: Set<Element>;
  kinds: Map<Element, boolean>;
  moving: Set<Element> | null;
  casting: Map<Element, readonly string[]> | null;
  held: Map<Element, Paint> | null;
  roaming: Set<Element> | null;
  roots: ShadowRoot[];
  mark: Mark | null;
  fragile: boolean;
  vw: number;
  vh: number;
};

type Saved = { index: Index; mark: Mark };
const BAND = 256;

const sunk = (s: CSSStyleDeclaration): boolean =>
  s.position !== "static" && hasPrefix(s.zIndex, "-");

const SLACK = 1;

const CLIPPING: ReadonlySet<string> = new Set([
  "block",
  "flow-root",
  "inline-block",
  "flex",
  "inline-flex",
  "grid",
  "inline-grid",
  "list-item",
]);

const REPLACED: ReadonlySet<string> = new Set([
  "canvas",
  "embed",
  "iframe",
  "img",
  "object",
  "video",
]);

const CHECK_BATCH = 64;

const SAVED = new WeakMap<object, Saved>();

const savedOf = (ctx: RuleContext): Saved | undefined =>
  ctx.world ? SAVED.get(ctx.world.era()) : undefined;

const forget = (ctx: RuleContext): void => {
  if (ctx.world) {
    SAVED.delete(ctx.world.era());
  }
};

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

const crossed = (a: Box, b: Box): boolean =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

const empty = (box: Box): boolean =>
  box.right <= box.left || box.bottom <= box.top;

const meets = (a: Box, b: Box): boolean =>
  a.left < b.right - SLACK &&
  a.right > b.left + SLACK &&
  a.top < b.bottom - SLACK &&
  a.bottom > b.top + SLACK;

const scrolls = (s: CSSStyleDeclaration): boolean =>
  SCROLLING.has(s.overflowX) || SCROLLING.has(s.overflowY);

const bordered = (s: CSSStyleDeclaration): boolean =>
  s.borderTopWidth !== "0px" ||
  s.borderRightWidth !== "0px" ||
  s.borderBottomWidth !== "0px" ||
  s.borderLeftWidth !== "0px";

const NON_SPACE = /\S/u;

const ownText = (el: Element): boolean => {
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
      (p.position === "static"
        ? boxPaints(p) && !unseen(p)
        : !dormant(el, p, pseudo))
    );
  });
};

const SHAPES: ReadonlySet<string> = new Set([
  "circle",
  "ellipse",
  "line",
  "path",
  "polygon",
  "polyline",
  "rect",
]);

const UNSEEN: ReadonlySet<string> = new Set(["desc", "metadata", "title"]);

const unpainted = (paint: string): boolean =>
  paint === "none" || CLEAR.has(paint);

const blankSvg = (el: Element): boolean => {
  if (el.namespaceURI !== SVG_NS || tagOf(el) !== "svg") {
    return false;
  }

  for (const node of el.querySelectorAll("*")) {
    const tag = tagOf(node);

    if (UNSEEN.has(tag)) {
      continue;
    }

    const s = getComputedStyle(node);

    if (tag === "g" && s.filter === "none") {
      continue;
    }

    if (
      !SHAPES.has(tag) ||
      (s.display !== "none" &&
        (!unpainted(s.fill) ||
          !(unpainted(s.stroke) || s.strokeWidth === "0px") ||
          s.markerStart !== "none" ||
          s.markerMid !== "none" ||
          s.markerEnd !== "none" ||
          s.filter !== "none"))
    ) {
      return false;
    }
  }

  return true;
};

const HEAVY_PICTURE = 100_000;

const HEAVY = new WeakSet<Element>();

const hasPicture = (el: Element, s: CSSStyleDeclaration): boolean =>
  HEAVY.has(el) && typeof el.computedStyleMap === "function"
    ? el
        .computedStyleMap()
        .getAll("background-image")
        .some((layer) => !(layer instanceof CSSKeywordValue))
    : s.backgroundImage !== "none";

const paintsBox = (
  el: Element,
  s: CSSStyleDeclaration,
  ctx: RuleContext
): boolean => {
  const media = MEDIA.has(tagOf(el));
  const blank = media && blankSvg(el);

  return (
    (media && !blank) ||
    isGauge(el) ||
    !CLEAR.has(s.backgroundColor) ||
    frosted(s) ||
    hasPicture(el, s) ||
    frameFills(s) ||
    (!inertFilter(s.filter) && !(blank && !s.filter.includes("url("))) ||
    bordered(s) ||
    placedPseudo(el, ctx)
  );
};

const paints = (
  el: Element,
  s: CSSStyleDeclaration,
  ctx: RuleContext
): boolean => ownText(el) || paintsBox(el, s, ctx);

const isGhost = (s: CSSStyleDeclaration): boolean =>
  vanishes(s) ||
  s.visibility !== "visible" ||
  clipsAway(s.clipPath) ||
  clippedAway(s);

const RANGES = new WeakMap<Document, Range>();

const textRects = (el: Element): DOMRect[] => {
  const doc = el.ownerDocument;
  let range = RANGES.get(doc);

  if (range === undefined) {
    range = DOC.createRange(doc);
    RANGES.set(doc, range);
  }

  const rects: DOMRect[] = [];

  for (let node = el.firstChild; node; node = nodeAfter(node)) {
    if (
      node.nodeType === Node.TEXT_NODE &&
      NON_SPACE.test(node.nodeValue ?? "")
    ) {
      range.selectNodeContents(node);

      for (const rect of range.getClientRects()) {
        rects.push(rect);
      }
    }
  }

  range.setStart(doc, 0);
  range.collapse(true);

  return rects;
};

const inkOver = (el: Element, rect: DOMRect): boolean =>
  textRects(el).some((glyph) => meets(boxOf(glyph), boxOf(rect)));

const MOVED = ["transform", "translate", "scale", "rotate"] as const;

const FREE: ReadonlySet<string> = new Set(["absolute", "fixed"]);

const paintedPseudos = (el: Element): CSSStyleDeclaration[] =>
  PSEUDOS.map((pseudo) => getComputedStyle(el, pseudo)).filter(
    (p) =>
      !isSpared(el) &&
      p.content !== "none" &&
      p.content !== "normal" &&
      p.display !== "none" &&
      boxPaints(p) &&
      !unseen(p)
  );

const addsPseudo = (el: Element): boolean =>
  paintedPseudos(el).length > 0 ||
  PSEUDOS.some((pseudo) => {
    const { content, display } = getComputedStyle(el, pseudo);

    return display !== "none" && !["none", "normal", '""'].includes(content);
  });

const drawnPseudo = (el: Element): boolean =>
  paintedPseudos(el).some((p) => FREE.has(p.position));

type Pseudo = (typeof PSEUDOS)[number];

const reachFrom = (el: Element, pseudo: Pseudo): DOMRect | null => {
  const p = getComputedStyle(el, pseudo);
  const free = p.position;

  return p.content === "none" ||
    p.content === "normal" ||
    p.display === "none" ||
    (free !== "absolute" && free !== "fixed") ||
    dormant(el, p, pseudo) ||
    leavesHost(el, p, pseudo)
    ? null
    : boxAround([reachOfPseudo(el, free, p), ...swellsBeside(el, p, pseudo)]);
};

const pseudoReach = (el: Element): DOMRect[] =>
  PSEUDOS.flatMap((pseudo) => reachFrom(el, pseudo) ?? []);

const reachClips = (
  el: Element,
  s: CSSStyleDeclaration,
  walk: Walk,
  index: Index
): readonly Clip[] => {
  if (
    s.position === "static" ||
    PSEUDOS.some((pseudo) => getComputedStyle(el, pseudo).position === "fixed")
  ) {
    return [];
  }

  const x = s.overflowX !== "visible";
  const y = s.overflowY !== "visible";

  return (x || y) &&
    CLIPPING.has(s.display) &&
    !viewportFlow(el) &&
    (s.overflowClipMargin === undefined ||
      s.overflowClipMargin === "" ||
      hasPrefix(s.overflowClipMargin, "0px"))
    ? [
        ...walk.clips,
        {
          box: placed(el.getBoundingClientRect(), walk.island, index),
          el,
          held: true,
          x,
          y,
        },
      ]
    : walk.clips;
};

const DRAWN: ReadonlySet<string> = new Set([...SHAPES, "image", "text", "use"]);

const LEAVES = 0.5;

const staysIn = (box: DOMRect, own: DOMRect): boolean =>
  (box.width === 0 && box.height === 0) ||
  (box.left >= own.left - LEAVES &&
    box.top >= own.top - LEAVES &&
    box.right <= own.right + LEAVES &&
    box.bottom <= own.bottom + LEAVES);

const scaleOf = (part: Element): number => {
  try {
    const matrix = SVGGraphicsElement.prototype.getScreenCTM.call(part);

    return matrix === null
      ? 1
      : Math.max(
          Math.hypot(matrix.a, matrix.b),
          Math.hypot(matrix.c, matrix.d)
        );
  } catch {
    return 1;
  }
};

const TIPS = ["marker-start", "marker-mid", "marker-end"];

const MARKED = /url\(["']?#(?<id>[^"')]+)["']?\)/u;

const partById = (svg: Element, id: string): Element | null => {
  const root = svg.getRootNode();

  return root instanceof ShadowRoot
    ? root.querySelector(`#${CSS.escape(id)}`)
    : DOC.getElementById(document, id);
};

const tipReach = (
  svg: Element,
  style: CSSStyleDeclaration,
  stroke: number
): number =>
  Math.max(
    0,
    ...TIPS.map((name) => {
      const id = MARKED.exec(style.getPropertyValue(name))?.groups?.id;
      const tip = id === undefined ? null : partById(svg, id);

      if (!(tip instanceof SVGMarkerElement)) {
        return 0;
      }

      const unit =
        tip.markerUnits.baseVal === SVGMarkerElement.SVG_MARKERUNITS_STROKEWIDTH
          ? stroke
          : 1;

      return (
        unit *
        Math.hypot(
          tip.markerWidth.baseVal.value,
          tip.markerHeight.baseVal.value
        )
      );
    })
  );

const strokeReach = (
  svg: Element,
  part: Element,
  style: CSSStyleDeclaration
): number => {
  const width = leadingNumber(style.strokeWidth) || 0;
  const scale = style.vectorEffect === "non-scaling-stroke" ? 1 : scaleOf(part);

  return (
    scale *
      Math.max(
        style.stroke === "none" ? 0 : width,
        tipReach(svg, style, width)
      ) +
    1
  );
};

const TEMPLATES = "clipPath, defs, marker, mask, pattern, symbol";

const withheld = (part: Element, svg: Element, box: DOMRect): boolean => {
  if (box.width > 0 || box.height > 0) {
    return false;
  }

  for (let at: Element | null = part; at && at !== svg; at = at.parentElement) {
    if (getComputedStyle(at).display === "none") {
      return true;
    }
  }

  return false;
};

const missesBox = (rect: DOMRect, box: DOMRect): boolean =>
  rect.right <= box.left ||
  rect.left >= box.right ||
  rect.bottom <= box.top ||
  rect.top >= box.bottom;

const joinBoxes = (a: DOMRect, b: DOMRect): DOMRect => {
  const left = Math.min(a.left, b.left);
  const top = Math.min(a.top, b.top);

  return new DOMRect(
    left,
    top,
    Math.max(a.right, b.right) - left,
    Math.max(a.bottom, b.bottom) - top
  );
};

const growBox = (box: DOMRect, by: number): DOMRect =>
  new DOMRect(
    box.left - by,
    box.top - by,
    box.width + by * 2,
    box.height + by * 2
  );

const boxAround = ([first = new DOMRect(), ...rest]: DOMRect[]): DOMRect => {
  let box = first;

  for (const next of rest) {
    box = joinBoxes(box, next);
  }

  return box;
};

const MAX_LOOSE = 8;

const STEADY: ReadonlySet<string> = new Set([
  "color",
  "composite",
  "computedOffset",
  "easing",
  "fill",
  "fillOpacity",
  "filter",
  "offset",
  "opacity",
  "stroke",
  "strokeOpacity",
]);

const TIMED = "animate, animateMotion, animateTransform, set";

const framesOn = (el: Element): ComputedKeyframe[] =>
  playingOn(el).flatMap(({ effect }) =>
    effect instanceof KeyframeEffect ? effect.getKeyframes() : []
  );

const unsteady = (frame: ComputedKeyframe): boolean =>
  Object.keys(frame).some((key) => !STEADY.has(key));

const hazeOn = (el: Element): number | null => {
  const frames = framesOn(el);
  const filters = [
    getComputedStyle(el).filter,
    ...frames.map((frame) => String(frame.filter ?? "")),
  ];

  return frames.some(unsteady) ||
    filters.some((filter) => filter.includes("url("))
    ? null
    : Math.max(...filters.map((filter) => filterSpill(filter).by)) *
        Math.max(1, scaleOf(el));
};

const restsAbove = (svg: Element): boolean => {
  for (let at: Element | null = svg; at; at = flatParentOf(at)) {
    if (
      framesOn(at).some(
        (frame) => unsteady(frame) || frame.filter !== undefined
      )
    ) {
      return false;
    }
  }

  return true;
};

const hazeAround = (part: Element, svg: Element): number | null => {
  const style = getComputedStyle(part);
  let by = 0;

  if (
    tagOf(part) === "use" ||
    getComputedStyle(svg).filter.includes("url(") ||
    TIPS.some((name) => MARKED.test(style.getPropertyValue(name))) ||
    svg.querySelector(TIMED) !== null ||
    !restsAbove(svg)
  ) {
    return null;
  }

  for (let at: Element | null = part; at && at !== svg; at = at.parentElement) {
    const haze = hazeOn(at);

    if (haze === null) {
      return null;
    }

    by += haze;
  }

  return by;
};

const drawnBoxes = (el: Element): DOMRect[] => {
  const own = el.getBoundingClientRect();

  if (el.namespaceURI !== SVG_NS || tagOf(el) !== "svg") {
    return [own];
  }

  const s = getComputedStyle(el);

  if (s.overflowX !== "visible" && s.overflowY !== "visible") {
    return [own];
  }

  const loose: DOMRect[] = [];
  let main = own;

  for (const part of el.querySelectorAll("*")) {
    const box = part.getBoundingClientRect();

    if (
      !DRAWN.has(tagOf(part)) ||
      withheld(part, el, box) ||
      closestOf(part, TEMPLATES) !== null
    ) {
      continue;
    }

    const pad = strokeReach(el, part, getComputedStyle(part));

    if (pad > 1 || !staysIn(box, own)) {
      const reach = growBox(box, pad);
      const haze =
        loose.length <= MAX_LOOSE && missesBox(reach, main)
          ? hazeAround(part, el)
          : null;

      if (haze === null) {
        main = joinBoxes(main, reach);
      } else {
        loose.push(growBox(reach, haze));
      }
    }
  }

  return loose.length > MAX_LOOSE
    ? [boxAround([main, ...loose])]
    : [main, ...loose];
};

const drawnBox = (el: Element): DOMRect => boxAround(drawnBoxes(el));

const piecesOf = ({ el, inline }: Pick<Paint, "el" | "inline">): DOMRect[] =>
  inline ? [...el.getClientRects()] : drawnBoxes(el);

const SHOWN = { opacityProperty: true, visibilityProperty: true } as const;

const fadesOnScroll = (animation: Animation): boolean =>
  scrubbed(animation) &&
  animation.effect instanceof KeyframeEffect &&
  animation.effect.getKeyframes().some((keys) => keys.opacity !== undefined);

const risesOnScroll = (el: Element, s: CSSStyleDeclaration): boolean =>
  vanishes(s) &&
  s.visibility === "visible" &&
  playingOn(el).some(fadesOnScroll);

const showsPaint = (
  el: Element,
  s: CSSStyleDeclaration,
  ctx: RuleContext
): boolean => {
  const rises = risesOnScroll(el, s);

  if (vanishes(s) && !rises) {
    return false;
  }

  if ((rises || checkVisibilityOf(el, SHOWN)) && paints(el, s, ctx)) {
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
      checkVisibilityOf(inner, SHOWN) &&
      paints(inner, getComputedStyle(inner), ctx)
    ) {
      return true;
    }
  }

  return false;
};

const fillsView = (r: DOMRect): boolean =>
  r.width >= WIN.innerWidth - SLACK && r.height >= WIN.innerHeight - SLACK;

const coversView = (r: DOMRect): boolean =>
  r.left <= SLACK &&
  r.top <= SLACK &&
  r.right >= WIN.innerWidth - SLACK &&
  r.bottom >= WIN.innerHeight - SLACK;

const dimsView = (el: Element, s: CSSStyleDeclaration, r: DOMRect): boolean =>
  coversView(r) &&
  s.mixBlendMode === "normal" &&
  dims(el, s) &&
  !cutUpTo(el, el);

const FAINT = 0.1;

const TRACE = 0.02;

const SHADE = 0.3;

const STRETCHED = new Set(["100% 100%", "cover"]);

const WHOLE = new Set(["100%", "100% 100%", "auto", "cover"]);

const SHIFTED = /(?:^|[\s(])-?(?:0?\.0*[1-9]|[1-9])[\d.]*px/u;

const hasPadding = (s: CSSStyleDeclaration): boolean =>
  [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].some(
    (side) => leadingNumber(side) > 0
  );

const fillsBox = (s: CSSStyleDeclaration): boolean =>
  s.backgroundClip !== "text" &&
  (s.backgroundClip !== "content-box" || !hasPadding(s));

const paintsWhole = (s: CSSStyleDeclaration): boolean =>
  s.backgroundRepeat === "repeat" ||
  ((s.backgroundImage.includes("-gradient(") ? WHOLE : STRETCHED).has(
    s.backgroundSize
  ) &&
    !SHIFTED.test(s.backgroundPosition) &&
    (s.backgroundOrigin !== "content-box" || !hasPadding(s)));

const blocksClicks = (s: CSSStyleDeclaration): boolean =>
  s.position === "fixed" &&
  s.pointerEvents !== "none" &&
  s.mixBlendMode === "normal";

const pageAsleep = (): boolean => {
  const body: Element | null = DOC.body(document);

  return body !== null && getComputedStyle(body).pointerEvents === "none";
};

const shadeTones = (s: CSSStyleDeclaration): readonly Rgba[] => {
  if (s.backgroundImage.includes("-gradient(")) {
    return stopTones(s.backgroundImage) ?? [];
  }

  return blocksClicks(s) ? (toneSamples(s.backgroundImage) ?? []) : [];
};

const shadesAll = (s: CSSStyleDeclaration): boolean => {
  if (
    s.backgroundImage === "none" ||
    !paintsWhole(s) ||
    s.maskImage !== "none"
  ) {
    return false;
  }

  const stops = shadeTones(s);
  const alphas = stops.map(({ a }) => a * Number(s.opacity));
  const base = parseColor(s.backgroundColor)?.rgba.a ?? 1;
  const least = Math.min(...alphas);

  return (
    alphas.length > 0 &&
    least >= SHADE &&
    (blocksClicks(s) ? least : Math.max(...alphas)) < 1 &&
    base * Number(s.opacity) < 1
  );
};

const speakerFor = (host: Element): Element | null => {
  const quiet = flatClosestOf(host, SILENT);

  if (quiet !== null) {
    const above = flatParentOf(quiet);

    return above && speakerFor(above);
  }

  return host === DOC.documentElement(document) ? DOC.body(document) : host;
};

const strengthOf = (el: Element): number => {
  let strength = 1;

  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    strength *= Number(getComputedStyle(at).opacity);
  }

  return strength;
};

const lookOf = (el: Element, full: boolean): Look => {
  if (!full) {
    return "none";
  }

  if (strengthOf(el) < 1) {
    return "clear";
  }

  return parseColor(getComputedStyle(el).backgroundColor)?.rgba.a === 1
    ? "solid"
    : "whole";
};

const alphaOf = (s: CSSStyleDeclaration): number =>
  (parseColor(s.backgroundColor)?.rgba.a ?? 0) * Number(s.opacity);

const dimsIdle = (s: CSSStyleDeclaration): boolean =>
  s.position === "fixed" &&
  s.mixBlendMode === "normal" &&
  (alphaOf(s) >= SHADE || shadesAll(s)) &&
  pageAsleep();

const sheer = (s: CSSStyleDeclaration): boolean => {
  if (!fillsBox(s)) {
    return false;
  }

  const alpha = alphaOf(s);

  return (
    (alpha >= (blocksClicks(s) ? TRACE : FAINT) && alpha < 1) || shadesAll(s)
  );
};

const MOST = 0.4;

const cutShort = (clip: string, box: DOMRect): boolean =>
  clipShare(clip, box, box) < 1 &&
  clipShare(clip, box, new DOMRect(0, 0, WIN.innerWidth, WIN.innerHeight)) <
    MOST;

const cutUpTo = (el: Element, top: Element): boolean => {
  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    if (cutShort(getComputedStyle(at).clipPath, at.getBoundingClientRect())) {
      return true;
    }

    if (at === top) {
      return false;
    }
  }

  return false;
};

const dims = (el: Element, s: CSSStyleDeclaration): boolean =>
  sheer(s) &&
  checkVisibilityOf(el, SHOWN) &&
  !playingOn(el).some(fadesOnScroll);

const dimsAs = (host: Element, s: CSSStyleDeclaration): boolean =>
  s.content !== "none" &&
  s.content !== "normal" &&
  s.display !== "none" &&
  !unseen(s) &&
  (s.position === "absolute" || s.position === "fixed") &&
  (s.maskImage === "" || s.maskImage === "none") &&
  sheer(s) &&
  coversView(areaOfPseudo(host, s.position, s).box) &&
  !cutShort(s.clipPath, areaOfPseudo(host, s.position, s).box);

const dimsFore = (host: Element, ctx: RuleContext): boolean =>
  mayHavePseudos(host, ctx) &&
  checkVisibilityOf(host, SHOWN) &&
  !cutUpTo(host, host) &&
  PSEUDOS.some((name) => dimsAs(host, getComputedStyle(host, name)));

const pulsesFore = (host: Element, last: boolean): boolean =>
  host
    .getAnimations({ subtree: true })
    .some(
      ({ effect }) =>
        effect instanceof KeyframeEffect &&
        effect.target === host &&
        effect.pseudoElement === (last ? "::after" : "::before") &&
        effect.getComputedTiming().endTime === Number.POSITIVE_INFINITY
    );

const glazesOf = (host: Element, ctx: RuleContext): Glaze[] => {
  if (!mayPlacePseudos(host, ctx) || !checkVisibilityOf(host, SHOWN)) {
    return [];
  }

  const fores = PSEUDOS.map((name) => ({
    last: name === "::after",
    style: getComputedStyle(host, name),
  })).filter(
    ({ last, style }) =>
      (blocksClicks(style) || dimsIdle(style)) &&
      dimsAs(host, style) &&
      !pulsesFore(host, last)
  );
  const by =
    fores.length > 0 && strengthOf(host) >= SHADE ? speakerFor(host) : null;

  return by === null || ctx.audits?.(by) === false
    ? []
    : fores.map((fore) => ({ by, el: host, fore, low: false }));
};

const insideRest = (el: Element): boolean => {
  for (let at = flatParentOf(el); at; at = flatParentOf(at)) {
    if (!viewportFlow(at) && scrollsNow(at, getComputedStyle(at))) {
      return false;
    }
  }

  return true;
};

const HEAD_SHARE = 0.5;

const coversPage = (r: DOMRect, ctx: RuleContext, head = 0): boolean => {
  const page = DOC.documentElement(document);
  const left = r.left + WIN.scrollX;
  const top = r.top + WIN.scrollY;

  return (
    fillsView(r) &&
    left <= SLACK &&
    top <= head + SLACK &&
    left + r.width >= page.scrollWidth - SLACK &&
    top + r.height >= page.scrollHeight - SLACK
  );
};

const sheetsOf = (
  el: Element,
  s: CSSStyleDeclaration,
  pinned: Element | null,
  ctx: RuleContext
): Glaze[] => {
  if (
    pinned !== null ||
    s.position !== "absolute" ||
    s.pointerEvents === "none" ||
    s.mixBlendMode !== "normal" ||
    !sheer(s) ||
    !coversPage(
      el.getBoundingClientRect(),
      ctx,
      WIN.innerHeight * HEAD_SHARE
    ) ||
    !dims(el, s) ||
    strengthOf(el) < SHADE ||
    cutUpTo(el, el) ||
    !insideRest(el)
  ) {
    return [];
  }

  const by = speakerFor(el);

  return by === null || ctx.audits?.(by) === false
    ? []
    : [
        {
          by,
          el,
          fore: null,
          low: !coversPage(el.getBoundingClientRect(), ctx),
        },
      ];
};

const FRAME_GAP = 12;

const scrollsUpTo = (el: Element, pin: Element): boolean => {
  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    if (
      at !== el &&
      scrollsNow(at, getComputedStyle(at)) &&
      Math.max(
        at.scrollHeight - at.clientHeight,
        at.scrollWidth - at.clientWidth
      ) > FRAME_GAP
    ) {
      return true;
    }

    if (at === pin) {
      return false;
    }
  }

  return false;
};

const framesView = (pin: Element): boolean => {
  const frames =
    tagOf(pin) === "iframe" ? [pin] : [...pin.querySelectorAll("iframe")];

  return frames.some(
    (frame) =>
      getComputedStyle(frame).pointerEvents !== "none" &&
      checkVisibilityOf(frame, SHOWN) &&
      coversView(frame.getBoundingClientRect()) &&
      strengthOf(frame) >= SHADE &&
      !cutUpTo(frame, pin) &&
      !scrollsUpTo(frame, pin)
  );
};

const veilsView = (
  el: Element,
  s: CSSStyleDeclaration,
  { full, r }: { full: boolean; r: DOMRect },
  ctx: RuleContext
): boolean =>
  (full && dimsView(el, s, r)) || framesView(el) || dimsFore(el, ctx);

const islandOrigin = (island: Island): { x: number; y: number } => {
  if (island === null) {
    return { x: WIN.scrollX, y: WIN.scrollY };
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

const sliced = <V>(
  ctx: RuleContext,
  key: string,
  owner: Island,
  make: () => V
): V => {
  const known = ctx.slice(key, () => new Map<Island, V>());
  let value = known.get(owner);

  if (value === undefined) {
    value = make();
    known.set(owner, value);
  }

  return value;
};

const inIsland = (r: DOMRect, island: Island, ctx: RuleContext): Box => {
  const o = sliced(ctx, "cover:origins", island, () => islandOrigin(island));

  return shift(boxOf(r), o.x, o.y);
};

const foldOf = (details: Element): "all" | "flow" | null =>
  sliceIn("cover:fold", details, () => {
    const { contentVisibility, height, overflowY } = getComputedStyle(
      details,
      "::details-content"
    );

    if (height !== "0px" || !CLIPS.has(overflowY)) {
      return null;
    }

    return contentVisibility === "auto" ? "all" : "flow";
  });

const foldedIn = (el: Element): "all" | "flow" | null => {
  const holder = el.parentElement;

  return holder !== null &&
    tagOf(holder) === "details" &&
    !holder.hasAttribute("open") &&
    !isFirstSummary(el)
    ? foldOf(holder)
    : null;
};

const shutsContent = (el: Element): boolean =>
  (tagOf(el) === "details" && !el.hasAttribute("open")) ||
  getComputedStyle(el).contentVisibility === "hidden";

const drawnIn = (el: Element, root: ShadowRoot | null): ArrayLike<Element> => {
  if (root) {
    return root.children;
  }

  return el instanceof HTMLSlotElement && el.assignedNodes().length > 0
    ? el.assignedElements()
    : el.children;
};

const pushChildren = (
  stack: Visit[],
  el: Element,
  walk: Walk,
  index: Index,
  ctx: RuleContext
): void => {
  const root = ctx.shadowRootOf(el);

  if (root && ctx.world?.watches(root) !== true) {
    index.fragile = true;
  }

  if (root) {
    noteRoot(root, index);
  }

  const children = drawnIn(el, root);
  const shut = children.length > 0 && shutsContent(el);

  for (let at = children.length - 1; at >= 0; at -= 1) {
    const child = children[at];

    if (
      child &&
      !(shut && (!checkVisibilityOf(child) || foldedIn(child) === "all"))
    ) {
      stack.push({ el: child, walk });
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

const clipped = (box: Box, clips: readonly Clip[]): Box => {
  let { bottom, left, right, top } = box;

  for (const clip of clips) {
    if (clip.x) {
      left = Math.max(left, clip.box.left);
      right = Math.max(left, Math.min(right, clip.box.right));
    }

    if (clip.y) {
      top = Math.max(top, clip.box.top);
      bottom = Math.max(top, Math.min(bottom, clip.box.bottom));
    }
  }

  return { bottom, left, right, top };
};

const clipsOf = (
  el: Element,
  s: CSSStyleDeclaration,
  walk: Walk,
  index: Index
): readonly Clip[] => {
  const able = canClip(el, s);
  const x = able && s.overflowX !== "visible";
  const y = able && s.overflowY !== "visible";

  if (!x && !y && walk.clips.every((clip) => clip.held)) {
    return walk.clips;
  }

  const held = holdsAbsolute(s);
  const kept = held
    ? walk.clips.map((clip) => (clip.held ? clip : { ...clip, held }))
    : walk.clips;

  if (
    (!x && !y) ||
    (s.overflowClipMargin !== undefined &&
      s.overflowClipMargin !== "" &&
      !hasPrefix(s.overflowClipMargin, "0px"))
  ) {
    return kept;
  }

  const box = placed(el.getBoundingClientRect(), walk.island, index);

  index.clips.set(el, { box, island: walk.island });

  return [...kept, { box, el, held, x, y }];
};

const SHIFT_ONLY = /^matrix\(1, 0, 0, 1, [^,]+, [^,]+\)$/u;

const sized = (scale: string): boolean =>
  scale !== "none" && scale.split(" ").some((part) => Number(part) !== 1);

const tilted = (s: CSSStyleDeclaration): boolean =>
  s.rotate !== "none" ||
  sized(s.scale) ||
  (s.zoom !== undefined && s.zoom !== "" && s.zoom !== "1") ||
  !(s.transform === "none" || SHIFT_ONLY.test(planeOf(s.transform)));

const REST = "matrix(1, 0, 0, 1, 0, 0)";

const shifted = (s: CSSStyleDeclaration): boolean =>
  s.translate !== "none" ||
  (s.transform !== REST && SHIFT_ONLY.test(planeOf(s.transform)));

const TRACK = /(?:^|,\s*)(?:transform|translate)(?:$|,)/u;

const slidesIn = (track: Element): Element[] => {
  const items = [...track.children].filter(
    (item) => getComputedStyle(item).display !== "none"
  );
  const [only] = items;

  return only !== undefined && items.length === 1
    ? slidesIn(only)
    : items.flatMap((item) =>
        getComputedStyle(item).display === "contents" ? slidesIn(item) : [item]
      );
};

const inLine = (items: readonly DOMRect[], across: boolean): boolean => {
  const [first] = items;

  if (first === undefined || items.length < (across ? 2 : 3)) {
    return false;
  }

  return items.every((item) =>
    across
      ? item.top < first.bottom && item.bottom > first.top
      : Math.abs(item.height - first.height) <= 1 &&
        item.left < first.right &&
        item.right > first.left
  );
};

type Line = { from: number; to: number };

type Queue = { x: Line | null; y: Line | null };

const newQueues = (): Map<Element, Queue> => new Map();

const lineOf = (items: readonly DOMRect[], across: boolean): Line | null => {
  if (!inLine(items, across)) {
    return null;
  }

  const middles = items.map(({ bottom, left, right, top }) =>
    across ? (left + right) / 2 : (top + bottom) / 2
  );

  return { from: Math.min(...middles), to: Math.max(...middles) };
};

const queueOf = (track: Element, ctx: RuleContext): Queue => {
  const queues = ctx.slice("cover:queues", newQueues);
  let queue = queues.get(track);

  if (queue === undefined) {
    const items = slidesIn(track)
      .map((item) => item.getBoundingClientRect())
      .filter(({ height, width }) => width * height > 0);

    queue = { x: lineOf(items, true), y: lineOf(items, false) };
    queues.set(track, queue);
  }

  return queue;
};

const runsOut = (line: Line | null, from: number, to: number): boolean =>
  line !== null && (line.from <= from || line.to >= to);

const STILL = /^(?:0s(?:, )?)+$/u;

const FREED: ReadonlySet<string> = new Set(["absolute", "fixed", "relative"]);

const halfway = (by: number, size: number, start: string): boolean =>
  Math.abs(by) <= 1 ||
  (Math.abs(Math.abs(by) - size / 2) <= 1 && leadingNumber(start) > 0);

const lengthOf = (part: string, size: number): number => {
  if (hasPrefix(part, "calc")) {
    return Number.POSITIVE_INFINITY;
  }

  return hasSuffix(part, "%")
    ? (leadingNumber(part) * size) / 100
    : leadingNumber(part);
};

const PARTS = /calc\((?:[^()]|\([^()]*\))*\)|\S+/gu;

const shiftOf = (el: Element, s: CSSStyleDeclaration): [number, number] => {
  const { e, f } = new DOMMatrixReadOnly(s.transform);
  const { height, width } = el.getBoundingClientRect();
  const [wide, tall] =
    el instanceof HTMLElement
      ? [el.offsetWidth, el.offsetHeight]
      : [width, height];
  const [x = "0", y = "0"] =
    s.translate === "none" ? [] : (s.translate.match(PARTS) ?? []);

  return [e + lengthOf(x, wide), f + lengthOf(y, tall)];
};

const centered = (el: Element, s: CSSStyleDeclaration): boolean => {
  if (!FREED.has(s.position) || !(el instanceof HTMLElement)) {
    return false;
  }

  const [across, down] = shiftOf(el, s);

  return (
    halfway(across, el.offsetWidth, s.left) &&
    halfway(down, el.offsetHeight, s.top)
  );
};

const NUDGE = 32;

type Slide = "far" | "near" | "still";

type Slid = { x: Slide; y: Slide };

type Moved = {
  box: DOMRect;
  by: readonly [number, number];
  el: Element;
  hint: Slid;
};

const farther = (a: Slide, b: Slide): Slide => {
  if (a === "far" || b === "far") {
    return "far";
  }

  return a === "near" || b === "near" ? "near" : "still";
};

const placedInline = (el: Element): boolean =>
  (el instanceof HTMLElement || el instanceof SVGElement) &&
  [el.style.transform, el.style.translate].some(
    (value) => value !== "" && value !== "none"
  );

const TRAVELS = /translate(?!Z)|matrix/u;

const CENTERING =
  /^(?:(?:translate[XY]?\((?=[^)]*%)(?:(?:-?[\d.]+%|0(?:px)?)(?:, )?)+\)|translate3d\(-?[\d.]+%, -?[\d.]+%, 0(?:px)?\)|scale\(1\)) ?)*$/u;

const placedByScript = (el: Element): boolean => {
  if (!(el instanceof HTMLElement || el instanceof SVGElement)) {
    return false;
  }

  const { transform, translate } = el.style;

  if (!TRAVELS.test(transform) && ["", "none"].includes(translate)) {
    return false;
  }

  if (!CENTERING.test(transform)) {
    return true;
  }

  const style = getComputedStyle(el);

  return (
    shiftOf(el, style).every((by) => Math.abs(by) <= 1) || !centered(el, style)
  );
};

const RESTED = new WeakSet<Element>();

const ROVING = new WeakSet<Element>();

const roves = (el: Element): boolean => {
  if (ROVING.has(el)) {
    return true;
  }

  if (!placedByScript(el)) {
    RESTED.add(el);

    return false;
  }

  if (RESTED.has(el)) {
    ROVING.add(el);
  }

  return true;
};

const roversOver = (el: Element, text: Element): readonly Element[] => {
  const rovers: Element[] = [];

  for (
    let at: Element | null = el;
    at !== null && !holdsFlat(at, text);
    at = flatParentOf(at)
  ) {
    if (roves(at)) {
      if (holdsFlat(at, text)) {
        break;
      }

      rovers.push(at);
    }
  }

  return rovers;
};

const movedBy = (el: Element, s: CSSStyleDeclaration): Moved | null => {
  const inline = placedInline(el);
  const held = TRACK.test(s.willChange);
  const named = TRACK.test(s.transitionProperty);
  const timed = !STILL.test(s.transitionDuration);
  const eased = named && timed;
  const ready = named && !timed && s.transform !== "none";

  if (!inline && !held && !eased && !ready) {
    return null;
  }

  const by: [number, number] =
    shifted(s) && !centered(el, s) ? shiftOf(el, s) : [0, 0];
  const posed = ready || (eased && (inline || s.translate !== "none"));

  const hintFor = (offset: number, sure: boolean): Slide => {
    if (Math.abs(offset) > 1 || (sure && inline)) {
      return "far";
    }

    return inline || posed || sure ? "near" : "still";
  };

  return {
    box: el.getBoundingClientRect(),
    by,
    el,
    hint: { x: hintFor(by[0], held), y: hintFor(by[1], false) },
  };
};

const beyond = (by: number, out: boolean): Slide => {
  if (!out || Math.abs(by) <= 1) {
    return "still";
  }

  return Math.abs(by) >= NUDGE ? "far" : "near";
};

const slideIn = (
  { box, by, el, hint }: Moved,
  port: DOMRect,
  across: boolean,
  ctx: RuleContext
): Slide => {
  const [from, to] = across ? [port.left, port.right] : [port.top, port.bottom];
  const [start, end] = across ? [box.left, box.right] : [box.top, box.bottom];
  const sure = across ? hint.x : hint.y;

  return farther(
    beyond(across ? by[0] : by[1], start < from - 1 || end > to + 1),
    sure !== "still" &&
      runsOut(across ? queueOf(el, ctx).x : queueOf(el, ctx).y, from, to)
      ? sure
      : "still"
  );
};

const cutsOf = (s: CSSStyleDeclaration): [boolean, boolean] => {
  const cut =
    s.maskImage !== "" && s.maskImage !== "none" && s.maskClip !== "no-clip";

  return [cut || s.overflowX !== "visible", cut || s.overflowY !== "visible"];
};

const slides = (path: readonly Element[], ctx: RuleContext): Slid => {
  const moved: Moved[] = [];
  let x: Slide = "still";
  let y: Slide = "still";

  for (const el of path) {
    const s = getComputedStyle(el);
    const [wide, tall] = cutsOf(s);

    if (moved.length > 0 && (wide || tall)) {
      const port = el.getBoundingClientRect();

      for (const item of moved) {
        x = wide ? farther(x, slideIn(item, port, true, ctx)) : x;
        y = tall ? farther(y, slideIn(item, port, false, ctx)) : y;
      }
    }

    const item = movedBy(el, s);

    if (item !== null) {
      moved.push(item);
    }
  }

  return { x, y };
};

const upright = (el: Element): boolean => {
  for (let p: Element | null = el; p; p = flatParentOf(p)) {
    if (tilted(getComputedStyle(p))) {
      return false;
    }
  }

  return true;
};

const ownClip = (
  el: Element,
  s: CSSStyleDeclaration,
  inline: boolean
): DOMRect | null =>
  s.clipPath === "none" || inline || !upright(el)
    ? null
    : clipBounds(s.clipPath, el.getBoundingClientRect());

const cutTo = (rect: DOMRect, clip: DOMRect | null): DOMRect => {
  if (clip === null) {
    return rect;
  }

  const left = Math.max(rect.left, clip.left);
  const top = Math.max(rect.top, clip.top);

  return new DOMRect(
    left,
    top,
    Math.max(0, Math.min(rect.right, clip.right) - left),
    Math.max(0, Math.min(rect.bottom, clip.bottom) - top)
  );
};

const targetsIn = (animations: readonly Animation[]): Element[] =>
  animations.flatMap((animation) => {
    const { effect } = animation;
    const target = effect !== null && "target" in effect ? effect.target : null;

    return target instanceof Element && animation.playState !== "finished"
      ? [target]
      : [];
  });

const movingOf = (index: Index): Set<Element> => {
  index.moving ??= new Set(
    [DOC.getAnimations(document), ...index.roots.map(ownAnimations)].flatMap(
      targetsIn
    )
  );

  return index.moving;
};

const castsIn = (
  targets: Iterable<Element>
): (readonly [Element, readonly string[]])[] =>
  [...targets].flatMap((el) => {
    const style = getComputedStyle(el);
    const pulses = pulsesOf(style, keysIn(playingOn(el).filter(everlasting)));

    return pulses.length === 0 ? [] : [[el, shadowsOf(pulses)] as const];
  });

const castingOf = (index: Index): Map<Element, readonly string[]> => {
  index.casting ??= new Map(castsIn(movingOf(index)));

  return index.casting;
};

const noteRoot = (root: ShadowRoot, index: Index): void => {
  const targets = targetsIn(ownAnimations(root));

  index.roots.push(root);

  for (const target of targets) {
    index.moving?.add(target);
  }

  for (const [target, frames] of index.casting === null
    ? []
    : castsIn(targets)) {
    index.casting?.set(target, frames);
  }

  if (targets.length > 0) {
    index.roaming = null;
  }
};

type Piece = {
  box: DOMRect;
  fore: boolean;
  hold: Hold;
  shadow: boolean;
  view?: Bar | undefined;
};

const barOf = (el: Element, side: Pseudo, box: DOMRect): Bar | undefined =>
  getComputedStyle(el, side).position === "fixed" &&
  (box.top > 0 || box.bottom < WIN.innerHeight) &&
  !holdsFixed(getComputedStyle(el)) &&
  viewFixed(el)
    ? { box: boxOf(box), side }
    : undefined;

const castPieces = (el: Element): Piece[] =>
  pseudoHalos(el).flatMap((halo) =>
    haloBounds(halo).map((box) => ({
      box,
      fore: halo.free,
      hold: halo.free ? "free" : "inside",
      shadow: true,
    }))
  );

const boxesOf = (
  el: Element,
  {
    hosts,
    inline,
    pseudo,
    whole,
  }: Pick<Paint, "hosts" | "inline" | "pseudo" | "whole">,
  s: CSSStyleDeclaration,
  frames: readonly string[]
): Piece[] => {
  const own = piecesOf({ el, inline });
  const grown = whole && !inline ? own.map((box) => swollen(el, box)) : own;
  const clip = ownClip(el, s, inline);
  const pieces: Piece[] = [
    ...(whole
      ? grown.map((box) => ({
          box,
          fore: false,
          hold: "around" as const,
          shadow: false,
        }))
      : []),
    ...(whole && pseudo
      ? PSEUDOS.flatMap((side) => {
          const box = reachFrom(el, side);

          return box === null
            ? []
            : {
                box,
                fore: true,
                hold: "free" as const,
                shadow: false,
                view: barOf(el, side, box),
              };
        })
      : []),
    ...own
      .flatMap((piece) => haloBands(el, s, piece, frames))
      .map((box) => ({
        box,
        fore: false,
        hold: "around" as const,
        shadow: true,
      })),
    ...(hosts ? castPieces(el) : []),
  ];

  return pieces.map((piece) => ({ ...piece, box: cutTo(piece.box, clip) }));
};

type Clip = { el: Element; x: boolean; y: boolean; box: Box; held: boolean };

type Spill = {
  by: number;
  clips: readonly Clip[];
  tones: Tones;
  own: Element | null;
};

type Walk = {
  island: Island;
  pinned: Element | null;
  clips: readonly Clip[];
  spill?: Spill | undefined;
  cut?: Box | undefined;
};

const bandsOf = (box: Box, { by, clips }: Spill): Box[] => {
  if (box.right <= box.left || box.bottom <= box.top) {
    return [];
  }

  const left = box.left - by;
  const right = box.right + by;

  return [
    { bottom: box.top, left, right, top: box.top - by },
    { bottom: box.bottom + by, left, right, top: box.bottom },
    { bottom: box.bottom, left, right: box.left, top: box.top },
    { bottom: box.bottom, left: box.right, right, top: box.top },
  ]
    .map((band) => clipped(band, clips))
    .filter((band) => band.right > band.left && band.bottom > band.top);
};

const laidOut = (
  kept: readonly Box[],
  spill: Spill | undefined
): [Box, number, boolean][] => {
  const out = kept.map((box, at): [Box, number, boolean] => [box, at, false]);

  if (spill) {
    for (const [at, box] of indexed(kept)) {
      for (const band of bandsOf(box, spill)) {
        out.push([band, at, true]);
      }
    }
  }

  return out;
};

const NO_CONTENT: ReadonlySet<string> = new Set(["none", "normal", '""']);

const BLURS_ONLY = /^(?:blur\([^()]*\)\s*)+$/u;

const drawsNoPicture = (el: Element, s: CSSStyleDeclaration): boolean =>
  isPicture(el) &&
  el.complete &&
  el.currentSrc === "" &&
  attrOf(el, "alt") === "" &&
  BLURS_ONLY.test(s.filter) &&
  s.content === "normal" &&
  s.borderImageSource === "none" &&
  CLEAR.has(s.backgroundColor) &&
  s.backgroundImage === "none" &&
  !bordered(s) &&
  !haloed(s) &&
  paintedPseudos(el).length === 0 &&
  PSEUDOS.every((pseudo) =>
    NO_CONTENT.has(getComputedStyle(el, pseudo).content)
  );

const spillOf = (
  el: Element,
  s: CSSStyleDeclaration,
  walk: Walk
): Spill | undefined => {
  if (s.filter === "none") {
    return walk.spill;
  }

  const own = filterSpill(s.filter);
  const was = walk.spill;

  if (own.by <= 0 || drawsNoPicture(el, s)) {
    return was;
  }

  return was
    ? {
        by: was.by + own.by,
        clips: was.clips,
        own: null,
        tones:
          was.tones === null || own.tones === null
            ? null
            : [...was.tones, ...own.tones],
      }
    : { by: own.by, clips: walk.clips, own: el, tones: own.tones };
};

const BLUR_ONLY = /^blur\((?<px>[\d.e-]+)px\)$/u;

const SIDE_WIDTHS = [
  "border-top-width",
  "border-right-width",
  "border-bottom-width",
  "border-left-width",
] as const;

const toneList = (s: CSSStyleDeclaration): Rgba[] | null => {
  const fill = parseColor(s.backgroundColor);
  const coat = fill === null || hasFrame(s) ? null : [tonesIn(fill)];

  for (const layer of coat === null ? [] : argsOfList(s.backgroundImage)) {
    const stops = layer === "none" ? [] : stopTones(layer);

    if (stops === null) {
      return null;
    }

    coat?.push(stops);
  }

  return coat === null
    ? null
    : piled(coat).map((tone) => ({ ...tone, a: tone.a * Number(s.opacity) }));
};

const blurPeak = (
  { height, width }: { height: number; width: number },
  blur: number
): number => {
  const scale = 2 * Math.SQRT2 * blur;

  return erf(width / scale) * erf(height / scale);
};

const blurTones = (el: Element, s: CSSStyleDeclaration): Tones => {
  const blur = BLUR_ONLY.exec(s.filter)?.groups?.px;

  if (
    blur === undefined ||
    el.namespaceURI === SVG_NS ||
    REPLACED.has(tagOf(el)) ||
    el.childElementCount > 0 ||
    ownText(el) ||
    visibleShadow(s.boxShadow) ||
    PSEUDOS.some((pseudo) => {
      const { content } = getComputedStyle(el, pseudo);

      return content !== "none" && content !== "normal";
    }) ||
    !SIDE_WIDTHS.every((side) => s.getPropertyValue(side) === "0px")
  ) {
    return null;
  }

  const peak = blurPeak(el.getBoundingClientRect(), Number(blur));

  return toneList(s)?.map((tone) => ({ ...tone, a: tone.a * peak })) ?? null;
};

const PADDED = [
  ["width", "padding-left", "padding-right"],
  ["height", "padding-top", "padding-bottom"],
] as const;

const sizeWith = (
  p: CSSStyleDeclaration
): { height: number; width: number } => {
  const [width = Number.NaN, height = Number.NaN] = PADDED.map(
    ([size, before, after]) =>
      leadingNumber(p.getPropertyValue(size)) +
      (leadingNumber(p.getPropertyValue(before)) || 0) +
      (leadingNumber(p.getPropertyValue(after)) || 0)
  );

  return { height, width };
};

const MIXES =
  /^(?:backgroundPosition[XY]?|composite|computedOffset|easing|offset)$/u;

const onlyRolls = (el: Element): boolean =>
  Element.prototype.getAnimations
    .call(el, { subtree: true })
    .every(
      ({ effect }) =>
        effect instanceof KeyframeEffect &&
        (effect.target !== el ||
          effect.pseudoElement === null ||
          effect
            .getKeyframes()
            .every((frame) =>
              Object.keys(frame).every((key) => MIXES.test(key))
            ))
    );

const hazeTones = (el: Element, pseudo: Pseudo): Rgba[] | null => {
  const p = getComputedStyle(el, pseudo);
  const blur = Number(BLUR_ONLY.exec(p.filter)?.groups?.px);

  if (
    !(blur > 0) ||
    p.content !== '""' ||
    p.mixBlendMode !== "normal" ||
    (p.backdropFilter ?? "none") !== "none" ||
    visibleShadow(p.boxShadow) ||
    p.outlineStyle !== "none" ||
    !SIDE_WIDTHS.every((side) => p.getPropertyValue(side) === "0px") ||
    !onlyRolls(el)
  ) {
    return null;
  }

  const peak = blurPeak(sizeWith(p), blur);

  return Number.isNaN(peak)
    ? null
    : (toneList(p)?.map((tone) => ({ ...tone, a: tone.a * peak })) ?? null);
};

const hazeOver = (el: Element, rect: DOMRect): Rgba[] | null => {
  const met = PSEUDOS.filter((pseudo) => {
    const reach = reachFrom(el, pseudo);

    return reach !== null && meets(boxOf(reach), boxOf(rect));
  });
  const [only] = met;

  return only !== undefined && met.length === 1 ? hazeTones(el, only) : null;
};

const bandTones = (
  el: Element,
  s: CSSStyleDeclaration,
  spill: Spill | undefined
): Tones => {
  if (spill === undefined) {
    return null;
  }

  return spill.tones ?? (spill.own === el ? blurTones(el, s) : null);
};

const flung = (el: Element, own: boolean, ctx: RuleContext): boolean =>
  el.namespaceURI !== SVG_NS &&
  !REPLACED.has(tagOf(el)) &&
  mayPlacePseudos(el, ctx) &&
  (!own || drawnPseudo(el));

type Visit = { el: Element; walk: Walk };

const castsOut = (
  el: Element,
  s: CSSStyleDeclaration,
  index: Index,
  ctx: RuleContext
): boolean =>
  haloed(s) ||
  castingOf(index).has(el) ||
  (mayHavePseudos(el, ctx) && pseudoHalos(el).length > 0);

const cornerIn = (
  el: Element,
  island: Island,
  index: Index
): { x: number; y: number } => {
  const { left, top } = placed(el.getBoundingClientRect(), island, index);

  return { x: left, y: top };
};

const TEXT_SHADE_SPILL = 2;

const SHADE_LENGTH = /-?[\d.]+(?:e[+-]?\d+)?px/gu;

const shadeReach = (textShadow: string): Box | null => {
  const reach = { bottom: 0, left: 0, right: 0, top: 0 };

  for (const part of textShadow.split(SHADOW_SPLIT)) {
    if (visibleShadow(part)) {
      const [x, y, blur = 0] = (
        part.replace(COLOR_TOKEN, "").match(SHADE_LENGTH) ?? []
      ).map(leadingNumber);

      if (x === undefined || y === undefined) {
        return null;
      }

      const spill = blur * TEXT_SHADE_SPILL;

      reach.bottom = Math.max(reach.bottom, spill + y);
      reach.left = Math.max(reach.left, spill - x);
      reach.right = Math.max(reach.right, spill + x);
      reach.top = Math.max(reach.top, spill - y);
    }
  }

  return reach;
};

const drawnToScale = (el: Element): boolean => {
  if (!(el instanceof HTMLElement)) {
    return false;
  }

  const { height, width } = el.getBoundingClientRect();

  return (
    Math.abs(width - el.offsetWidth) <= 1 &&
    Math.abs(height - el.offsetHeight) <= 1 &&
    steadyBox(el)
  );
};

const marksWords = (s: CSSStyleDeclaration): boolean =>
  (s.textDecorationLine !== "none" &&
    !(
      s.textDecorationThickness === "auto" &&
      s.textUnderlineOffset === "auto" &&
      s.textUnderlinePosition === "auto"
    )) ||
  (s.textEmphasisStyle ?? "none") !== "none";

const LINE_PARTS = ["::first-letter", "::first-line"] as const;

const marksOwnWords = (el: Element): boolean => {
  const style = getComputedStyle(el);

  return (
    marksWords(style) ||
    LINE_PARTS.some((part) => {
      const { textShadow } = getComputedStyle(el, part);

      return textShadow !== "" && textShadow !== style.textShadow;
    })
  );
};

const marksBelow = (el: Element, known: Map<Element, boolean>): boolean => {
  const before = known.get(el);

  if (before !== undefined) {
    return before;
  }

  const parent = flatParentOf(el);
  const marks =
    marksOwnWords(el) || (parent !== null && marksBelow(parent, known));

  known.set(el, marks);

  return marks;
};

const inkedPlainly = (
  el: Element,
  s: CSSStyleDeclaration,
  ctx: RuleContext
): boolean =>
  !(leadingNumber(s.webkitTextStrokeWidth) > 0) &&
  !marksBelow(
    el,
    ctx.pass("cover:marks-words", () => new Map<Element, boolean>())
  );

const shadedText = (
  el: Element,
  s: CSSStyleDeclaration,
  ctx: RuleContext
): boolean =>
  !visibleShadow(s.textShadow) ||
  (shadeReach(s.textShadow) !== null &&
    drawnToScale(el) &&
    inkedPlainly(el, s, ctx));

const wordRects = (el: Element): DOMRect[] => {
  const range = DOC.createRange(el.ownerDocument);
  const rects: DOMRect[] = [];

  for (let node = el.firstChild; node; node = nodeAfter(node)) {
    const value =
      node.nodeType === Node.TEXT_NODE ? (node.nodeValue ?? "") : "";

    if (NON_SPACE.test(value)) {
      range.setStart(node, value.length - value.trimStart().length);
      range.setEnd(node, value.trimEnd().length);
      rects.push(...range.getClientRects());
    }
  }

  return rects;
};

const paintedRects = (
  el: Element,
  { textShadow }: CSSStyleDeclaration
): DOMRect[] => {
  const reach = visibleShadow(textShadow) ? shadeReach(textShadow) : null;

  return reach === null
    ? textRects(el)
    : wordRects(el).map(
        ({ height, left, top, width }) =>
          new DOMRect(
            left - reach.left,
            top - reach.top,
            width + reach.left + reach.right,
            height + reach.top + reach.bottom
          )
      );
};

const addPaint = (
  el: Element,
  s: CSSStyleDeclaration,
  walk: Walk,
  index: Index,
  order: number,
  ctx: RuleContext
): void => {
  const own = ownText(el);
  const text = own && !paintsBox(el, s, ctx) && shadedText(el, s, ctx);
  const whole = own || paintsBox(el, s, ctx);

  const frames = castingOf(index).get(el) ?? [];
  const hosts = mayHavePseudos(el, ctx);

  if (!whole && !castsOut(el, s, index, ctx)) {
    return;
  }

  const inline = s.display === "inline" && s.position === "static";
  const pseudo = whole && flung(el, own, ctx) && pseudoReach(el).length > 0;
  const pieces = boxesOf(el, { hosts, inline, pseudo, whole }, s, frames);
  const painters: Painter[] = [];
  const kinds = new Set(pieces.map(({ hold }) => hold));
  const reach: Holds = {
    around: walk.clips,
    free: kinds.has("free") ? reachClips(el, s, walk, index) : [],
    inside: kinds.has("inside") ? clipsOf(el, s, walk, index) : [],
  };

  const { spill } = walk;
  const kept = pieces.map((piece) =>
    clipped(placed(piece.box, walk.island, index), reach[piece.hold])
  );

  for (const [box, at, band] of laidOut(kept, spill)) {
    const { fore = false, shadow = false, view } = pieces[at] ?? {};
    const painter = {
      box,
      el,
      fore,
      island: walk.island,
      order,
      shadow,
      spill: band ? bandTones(el, s, spill) : undefined,
      style: s,
      text: text && !shadow && !band,
      view,
    };

    painters.push(painter);
    addPainter(index, painter);
  }

  index.kinds.set(el, whole);

  index.paints.push({
    at: cornerIn(el, walk.island, index),
    clips: walk.clips,
    el,
    hosts,
    inline,
    island: walk.island,
    painters,
    pseudo,
    reach,
    spill,
    style: s,
    whole,
  });
};

const IN_PLACE: ReadonlySet<string> = new Set([
  "backgroundColor",
  "borderBottomColor",
  "borderLeftColor",
  "borderRightColor",
  "borderTopColor",
  "color",
  "composite",
  "computedOffset",
  "easing",
  "fill",
  "offset",
  "opacity",
  "stroke",
]);

const staysPut = ({ effect }: Animation): boolean =>
  effect instanceof KeyframeEffect &&
  effect
    .getKeyframes()
    .every((frame) => Object.keys(frame).every((name) => IN_PLACE.has(name)));

const throbOf = (animation: Animation): number | null => {
  const { effect } = animation;

  if (!(effect instanceof KeyframeEffect) || effect.pseudoElement !== null) {
    return null;
  }

  let by = 0;

  for (const frame of effect.getKeyframes()) {
    if (
      !Object.keys(frame).every(
        (name) => name === "boxShadow" || IN_PLACE.has(name)
      )
    ) {
      return null;
    }

    for (const drop of dropsOf(String(frame.boxShadow ?? "none"))) {
      by = Math.max(
        by,
        Math.max(Math.abs(drop.x), Math.abs(drop.y)) + drop.blur + drop.spread
      );
    }
  }

  return by;
};

const throbbing = (target: Element): Box | null => {
  let by = 0;

  for (const animation of playingOn(target)) {
    const own = throbOf(animation);

    if (own === null) {
      return null;
    }

    by = Math.max(by, own);
  }

  const { bottom, left, right, top } = target.getBoundingClientRect();

  return {
    bottom: bottom + by,
    left: left - by,
    right: right + by,
    top: top - by,
  };
};

const roamingOf = (index: Index): Set<Element> => {
  index.roaming ??= new Set(
    [...movingOf(index)].filter((target) => !playingOn(target).every(staysPut))
  );

  return index.roaming;
};

const stillUpTo = (el: Element, top: Element | null, index: Index): boolean => {
  const moving = movingOf(index);

  for (
    let node: Element | null = el;
    node && node !== top;
    node = flatParentOf(node)
  ) {
    if (moving.has(node)) {
      return false;
    }
  }

  return true;
};

const still = (el: Element, index: Index): boolean =>
  stillUpTo(el, null, index);

type Seen = Map<Element, boolean>;

const fadedOf = (el: Element | null, index: Index, seen: Seen): boolean => {
  if (el === null) {
    return false;
  }

  let faded = seen.get(el);

  if (faded === undefined) {
    const s = getComputedStyle(el);

    faded =
      ((vanishes(s) || clipsAway(s.clipPath) || clippedAway(s)) &&
        still(el, index)) ||
      fadedOf(flatParentOf(el), index, seen);

    seen.set(el, faded);
  }

  return faded;
};

const togglesSight = (el: Element): boolean =>
  Element.prototype.getAnimations
    .call(el, { subtree: true })
    .some(
      ({ effect }) =>
        effect instanceof KeyframeEffect &&
        effect.target === el &&
        effect.getKeyframes().some((frame) => "visibility" in frame)
    );

const showsPseudo = (el: Element): boolean =>
  PSEUDOS.some((pseudo) => {
    const { content, visibility } = getComputedStyle(el, pseudo);

    return visibility === "visible" && !["none", "normal"].includes(content);
  });

const staysHidden = (el: Element, index: Index): boolean => {
  if (still(el, index)) {
    return true;
  }

  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    if (movingOf(index).has(at) && togglesSight(at)) {
      return false;
    }
  }

  return !showsPseudo(el);
};

const tucked = ({ el, style }: Painter, index: Index): boolean =>
  style.visibility !== "visible" && staysHidden(el, index);

const ghostOf = (painter: Painter, index: Index, seen: Seen): boolean =>
  fadedOf(painter.el, index, seen) || tucked(painter, index);

const escaped = (walk: Walk, s: CSSStyleDeclaration): Walk => {
  if (s.position === "fixed") {
    return walk.clips.length > 0 ? { ...walk, clips: [] } : walk;
  }

  return s.position === "absolute" && walk.clips.some((clip) => !clip.held)
    ? { ...walk, clips: walk.clips.filter((clip) => clip.held) }
    : walk;
};

const walkOf = (el: Element, from: Walk, s: CSSStyleDeclaration): Walk => {
  const walk = escaped(from, s);
  const spill = spillOf(el, s, walk);

  return spill === walk.spill ? walk : { ...walk, spill };
};

const holdsPage = (el: Element): boolean =>
  el === DOC.documentElement(document) || el === DOC.body(document);

const islandWalk = (
  el: Element,
  pinned: Element | null,
  spill: Spill | undefined
): Walk =>
  spill
    ? { clips: [], island: el, pinned, spill: { ...spill, clips: [] } }
    : { clips: [], island: el, pinned };

const contained = (s: CSSStyleDeclaration): boolean =>
  !["", "none"].includes(s.contain) ||
  s.getPropertyValue("container-type").includes("size");

const viewportFlow = (el: Element): boolean => {
  const tag = tagOf(el);

  if (tag !== "html" && tag !== "body") {
    return false;
  }

  const html = DOC.documentElement(document);

  if (el === html) {
    return true;
  }

  if (el !== DOC.body(document) || parentOf(el) !== html) {
    return false;
  }

  const root = getComputedStyle(html);

  return (
    root.overflowX === "visible" &&
    root.overflowY === "visible" &&
    !contained(root) &&
    !contained(getComputedStyle(el))
  );
};

const REFERENCE = /^(?:border|padding|content|margin)-box$/u;

const edgeOf = (s: CSSStyleDeclaration, part: string, side: string): number =>
  leadingNumber(
    s.getPropertyValue(`${part}-${side}${part === "border" ? "-width" : ""}`)
  );

const insetBy = (
  r: DOMRect,
  s: CSSStyleDeclaration,
  parts: readonly string[],
  sign: number
): DOMRect => {
  const [top, right, bottom, left] = ["top", "right", "bottom", "left"].map(
    (side) =>
      parts.reduce((sum, part) => sum + Math.max(0, edgeOf(s, part, side)), 0) *
      sign
  );

  return new DOMRect(
    r.left + (left ?? 0),
    r.top + (top ?? 0),
    Math.max(0, r.width - (left ?? 0) - (right ?? 0)),
    Math.max(0, r.height - (top ?? 0) - (bottom ?? 0))
  );
};

const referenceOf = (
  value: string,
  r: DOMRect,
  s: CSSStyleDeclaration
): DOMRect => {
  if (value === "padding-box") {
    return insetBy(r, s, ["border"], 1);
  }

  if (value === "content-box") {
    return insetBy(r, s, ["border", "padding"], 1);
  }

  return value === "margin-box" ? insetBy(r, s, ["margin"], -1) : r;
};

const hullOf = (rects: readonly DOMRect[]): DOMRect => {
  const left = Math.min(...rects.map((rect) => rect.left));
  const top = Math.min(...rects.map((rect) => rect.top));
  const right = Math.max(...rects.map((rect) => rect.right));
  const bottom = Math.max(...rects.map((rect) => rect.bottom));

  return rects.length === 0
    ? new DOMRect(0, 0, 0, 0)
    : new DOMRect(left, top, right - left, bottom - top);
};

const clipBound = (el: Element, s: CSSStyleDeclaration): DOMRect | null => {
  const value = s.clipPath.trim();

  if (
    !(el instanceof HTMLElement) ||
    s.display === "contents" ||
    s.display === "inline" ||
    !upright(el)
  ) {
    return null;
  }

  const r = el.getBoundingClientRect();

  if (REFERENCE.test(value)) {
    return referenceOf(value, r, s);
  }

  if (hasPrefix(value, "inset(")) {
    return insetRect(value, r);
  }

  if (hasPrefix(value, "polygon(")) {
    const rects = clipRects(value, r);

    return rects === null ? null : hullOf(rects);
  }

  return null;
};

const cutIn = (
  el: Element,
  s: CSSStyleDeclaration,
  walk: Walk,
  index: Index
): Box | undefined => {
  if (s.clipPath === "none" || walk.island !== null) {
    return walk.cut;
  }

  const bound = clipBound(el, s);

  if (bound === null) {
    return walk.cut;
  }

  const box = placed(bound, null, index);

  index.clips.set(el, {
    box: placed(el.getBoundingClientRect(), null, index),
    island: null,
  });

  const { cut } = walk;

  return cut === undefined
    ? box
    : {
        bottom: Math.max(
          Math.max(cut.top, box.top),
          Math.min(cut.bottom, box.bottom)
        ),
        left: Math.max(cut.left, box.left),
        right: Math.max(
          Math.max(cut.left, box.left),
          Math.min(cut.right, box.right)
        ),
        top: Math.max(cut.top, box.top),
      };
};

const within = (
  el: Element,
  s: CSSStyleDeclaration,
  walk: Walk,
  index: Index
): Walk => {
  const clips =
    CLIPPING.has(s.display) && !viewportFlow(el)
      ? clipsOf(el, s, walk, index)
      : walk.clips;
  const cut = cutIn(el, s, walk, index);

  return clips === walk.clips && cut === walk.cut
    ? walk
    : { ...walk, clips, cut };
};

const heldIn = (
  el: Element,
  s: CSSStyleDeclaration,
  walk: Walk,
  index: Index
): Walk =>
  !scrolls(s) && CLIPPING.has(s.display)
    ? { ...walk, clips: clipsOf(el, s, walk, index) }
    : walk;

const leftOut = (el: Element, ctx: RuleContext): boolean =>
  ctx.isOwn(el) ||
  isStubbed(el) ||
  hasPrefix(tagOf(el), "pomitka") ||
  matchesOf(el, FOREIGN);

const RAIL_MAX = 20;

const skipsRail = (el: Element, s: CSSStyleDeclaration): boolean => {
  if (attrOf(el, "role") !== "scrollbar" || !FREE.has(s.position)) {
    return false;
  }

  const { height, width } = el.getBoundingClientRect();

  return Math.min(height, width) <= RAIL_MAX;
};

const skipsFlake = (
  el: Element,
  s: CSSStyleDeclaration,
  index: Index,
  ctx: RuleContext
): boolean => {
  const passes =
    passing(el, ctx) || snows(el, ctx) || hidesBack(el, s) || skipsRail(el, s);

  for (const part of passes ? el.querySelectorAll("*") : []) {
    index.orders.set(part, index.orders.size);
  }

  return passes;
};

const NOTED = new WeakSet<Element>();

const notePictures = (
  el: Element,
  s: CSSStyleDeclaration,
  ctx: RuleContext
): void => {
  const own = HEAVY.has(el) ? "" : s.backgroundImage;

  if (own.includes("url(")) {
    noteImages(own);
  }

  if (own.length > HEAVY_PICTURE) {
    HEAVY.add(el);
  }

  if (NOTED.has(el) || !mayPicturePseudos(el, ctx)) {
    return;
  }

  NOTED.add(el);

  for (const pseudo of PSEUDOS) {
    const { backgroundImage, content } = getComputedStyle(el, pseudo);

    if (
      backgroundImage.includes("url(") &&
      content !== "none" &&
      content !== "normal"
    ) {
      noteImages(backgroundImage);
    }
  }
};

const keepsWithin = (
  el: Element,
  s: CSSStyleDeclaration,
  ctx: RuleContext
): boolean =>
  holdsFixed(s) &&
  [s.overflowX, s.overflowY].every(
    (overflow) => overflow !== "visible" && overflow !== "clip"
  ) &&
  el.querySelector(`${TOP_LAYER}, slot`) === null &&
  [el, ...el.querySelectorAll("*")].every(
    (inner) => ctx.shadowRootOf(inner) === null
  );

const addPin = (
  el: Element,
  s: CSSStyleDeclaration,
  walk: Walk,
  index: Index,
  ctx: RuleContext
): void => {
  const r = el.getBoundingClientRect();
  const shown = cutTo(r, ownClip(el, s, false));
  const fixed = s.position === "fixed";
  const tall = fillsView(shown);
  const big =
    tall &&
    (!fixed || coversView(shown) || !viewFixed(el) || !keepsWithin(el, s, ctx));
  const full = big && showsPaint(el, s, ctx);
  const veil = big && fixed && veilsView(el, s, { full, r }, ctx);

  index.islands.add(el);

  if (tall) {
    index.fragile = true;
  }

  index.pinned.push({
    below: hasPrefix(s.zIndex, "-"),
    box: boxOf(r),
    cut: walk.cut,
    el,
    fixed,
    full,
    look: lookOf(el, full),
    outer: walk.island,
    seat: seatOf(el, walk.island),
    veil,
  });
};

const visit = (
  el: Element,
  from: Walk,
  index: Index,
  ctx: RuleContext
): Walk | null => {
  if (leftOut(el, ctx)) {
    return null;
  }

  const s = getComputedStyle(el);

  if (s.display === "none") {
    return null;
  }

  notePictures(el, s, ctx);

  if (s.contentVisibility === "auto") {
    index.lazy.add(el);
  }

  const order = index.orders.size;

  index.orders.set(el, order);

  if (skipsFlake(el, s, index, ctx)) {
    return null;
  }

  const walk = walkOf(el, from, s);
  const { spill } = walk;

  const pinnedHere = walk.pinned === null && pinsAt(s) && !holdsPage(el);
  const pinned = pinnedHere ? el : walk.pinned;

  if (pinnedHere) {
    addPin(el, s, walk, index, ctx);
  } else if (s.display !== "contents") {
    addPaint(el, s, walk, index, order, ctx);
  }

  if (!pinnedHere) {
    index.glazes.push(...glazesOf(el, ctx));
  }

  index.glazes.push(...sheetsOf(el, s, pinned, ctx));

  const inner = !pinnedHere && scrolls(s) && !viewportFlow(el);

  if (inner) {
    const painter = {
      box: clipped(
        placed(el.getBoundingClientRect(), walk.island, index),
        walk.clips
      ),
      el,
      fore: false,
      island: walk.island,
      order,
      shadow: false,
      spill: undefined,
      style: s,
      text: false,
    };

    index.islands.add(el);
    addPainter(index, painter);

    index.paints.push({
      at: cornerIn(el, walk.island, index),
      clips: walk.clips,
      el,
      hosts: false,
      inline: false,
      island: walk.island,
      painters: [painter],
      pseudo: false,
      reach: { around: walk.clips, free: [], inside: [] },
      spill: undefined,
      style: s,
      whole: true,
    });
  }

  return inner || pinnedHere
    ? heldIn(el, s, islandWalk(el, pinned, spill), index)
    : within(el, s, walk, index);
};

const indexSteps = function* indexSteps(
  ctx: RuleContext
): Generator<undefined, Index, undefined> {
  const index: Index = {
    bands: new Map(),
    clips: new Map(),
    fragile: ctx.world === undefined,
    islands: new Set(),
    kinds: new Map(),
    lazy: new Set(),
    mark: ctx.world?.mark() ?? null,
    moving: null,
    casting: null,
    held: null,
    roaming: null,
    roots: [],
    orders: new Map(),
    origins: new Map(),
    paints: [],
    pinned: [],
    glazes: [],
    vh: WIN.innerHeight,
    vw: WIN.innerWidth,
  };
  const stack: Visit[] = [
    {
      el: DOC.documentElement(document),
      walk: { clips: [], island: null, pinned: null },
    },
  ];

  for (let top = stack.pop(); top; top = stack.pop()) {
    const next = visit(top.el, top.walk, index, ctx);

    if (next) {
      pushChildren(stack, top.el, next, index, ctx);
    }

    yield;
  }

  return index;
};

type Built = {
  index: Index | null;
  defer: boolean;
};

const UNBUILT = new Error("pomitka: cover index not built");

const boxOfPass = (ctx: RuleContext): Built =>
  ctx.pass("cover:index", (): Built => ({ defer: false, index: null }));

const originsHold = (index: Index): boolean => {
  for (const [island, origin] of index.origins) {
    const now = islandOrigin(island);

    if (now.x !== origin.x || now.y !== origin.y) {
      return false;
    }
  }

  return true;
};

const sameMark = (a: Mark | null, b: Mark | null): boolean =>
  a !== null && b !== null && a.stamp === b.stamp && a.text === b.text;

const save = (ctx: RuleContext, index: Index): void => {
  const { world } = ctx;
  const mark = world?.mark() ?? null;

  if (
    world &&
    mark !== null &&
    !index.fragile &&
    sameMark(index.mark, mark) &&
    originsHold(index)
  ) {
    SAVED.set(world.era(), { index, mark });
  } else {
    forget(ctx);
  }
};

const paintKept = (el: Element, index: Index, ctx: RuleContext): boolean => {
  if (!el.isConnected || !index.orders.has(el)) {
    return true;
  }

  const s = getComputedStyle(el);

  if (s.display === "contents" || index.pinned.some((pin) => pin.el === el)) {
    return false;
  }

  const whole = paints(el, s, ctx);
  const kind = whole || castsOut(el, s, index, ctx) ? whole : undefined;

  return index.kinds.get(el) === kind;
};

const same = (a: Box, b: Box): boolean =>
  a.left === b.left &&
  a.top === b.top &&
  a.right === b.right &&
  a.bottom === b.bottom;

const paintHolds = (
  paint: Paint,
  index: Index,
  origins: Map<Island, { x: number; y: number }>
): boolean => {
  let o = origins.get(paint.island);

  if (o === undefined) {
    o = islandOrigin(paint.island);
    origins.set(paint.island, o);
  }

  const { painters } = paint;
  const pieces = boxesOf(
    paint.el,
    paint,
    paint.style,
    castingOf(index).get(paint.el) ?? []
  );
  const laid = laidOut(
    pieces.map((piece) =>
      clipped(shift(boxOf(piece.box), o.x, o.y), paint.reach[piece.hold])
    ),
    paint.spill
  );

  if (laid.length !== painters.length) {
    return false;
  }

  for (let at = 0; at < laid.length; at += 1) {
    const box = laid[at]?.[0];
    const painter = painters[at];

    if (!box || !painter || !same(painter.box, box)) {
      return false;
    }
  }

  return true;
};

const paintsOf = (index: Index): Map<Element, Paint> => {
  index.held ??= new Map(index.paints.map((paint) => [paint.el, paint]));

  return index.held;
};

const strayed = ({ at, el, island }: Paint): boolean => {
  const { left, top } = el.getBoundingClientRect();
  const { x, y } = islandOrigin(island);

  return Math.abs(left + x - at.x) > SLACK || Math.abs(top + y - at.y) > SLACK;
};

const seatOf = (el: Element, island: Island): string => {
  const seat = parentOf(el);

  if (seat === null) {
    return "";
  }

  const { height, left, top, width } = seat.getBoundingClientRect();
  const { x, y } =
    seat === island ? { x: -left, y: -top } : islandOrigin(island);

  return [left + x, top + y, width, height, seat.scrollWidth, seat.scrollHeight]
    .map(Math.round)
    .join(" ");
};

const underRoaming = (el: Element, index: Index): boolean => {
  const roaming = roamingOf(index);

  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    if (roaming.has(at)) {
      return true;
    }
  }

  return false;
};

const outOfPlace = (el: Element, ctx: RuleContext): boolean => {
  const { index } = boxOfPass(ctx);

  if (index === null) {
    return false;
  }

  const held = paintsOf(index);
  let at: Island = el;

  while (at !== null && at.isConnected) {
    const node: Element = at;
    const pin = index.pinned.find((item) => item.el === node);
    const paint = pin ? undefined : held.get(node);

    if (
      (paint && strayed(paint)) ||
      (pin && pin.seat !== seatOf(node, pin.outer))
    ) {
      return true;
    }

    at = pin ? pin.outer : (paint?.island ?? null);
  }

  return false;
};

const ALONE_ROOM = 8;

const grownBy = (box: Box, by: number): Box => ({
  bottom: box.bottom + by,
  left: box.left - by,
  right: box.right + by,
  top: box.top - by,
});

const MAX_ROAMERS = 50;

const inFlat = (outer: Element, el: Element): boolean => {
  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    if (at === outer) {
      return true;
    }
  }

  return false;
};

const roamersApart = (index: Index): readonly Element[] | null => {
  const roamers = [...roamingOf(index)];
  const loose = [
    ...roamers,
    ...index.pinned.map(({ el }) => el),
    ...index.roots.map(({ host }) => host),
  ];
  const plain =
    roamers.length <= MAX_ROAMERS &&
    [...movingOf(index)].every((el) => playingOn(el).length > 0) &&
    !roamers.some((roamer) =>
      loose.some((el) => el !== roamer && inFlat(roamer, el))
    );

  return plain ? roamers : null;
};

type Rider = { boxes: Box[]; el: Element };

const ridersOf = (roamer: Element, index: Index): readonly Rider[] =>
  index.paints
    .filter(({ el }) => holdsFlat(roamer, el))
    .map(({ at, el, painters }) => {
      const { left, top } = roamer.getBoundingClientRect();
      const own = shift(boxOf(el.getBoundingClientRect()), -left, -top);

      return {
        boxes: [
          own,
          ...painters.map(({ box }) =>
            shift(box, own.left - at.x, own.top - at.y)
          ),
        ],
        el,
      };
    });

type Track = { riders: readonly Rider[]; roamer: Element };

const tracksOf = (index: Index, ctx: RuleContext): readonly Track[] | null =>
  ctx.pass(
    "cover:tracks-apart",
    () =>
      roamersApart(index)?.map((roamer) => ({
        riders: ridersOf(roamer, index),
        roamer,
      })) ?? null
  );

const harmlessNear = (el: Element, other: Element, box: Box, room: Box) =>
  !crossed(box, room) ||
  holdsFlat(el, other) ||
  (holdsFlat(other, el) && contains(box, room));

const aloneAmong = (el: Element, { riders, roamer }: Track): boolean => {
  const { left, top } = roamer.getBoundingClientRect();
  const room = grownBy(
    shift(boxOf(el.getBoundingClientRect()), -left, -top),
    ALONE_ROOM
  );

  return riders.every((rider) =>
    rider.boxes.every((box) => harmlessNear(el, rider.el, box, room))
  );
};

const aloneIn = (el: Element, index: Index, ctx: RuleContext): boolean => {
  const rect = el.getBoundingClientRect();
  const onScreen = grownBy(boxOf(rect), ALONE_ROOM);

  if (index.pinned.some(({ box }) => crossed(box, onScreen))) {
    return false;
  }

  const { x, y } = sliced(ctx, "cover:origins", null, () => islandOrigin(null));
  const room = shift(onScreen, x, y);
  const from = Math.floor(room.top / BAND);
  const near = times(Math.floor(room.bottom / BAND) - from + 1, (at) =>
    index.bands.get(null)?.get(from + at)
  ).flatMap((band) => band ?? []);

  return near.every((painter) =>
    harmlessNear(el, painter.el, painter.box, room)
  );
};

const slidAlone = (el: Element, ctx: RuleContext): boolean => {
  const { index } = boxOfPass(ctx);

  return (
    index !== null &&
    paintsOf(index).get(el)?.island === null &&
    aloneIn(el, index, ctx) &&
    (tracksOf(index, ctx)?.every((track) => aloneAmong(el, track)) ?? false)
  );
};

type Stance = "roams" | "still" | "strayed";

const stanceOf = (el: Element, ctx: RuleContext): Stance => {
  const { index } = boxOfPass(ctx);

  if (index !== null && underRoaming(el, index)) {
    return "roams";
  }

  return outOfPlace(el, ctx) ? "strayed" : "still";
};

const animating = (index: Index): boolean =>
  [DOC.getAnimations(document), ...index.roots.map(ownAnimations)].some(
    (animations) =>
      animations.some((animation) => animation.playState === "running")
  );

const pinsHold = (index: Index): boolean =>
  index.pinned.every((pin) => {
    const r = pin.el.getBoundingClientRect();

    return (
      r.width === pin.box.right - pin.box.left &&
      r.height === pin.box.bottom - pin.box.top &&
      pin.seat === seatOf(pin.el, pin.outer)
    );
  });

const clipsHold = (
  index: Index,
  origins: Map<Island, { x: number; y: number }>
): boolean => {
  for (const [el, clip] of index.clips) {
    let o = origins.get(clip.island);

    if (o === undefined) {
      o = islandOrigin(clip.island);
      origins.set(clip.island, o);
    }

    if (!same(clip.box, shift(boxOf(el.getBoundingClientRect()), o.x, o.y))) {
      return false;
    }
  }

  return true;
};

const stylesHold = (
  ctx: RuleContext,
  index: Index,
  touched: readonly (Element | null)[] | null
): touched is readonly (Element | null)[] =>
  touched !== null &&
  index.vw === WIN.innerWidth &&
  index.vh === WIN.innerHeight &&
  !animating(index) &&
  [...new Set(touched)].every((el) => !el || paintKept(el, index, ctx));

const holdSteps = function* holdSteps(
  ctx: RuleContext,
  saved: Saved
): Generator<undefined, boolean, undefined> {
  const { index } = saved;
  const touched = ctx.world?.touched(saved.mark) ?? null;
  const mark = ctx.world?.mark() ?? null;

  if (!stylesHold(ctx, index, touched)) {
    return false;
  }

  index.moving = null;
  index.casting = null;
  index.roaming = null;

  let origins = new Map<Island, { x: number; y: number }>();
  let checked = 0;

  for (const paint of index.paints) {
    if (!paintHolds(paint, index, origins)) {
      return false;
    }

    checked += 1;

    if (checked === CHECK_BATCH) {
      checked = 0;
      yield;
      origins = new Map();
    }
  }

  if (
    !pinsHold(index) ||
    !clipsHold(index, origins) ||
    !sameMark(mark, ctx.world?.mark() ?? null)
  ) {
    return false;
  }

  saved.mark = mark ?? saved.mark;

  return true;
};

const finish = <T>(steps: Generator<undefined, T, undefined>): T => {
  let step = steps.next();

  while (step.done !== true) {
    step = steps.next();
  }

  return step.value;
};

const kept = (ctx: RuleContext): Index | null => {
  const saved = savedOf(ctx);

  if (saved && finish(holdSteps(ctx, saved))) {
    return saved.index;
  }

  forget(ctx);

  return null;
};

const READS = { count: 0 };

const coverReads = (): number => READS.count;

const indexOf = (ctx: RuleContext): Index => {
  const box = boxOfPass(ctx);

  READS.count += 1;

  if (box.index === null) {
    if (box.defer) {
      throw UNBUILT;
    }

    box.index = kept(ctx);

    if (box.index === null) {
      const index = finish(indexSteps(ctx));

      box.index = index;
      save(ctx, index);
    }
  }

  return box.index;
};

const keptSliced = function* keptSliced(
  ctx: RuleContext
): Generator<undefined, Index | null, undefined> {
  const saved = savedOf(ctx);

  if (!saved) {
    return null;
  }

  if (yield* holdSteps(ctx, saved)) {
    return saved.index;
  }

  forget(ctx);

  return null;
};

const uncharted = (el: Element, ctx: RuleContext): boolean => {
  const { index } = boxOfPass(ctx);
  const now = ctx.world?.mark().stamp;

  return (
    index !== null &&
    index.mark !== null &&
    now !== undefined &&
    index.mark.stamp !== now &&
    !index.orders.has(el)
  );
};

const coverNow = (ctx: RuleContext): object | null => {
  const { index } = boxOfPass(ctx);

  return index !== null && savedOf(ctx)?.index === index ? index : null;
};

const coverHolds = function* coverHolds(
  ctx: RuleContext
): Generator<undefined, object | null, undefined> {
  const box = boxOfPass(ctx);
  const saved = savedOf(ctx);

  if (!saved) {
    return null;
  }

  if (box.index !== null) {
    return box.index === saved.index &&
      sameMark(saved.mark, ctx.world?.mark() ?? null)
      ? box.index
      : null;
  }

  const mark = {};

  epochMemo("cover:hold", () => mark);

  const known = yield* keptSliced(ctx);

  if (known === null || epochMemo("cover:hold", () => null) !== mark) {
    return null;
  }

  box.index ??= known;

  return box.index === known ? known : null;
};

const buildSliced = function* buildSliced(
  ctx: RuleContext,
  box: Built
): Generator<undefined, void, undefined> {
  const mark = {};

  epochMemo("cover:build", () => mark);

  const known = yield* keptSliced(ctx);
  const index = known ?? (yield* indexSteps(ctx));

  if (
    box.index === null &&
    epochMemo("cover:build", () => null) === mark &&
    originsHold(index)
  ) {
    box.index = index;

    if (known === null) {
      save(ctx, index);
    }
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
  const known = box.index ?? (yield* keptSliced(ctx));
  const index = known ?? (yield* indexSteps(ctx));

  return () => {
    if (box.index === null && originsHold(index)) {
      box.index = index;

      if (known === null) {
        save(ctx, index);
      }
    }
  };
};

const overText = (
  el: Element,
  owner: Element,
  glyphs: Map<Element, readonly Box[]>
): boolean => {
  let own = glyphs.get(owner);

  if (own === undefined) {
    own = textRects(owner).map(boxOf);
    glyphs.set(owner, own);
  }

  const box = boxOf(el.getBoundingClientRect());

  return own.some((glyph) => meets(glyph, box)) && raisedIn(el, owner);
};

const COLUMNS = ":scope > colgroup, :scope > colgroup > col, :scope > col";

const kinOf = (
  owners: readonly Element[],
  inner = false,
  spread = false,
  taps = false
): Kin => {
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

    for (const [at, node] of indexed(line)) {
      if (tagOf(node) === "table") {
        for (const column of node.querySelectorAll(COLUMNS)) {
          above.set(column, false);
        }
      }

      if (at <= top) {
        above.set(node, true);
      } else if (!above.has(node)) {
        above.set(node, false);
      }
    }
  }

  const glyphs = new Map<Element, readonly Box[]>();

  const related = (el: Element): boolean => {
    let loose = false;

    for (let node: Element | null = el; node; node = flatParentOf(node)) {
      const under = above.get(node);

      if (under !== undefined) {
        return (
          node === el ||
          (under &&
            !loose &&
            !(inner && own.has(node) && overText(el, node, glyphs)))
        );
      }

      loose ||= !taps && sunk(getComputedStyle(node));
    }

    return false;
  };

  return { above, related, spread };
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

const travel = (at: number, room: number, back: boolean): [number, number] =>
  back ? [at, at + room] : [at - room, at];

type Room = { box: DOMRect; x: [number, number]; y: [number, number] };

const roomOf = (scroller: Element): Room => {
  const { direction, overflowX, overflowY } = getComputedStyle(scroller);
  const wide = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
  const tall = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
  const { scrollLeft, scrollTop } = scroller;
  const across =
    overflowX === "hidden" &&
    scrollLeft === 0 &&
    tall > 0 &&
    SCROLLING.has(overflowY)
      ? 0
      : wide;
  const down =
    overflowY === "hidden" &&
    scrollTop === 0 &&
    wide > 0 &&
    SCROLLING.has(overflowX)
      ? 0
      : tall;

  return {
    box: scroller.getBoundingClientRect(),
    x: travel(scrollLeft, across, direction === "rtl"),
    y: travel(scrollTop, down, false),
  };
};

const sweep = (text: DOMRect, scroller: Element, ctx: RuleContext): DOMRect => {
  const {
    box,
    x: [x0, x1],
    y: [y0, y1],
  } = sliced(ctx, "cover:rooms", scroller, () => roomOf(scroller));
  const left = Math.max(box.left, text.left + x0);
  const top = Math.max(box.top, text.top + y0);

  return new DOMRect(
    left,
    top,
    Math.max(0, Math.min(box.right, text.right + x1) - left),
    Math.max(0, Math.min(box.bottom, text.bottom + y1) - top)
  );
};

const DROPS_ONLY = /^(?:drop-shadow\((?:[^()]|\([^()]*\))*\)\s*)+$/u;

const TONE_FILTER =
  /^(?:(?:brightness|contrast|grayscale|hue-rotate|invert|saturate|sepia)\([^()]*\)\s*)+$/u;

const keepsSeal = (
  s: CSSStyleDeclaration,
  box: DOMRect,
  rect: DOMRect
): boolean =>
  s.opacity === "1" &&
  s.clipPath === "none" &&
  s.mixBlendMode === "normal" &&
  (inertFilter(s.filter) ||
    TONE_FILTER.test(s.filter) ||
    DROPS_ONLY.test(s.filter)) &&
  (s.maskImage === "" ||
    s.maskImage === "none" ||
    maskIsInert(s, box, rect, { x: null, y: null }));

const sealsUp = (root: Element, text: DOMRect): boolean => {
  for (let at = flatParentOf(root); at; at = flatParentOf(at)) {
    if (!keepsSeal(getComputedStyle(at), at.getBoundingClientRect(), text)) {
      return false;
    }
  }

  return true;
};

const opaqueWithin = (
  el: Element,
  root: Element,
  text: DOMRect,
  index: Index
): boolean => {
  let rect = text;
  let sealed = false;

  for (let p: Element | null = el; p; p = flatParentOf(p)) {
    const s = getComputedStyle(p);
    const box = p.getBoundingClientRect();
    const painted =
      s.visibility === "visible" &&
      s.backgroundImage === "none" &&
      hasPrefix(s.backgroundColor, "rgb(")
        ? paintedNear(box, s, boxOf(rect))
        : null;

    sealed =
      (sealed || (painted !== null && contains(boxOf(painted), boxOf(rect)))) &&
      keepsSeal(s, box, rect);

    if (p === root) {
      return sealed && sealsUp(root, rect);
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
      (s.position !== "static" && hasPrefix(s.zIndex, "-"))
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

type Harmless = (
  el: Element,
  style: CSSStyleDeclaration,
  shadow: boolean,
  away: boolean,
  spill?: Tones,
  at?: DOMRect
) => boolean;

type Query = {
  at?: DOMRect | undefined;
  harmless: Harmless | null;
  place?: Box;
  near?: Box;
  kin: Kin;
  skip: Element | null;
  after: number;
  visual: boolean;
  seen: Seen;
  glyphs: Map<Painter, Box[]>;
  ctx: RuleContext;
  mixed?: boolean;
  self?: { el: Element; island: Island; boxes?: Box[] };
};

const holdsPinned = (el: Element, ctx: RuleContext): boolean =>
  indexOf(ctx).pinned.some((pin) => {
    for (let at: Element | null = pin.el; at !== null; at = flatParentOf(at)) {
      if (at === el) {
        return true;
      }
    }

    return false;
  });

const foresUnder = (painter: Element, el: Element): boolean =>
  PSEUDOS.every((pseudo) => {
    const style = getComputedStyle(painter, pseudo);

    return (
      style.content === "none" ||
      style.content === "normal" ||
      style.display === "none" ||
      style.visibility !== "visible" ||
      style.pointerEvents === "none" ||
      beforeEither(
        { el: painter, fore: { last: pseudo === "::after", style } },
        { el, fore: null }
      )
    );
  });

const below = (painter: Painter, query: Query): boolean =>
  query.after !== -1 &&
  ((painter.order < query.after &&
    query.mixed !== true &&
    (painter.plain ??= plainOf(painter.style))) ||
    (query.self !== undefined &&
      (query.mixed !== true || boxedApart(painter.el, query.self.el)) &&
      (!painter.fore || foresUnder(painter.el, query.self.el)) &&
      (painter.order < query.after
        ? !paintsAbove(painter.el, query.self.el)
        : !holdsPinned(painter.el, query.ctx) &&
          paintsOver(query.self.el, painter.el))));

const movedOff = (
  { box, el, fore, island, shadow, spill }: Painter,
  region: Box,
  ctx: RuleContext
): boolean => {
  if (shadow || fore || spill !== undefined) {
    return false;
  }

  const now = inIsland(el.getBoundingClientRect(), island, ctx);

  return (
    Math.abs(now.right - now.left - (box.right - box.left)) < SLACK &&
    Math.abs(now.bottom - now.top - (box.bottom - box.top)) < SLACK &&
    !meets(now, region)
  );
};

const hostsPseudo = (painter: Painter, ctx: RuleContext): boolean => {
  painter.hosts ??= mayHavePseudos(painter.el, ctx) && addsPseudo(painter.el);

  return painter.hosts;
};

const glyphsMeet = (painter: Painter, region: Box, query: Query): boolean => {
  if (!painter.text || hostsPseudo(painter, query.ctx)) {
    return !movedOff(painter, region, query.ctx);
  }

  let glyphs = query.glyphs.get(painter);

  if (glyphs === undefined) {
    glyphs = paintedRects(painter.el, painter.style).map((rect) =>
      inIsland(rect, painter.island, query.ctx)
    );

    query.glyphs.set(painter, glyphs);
  }

  const { self } = query;

  if (self) {
    self.boxes ??= textRects(self.el).map((glyph) =>
      inIsland(glyph, self.island, query.ctx)
    );
  }

  const own = query.kin.spread
    ? []
    : (self?.boxes?.filter((box) => meets(box, region)) ?? []);
  const targets = own.length > 0 ? own : [region];

  return glyphs.some((glyph) => targets.some((box) => meets(glyph, box)));
};

const into = (
  painter: Painter,
  region: Box,
  ctx: RuleContext,
  room: boolean
): Box | null => {
  const { el, island } = painter;
  const outer = sliced(ctx, "cover:origins", island, () =>
    islandOrigin(island)
  );
  const inner = sliced(ctx, "cover:origins", el, () => islandOrigin(el));
  const {
    box,
    x: [x0, x1],
    y: [y0, y1],
  } = room
    ? sliced(ctx, "cover:rooms", el, () => roomOf(el))
    : { box: el.getBoundingClientRect(), x: [0, 0], y: [0, 0] };
  const left = Math.max(box.left, region.left - outer.x);
  const right = Math.min(box.right, region.right - outer.x);
  const top = Math.max(box.top, region.top - outer.y);
  const bottom = Math.min(box.bottom, region.bottom - outer.y);

  return left < right && top < bottom
    ? {
        bottom: bottom + inner.y - y0,
        left: left + inner.x - x1,
        right: right + inner.x - x0,
        top: top + inner.y - y1,
      }
    : null;
};

const NOWHERE: Box = { bottom: 0, left: 0, right: 0, top: 0 };

const fresh = (done: Set<object>, item: object): boolean =>
  !done.has(item) && done.add(item).has(item);

const hitsPainter = (
  index: Index,
  painter: Painter,
  { done, query, region }: { done: Set<object>; query: Query; region: Box }
): boolean => {
  const away = query.near !== undefined && !meets(painter.box, query.near);

  if (!(
    query.harmless?.(
      painter.el,
      painter.style,
      painter.shadow,
      away,
      painter.spill,
      query.at
    ) ?? false
  )) {
    return true;
  }

  const inner =
    !painter.shadow &&
    painter.spill === undefined &&
    index.bands.has(painter.el) &&
    fresh(done, painter.el)
      ? into(painter, region, query.ctx, true)
      : null;

  return (
    inner !== null &&
    hitsIsland(index, painter.el, inner, {
      after: query.after,
      at: query.at,
      ctx: query.ctx,
      glyphs: query.glyphs,
      harmless: query.harmless,
      kin: query.kin,
      mixed: query.mixed ?? false,
      near: into(painter, query.near ?? region, query.ctx, false) ?? NOWHERE,
      seen: query.seen,
      skip: query.skip,
      visual: query.visual,
    })
  );
};

const STIR = { on: false, quiet: 0 };

const DRIVES =
  /(?:^|[;\s])(?:clip-path|filter|opacity|rotate|scale|transform|translate)\s*:/u;

const QUIET_MS = 200;

const DRIVEN = new WeakMap<Element, { at: number; css: string }>();

const unquiet = (el: Element): number => {
  const css = attrOf(el, "style") ?? "";

  if (!DRIVES.test(css)) {
    return 0;
  }

  const now = performance.now();
  const known = DRIVEN.get(el);

  if (known === undefined || known.css !== css) {
    DRIVEN.set(el, { at: now, css });

    return QUIET_MS;
  }

  return Math.max(0, QUIET_MS - (now - known.at));
};

const drivenFor = (el: Element): number => {
  let left = 0;

  for (let node: Element | null = el; node; node = flatParentOf(node)) {
    left = Math.max(left, unquiet(node));
  }

  return left;
};

const SOON_MS = 3000;

const endsSoon = (animation: Animation): boolean => {
  const { currentTime, effect, playState, playbackRate } = animation;
  const end = Number(effect?.getComputedTiming().endTime ?? Infinity);

  return (
    playState === "running" &&
    playbackRate > 0 &&
    typeof currentTime === "number" &&
    (end - currentTime) / playbackRate <= SOON_MS
  );
};

const arriving = (el: Element, index: Index): boolean => {
  const moving = movingOf(index);

  for (let node: Element | null = el; node; node = flatParentOf(node)) {
    if (moving.has(node) && playingOn(node).some(endsSoon)) {
      return true;
    }
  }

  return false;
};

const rectOfBox = ({ bottom, left, right, top }: Box): DOMRect =>
  new DOMRect(left, top, right - left, bottom - top);

const nearestMask = (el: Element): { at: Element } | null =>
  indexIn("cover:mask", el, () => {
    const { maskImage } = getComputedStyle(el);

    if (maskImage !== "" && maskImage !== "none") {
      return { at: el };
    }

    const above = flatParentOf(el);

    return above === null ? null : nearestMask(above);
  });

const holeOver = (
  from: Element,
  island: Island,
  index: Index
): Element | null => {
  if (nearestMask(from) === null) {
    return null;
  }

  const moving = movingOf(index);
  let hole: Element | null = null;

  for (
    let at: Element | null = from;
    at && at !== island;
    at = flatParentOf(at)
  ) {
    const s = getComputedStyle(at);

    if (hole !== null && (s.filter !== "none" || moving.has(at))) {
      return null;
    }

    if (
      hole === null &&
      s.maskImage !== "" &&
      s.maskImage !== "none" &&
      !moving.has(at)
    ) {
      hole = at;
    }
  }

  return hole !== null && steadyBox(hole) ? hole : null;
};

const cutAway = (
  { el, island }: Painter,
  region: Box,
  index: Index,
  ctx: RuleContext
): boolean => {
  const hole = sliced(ctx, "cover:holes", el, () =>
    holeOver(el, island, index)
  );

  if (hole === null) {
    return false;
  }

  const { x, y } = sliced(ctx, "cover:origins", island, () =>
    islandOrigin(island)
  );

  return maskClears(
    getComputedStyle(hole),
    hole.getBoundingClientRect(),
    rectOfBox(shift(region, -x, -y))
  );
};

const shows = (
  painter: Painter,
  region: Box,
  index: Index,
  query: Query
): boolean =>
  glyphsMeet(painter, region, query) &&
  !cutAway(painter, region, index, query.ctx);

const barWithin = (el: Element, port: Element): Element | null => {
  let bar: Element | null = null;

  for (
    let at: Element | null = el;
    at !== null && at !== port;
    at = flatParentOf(at)
  ) {
    const s = getComputedStyle(at);

    if (
      s.position === "sticky" &&
      !hasPrefix(s.zIndex, "-") &&
      (s.top !== "auto" || s.bottom !== "auto")
    ) {
      bar = at;
    }
  }

  return bar;
};

const restsClear = (
  bar: Element,
  painter: Element,
  port: Element,
  text: Box
): boolean => {
  const s = getComputedStyle(bar);
  const home = homeTop(bar);
  const [, lift] = shiftOf(bar, s);

  if (home === null || s.top === "auto" || !Number.isFinite(lift)) {
    return false;
  }

  const { edge, line, moved } = stopIn(
    port,
    getComputedStyle(port),
    port.getBoundingClientRect()
  );
  const start =
    Math.max(home + moved, line + leadingNumber(s.top)) +
    lift -
    edge -
    port.clientTop;

  const { top } = bar.getBoundingClientRect();
  const box = painter.getBoundingClientRect();

  return (
    start + box.bottom - top <= text.top + SLACK ||
    start + box.top - top >= text.bottom - SLACK
  );
};

const glidesUnder = (
  { el, fore, island, shadow, spill }: Painter,
  region: Box,
  { kin, self }: Query
): boolean => {
  if (
    self === undefined ||
    island === null ||
    shadow ||
    spill !== undefined ||
    fore ||
    island !== self.island ||
    viewportFlow(island) ||
    island.scrollHeight <= island.clientHeight ||
    !ridesIn(self.el, island)
  ) {
    return false;
  }

  const bar = barWithin(el, island);

  return (
    bar !== null &&
    !kin.above.has(bar) &&
    paintsAbove(bar, self.el) &&
    restsClear(bar, el, island, region)
  );
};

const foresLetThrough = (el: Element): boolean =>
  PSEUDOS.every((pseudo) => {
    const { content, pointerEvents, position } = getComputedStyle(el, pseudo);

    return (
      pointerEvents === "none" ||
      content === "none" ||
      content === "normal" ||
      !FREE.has(position)
    );
  });

const letsThrough = (painter: Painter, index: Index): boolean =>
  painter.shadow ||
  painter.spill !== undefined ||
  (painter.fore
    ? foresLetThrough(painter.el)
    : painter.style.pointerEvents === "none") ||
  (tucked(painter, index) && !showsPseudo(painter.el));

const scrollsPast = (
  { el, view }: Painter,
  text: Box,
  index: Index,
  { kin, self }: Query
): boolean =>
  view !== undefined &&
  self !== undefined &&
  !index.pinned.some((pin) => pin.el === self.el || kin.above.has(pin.el)) &&
  foreAbove(
    el,
    {
      last: view.side === "::after",
      style: getComputedStyle(el, view.side),
    },
    self.el
  ) &&
  (!meets(view.box, text) ||
    (view.box.top >= text.bottom - text.top &&
      pageHeight() - WIN.innerHeight >= text.bottom - view.box.top));

const passedBy = (
  painter: Painter,
  region: Box,
  index: Index,
  query: Query
): boolean =>
  (query.visual
    ? ghostOf(painter, index, query.seen)
    : letsThrough(painter, index)) ||
  glidesUnder(painter, region, query) ||
  scrollsPast(painter, region, index, query);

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
  const done = new Set<object>();

  for (let band = first; band <= last; band += 1) {
    for (const painter of bands.get(band) ?? []) {
      if (
        meets(painter.box, region) &&
        fresh(done, painter) &&
        painter.el !== query.skip &&
        !empty(painter.box) &&
        !(
          (painter.shadow || painter.spill !== undefined) &&
          query.place &&
          !meets(painter.box, query.place)
        ) &&
        !below(painter, query) &&
        !query.kin.related(painter.el) &&
        shows(painter, region, index, query) &&
        !passedBy(painter, region, index, query) &&
        hitsPainter(index, painter, { done, query, region })
      ) {
        STIR.on ||= arriving(painter.el, index);
        STIR.quiet = Math.max(STIR.quiet, drivenFor(painter.el));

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
  s.perspective !== "none" ||
  namedForTransition(s) ||
  s.mixBlendMode !== "normal" ||
  (s.maskImage !== "" && s.maskImage !== "none") ||
  s.clipPath !== "none" ||
  s.willChange !== "auto" ||
  s.contain.includes("paint");

type Tops = { context: Element | null; positioned: Element | null };

const NO_TOPS: Tops = { context: null, positioned: null };

const newTops = (): Map<Element, Tops> => new Map();

const newLevels = (): Map<Element, Level | null> => new Map();

const topsOver = (node: Element, ctx: RuleContext): Tops => {
  const known = ctx.slice("cover:tops", newTops);
  const html = DOC.documentElement(document);
  const line: Element[] = [];
  let tops = NO_TOPS;

  for (
    let at: Element | null = node;
    at && at !== html;
    at = flatParentOf(at)
  ) {
    const found = known.get(at);

    if (found !== undefined) {
      tops = found;

      break;
    }

    line.push(at);
  }

  for (const at of line.toReversed()) {
    if (tops.context === null) {
      const s = styleAt(at);

      if (s.display === "contents") {
        known.set(at, tops);

        continue;
      }

      if (contextual(s)) {
        tops = { context: at, positioned: tops.positioned };
      } else if (tops.positioned === null && s.position !== "static") {
        tops = { context: null, positioned: at };
      }
    }

    known.set(at, tops);
  }

  return tops;
};

const levelOf = (node: Element, ctx: RuleContext): Level | null => {
  const levels = ctx.slice("cover:levels", newLevels);
  const known = levels.get(node);

  if (known !== undefined) {
    return known;
  }

  const { context, positioned } = topsOver(node, ctx);
  const top = context ?? positioned;
  const z = top === null ? "auto" : getComputedStyle(top).zIndex;
  const level =
    top === null ? null : { el: top, z: z === "auto" ? 0 : Number(z) };

  levels.set(node, level);

  return level;
};

const clearPaint = (s: CSSStyleDeclaration): boolean =>
  s.opacity === "1" &&
  s.filter === "none" &&
  s.mixBlendMode === "normal" &&
  (s.maskImage === "" || s.maskImage === "none");

const outranks = (
  index: Index,
  pin: Element,
  theirs: Level,
  own: Level | null | undefined
): boolean =>
  own === null ||
  (own !== undefined &&
    (own.z > theirs.z ||
      (own.z === theirs.z &&
        (index.orders.get(pin) ?? Number.POSITIVE_INFINITY) <
          (index.orders.get(own.el) ?? Number.NEGATIVE_INFINITY))));

const screenOf = (el: Element, text: DOMRect): Element | null | undefined => {
  const body = DOC.body(document);
  let screen: Element | null = null;

  for (let p: Element | null = el; p; p = flatParentOf(p)) {
    const s = getComputedStyle(p);

    screen ??=
      p !== body &&
      p !== DOC.documentElement(document) &&
      s.visibility === "visible" &&
      s.backgroundImage === "none" &&
      hasPrefix(s.backgroundColor, "rgb(") &&
      contains(boxOf(p.getBoundingClientRect()), boxOf(text))
        ? p
        : null;

    if (screen !== null && !clearPaint(s)) {
      return undefined;
    }
  }

  return screen;
};

const screened = (
  index: Index,
  pin: Element,
  el: Element,
  text: DOMRect,
  ctx: RuleContext
): boolean => {
  const theirs = levelOf(pin, ctx);

  if (theirs === null || theirs.el !== pin) {
    return false;
  }

  const screen = screenOf(el, text);

  return (
    screen !== undefined &&
    (screen === null || paintsBelow(pin, screen)) &&
    outranks(
      index,
      pin,
      theirs,
      screen === null ? undefined : levelOf(screen, ctx)
    )
  );
};

const underneath = (pin: Element, el: Element): boolean =>
  !holdsFlat(pin, el) && !paintsAbove(pin, el);

const fenceOf = (target: Element, pin: Element): Element | null => {
  for (
    let node: Element | null = target;
    node && node !== pin;
    node = flatParentOf(node)
  ) {
    if (styleAt(node).position === "fixed") {
      return null;
    }

    const over = flatParentOf(node);

    if (over === null) {
      return null;
    }

    const s = getComputedStyle(over);

    if (
      s.position !== "static" &&
      CLIPS.has(s.overflowX) &&
      CLIPS.has(s.overflowY)
    ) {
      return over;
    }
  }

  return null;
};

const roomAround = (pin: Pinned): Box => {
  const { bottom, left, right, top } = pin.el.getBoundingClientRect();

  return {
    bottom: bottom + WIN.innerHeight,
    left: left - WIN.innerWidth,
    right: right + WIN.innerWidth,
    top: top - WIN.innerHeight,
  };
};

type Spread = { boxes: Box[]; casts: Box[]; loose: Box | null };

const FRAMES: ReadonlySet<string> = new Set(["auto", "hidden", "scroll"]);

const flungFrom = (el: Element, ctx: RuleContext): DOMRect[] =>
  mayHavePseudos(el, ctx) && drawnPseudo(el) ? pseudoReach(el) : [];

const framesOwn = (el: Element, s: CSSStyleDeclaration): boolean =>
  FRAMES.has(s.overflowX) && FRAMES.has(s.overflowY) && canClip(el, s);

const leaves = (
  { el }: Painter,
  pin: Element,
  s: CSSStyleDeclaration
): boolean => {
  const fixes = !holdsFixed(s);

  if (
    fixes &&
    PSEUDOS.some((side) => getComputedStyle(el, side).position === "fixed")
  ) {
    return true;
  }

  for (let at: Element | null = el; at && at !== pin; at = flatParentOf(at)) {
    if (
      (fixes && styleAt(at).position === "fixed") ||
      matchesOf(at, TOP_LAYER)
    ) {
      return true;
    }
  }

  return false;
};

type Held = { box: Box; painter: Painter };

const framedBy = (
  pin: Element,
  s: CSSStyleDeclaration,
  rect: DOMRect,
  held: readonly Held[]
): Box[] => {
  const frame = boxOf(rect);
  const past = held.filter(({ box }) => !contains(frame, box));
  const free = past.filter(({ painter }) => leaves(painter, pin, s));

  return past.length === free.length
    ? held.map(({ box }) => box)
    : [frame, ...free.map(({ box }) => box)];
};

const pinCasts = ({ el }: Pinned): Box[] => {
  const s = getComputedStyle(el);

  if (isGhost(s) && !risesOnScroll(el, s)) {
    return [];
  }

  const clip = ownClip(el, s, s.display === "inline");

  return castBands(el, s, el.getBoundingClientRect(), s.boxShadow).map((box) =>
    boxOf(cutTo(box, clip))
  );
};

const freed = (free: Free, s: CSSStyleDeclaration): Free =>
  free !== "" && holds(free, s) ? "" : free;

const freeOf = (free: Free, s: CSSStyleDeclaration): Free => {
  if (s.position === "fixed") {
    return "fixed";
  }

  return s.position === "absolute" && free === "" ? "absolute" : free;
};

const paintersOf = (
  index: Index,
  island: Island,
  ctx: RuleContext
): readonly Painter[] =>
  sliced(ctx, "cover:painters", island, () => [
    ...new Set([...(index.bands.get(island)?.values() ?? [])].flat()),
  ]);

const newInner = (): Map<Element, readonly Painter[]> => new Map();

const innerPainters = (
  pin: Element,
  index: Index,
  ctx: RuleContext
): readonly Painter[] => {
  const known = ctx.slice("cover:inner", newInner);
  let painters = known.get(pin);

  if (painters === undefined) {
    painters = [...index.islands].flatMap((island) =>
      island !== pin && holdsFlat(pin, island)
        ? paintersOf(index, island, ctx)
        : []
    );

    known.set(pin, painters);
  }

  return painters;
};

const homeFrom = (node: Element | null, free: Free, index: Index): Island =>
  node === null
    ? null
    : sliceIn(`cover:home:${free}`, node, () => {
        const s = getComputedStyle(node);
        const up = flatParentOf(node);

        if (s.display === "contents") {
          return homeFrom(up, free, index);
        }

        const held = freed(free, s);

        return held === "" && index.islands.has(node)
          ? node
          : homeFrom(up, freeOf(held, s), index);
      });

const homeIn = ({ el }: Painter, pin: Element, index: Index): Island => {
  const home = homeFrom(
    flatParentOf(el),
    freeOf("", getComputedStyle(el)),
    index
  );

  return home !== null && home !== pin && holdsFlat(pin, home) ? home : null;
};

const seenBox = (painter: Painter, ctx: RuleContext): Box => {
  const { box, island } = painter;
  const o = sliced(ctx, "cover:origins", island, () => islandOrigin(island));

  return shift(box, -o.x, -o.y);
};

const boxesIn = (
  pin: Pinned,
  index: Index,
  seen: Seen,
  ctx: RuleContext
): Box[] => {
  const s = getComputedStyle(pin.el);
  const rect = pin.el.getBoundingClientRect();
  const clip = ownClip(pin.el, s, s.display === "inline");
  const own =
    isGhost(s) && !risesOnScroll(pin.el, s)
      ? []
      : [
          ...(paints(pin.el, s, ctx) ? [rect] : []),
          ...flungFrom(pin.el, ctx),
          ...(mayHavePseudos(pin.el, ctx)
            ? pseudoHalos(pin.el).flatMap(haloBounds)
            : []),
        ].map((box) => boxOf(cutTo(box, clip)));
  const o = index.origins.get(pin.el) ?? { x: 0, y: 0 };
  const inner = new Set([...(index.bands.get(pin.el)?.values() ?? [])].flat());
  const movers = [...movingOf(index)].filter((target) =>
    holdsFlat(pin.el, target)
  );

  const shown = (painter: Painter): boolean =>
    !empty(painter.box) &&
    !(painter.shadow && painter.el === pin.el) &&
    (!ghostOf(painter, index, seen) ||
      movers.some((target) => holdsFlat(target, painter.el)));

  const held = [
    ...[...inner]
      .filter(shown)
      .map((painter) => ({ box: shift(painter.box, -o.x, -o.y), painter })),
    ...innerPainters(pin.el, index, ctx)
      .filter(
        (painter) => homeIn(painter, pin.el, index) === null && shown(painter)
      )
      .map((painter) => ({ box: seenBox(painter, ctx), painter })),
  ];

  return [
    ...own,
    ...(framesOwn(pin.el, s)
      ? framedBy(pin.el, s, rect, held)
      : held.map(({ box }) => box)),
  ];
};

const reachIn = (
  pin: Pinned,
  index: Index,
  seen: Seen,
  ctx: RuleContext
): Spread => {
  const cache = ctx.pass("cover:reach", () => new Map<Element, Spread>());
  const known = cache.get(pin.el);

  if (known !== undefined) {
    return known;
  }

  const boxes = boxesIn(pin, index, seen, ctx);
  let loose = still(pin.el, index) ? null : roomAround(pin);

  for (const target of roamingOf(index)) {
    if (holdsFlat(pin.el, target)) {
      const fence = fenceOf(target, pin.el);
      const box =
        fence === null
          ? throbbing(target)
          : boxOf(fence.getBoundingClientRect());

      if (box === null) {
        loose ??= roomAround(pin);
      } else {
        boxes.push(box);
      }
    }
  }

  const reach = { boxes, casts: pinCasts(pin), loose };

  cache.set(pin.el, reach);

  return reach;
};

const touches = (
  { boxes, casts, loose }: Spread,
  hits: (box: Box) => boolean
): boolean => {
  if (boxes.some(hits) || casts.some(hits)) {
    return true;
  }

  const stirred = loose !== null && hits(loose);

  STIR.on ||= stirred;

  return stirred;
};

type Travel = { down: number; rest: number | null; up: number };

const FREE_FLOW: ReadonlySet<string> = new Set(["visible", "clip"]);

const FLOWS: ReadonlySet<string> = new Set(["block", "flow-root", "list-item"]);

const FLEXES: ReadonlySet<string> = new Set(["flex", "inline-flex"]);

const stacksItems = (s: CSSStyleDeclaration): boolean =>
  FLOWS.has(s.display) ||
  (FLEXES.has(s.display) &&
    s.flexDirection === "column" &&
    s.flexWrap === "nowrap");

const UNMOVED: ReadonlySet<string> = new Set(["0px", "auto"]);

const holdsPlace = (s: CSSStyleDeclaration): boolean =>
  s.position === "static" ||
  (s.position === "relative" && UNMOVED.has(s.top) && UNMOVED.has(s.bottom));

const BLOCK_LEVEL: ReadonlySet<string> = new Set([
  ...FLOWS,
  "flex",
  "grid",
  "table",
]);

const inBlocks = (s: CSSStyleDeclaration): boolean =>
  BLOCK_LEVEL.has(s.display) && s.float === "none";

const unshifted = (s: CSSStyleDeclaration): boolean =>
  MOVED.every((name) => s[name] === "none");

const pulled = (s: CSSStyleDeclaration): boolean =>
  leadingNumber(s.marginTop) < 0 || leadingNumber(s.marginBottom) < 0;

const pseudoPulls = (el: Element): boolean =>
  PSEUDOS.some((side) => {
    const s = getComputedStyle(el, side);

    return s.content !== "none" && s.display !== "none" && pulled(s);
  });

const MAX_EMPTY = 100;

const hidesKids = (el: Element): boolean =>
  el.shadowRoot !== null || el.localName.includes("-");

const pullsInside = (el: Element): boolean => {
  const inner = el.querySelectorAll("*");

  return (
    inner.length > MAX_EMPTY ||
    [el, ...inner].some(
      (at) => hidesKids(at) || pseudoPulls(at) || pulled(getComputedStyle(at))
    )
  );
};

const pullsBack = (el: Element, last: boolean): boolean => {
  if (!FLOWS.has(getComputedStyle(el).display)) {
    return false;
  }

  if (hidesKids(el) || pseudoPulls(el)) {
    return true;
  }

  const kids = [...el.children];

  for (const kid of last ? kids.toReversed() : kids) {
    const s = getComputedStyle(kid);

    if (s.display === "contents" || pulled(s)) {
      return true;
    }

    if (
      s.display !== "none" &&
      s.position !== "absolute" &&
      s.position !== "fixed" &&
      s.float === "none"
    ) {
      const flows = FLOWS.has(s.display);

      if (kid.getBoundingClientRect().height > 0) {
        return pullsBack(kid, last);
      }

      if (flows && pullsInside(kid)) {
        return true;
      }
    }
  }

  return false;
};

const takesNoRoom = (
  el: Element,
  { display, position }: CSSStyleDeclaration
): boolean =>
  display === "none" ||
  position === "absolute" ||
  position === "fixed" ||
  (display !== "contents" && el.getClientRects().length === 0);

const flowFloor = (el: Element, block: Element): number | null => {
  const around = getComputedStyle(block);
  const own = getComputedStyle(el);
  const { order } = own;
  const flex = FLEXES.has(around.display);

  if (
    parentOf(el) !== block ||
    !stacksItems(around) ||
    around.writingMode !== "horizontal-tb" ||
    !unshifted(own) ||
    !(flex || (inBlocks(own) && !pullsBack(el, false)))
  ) {
    return null;
  }

  for (let prev = previousSiblingOf(el); prev; prev = previousSiblingOf(prev)) {
    const s = getComputedStyle(prev);

    if (takesNoRoom(prev, s)) {
      continue;
    }

    return holdsPlace(s) &&
      (flex ? s.order === order : inBlocks(s) && !pullsBack(prev, true)) &&
      s.display !== "contents" &&
      unshifted(s) &&
      leadingNumber(s.marginBottom) >= 0
      ? prev.getBoundingClientRect().bottom
      : null;
  }

  return null;
};

const unstuckAcross = (el: Element): boolean => {
  const s = getComputedStyle(el);

  return s.left === "auto" && s.right === "auto";
};

const stillBox = (
  node: Element,
  s: CSSStyleDeclaration,
  pinned: Element
): boolean =>
  !pinsAt(s) &&
  s.overflowX !== "clip" &&
  s.overflowY !== "clip" &&
  node.scrollHeight <= node.clientHeight &&
  (node.scrollWidth <= node.clientWidth || unstuckAcross(pinned));

const portOf = (
  node: Element,
  s: CSSStyleDeclaration,
  pinned: Element,
  outer: Element | null
): Port | null => {
  if (
    scrolls(s) !== (node === outer) ||
    hasSuffix(getComputedStyle(pinned).top, "%") ||
    (node.scrollWidth > node.clientWidth && !unstuckAcross(pinned))
  ) {
    return null;
  }

  const top = node.getBoundingClientRect().top + node.clientTop;

  return {
    bottom: top + node.clientHeight,
    moved: node.scrollTop,
    scroll: node.scrollHeight - node.clientHeight - node.scrollTop,
    top: top + (leadingNumber(s.paddingTop) || 0),
  };
};

type Port = { bottom: number; moved: number; scroll: number; top: number };

const portAround = (
  pin: Pinned,
  outer: Element | null
): { block: Element; port: Port } | "still" | null => {
  let block = flatParentOf(pin.el);

  while (block && getComputedStyle(block).display === "contents") {
    block = flatParentOf(block);
  }

  if (pin.fixed || block === null) {
    return null;
  }

  const root = DOC.page(document);
  let port: Port = {
    bottom: DOC.view(document).clientHeight,
    moved: WIN.scrollY,
    scroll: root.scrollHeight - WIN.innerHeight - WIN.scrollY,
    top: 0,
  };

  for (let node: Element | null = block; node; node = flatParentOf(node)) {
    const s = styleAt(node);

    if (
      !viewportFlow(node) &&
      (pinsAt(s) || !FREE_FLOW.has(s.overflowX) || !FREE_FLOW.has(s.overflowY))
    ) {
      if (stillBox(node, s, pin.el)) {
        return "still";
      }

      const inner = portOf(node, s, pin.el, outer);

      if (inner === null) {
        return null;
      }

      port = inner;

      break;
    }
  }

  return { block, port };
};

const pullOf = (margin: string): number =>
  Math.min(0, leadingNumber(margin) || 0);

const bareFrom = (el: Element, prev: Element | null): boolean => {
  for (let at = nodeBefore(el); at && at !== prev; at = nodeBefore(at)) {
    if (
      (at instanceof Text && at.data.trim() !== "") ||
      at instanceof HTMLBRElement
    ) {
      return false;
    }
  }

  return true;
};

const outOfFlow = (s: CSSStyleDeclaration): boolean =>
  s.display === "none" || s.position === "absolute" || s.position === "fixed";

const FROM_TOP: ReadonlySet<string> = new Set([
  "flex-start",
  "flow-start",
  "normal",
  "self-start",
  "start",
  "stretch",
]);

const displayOf = (el: Element | null): string =>
  el === null ? "" : getComputedStyle(el).display;

const ITEMS_IN: ReadonlySet<string> = new Set([
  ...FLEXES,
  "grid",
  "inline-grid",
]);

const joinsMargins = (block: Element, s: CSSStyleDeclaration): boolean =>
  (s.display === "block" || s.display === "list-item") &&
  !ITEMS_IN.has(displayOf(flatParentOf(block))) &&
  FREE_FLOW.has(s.overflowX) &&
  FREE_FLOW.has(s.overflowY) &&
  s.float === "none" &&
  s.position !== "absolute" &&
  s.position !== "fixed" &&
  leadingNumber(s.borderTopWidth) === 0 &&
  leadingNumber(s.paddingTop) === 0;

const setApart = (s: CSSStyleDeclaration): boolean =>
  !["", "none"].includes(s.contain) ||
  !["", "normal"].includes(s.containerType) ||
  s.columnCount !== "auto" ||
  s.columnWidth !== "auto" ||
  (s.display === "block" && s.alignContent !== "normal");

const sideBySide = (el: Element, s: CSSStyleDeclaration): boolean => {
  const own = getComputedStyle(el).alignSelf;

  return (
    FLEXES.has(s.display) &&
    hasPrefix(s.flexDirection, "row") &&
    s.flexWrap === "nowrap" &&
    FROM_TOP.has(own === "auto" ? s.alignItems : own)
  );
};

const roomyBefore = (el: Element): Element | null => {
  let prev = previousSiblingOf(el);

  while (prev !== null && takesNoRoom(prev, getComputedStyle(prev))) {
    prev = previousSiblingOf(prev);
  }

  return prev;
};

type Home = { rest: number | null; top: number };

const topIn = (block: Element): number =>
  block.getBoundingClientRect().top -
  (viewportFlow(block) ? 0 : block.scrollTop);

const insideTop = (top: number, held: CSSStyleDeclaration): number =>
  top +
  leadingNumber(held.borderTopWidth) +
  (leadingNumber(held.paddingTop) || 0);

const edgeKid = (el: Element, edge: "Bottom" | "Top"): Element | null => {
  const last = edge === "Bottom";

  for (
    let kid = last ? el.lastChild : el.firstChild;
    kid;
    kid = last ? nodeBefore(kid) : nodeAfter(kid)
  ) {
    if (kid instanceof Text && kid.data.trim() !== "") {
      return null;
    }

    if (kid instanceof Element && !takesNoRoom(kid, getComputedStyle(kid))) {
      return kid;
    }
  }

  return null;
};

const MAX_HEM = 8;

const freeHeight = (el: Element, s: CSSStyleDeclaration): boolean =>
  ["", "auto", undefined].includes(s.aspectRatio) &&
  typeof el.computedStyleMap === "function" &&
  FREE_HEIGHTS.has(String(el.computedStyleMap().get("height")));

const hemShut = (s: CSSStyleDeclaration, edge: "Bottom" | "Top"): boolean =>
  !(s.display === "block" || s.display === "list-item") ||
  !FREE_FLOW.has(s.overflowY) ||
  leadingNumber(s[`border${edge}Width`]) > 0 ||
  leadingNumber(s[`padding${edge}`]) > 0 ||
  setApart(s);

const inPlace = (s: CSSStyleDeclaration): boolean =>
  s.float === "none" &&
  s.display !== "contents" &&
  holdsPlace(s) &&
  unshifted(s);

const hemOf = (el: Element, edge: "Bottom" | "Top"): number | null => {
  const side = edge === "Top" ? "top" : "bottom";
  let s = getComputedStyle(el);
  let box = el.getBoundingClientRect();
  let most = Math.max(0, leadingNumber(s[`margin${edge}`]) || 0);

  for (let at = el, deep = 0; !hemShut(s, edge); deep += 1) {
    const kid = edgeKid(at, edge);

    if (kid === null) {
      return most;
    }

    const inner = kid.getBoundingClientRect();
    const style = getComputedStyle(kid);

    if (
      hidesKids(at) ||
      deep === MAX_HEM ||
      inner.height === 0 ||
      !inPlace(style)
    ) {
      return null;
    }

    if (
      !BLOCK_LEVEL.has(style.display) ||
      Math.abs(inner[side] - box[side]) > SLACK
    ) {
      return most;
    }

    const hem = leadingNumber(style[`margin${edge}`]) || 0;

    if (edge === "Bottom" && hem > most && !freeHeight(at, s)) {
      return null;
    }

    most = Math.max(most, hem);
    at = kid;
    box = inner;
    s = style;
  }

  return most;
};

const ROW_ONE: ReadonlySet<string> = new Set(["1", "auto"]);

const startsHigh = (
  s: CSSStyleDeclaration,
  held: CSSStyleDeclaration
): boolean => {
  const { display, flexDirection, flexWrap } = held;
  const aligned = s.alignSelf === "auto" ? held.alignItems : s.alignSelf;

  if (!ITEMS_IN.has(display)) {
    return (
      inBlocks(s) &&
      !setApart(held) &&
      (FLOWS.has(display) ||
        display === "inline-block" ||
        (display === "table-cell" && held.verticalAlign === "top"))
    );
  }

  if (s.order !== "0") {
    return false;
  }

  if (!FLEXES.has(display)) {
    return (
      FROM_TOP.has(aligned) &&
      FROM_TOP.has(held.alignContent) &&
      ROW_ONE.has(s.gridRowStart)
    );
  }

  return hasPrefix(flexDirection, "column")
    ? flexDirection === "column" && FROM_TOP.has(held.justifyContent)
    : FROM_TOP.has(aligned) &&
        (flexWrap === "nowrap" ||
          (flexWrap === "wrap" && FROM_TOP.has(held.alignContent)));
};

const rowTop = (
  el: Element,
  s: CSSStyleDeclaration,
  held: CSSStyleDeclaration,
  prev: Element
): number | null => {
  const before = getComputedStyle(prev);
  const own = el.getBoundingClientRect();
  const box = prev.getBoundingClientRect();
  const rtl = held.direction === "rtl";
  const apart = rtl ? box.left - own.right : own.left - box.right;
  const between =
    (rtl
      ? leadingNumber(before.marginLeft) + leadingNumber(s.marginRight)
      : leadingNumber(before.marginRight) + leadingNumber(s.marginLeft)) +
    (leadingNumber(held.columnGap) || 0);
  const lined = hasSuffix(held.display, "grid")
    ? held.gridAutoFlow === "row" && apart >= between - SLACK
    : FLEXES.has(held.display) &&
      held.flexDirection === "row" &&
      Math.abs(apart - between) <= SLACK;

  return lined &&
    box.height > 0 &&
    s.gridRowStart === "auto" &&
    before.gridRowStart === "auto" &&
    before.order === "0" &&
    FROM_TOP.has(
      before.alignSelf === "auto" ? held.alignItems : before.alignSelf
    ) &&
    holdsPlace(before) &&
    unshifted(before)
    ? box.top - leadingNumber(before.marginTop) + leadingNumber(s.marginTop)
    : null;
};

const pastPrev = (
  prev: Element,
  held: CSSStyleDeclaration,
  own: number,
  under: number
): number | null => {
  const { marginBottom, marginTop } = getComputedStyle(prev);

  if (ITEMS_IN.has(held.display)) {
    return (
      under +
      leadingNumber(marginBottom) +
      (leadingNumber(held.rowGap) || 0) +
      own
    );
  }

  if (prev.getBoundingClientRect().height === 0) {
    return firstChildOf(prev) === null &&
      Math.max(own, leadingNumber(marginBottom)) <= leadingNumber(marginTop)
      ? under
      : null;
  }

  const hem = hemOf(prev, "Bottom");

  return hem === null ? null : under + Math.max(hem, own);
};

const outerSpan = (el: Element, s: CSSStyleDeclaration): number =>
  el.getBoundingClientRect().width +
  leadingNumber(s.marginLeft) +
  leadingNumber(s.marginRight);

const innerRoom = (block: Element, held: CSSStyleDeclaration): number =>
  block.clientWidth -
  leadingNumber(held.paddingLeft) -
  leadingNumber(held.paddingRight);

const besideFloat = (
  el: Element,
  block: Element,
  s: CSSStyleDeclaration,
  prev: Element
): number | null => {
  const before = getComputedStyle(prev);
  const own = el.getBoundingClientRect();
  const box = prev.getBoundingClientRect();

  return before.float !== "none" &&
    outerSpan(el, s) + outerSpan(prev, before) <=
      innerRoom(block, getComputedStyle(block)) + SLACK &&
    holdsPlace(before) &&
    unshifted(before) &&
    roomyBefore(prev) === null &&
    (box.right <= own.left + SLACK || own.right <= box.left + SLACK)
    ? box.top - leadingNumber(before.marginTop) + leadingNumber(s.marginTop)
    : null;
};

const scaled = (el: Element): boolean =>
  el instanceof HTMLElement &&
  Math.abs(el.offsetWidth - el.getBoundingClientRect().width) > 1;

const firstRest = (
  block: Element,
  held: CSSStyleDeclaration,
  lead: number
): number | null => {
  const fore = getComputedStyle(block, "::before");
  const plain = fore.content === "none" || outOfFlow(fore);
  const clears =
    fore.display === "table" &&
    leadingNumber(fore.height) === 0 &&
    !(leadingNumber(held.rowGap) > 0);

  if (!(plain || clears)) {
    return null;
  }

  const top = topIn(block);

  return plain && joinsMargins(block, held) ? top : insideTop(top, held) + lead;
};

const homeRest = (
  el: Element,
  block: Element,
  s: CSSStyleDeclaration,
  under: number | null
): number | null => {
  const held = getComputedStyle(block);
  const items = ITEMS_IN.has(held.display);
  const beside = sideBySide(el, held);
  const prev = beside ? null : roomyBefore(el);

  if (
    parentOf(el) !== block ||
    s.clear !== "none" ||
    !unshifted(s) ||
    scaled(block)
  ) {
    return null;
  }

  if (s.display === "table-cell" && held.display === "table-row") {
    return topIn(block);
  }

  if (!items && s.float !== "none" && prev !== null) {
    return bareFrom(el, prev) ? besideFloat(el, block, s, prev) : null;
  }

  if (!startsHigh(s, held) || !(beside || bareFrom(el, prev))) {
    return null;
  }

  const own = items
    ? Math.max(0, leadingNumber(s.marginTop))
    : hemOf(el, "Top");

  if (own === null) {
    return null;
  }

  const pull = pullOf(s.marginTop);

  if (prev !== null) {
    return under === null
      ? rowTop(el, s, held, prev)
      : pastPrev(prev, held, own, under + pull);
  }

  return firstRest(block, held, own + pull);
};

const homeFloor = (
  el: Element,
  block: Element,
  s: CSSStyleDeclaration
): Home => {
  const top = topIn(block);
  const pull = pullOf(s.marginTop);
  const under = s.bottom === "auto" ? flowFloor(el, block) : null;

  return {
    rest: homeRest(el, block, s, under),
    top: Math.max(top, under ?? top) + pull,
  };
};

const roamsIn = (el: Element, block: Element): Element =>
  displayOf(el) === "table-cell" ? (closestOf(el, "table") ?? block) : block;

const travelOf = (pin: Pinned, outer: Element | null = null): Travel | null => {
  const around = portAround(pin, outer);

  if (around === null || around === "still") {
    return around === null ? null : { down: 0, rest: 0, up: 0 };
  }

  const { block, port } = around;
  const range = block.getBoundingClientRect();
  const own = pin.el.getBoundingClientRect();
  const style = getComputedStyle(pin.el);
  const { top } = style;
  const { scroll } = port;
  const room = range.bottom - own.bottom - pullOf(style.marginBottom);
  const home = homeFloor(pin.el, block, style);
  const held =
    top === "auto" ? -Infinity : port.top + leadingNumber(top) - port.moved;
  const last = roamsIn(pin.el, block).getBoundingClientRect().bottom;
  const rest =
    home.rest === null
      ? null
      : Math.max(
          home.rest,
          Math.min(held, last - range.bottom + own.top + room)
        );

  return {
    down: Math.max(
      0,
      top === "auto"
        ? room
        : Math.min(room, scroll + leadingNumber(top) - own.top + port.top)
    ),
    rest: rest === null ? null : Math.min(0, rest - own.top),
    up: Math.min(0, home.top - own.top),
  };
};

const pageTravel = (pin: Pinned, ctx: RuleContext): Travel | null => {
  const ranges = ctx.pass(
    "cover:travel",
    () => new Map<Element, Travel | null>()
  );
  let range = ranges.get(pin.el);

  if (range === undefined) {
    range = travelOf(pin);
    ranges.set(pin.el, range);
  }

  return range;
};

const extentOf = (ctx: RuleContext): readonly [number, number] =>
  ctx.slice("cover:extent", () => {
    const root = DOC.page(document);

    return [
      Math.max(0, root.scrollWidth - WIN.innerWidth),
      Math.max(0, pageHeight() - WIN.innerHeight),
    ] as const;
  });

const HOSTED = [undefined, "::before", "::after"] as const;

const carriesFixed = (el: Element): boolean =>
  [el, ...el.querySelectorAll("*")].some((node) =>
    HOSTED.some((side) => getComputedStyle(node, side).position === "fixed")
  );

const cutsOff = (el: Element, s: CSSStyleDeclaration): boolean => {
  const margin = s.getPropertyValue("overflow-clip-margin");

  return (
    (scrolls(s) || (CLIPS.has(s.overflowX) && CLIPS.has(s.overflowY))) &&
    s.display !== "inline" &&
    s.display !== "contents" &&
    (margin === "" || margin === "0px") &&
    !viewportFlow(el)
  );
};

const frameAround = (pin: Pinned, index: Index): Box | null => {
  if (pin.fixed) {
    return null;
  }

  const root = DOC.documentElement(document);
  const moving = movingOf(index);
  let frame: Element | null = null;
  let free = false;

  for (
    let at = flatParentOf(pin.el);
    at && at !== root;
    at = flatParentOf(at)
  ) {
    const s = styleAt(at);
    const loose: boolean = free && s.position === "static";

    if (pinsAt(s) || s.filter !== "none") {
      return null;
    }

    if (moving.has(at) || (scrolls(s) && !viewportFlow(at))) {
      frame = null;
    }

    if (!moving.has(at) && !loose && cutsOff(at, s)) {
      frame = at;
    }

    free = s.position === "absolute" || loose;
  }

  return frame === null || carriesFixed(pin.el)
    ? null
    : shift(boxOf(frame.getBoundingClientRect()), WIN.scrollX, WIN.scrollY);
};

const framed = (pin: Pinned, ctx: RuleContext): Box | null => {
  const frames = ctx.pass("cover:frames", () => new Map<Element, Box | null>());
  let frame = frames.get(pin.el);

  if (frame === undefined) {
    frame = frameAround(pin, indexOf(ctx));
    frames.set(pin.el, frame);
  }

  return frame;
};

const PIN_SPACER = "pin-spacer";

const padded = (s: CSSStyleDeclaration): boolean =>
  leadingNumber(s.paddingTop) > 0 || leadingNumber(s.paddingBottom) > 0;

const laneOf = (el: Element, box: Box): Box | null => {
  const spacer = parentOf(el);

  if (
    spacer === null ||
    !spacer.classList.contains(PIN_SPACER) ||
    !padded(getComputedStyle(spacer))
  ) {
    return null;
  }

  const own = el.getBoundingClientRect();
  const lane = spacer.getBoundingClientRect();

  return shift(
    {
      bottom: lane.bottom + Math.max(0, box.bottom - own.bottom),
      left: Math.min(lane.left, box.left),
      right: Math.max(lane.right, box.right),
      top: lane.top - Math.max(0, own.top - box.top),
    },
    WIN.scrollX,
    WIN.scrollY
  );
};

const sweeps = (
  box: Box,
  text: Box,
  pin: Pinned,
  ctx: RuleContext
): boolean => {
  const [x, y] = extentOf(ctx);

  if (box.left >= text.right || box.right + x <= text.left) {
    return false;
  }

  const lane = pin.fixed ? laneOf(pin.el, box) : null;

  if (lane !== null) {
    return meets(lane, text);
  }

  if (pin.fixed && viewFixed(pin.el)) {
    return box.top < text.bottom && box.bottom + y > text.top;
  }

  const range = pageTravel(pin, ctx);
  const view = shift(text, -WIN.scrollX, -WIN.scrollY);

  if (
    range !== null &&
    (box.top + range.up >= view.bottom || box.bottom + range.down <= view.top)
  ) {
    return false;
  }

  const frame = framed(pin, ctx);

  return frame === null || meets(frame, text);
};

const inView = (box: Box): boolean =>
  box.left < WIN.innerWidth &&
  box.right > 0 &&
  box.top < WIN.innerHeight &&
  box.bottom > 0;

type Column = Pick<Box, "left" | "right">;

const acrossOf = (el: Element, text: DOMRect): Column => {
  let column: Column = { left: text.left, right: text.right };

  for (let at = flatParentOf(el); at; at = flatParentOf(at)) {
    if (
      at.scrollWidth > at.clientWidth &&
      !viewportFlow(at) &&
      !FREE_FLOW.has(getComputedStyle(at).overflowX)
    ) {
      column = at.getBoundingClientRect();
    }
  }

  return column;
};

const columnOf = (
  el: Element,
  text: DOMRect,
  ctx: RuleContext
): Column | null => (extentOf(ctx)[0] > 0 ? null : acrossOf(el, text));

const reaches = (
  pin: Pinned,
  rect: DOMRect | null,
  column: Column | null,
  index: Index,
  seen: Seen,
  ctx: RuleContext
): boolean => {
  if (rect === null) {
    const passes = (box: Box): boolean =>
      column === null || (box.left < column.right && box.right > column.left);
    const held = pin.fixed && viewFixed(pin.el);

    return (
      (!held && column === null) ||
      touches(
        reachIn(pin, index, seen, ctx),
        (box) => passes(box) && (!held || inView(box))
      )
    );
  }

  const text = shift(boxOf(rect), WIN.scrollX, WIN.scrollY);

  if (pin.cut !== undefined && !crossed(pin.cut, text)) {
    return false;
  }

  const held = pin.fixed && viewFixed(pin.el);

  return touches(
    reachIn(pin, index, seen, ctx),
    (box) => (!held || inView(box)) && sweeps(box, text, pin, ctx)
  );
};

const innerScroller = (el: Element, pin: Element): Element | null => {
  const root = DOC.documentElement(document);
  const body = DOC.body(document);

  for (let at = flatParentOf(el); at; at = flatParentOf(at)) {
    if (at === root || at === body || holdsFlat(at, pin)) {
      return null;
    }

    if (scrollsNow(at, getComputedStyle(at))) {
      return at;
    }
  }

  return null;
};

type Span = { from: number; to: number };

const spanOf = (
  near: number,
  far: number,
  scrolled: number,
  range: number,
  clip: Span | null
): Span => ({
  from: Math.max(
    clip?.from ?? Number.NEGATIVE_INFINITY,
    near + scrolled - range
  ),
  to: Math.min(clip?.to ?? Number.POSITIVE_INFINITY, far + scrolled),
});

type Reach = { dx: number; dy: number; rx: number; ry: number };

const reachOf = (
  scroller: Element | null,
  page: readonly [number, number],
  pinned: boolean
): Reach => ({
  dx: (pinned ? 0 : WIN.scrollX) + (scroller?.scrollLeft ?? 0),
  dy: (pinned ? 0 : WIN.scrollY) + (scroller?.scrollTop ?? 0),
  rx: page[0] + (scroller ? scroller.scrollWidth - scroller.clientWidth : 0),
  ry: page[1] + (scroller ? scroller.scrollHeight - scroller.clientHeight : 0),
});

const trackUnder = (
  pin: Pinned,
  el: Element,
  text: DOMRect,
  ctx: RuleContext
): Box | null => {
  const range =
    innerScroller(el, pin.el) === null ? pageTravel(pin, ctx) : null;

  return range === null || (range.down === 0 && range.up === 0)
    ? null
    : {
        bottom: text.bottom - range.up,
        left: text.left,
        right: text.right,
        top: text.top - range.down,
      };
};

const bandOf = (
  pin: Pinned,
  el: Element,
  text: DOMRect,
  ctx: RuleContext,
  pinned: boolean
): Box | null => {
  if (!pin.fixed || !viewFixed(pin.el)) {
    return null;
  }

  const scroller = innerScroller(el, pin.el);

  if (pinned && scroller === null) {
    return null;
  }

  const page = pinned ? ([0, 0] as const) : extentOf(ctx);
  const port = scroller?.getBoundingClientRect() ?? null;
  const clip = page[0] === 0 && page[1] === 0 ? port : null;
  const { dx, dy, rx, ry } = reachOf(scroller, page, pinned);
  const across = spanOf(
    text.left,
    text.right,
    dx,
    rx,
    clip ? { from: clip.left, to: clip.right } : null
  );
  const along = spanOf(
    text.top,
    text.bottom,
    dy,
    ry,
    clip ? { from: clip.top, to: clip.bottom } : null
  );

  return {
    bottom: along.to,
    left: across.from,
    right: across.to,
    top: along.from,
  };
};

const sharedBox = (box: Box, band: Box): Box | null => {
  const left = Math.max(box.left, band.left);
  const right = Math.min(box.right, band.right);
  const top = Math.max(box.top, band.top);
  const bottom = Math.min(box.bottom, band.bottom);

  return left < right && top < bottom ? { bottom, left, right, top } : null;
};

const shadeAt = (
  pin: Pinned,
  swept: Box | null,
  { boxes, casts, loose }: Spread
): DOMRect | null => {
  if (
    swept === null ||
    loose !== null ||
    boxes.some((box) => meets(box, swept)) ||
    meets(boxOf(pin.el.getBoundingClientRect()), swept)
  ) {
    return null;
  }

  const met = casts.flatMap((box) => sharedBox(box, swept) ?? []);

  return met.length === 0
    ? null
    : rectOfBox({
        bottom: Math.max(...met.map((box) => box.bottom)),
        left: Math.min(...met.map((box) => box.left)),
        right: Math.max(...met.map((box) => box.right)),
        top: Math.min(...met.map((box) => box.top)),
      });
};

const meetAt = (
  pin: Pinned,
  band: Box | null,
  ctx: RuleContext
): DOMRect | undefined => {
  if (band === null) {
    return undefined;
  }

  const met = [
    pin.el.getBoundingClientRect(),
    ...flungFrom(pin.el, ctx),
  ].flatMap((rect) => sharedBox(boxOf(rect), band) ?? []);

  return met.length === 0
    ? undefined
    : rectOfBox({
        bottom: Math.max(...met.map((box) => box.bottom)),
        left: Math.min(...met.map((box) => box.left)),
        right: Math.max(...met.map((box) => box.right)),
        top: Math.min(...met.map((box) => box.top)),
      });
};

const meetIn = (
  painter: Painter,
  pin: Pinned,
  { at, swept }: { at: DOMRect | undefined; swept: Box | null },
  index: Index
): DOMRect | undefined => {
  const o = index.origins.get(pin.el) ?? { x: 0, y: 0 };
  const box = shift(painter.box, -o.x, -o.y);

  if (swept === null || (at !== undefined && meets(boxOf(at), box))) {
    return at;
  }

  const met = sharedBox(box, swept);

  return met === null ? at : rectOfBox(met);
};

const panned = (el: Element, s: CSSStyleDeclaration): boolean =>
  (scrollsNow(el, s) && !viewportFlow(el)) ||
  el.scrollTop !== 0 ||
  el.scrollLeft !== 0;

const roams = (el: Element, counted: Element | null): boolean => {
  const root = DOC.documentElement(document);

  for (let at = flatParentOf(el); at && at !== root; at = flatParentOf(at)) {
    if (at !== counted && panned(at, getComputedStyle(at))) {
      return true;
    }
  }

  return false;
};

const UPRIGHT = "horizontal-tb";

const sideways = (ctx: RuleContext): boolean =>
  extentOf(ctx)[0] > 0 &&
  (WIN.scrollX < 0 ||
    [DOC.documentElement(document), DOC.body(document)].some((el) => {
      const style = el === null ? null : getComputedStyle(el);

      return (
        style !== null &&
        (style.direction === "rtl" || style.writingMode !== UPRIGHT)
      );
    }));

const settledIn = (pin: Pinned, index: Index): boolean =>
  still(pin.el, index) &&
  ![...roamingOf(index)].some((target) => holdsFlat(pin.el, target));

type Steady = {
  calm: boolean;
  from: WeakMap<Element, boolean>;
  moves: boolean;
  quiet: boolean;
  soon: boolean;
};

const steadyPin = (pin: Pinned, index: Index, ctx: RuleContext): Steady => {
  const all = ctx.slice("cover:steady", () => new WeakMap<Element, Steady>());
  let known = all.get(pin.el);

  if (known === undefined) {
    const moves = !settledIn(pin, index);
    const quiet = !moves && !panned(pin.el, getComputedStyle(pin.el));

    known = {
      calm: quiet && !sideways(ctx),
      from: new WeakMap<Element, boolean>(),
      moves,
      quiet,
      soon:
        moves &&
        [...movingOf(index)].some(
          (target) =>
            (holdsFlat(pin.el, target) || holdsFlat(target, pin.el)) &&
            playingOn(target).some(endsSoon)
        ),
    };

    all.set(pin.el, known);
  }

  return known;
};

const steadyFor = (
  pin: Pinned,
  el: Element,
  index: Index,
  ctx: RuleContext
): boolean => {
  const known = steadyPin(pin, index, ctx);
  const parent = flatParentOf(el);

  STIR.on ||= known.moves;

  if (!known.calm || parent === null) {
    return known.calm;
  }

  const held = known.from.get(parent) ?? !roams(el, innerScroller(el, pin.el));

  known.from.set(parent, held);

  return held;
};

const stirAnew = (): void => {
  STIR.on = false;
  STIR.quiet = 0;
};

const stirs = (): boolean => STIR.on;

const quietIn = (): number => STIR.quiet;

const opensBehind = (ctx: RuleContext): boolean =>
  ctx.pass("cover:opens", () =>
    indexOf(ctx).pinned.some(({ below: under, el, fixed }) => {
      const rect = el.getBoundingClientRect();

      if (!under || !fixed || !fillsView(rect)) {
        return false;
      }

      const s = getComputedStyle(el);

      return (
        (clipsAway(s.clipPath) || clipShare(s.clipPath, rect, rect) === 0) &&
        paintsBox(el, s, ctx)
      );
    })
  );

const bendsPaint = (el: Element): boolean =>
  sliceIn("cover:bends", el, () => {
    const s = getComputedStyle(el);
    const reflect = s.getPropertyValue("-webkit-box-reflect");
    const above = flatParentOf(el);

    return (
      s.filter.includes("url(") ||
      !(reflect === "" || reflect === "none") ||
      (above !== null && bendsPaint(above))
    );
  });

const TALL = 1.2;

const overflowOf = ({ style, text }: Painter): number =>
  text
    ? Math.max(
        0,
        leadingNumber(style.fontSize) * TALL -
          (leadingNumber(style.lineHeight) || Number.POSITIVE_INFINITY)
      )
    : 0;

const clearsBand = (
  painter: Painter,
  { bottom, left, right, top }: Box,
  band: Box | null
): boolean => {
  const { el, shadow, spill, style } = painter;
  const over = overflowOf(painter);

  return (
    band !== null &&
    !shadow &&
    spill === undefined &&
    !meets(
      {
        bottom: bottom + over,
        left: left - over,
        right: right + over,
        top: top - over,
      },
      band
    ) &&
    style.borderImageSource === "none" &&
    !bendsPaint(el)
  );
};

type Bared = {
  at: DOMRect | undefined;
  band: Box | null;
  rest: Box | null;
  deep: boolean;
  rooted: boolean;
  swept: Box | null;
};

const CROWD = 200;

const slipsBy = (box: Box, rest: Box | null): boolean =>
  rest !== null &&
  (box.right - box.left < WIN.innerWidth - SLACK ||
    box.bottom - box.top < WIN.innerHeight - SLACK) &&
  !meets(box, rest);

const homeOffBand = (
  home: Element,
  band: Box | null,
  rest: Box | null
): boolean => {
  const box = boxOf(home.getBoundingClientRect());

  return (
    (band !== null && !meets(box, band) && !bendsPaint(home)) ||
    slipsBy(box, rest)
  );
};

const bare = (
  pin: Pinned,
  index: Index,
  seen: Seen,
  harmless: Harmless | null,
  { at, band, deep, rest, rooted, swept }: Bared,
  ctx: RuleContext
): boolean => {
  if (harmless === null) {
    return false;
  }

  const style = getComputedStyle(pin.el);
  const shade = shadeAt(pin, swept, reachIn(pin, index, seen, ctx));

  if (shade !== null) {
    return harmless(pin.el, style, true, false, undefined, shade);
  }

  if (!harmless(pin.el, style, false, false, undefined, at)) {
    return false;
  }

  if (!(deep || rooted || pin.below)) {
    return true;
  }

  const shown = (painter: Painter): boolean => !ghostOf(painter, index, seen);
  const near = paintersOf(index, pin.el, ctx).filter(shown);
  const inner = innerPainters(pin.el, index, ctx).filter(shown);
  const o = index.origins.get(pin.el) ?? { x: 0, y: 0 };

  return (
    (pin.fixed || near.length + inner.length <= CROWD) &&
    near.every((painter) => {
      const box = shift(painter.box, -o.x, -o.y);

      return (
        clearsBand(painter, box, band) ||
        slipsBy(box, rest) ||
        harmless(
          painter.el,
          painter.style,
          painter.shadow,
          !deep,
          painter.spill,
          meetIn(painter, pin, { at, swept }, index)
        )
      );
    }) &&
    inner.every((painter) => {
      const home = homeIn(painter, pin.el, index);
      const box = seenBox(painter, ctx);

      return (
        (home === null
          ? clearsBand(painter, box, band) || slipsBy(box, rest)
          : homeOffBand(home, band, rest)) ||
        harmless(
          painter.el,
          painter.style,
          painter.shadow,
          home !== null || !deep,
          painter.spill,
          at
        )
      );
    })
  );
};

const BOX_CLIPS: ReadonlySet<string> = new Set(["border-box", "padding-box"]);

const opaqueOver = (painter: Element, text: DOMRect): boolean => {
  const s = getComputedStyle(painter);
  const rect = filledBox(painter, s, painter.getBoundingClientRect());
  const painted = BOX_CLIPS.has(s.backgroundClip)
    ? paintedNear(rect, s, boxOf(text))
    : null;

  return (
    painted !== null &&
    steadyBox(painter) &&
    contains(boxOf(painted), boxOf(text)) &&
    (hasPrefix(s.backgroundColor, "rgb(") ||
      (gradientHull(s, rect, text)?.every((color) => color.a >= 1) ?? false))
  );
};

const sealedBy = (painter: Element, top: Element, text: DOMRect): boolean => {
  if (!opaqueOver(painter, text)) {
    return false;
  }

  for (let p: Element | null = painter; p; p = flatParentOf(p)) {
    const s = getComputedStyle(p);

    if (
      s.opacity !== "1" ||
      !(s.filter === "none" || DROPS_ONLY.test(s.filter)) ||
      s.mixBlendMode !== "normal" ||
      s.clipPath !== "none" ||
      s.visibility !== "visible" ||
      !(
        s.maskImage === "" ||
        s.maskImage === "none" ||
        maskIsInert(s, p.getBoundingClientRect(), text, { x: null, y: null })
      )
    ) {
      return false;
    }

    if (p === top) {
      return true;
    }
  }

  return false;
};

const shut = (s: CSSStyleDeclaration): boolean =>
  CLIPS.has(s.overflowX) && CLIPS.has(s.overflowY);

type Halt = {
  clips: boolean;
  next: Halt | null;
  node: Element;
  pins: boolean;
  s: CSSStyleDeclaration;
};

type Halts = { first: Halt | null; free: Free };

const bodyLocked = (node: Element, s: CSSStyleDeclaration): boolean =>
  laneNow() !== "" &&
  (node === DOC.documentElement(document) || node === DOC.body(document)) &&
  (shut(s) || viewportFlow(node));

const haltsFrom = (node: Element | null, free: Free): Halts =>
  node === null
    ? { first: null, free }
    : sliceIn(`cover:halts:${free}`, node, () => {
        const s = styleAt(node);
        const up = flatParentOf(node);

        if (s.display === "contents") {
          return haltsFrom(up, free);
        }

        const held = freed(free, s);
        const above = haltsFrom(up, freeOf(held, s));
        const pins = s.position === "sticky";
        const clips =
          canClip(node, s) &&
          !bodyLocked(node, s) &&
          (!viewportFlow(node) || shut(s));

        return held === "" && (clips || pins)
          ? { ...above, first: { clips, next: above.first, node, pins, s } }
          : above;
      });

const seenPart = (el: Element, text: DOMRect): DOMRect => {
  let seen = text;
  let halt = haltsFrom(
    flatParentOf(el),
    freeOf("", getComputedStyle(el))
  ).first;

  for (; halt !== null; halt = halt.next) {
    const { clips, node, s } = halt;

    if (clips && !viewportFlow(node)) {
      const box = node.getBoundingClientRect();
      const across = CLIPS.has(s.overflowX);
      const down = CLIPS.has(s.overflowY);

      seen = cutTo(
        seen,
        new DOMRect(
          across ? box.left : seen.left,
          down ? box.top : seen.top,
          across ? box.width : seen.width,
          down ? box.height : seen.height
        )
      );
    }
  }

  return seen;
};

const cages = ({ el: painter, style }: Painter, el: Element): boolean => {
  if (!shut(style) || !hasPrefix(style.backgroundColor, "rgb(")) {
    return false;
  }

  let halt = haltsFrom(
    flatParentOf(el),
    freeOf("", getComputedStyle(el))
  ).first;

  while (halt !== null && halt.node !== painter) {
    halt = halt.next;
  }

  return halt?.clips === true;
};

const sealedIn = (
  index: Index,
  el: Element,
  island: Island,
  text: DOMRect,
  ctx: RuleContext,
  under: Element | null
): boolean => {
  const box = inIsland(text, island, ctx);
  const near = (
    index.bands.get(island)?.get(Math.floor(box.top / BAND)) ?? []
  ).filter(
    (painter) =>
      painter.el !== el &&
      !painter.shadow &&
      (painter.spill === undefined || DROPS_ONLY.test(painter.style.filter)) &&
      contains(painter.box, box)
  );
  const own = near.length === 0 ? null : levelOf(el, ctx);

  return (
    own !== null &&
    near.some(
      (painter) =>
        (holdsFlat(painter.el, el)
          ? stillUpTo(el, painter.el, index) ||
            (cages(painter, el) && still(painter.el, index))
          : still(painter.el, index)) &&
        levelOf(painter.el, ctx)?.el === own.el &&
        (under === null || paintsBelow(under, painter.el)) &&
        sealedBy(painter.el, own.el, text)
    )
  );
};

const islandAround = (el: Element, index: Index): Island => {
  let at = flatParentOf(el);

  while (at !== null && !index.islands.has(at)) {
    at = flatParentOf(at);
  }

  return at;
};

const pansAcross = (scroller: Element): boolean =>
  SCROLLING.has(getComputedStyle(scroller).overflowX) &&
  scroller.scrollWidth > scroller.clientWidth;

const laneIn = (scroller: Element, text: DOMRect): DOMRect => {
  const box = scroller.getBoundingClientRect();
  const left = Math.max(box.left, text.left);
  const right = Math.min(box.right, text.right);

  return pansAcross(scroller) || right <= left
    ? box
    : new DOMRect(left, box.top, right - left, box.height);
};

const sealedAt = (
  index: Index,
  el: Element,
  island: Island,
  text: DOMRect,
  ctx: RuleContext,
  under: Element | null
): boolean => {
  if (sealedIn(index, el, island, text, ctx, under)) {
    return true;
  }

  if (island === null || !ridesIn(el, island)) {
    return false;
  }

  if (index.pinned.some((pin) => pin.el === island)) {
    const own = levelOf(el, ctx);

    return (
      own !== null &&
      island !== el &&
      levelOf(island, ctx)?.el === own.el &&
      (under === null || paintsBelow(under, island)) &&
      sealedBy(island, own.el, text)
    );
  }

  return sealedAt(
    index,
    el,
    islandAround(island, index),
    laneIn(island, text),
    ctx,
    under
  );
};

const sealed = (
  index: Index,
  el: Element,
  island: Island,
  text: DOMRect,
  ctx: RuleContext,
  under: Element | null = null
): boolean =>
  sealedAt(index, el, island, text, ctx, under) ||
  sealedAt(index, el, island, seenPart(el, text), ctx, under);

const viewFixed = (el: Element): boolean =>
  sliceIn("cover:view-fixed", el, () => {
    const at = flatParentOf(el);

    return at === null || (!holdsFixed(getComputedStyle(at)) && viewFixed(at));
  });

const fixedRoot = (
  el: Element,
  root: Element | null,
  chain: readonly Element[],
  index: Index
): boolean =>
  root !== null &&
  (el === root ? !scrolls(getComputedStyle(el)) : chain.at(-1) === root) &&
  index.pinned.some((pin) => pin.el === root && pin.fixed) &&
  viewFixed(root);

const stillOver = (
  pin: Pinned,
  text: DOMRect,
  { index, seen }: { index: Index; seen: Seen },
  ctx: RuleContext
): boolean =>
  touches(reachIn(pin, index, seen, ctx), (box) => meets(box, boxOf(text)));

type Met = {
  at: DOMRect | undefined;
  band: Box | null;
  swept: Box | null;
};

const metOn = (
  pin: Pinned,
  el: Element,
  text: DOMRect,
  index: Index,
  ctx: RuleContext,
  {
    travels,
    stays,
    whole,
  }: { travels: boolean; stays: boolean; whole: boolean }
): Met => {
  const band = travels
    ? trackUnder(pin, el, text, ctx)
    : bandOf(pin, el, text, ctx, stays);
  const met = { at: meetAt(pin, band, ctx), swept: band };

  if (stays && band === null) {
    const { quiet, soon } = steadyPin(pin, index, ctx);

    STIR.on ||= soon;

    return { ...met, band: quiet ? boxOf(text) : null };
  }

  return {
    ...met,
    band:
      band === null || travels || whole || !steadyFor(pin, el, index, ctx)
        ? null
        : band,
  };
};

const trackOf = (
  pin: Pinned,
  index: Index,
  seen: Seen,
  ctx: RuleContext
): Box | null => {
  let block = flatParentOf(pin.el);

  while (block && getComputedStyle(block).display === "contents") {
    block = flatParentOf(block);
  }

  if (pin.fixed || block === null) {
    return null;
  }

  if (innerScroller(pin.el, DOC.documentElement(document)) !== null) {
    return framed(pin, ctx);
  }

  const own = pin.el.getBoundingClientRect();
  const track = block.getBoundingClientRect();
  const { left, marginBottom, marginTop, right } = getComputedStyle(pin.el);
  const aside = left === "auto" && right === "auto" ? own : track;
  const boxes = [
    boxOf(own),
    ...pinCasts(pin),
    ...boxesIn(pin, index, seen, ctx),
  ];

  return {
    bottom:
      track.bottom -
      pullOf(marginBottom) +
      WIN.scrollY +
      Math.max(...boxes.map((box) => box.bottom - own.bottom)),
    left:
      Math.min(aside.left, own.left) +
      WIN.scrollX +
      Math.min(...boxes.map((box) => box.left - own.left)),
    right:
      Math.max(aside.right, own.right) +
      WIN.scrollX +
      Math.max(...boxes.map((box) => box.right - own.right)),
    top:
      track.top +
      pullOf(marginTop) +
      WIN.scrollY +
      Math.min(...boxes.map((box) => box.top - own.top)),
  };
};

type Rest = { at: DOMRect; stuck: DOMRect };

const parked = (
  pin: Pinned,
  rest: Rest | null,
  index: Index,
  seen: Seen,
  ctx: RuleContext
): boolean => {
  if (rest === null) {
    return false;
  }

  if (pin.fixed) {
    return (
      viewFixed(pin.el) &&
      !stillOver(pin, rest.at, { index, seen }, ctx) &&
      !stillOver(pin, rest.stuck, { index, seen }, ctx)
    );
  }

  const cache = ctx.pass("cover:tracks", () => new Map<Element, Box | null>());
  let track = cache.get(pin.el);

  if (track === undefined) {
    track = trackOf(pin, index, seen, ctx);
    cache.set(pin.el, track);
  }

  return track !== null && !meets(track, boxOf(rest.at));
};

const ridesOnLid = (
  node: Element,
  over: (lid: Element) => boolean
): boolean => {
  const box = boxOf(node.getBoundingClientRect());
  let lid = false;

  for (
    let at: Element | null = node;
    at !== null && over(at);
    at = flatParentOf(at)
  ) {
    const s = getComputedStyle(at);

    if (s.display !== "contents") {
      lid =
        clearPaint(s) &&
        s.clipPath === "none" &&
        (lid ||
          (hasPrefix(s.backgroundColor, "rgb(") &&
            s.backgroundClip === "border-box" &&
            s.display !== "inline" &&
            contains(boxOf(at.getBoundingClientRect()), box)));
    }
  }

  return lid;
};

const plainPaint = ({ shadow, spill, style }: Painter): boolean =>
  !shadow && spill === undefined && style.content === "normal";

const STACKS: ReadonlySet<string> = new Set(["block", "flow-root"]);

const pilesOn = (pin: Element, root: Element): boolean => {
  const parent = root.parentElement;
  const own = getComputedStyle(root);

  if (
    parent === null ||
    parent !== pin.parentElement ||
    pin.assignedSlot !== null ||
    parent.shadowRoot !== null ||
    own.position !== "sticky" ||
    own.transform !== "none" ||
    !STACKS.has(getComputedStyle(parent).display)
  ) {
    return false;
  }

  for (let at: Element | null = root; at !== null; at = nextSiblingOf(at)) {
    const s = getComputedStyle(at);

    if (
      s.float !== "none" ||
      leadingNumber(s.marginTop) < 0 ||
      leadingNumber(s.marginBottom) < 0
    ) {
      return false;
    }

    if (at === pin) {
      return STACKS.has(s.display) && s.transform === "none";
    }
  }

  return false;
};

const allOnLid = (pin: Pinned, index: Index, ctx: RuleContext): boolean =>
  innerPainters(pin.el, index, ctx).length === 0 &&
  paintersOf(index, pin.el, ctx).every(
    (painter) =>
      plainPaint(painter) &&
      ridesOnLid(painter.el, (at) => holdsFlat(pin.el, at))
  );

const newLids = (): Map<Element, Map<Element, boolean>> => new Map();

const passesAsLid = (
  pin: Pinned,
  root: Element | null,
  text: DOMRect,
  index: Index,
  ctx: RuleContext
): boolean => {
  if (root === null || pin.fixed || pin.below) {
    return false;
  }

  const lids = ctx.pass("cover:lids", newLids);
  const known = lids.get(pin.el) ?? new Map<Element, boolean>();
  let lid = known.get(root);

  lids.set(pin.el, known);

  if (lid === undefined) {
    lid = pilesOn(pin.el, root);

    if (lid) {
      const all = known.get(pin.el) ?? allOnLid(pin, index, ctx);

      known.set(pin.el, all);
      lid = all;
    }

    known.set(root, lid);
  }

  return lid && contains(boxOf(root.getBoundingClientRect()), boxOf(text));
};

const screenedFrom = (
  index: Index,
  pin: Pinned,
  el: Element,
  rect: DOMRect | null,
  deep: boolean,
  ctx: RuleContext
): boolean =>
  rect !== null &&
  (pin.below || deep) &&
  screened(index, pin.el, el, rect, ctx);

const unscrolled = (el: Element, text: DOMRect): Box | null => {
  let free = freeOf("", getComputedStyle(el));
  let [x, y] = [WIN.scrollX, WIN.scrollY];

  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    const s = getComputedStyle(at);

    if (s.position === "sticky") {
      return null;
    }

    if (at !== el && s.display !== "contents") {
      free = freed(free, s);

      if (free === "" && !viewportFlow(at)) {
        x += at.scrollLeft;
        y += at.scrollTop;
      }

      free = freeOf(free, s);
    }
  }

  const held = scrollsNow(el, getComputedStyle(el)) && !viewportFlow(el);

  return shift(boxOf(held ? el.getBoundingClientRect() : text), x, y);
};

const restUnder = (
  pin: Pinned,
  el: Element,
  text: DOMRect,
  { deep, root }: { deep: boolean; root: Element | null },
  ctx: RuleContext
): Box | null =>
  root === null && !deep && pin.fixed && !pin.below
    ? sliced(ctx, "cover:unscrolled", el, () => unscrolled(el, text))
    : null;

const penOf = (from: Element, top: Element, index: Index): Element | null => {
  const moving = movingOf(index);
  const { position } = styleAt(from);
  let pen: Element | null = null;
  let free = position === "absolute";

  if (position === "fixed") {
    return null;
  }

  for (let at = flatParentOf(from); at && at !== top; at = flatParentOf(at)) {
    const s = styleAt(at);
    const loose: boolean = free && s.position === "static";

    if (pinsAt(s) || s.filter !== "none") {
      return null;
    }

    if (moving.has(at) || (scrolls(s) && !viewportFlow(at))) {
      pen = null;
    }

    if (!moving.has(at) && !loose && cutsOff(at, s)) {
      pen = at;
    }

    free = s.position === "absolute" || loose;
  }

  return free ? null : pen;
};

const pennedApart = (
  pin: Pinned,
  el: Element,
  root: Element | null,
  index: Index
): boolean => {
  const from = root ?? el;
  const top = pin.fixed ? null : commonOf(pin.el, from);

  if (top === null) {
    return false;
  }

  const own = penOf(from, top, index);
  const other = own === null ? null : penOf(pin.el, top, index);

  return (
    own !== null &&
    other !== null &&
    !crossed(own.getBoundingClientRect(), other.getBoundingClientRect()) &&
    !carriesFixed(pin.el)
  );
};

const MAX_INSIDE = 1000;

const takesTap = (el: Element): boolean => {
  if (el.shadowRoot !== null) {
    return true;
  }

  const { height, width } = el.getBoundingClientRect();
  const { pointerEvents, visibility } = getComputedStyle(el);

  return (
    width > 0 &&
    height > 0 &&
    pointerEvents !== "none" &&
    visibility === "visible"
  );
};

const newTaken = (): Map<Element, boolean> => new Map();

const takesTaps = (pin: Element, ctx: RuleContext): boolean => {
  const known = ctx.pass("cover:taps", newTaken);
  let taken = known.get(pin);

  if (taken === undefined) {
    const inside = pin.querySelectorAll("*");

    taken =
      inside.length > MAX_INSIDE || takesTap(pin) || [...inside].some(takesTap);

    known.set(pin, taken);
  }

  return taken;
};

const passesTaps = (pin: Pinned, index: Index, ctx: RuleContext): boolean =>
  [
    ...paintersOf(index, pin.el, ctx),
    ...innerPainters(pin.el, index, ctx),
  ].every((painter) => letsThrough(painter, index)) && !takesTaps(pin.el, ctx);

const tapRects = (
  el: Element,
  ports: readonly Element[],
  ctx: RuleContext
): DOMRect[] => [
  ...(takesTap(el)
    ? [
        (
          ports.find(
            (port) => port !== el && holdsFlat(port, el) && ridesIn(el, port)
          ) ?? el
        ).getBoundingClientRect(),
      ]
    : []),
  ...(mayPlacePseudos(el, ctx) && checkVisibilityOf(el)
    ? PSEUDOS.flatMap((pseudo) =>
        getComputedStyle(el, pseudo).pointerEvents === "none"
          ? []
          : (reachFrom(el, pseudo) ?? [])
      )
    : []),
];

const tapsAside = (pin: Element, ctx: RuleContext): boolean => {
  const known = ctx.pass("cover:aside", newTaken);
  let aside = known.get(pin);

  if (aside === undefined) {
    const all =
      getComputedStyle(pin).pointerEvents === "none"
        ? [pin, ...pin.querySelectorAll("*")]
        : [];

    if (
      all.length === 0 ||
      all.length > MAX_INSIDE ||
      all.some((el) => ctx.shadowRootOf(el) !== null)
    ) {
      aside = false;
    } else {
      const ports = all.filter((el) => scrolls(getComputedStyle(el)));

      aside = !coversView(
        boxAround(all.flatMap((el) => tapRects(el, ports, ctx)))
      );
    }

    known.set(pin, aside);
  }

  return aside;
};

const weighs = (
  pin: Pinned,
  el: Element,
  { deep, taps }: { deep: boolean; taps: boolean },
  index: Index,
  ctx: RuleContext
): boolean =>
  (pin.below || pin.full || deep) &&
  !(
    taps &&
    (passesTaps(pin, index, ctx) ||
      (pin.below && underneath(pin.el, el)) ||
      tapsAside(pin.el, ctx))
  );

const pinnedCover = (
  index: Index,
  el: Element,
  kin: Kin,
  root: Element | null,
  rect: DOMRect | null,
  seen: Seen,
  ctx: RuleContext,
  harmless: Harmless | null,
  rooted: boolean,
  {
    fixed,
    island,
    rest,
    taps,
    text,
    whole,
  }: {
    fixed: boolean;
    island: Island;
    rest: Rest | null;
    taps: boolean;
    text: DOMRect;
    whole: boolean;
  }
): boolean => {
  const column = rect === null ? columnOf(el, text, ctx) : null;

  return index.pinned.some((pin) => {
    const stays = fixed && pin.fixed && viewFixed(pin.el);

    if (
      pin.el === root ||
      !(stays
        ? stillOver(pin, text, { index, seen }, ctx)
        : reaches(pin, rect, column, index, seen, ctx)) ||
      parked(pin, rest, index, seen, ctx) ||
      kin.related(pin.el)
    ) {
      return false;
    }

    const deep = !pin.below && underneath(pin.el, el);

    if (
      !weighs(pin, el, { deep, taps }, index, ctx) ||
      (!deep && passesAsLid(pin, root, text, index, ctx)) ||
      screenedFrom(index, pin, el, rect, deep, ctx) ||
      pennedApart(pin, el, root, index)
    ) {
      return false;
    }

    return (
      (!deep || harmless !== null) &&
      !bare(
        pin,
        index,
        seen,
        harmless,
        {
          ...metOn(pin, el, text, index, ctx, {
            travels: deep && !pin.fixed && root === null,
            stays,
            whole,
          }),
          deep,
          rest: restUnder(pin, el, text, { deep, root }, ctx),
          rooted,
        },
        ctx
      ) &&
      !(deep && sealed(index, el, island, text, ctx, pin.el))
    );
  });
};

const flexFlips = (s: CSSStyleDeclaration, reverse: string): boolean =>
  FLEXES.has(s.display) &&
  (s.flexDirection === reverse || s.flexWrap === "wrap-reverse");

const flipsDown = (s: CSSStyleDeclaration): boolean =>
  s.writingMode !== "horizontal-tb" || flexFlips(s, "column-reverse");

const flipsAcross = (s: CSSStyleDeclaration): boolean =>
  s.direction === "rtl" ||
  s.writingMode !== "horizontal-tb" ||
  flexFlips(s, "row-reverse");

const beforeStart = (
  node: Element,
  s: CSSStyleDeclaration,
  rect: DOMRect,
  box: DOMRect
): boolean =>
  (!flipsDown(s) && rect.bottom + node.scrollTop <= box.top) ||
  (!flipsAcross(s) && rect.right + node.scrollLeft <= box.left);

const NO_MARGIN: ReadonlySet<string> = new Set(["", "0px"]);

const shutFrom = (node: Element | null, free: Free): Element | null =>
  node === null
    ? null
    : sliceIn(`cover:shut:${free}`, node, () => {
        const s = getComputedStyle(node);

        if (s.display === "contents") {
          return shutFrom(flatParentOf(node), free);
        }

        const held = freed(free, s);
        const fold = foldedIn(node);

        if (fold === "all" || (fold === "flow" && freeOf(held, s) === "")) {
          return node.parentElement;
        }

        return held === "" &&
          node instanceof HTMLElement &&
          canClip(node, s) &&
          CLIPS.has(s.overflowX) &&
          CLIPS.has(s.overflowY) &&
          !viewportFlow(node) &&
          NO_MARGIN.has(s.getPropertyValue("overflow-clip-margin")) &&
          (node.clientHeight === 0 || node.clientWidth === 0)
          ? node
          : shutFrom(flatParentOf(node), freeOf(held, s));
      });

const shutBox = (el: Element): Element | null => {
  const free = freeOf("", getComputedStyle(el));
  const fold = foldedIn(el);

  return fold === "all" || (fold === "flow" && free === "")
    ? el.parentElement
    : shutFrom(flatParentOf(el), free);
};

const flowsDown = (s: CSSStyleDeclaration): boolean =>
  FLOWS.has(s.display) ||
  (s.display === "flex" &&
    s.flexDirection === "column" &&
    FROM_TOP.has(s.justifyContent));

const PLAIN_ORDER = "0";
const MAX_STACK = 20;

const firstTop = (
  block: Element,
  held: CSSStyleDeclaration,
  lead: number
): number | null => {
  const inset =
    leadingNumber(held.borderTopWidth) + leadingNumber(held.paddingTop);
  const fore = getComputedStyle(block, "::before");

  return (lead > 0 && inset === 0 && held.display !== "flex") ||
    !(["none", "normal"].includes(fore.content) || outOfFlow(fore))
    ? null
    : block.getBoundingClientRect().top -
        (viewportFlow(block) || block === DOC.scrollingElement(document)
          ? 0
          : block.scrollTop) +
        inset +
        lead;
};

const plainlyPlaced = (s: CSSStyleDeclaration): boolean =>
  (s.position === "static" ||
    s.position === "sticky" ||
    (s.position === "relative" &&
      [s.bottom, s.top].every((at) => at === "auto" || at === "0px"))) &&
  s.float === "none" &&
  s.display !== "contents" &&
  s.order === PLAIN_ORDER &&
  MOVED.every((name) => s[name] === "none");

const collapses = (
  { height }: DOMRect,
  held: CSSStyleDeclaration,
  gap: number
): boolean => height === 0 && gap > 0 && held.display !== "flex";

const homeTop = (el: Element, left = MAX_STACK): number | null => {
  const block = parentOf(el);
  const own = getComputedStyle(el);
  const lead = leadingNumber(own.marginTop);

  if (
    block === null ||
    left === 0 ||
    own.float !== "none" ||
    own.order !== PLAIN_ORDER ||
    !(lead >= 0)
  ) {
    return null;
  }

  const held = getComputedStyle(block);

  if (!flowsDown(held) || held.writingMode !== "horizontal-tb") {
    return null;
  }

  let prev = previousSiblingOf(el);

  while (prev !== null && outOfFlow(getComputedStyle(prev))) {
    prev = previousSiblingOf(prev);
  }

  if (!bareFrom(el, prev)) {
    return null;
  }

  if (prev === null) {
    return firstTop(block, held, lead);
  }

  const s = getComputedStyle(prev);
  const box = prev.getBoundingClientRect();
  const top = s.position === "sticky" ? homeTop(prev, left - 1) : box.top;
  const tail = leadingNumber(s.marginBottom);

  if (
    top === null ||
    !(tail >= 0) ||
    !plainlyPlaced(s) ||
    collapses(box, held, Math.max(tail, lead))
  ) {
    return null;
  }

  return (
    top +
    box.height +
    (held.display === "flex"
      ? tail + lead + (leadingNumber(held.rowGap) || 0)
      : Math.max(tail, lead))
  );
};

type Stop = { edge: number; line: number; moved: number };

const PAGE_STOP = { edge: 0, line: 0 };

const aboveStop = (
  sticky: Element | null,
  rect: DOMRect,
  { edge, line, moved }: Stop
): boolean => {
  if (sticky === null || moved === 0) {
    return false;
  }

  const s = getComputedStyle(sticky);

  if (s.top === "auto") {
    return false;
  }

  const { top } = sticky.getBoundingClientRect();
  const stop = line + leadingNumber(s.top);
  const home = homeTop(sticky);
  const hangs = (start: number): boolean =>
    Math.max(start, stop) + rect.bottom - top <= edge;

  return home === null
    ? hangs(edge) && Math.abs(top - shiftOf(sticky, s)[1] - stop) < 1
    : hangs(home + moved);
};

const stopIn = (
  scroller: Element,
  s: CSSStyleDeclaration,
  { top }: DOMRect
): Stop => ({
  edge: top,
  line:
    top + leadingNumber(s.borderTopWidth) + (leadingNumber(s.paddingTop) || 0),
  moved: scroller.scrollTop,
});

const cutAcross = (html: Element): boolean => {
  const { overflowX, overflowY } = getComputedStyle(html);
  const body: Element | null = DOC.body(document);
  const lent = overflowX === "visible" && overflowY === "visible";

  return CLIPS.has(
    lent && body !== null && viewportFlow(body)
      ? getComputedStyle(body).overflowX
      : overflowX
  );
};

const pageSides = (): { left: number; right: number } | null => {
  const html = DOC.documentElement(document);

  return cutAcross(html)
    ? {
        left: -WIN.scrollX,
        right: DOC.view(document).clientWidth - WIN.scrollX,
      }
    : null;
};

const carried = (el: Element): boolean => {
  for (let node: Element | null = el; node; node = flatParentOf(node)) {
    if (
      playingOn(node).some((at) => at.playState !== "finished" || scrubbed(at))
    ) {
      return true;
    }
  }

  return false;
};

const mayShift = ({
  transform,
  translate,
  willChange,
}: CSSStyleDeclaration): boolean =>
  transform !== "none" ||
  translate !== "none" ||
  /\b(?:transform|translate)\b/u.test(willChange);

const laidStill = (el: Element): boolean => {
  for (let node: Element | null = el; node; node = flatParentOf(node)) {
    if (mayShift(getComputedStyle(node))) {
      return false;
    }
  }

  return true;
};

const slidAside = (node: Element, s: CSSStyleDeclaration): boolean => {
  const [across] = shiftOf(node, s);
  const { width } = node.getBoundingClientRect();

  return s.position === "fixed" && width > 0 && across >= width - 1;
};

const shelved = (el: Element, end: number): boolean => {
  let found = false;
  let drawer = false;

  for (let node: Element | null = el; node; node = flatParentOf(node)) {
    const s = getComputedStyle(node);
    const moves = mayShift(s);

    if (s.display !== "contents" && node.getBoundingClientRect().left >= end) {
      found = moves || s.position === "absolute" || s.position === "fixed";
      drawer = slidAside(node, s);
    } else if (
      found &&
      moves &&
      !(drawer && s.transform === "none" && s.translate === "none")
    ) {
      return false;
    }
  }

  return found;
};

const SCROLLBAR = 40;

const pastEnd = (el: Element, rect: DOMRect, fixed: boolean): boolean => {
  const html = DOC.documentElement(document);
  const { clientWidth } = DOC.view(document);
  const zoomedOut = WIN.innerWidth - clientWidth > SCROLLBAR;
  const view = zoomedOut ? WIN.innerWidth : clientWidth;
  const end = fixed ? view : clientWidth - WIN.scrollX;

  return (
    rect.left >= end &&
    (fixed ||
      (getComputedStyle(html).direction === "ltr" && cutAcross(html))) &&
    (shelved(el, end) ||
      (fixed && (el.getBoundingClientRect().left < end || laidStill(el)))) &&
    !carried(el)
  );
};

const sunkSheet = (el: Element, rect: DOMRect): boolean => {
  const end = Math.max(WIN.innerHeight, DOC.view(document).clientHeight);

  if (rect.top < end) {
    return false;
  }

  for (let node: Element | null = el; node; node = flatParentOf(node)) {
    const s = getComputedStyle(node);

    if (s.transform !== "none" || s.translate !== "none") {
      const { height, top } = node.getBoundingClientRect();
      const [, down] = shiftOf(node, s);

      return (
        height > 0 &&
        top >= end - 1 &&
        Number.isFinite(down) &&
        down >= height - 1 &&
        !carried(el)
      );
    }
  }

  return false;
};

const offPage = (
  rect: DOMRect,
  fixed: boolean,
  sticky: Element | null
): boolean =>
  rect.right + (fixed ? 0 : WIN.scrollX) <= 0 ||
  rect.bottom + (fixed ? 0 : WIN.scrollY + pageLift()) <= 0 ||
  (!fixed && aboveStop(sticky, rect, { ...PAGE_STOP, moved: WIN.scrollY }));

const onScreen = (rect: DOMRect): boolean => {
  const { clientHeight, clientWidth } = DOC.view(document);

  return !missesBox(rect, new DOMRect(0, 0, clientWidth, clientHeight));
};

const cutBy = (
  node: Element,
  s: CSSStyleDeclaration,
  rect: DOMRect,
  box: DOMRect
): boolean =>
  shut(s) && missesBox(rect, box) && !(viewportFlow(node) && onScreen(rect));

const cutBeside = (
  s: CSSStyleDeclaration,
  rect: DOMRect,
  box: DOMRect
): boolean =>
  CLIPS.has(s.overflowX) && (rect.right <= box.left || rect.left >= box.right);

const reachStop = (
  el: Element,
  text: DOMRect,
  beside = false
): Element | null => {
  const halts = haltsFrom(flatParentOf(el), freeOf("", getComputedStyle(el)));

  let rect = text;
  let sticky: Element | null = null;

  for (let halt = halts.first; halt !== null; halt = halt.next) {
    const { clips, node, pins, s } = halt;

    if (!clips) {
      sticky = node;
      continue;
    }

    const box = node.getBoundingClientRect();

    if (SCROLLING.has(s.overflowX) || SCROLLING.has(s.overflowY)) {
      if (
        (beside && cutBeside(s, rect, box)) ||
        beforeStart(node, s, rect, box) ||
        (!flipsDown(s) && aboveStop(sticky, rect, stopIn(node, s, box)))
      ) {
        return node;
      }

      rect = projectInto(rect, box);
      sticky = pins ? node : null;
      continue;
    }

    sticky = pins ? node : sticky;

    if (cutBy(node, s, rect, box)) {
      return node;
    }
  }

  const fixed = halts.free === "fixed";

  return offPage(rect, fixed, sticky) ||
    pastEnd(el, rect, fixed) ||
    (fixed && sunkSheet(el, rect))
    ? DOC.documentElement(document)
    : null;
};

const outOfReach = (el: Element, text: DOMRect, beside = false): boolean =>
  reachStop(el, text, beside) !== null;

const pinnedRoots = (ctx: RuleContext): Element[] =>
  indexOf(ctx).pinned.map((pin) => pin.el);

type Layer = { box: Box; el: Element; text: boolean };

const pinsOver = (island: Element, index: Index): boolean =>
  index.pinned.some(({ el }) => holdsFlat(el, island));

const paintersMeeting = (
  index: Index,
  island: Island,
  region: DOMRect,
  ctx: RuleContext
): Layer[] => {
  const place = inIsland(region, island, ctx);
  const bands = index.bands.get(island);
  const found = new Set<Painter>();

  for (
    let band = Math.floor(place.top / BAND);
    band <= Math.floor(place.bottom / BAND);
    band += 1
  ) {
    for (const painter of bands?.get(band) ?? []) {
      if (meets(painter.box, place)) {
        found.add(painter);
      }
    }
  }

  return [...found].map(({ box, el, text }) => ({
    box: shift(box, -place.left, -place.top),
    el,
    text,
  }));
};

type Harbor = { box: Box; el: Element; pinned: boolean };

const newHarbors = (): Map<Index, Harbor[]> => new Map();

const harborsOf = (index: Index, ctx: RuleContext): Harbor[] => {
  const known = ctx.slice("cover:harbors", newHarbors);
  const harbors =
    known.get(index) ??
    [...index.islands].map((el) => ({
      box: boxOf(el.getBoundingClientRect()),
      el,
      pinned: pinsOver(el, index),
    }));

  known.set(index, harbors);

  return harbors;
};

const layersAt = (
  el: Element,
  rest: DOMRect,
  ctx: RuleContext
): readonly Layer[] => {
  const index = indexOf(ctx);
  const now = el.getBoundingClientRect();
  const passed = new DOMRect(
    rest.left - WIN.scrollX,
    rest.top - WIN.scrollY,
    rest.width,
    rest.height
  );
  const layers = paintersMeeting(index, null, passed, ctx);

  for (const { box, el: island, pinned } of harborsOf(index, ctx)) {
    const region = pinned ? now : passed;

    if (meets(box, boxOf(region))) {
      if (pinned && getComputedStyle(island).visibility === "visible") {
        layers.push({
          box: shift(box, -region.left, -region.top),
          el: island,
          text: false,
        });
      }

      layers.push(...paintersMeeting(index, island, region, ctx));
    }
  }

  return layers;
};

const pagePainters = (ctx: RuleContext): readonly Layer[] =>
  paintersOf(indexOf(ctx), null, ctx).filter(({ text }) => !text);

const SPOTLIGHT =
  /^(?<color>\S+\([^)]*\)) (?:-?[\d.]+px ){3}(?<spread>[\d.]+)px$/u;

const spotlights = (el: Element, s: CSSStyleDeclaration): boolean => {
  const r = el.getBoundingClientRect();

  return s.boxShadow.split(SHADOW_SPLIT).some((part) => {
    const groups = SPOTLIGHT.exec(part.trim())?.groups;
    const alpha = parseColor(groups?.color ?? "")?.rgba.a ?? 0;
    const spread = Number(groups?.spread ?? 0);

    return (
      alpha > 0 &&
      alpha < 1 &&
      r.left - spread <= 0 &&
      r.top - spread <= 0 &&
      r.right + spread >= WIN.innerWidth &&
      r.bottom + spread >= WIN.innerHeight &&
      checkVisibilityOf(el, SHOWN)
    );
  });
};

type Scrolled = {
  at: number;
  inner: number;
  overflow: string;
  size: number;
};

const slideOf = ({
  at,
  inner,
  overflow,
  size,
}: Scrolled): readonly [number, number] =>
  overflow === "auto" || overflow === "scroll"
    ? [0, Math.max(0, size - inner)]
    : [at, at];

const meetsSpan = (
  [start, end]: readonly [number, number],
  [low, high]: readonly [number, number],
  span: number
): boolean =>
  Math.max(low, start - SLACK) <= Math.min(high, end - span + SLACK);

const fillsAnywhere = (box: Box, pin: Element): boolean => {
  const { overflowX, overflowY } = getComputedStyle(pin);
  const { left, top } = pin.getBoundingClientRect();
  const x = left + pin.clientLeft;
  const y = top + pin.clientTop;
  const across = slideOf({
    at: Math.abs(pin.scrollLeft),
    inner: pin.clientWidth,
    overflow: overflowX,
    size: pin.scrollWidth,
  });
  const down = slideOf({
    at: pin.scrollTop,
    inner: pin.clientHeight,
    overflow: overflowY,
    size: pin.scrollHeight,
  });

  const wide = [box.left + x, box.right + x] as const;
  const tall = [box.top + y, box.bottom + y] as const;

  return (
    (meetsSpan(wide, across, WIN.innerWidth) ||
      meetsSpan(wide, [-across[1], -across[0]], WIN.innerWidth)) &&
    meetsSpan(tall, down, WIN.innerHeight)
  );
};

const dimsInside = (pin: Pinned, index: Index, ctx: RuleContext): boolean =>
  pin.fixed &&
  [...(index.bands.get(pin.el)?.values() ?? [])]
    .flat()
    .some(
      ({ box, el, style }) =>
        (pin.full &&
          fillsAnywhere(box, pin.el) &&
          ((dims(el, style) && strengthOf(flatParentOf(el) ?? el) >= SHADE) ||
            (dimsFore(el, ctx) && strengthOf(el) >= SHADE)) &&
          !cutUpTo(el, pin.el)) ||
        spotlights(el, style)
    );

const MAX_CROWDS = 1000;

const MAX_LIFTS = 8;

const standOf = (el: Element | null): string => {
  if (el === null) {
    return "";
  }

  const { position, zIndex } = getComputedStyle(el);

  return `${position} ${zIndex} ${isolates(el)}`;
};

type Crowd = { above: Element | null; els: Element[]; key: string };

const joined = (crowds: readonly Crowd[]): Crowd[] => {
  const found = new Map<Element | null, Map<string, Crowd>>();

  for (const { above, els, key } of crowds) {
    const near = found.get(above) ?? new Map<string, Crowd>();
    const crowd = near.get(key) ?? { above, els: [], key };

    for (const el of els) {
      crowd.els.push(el);
    }

    near.set(key, crowd);
    found.set(above, near);
  }

  return [...found.values()].flatMap((near) => [...near.values()]);
};

const crowdsOn = (ctx: RuleContext): readonly (readonly Element[])[] =>
  ctx.pass("cover:crowds", () => {
    const index = indexOf(ctx);
    const stands = new Map<Element | null, string>();

    const raised = (el: Element | null): string => {
      const stand = stands.get(el) ?? standOf(el);

      stands.set(el, stand);

      return stand;
    };

    let crowds = joined(
      [...index.paints, ...index.pinned].flatMap(({ el }) => {
        const parent = flatParentOf(el);

        return ownText(el)
          ? [
              {
                above: parent && flatParentOf(parent),
                els: [el],
                key: `${standOf(el)}/${raised(parent)}`,
              },
            ]
          : [];
      })
    );

    for (let at = 0; at < MAX_LIFTS && crowds.length > MAX_CROWDS; at += 1) {
      crowds = joined(
        crowds.map(({ above, els, key }) => ({
          above: above && flatParentOf(above),
          els,
          key: `${key}/${raised(above)}`,
        }))
      );
    }

    const step = Math.max(1, crowds.length / MAX_CROWDS);

    return crowds
      .filter((_, at) => Math.floor(at / step) !== Math.floor((at - 1) / step))
      .map(({ els }) => els);
  });

const DIALOGS = `${TOP_LAYER}, dialog, [role~="dialog" i], [role~="alertdialog" i], [aria-modal="true" i]`;

const fadesForever = (el: Element): boolean => {
  for (let node: Element | null = el; node; node = flatParentOf(node)) {
    if (animatesForever(node, /^opacity$/u)) {
      return true;
    }
  }

  return false;
};

const onView = (el: Element): boolean => {
  const rect = el.getBoundingClientRect();

  return (
    rect.width > 1 &&
    rect.height > 1 &&
    checkVisibilityOf(el, SHOWN) &&
    !visuallyHidden(el) &&
    !outOfReach(el, rect)
  );
};

const DIMMED = new WeakMap<Element, WeakRef<Element>>();

const laidOver = ({ el, fore }: Glaze, text: Element): boolean =>
  fore === null ? paintsAbove(el, text) : foreAbove(el, fore, text);

const shellOf = (el: Element): Element | "page" | "pinned" =>
  sliceIn("cover:shell", el, () => {
    const above = flatParentOf(el);
    const style = styleAt(el);

    if (pinsAt(style)) {
      return "pinned";
    }

    const shell = above === null ? "page" : shellOf(above);

    return shell === "page" && !viewportFlow(el) && scrollsNow(el, style)
      ? el
      : shell;
  });

const startsUnder = (veil: Element, text: Element): boolean => {
  const shell = shellOf(text);

  if (shell === "pinned") {
    return false;
  }

  const { height, top } = (
    shell === "page" ? text : shell
  ).getBoundingClientRect();

  return height > 0 && top >= veil.getBoundingClientRect().top - SLACK;
};

const glazed = (veil: Glaze, text: Element): boolean =>
  laidOver(veil, text) && (!veil.low || startsUnder(veil.el, text));

const stillDims = (veil: Glaze): boolean => {
  const text = DIMMED.get(veil.el)?.deref();

  return (
    text?.isConnected === true &&
    checkVisibilityOf(text, { visibilityProperty: true }) &&
    fadesForever(text) &&
    glazed(veil, text)
  );
};

const hidesAll = (style: CSSStyleDeclaration, tag: string): boolean =>
  Number(style.opacity) === 1 &&
  (parseColor(style.backgroundColor)?.rgba.a === 1 ||
    style.backgroundImage.includes("url(") ||
    MEDIA.has(tag));

const headOver = ({ el, low }: Glaze): number =>
  low ? el.getBoundingClientRect().top + WIN.scrollY : 0;

const floorsOf = (veil: Glaze, ctx: RuleContext): readonly Element[] =>
  veil.fore === null && getComputedStyle(veil.el).position === "absolute"
    ? indexOf(ctx).paints.flatMap(({ el, style }) =>
        hidesAll(style, tagOf(el)) &&
        coversPage(el.getBoundingClientRect(), ctx, headOver(veil)) &&
        paintsAbove(veil.el, el)
          ? [el]
          : []
      )
    : [];

const dimsWords = (veil: Glaze, ctx: RuleContext): boolean => {
  if (matchesOf(veil.el, TOP_LAYER)) {
    return true;
  }

  const floors = floorsOf(veil, ctx);

  for (const crowd of crowdsOn(ctx)) {
    const reached = [crowd[0], crowd.at(-1)].some(
      (el) => el !== undefined && laidOver(veil, el)
    );
    const text = reached
      ? crowd.find(
          (el) =>
            glazed(veil, el) &&
            onView(el) &&
            !floors.some((floor) => paintsAbove(floor, el))
        )
      : undefined;

    if (text !== undefined) {
      DIMMED.set(veil.el, new WeakRef(text));

      return true;
    }
  }

  return stillDims(veil);
};

const showsBox = (el: Element): boolean =>
  checkVisibilityOf(el, SHOWN) &&
  [...el.getClientRects()].some(({ height, width }) => height > 0 && width > 0);

const opens = (dialog: Element): boolean =>
  (dialog.getClientRects().length > 0 && checkVisibilityOf(dialog, SHOWN)) ||
  (getComputedStyle(dialog).display === "contents" && ownText(dialog)) ||
  [...dialog.querySelectorAll("*")].some(showsBox);

const keepsRoom = (pin: Element): boolean => {
  const spacer = pin.parentElement;

  if (
    spacer === null ||
    spacer.childElementCount > 1 ||
    ownText(spacer) ||
    flatClosestOf(pin, DIALOGS) !== null ||
    [...pin.querySelectorAll(DIALOGS)].some(opens)
  ) {
    return false;
  }

  const { position } = getComputedStyle(spacer);
  const room = spacer.getBoundingClientRect();
  const box = pin.getBoundingClientRect();

  return (
    (position === "static" || position === "relative") &&
    room.width >= box.width - SLACK &&
    room.height > box.height + SLACK
  );
};

const PAINT_HELD = /content|paint|strict/u;

const clipsTaps = (s: CSSStyleDeclaration): boolean =>
  s.clipPath !== "none" ||
  ((s.position === "absolute" || s.position === "fixed") &&
    s.getPropertyValue("clip") !== "auto");

const shapedAbove = (el: Element): boolean => {
  for (let at = flatParentOf(el); at; at = flatParentOf(at)) {
    if (clipsTaps(getComputedStyle(at))) {
      return true;
    }
  }

  return false;
};

const shownPart = (el: Element): DOMRect => {
  const free = freeOf("", getComputedStyle(el));
  let rect = el.getBoundingClientRect();
  let halt = haltsFrom(flatParentOf(el), free).first;

  for (; halt !== null; halt = halt.next) {
    const { clips, node, s } = halt;

    if (clips && !viewportFlow(node)) {
      const box = node.getBoundingClientRect();
      const held = PAINT_HELD.test(s.contain) || s.contentVisibility === "auto";
      const across = held || s.overflowX !== "visible";
      const down = held || s.overflowY !== "visible";

      rect = cutTo(
        rect,
        new DOMRect(
          across ? box.left : rect.left,
          down ? box.top : rect.top,
          across ? box.width : rect.width,
          down ? box.height : rect.height
        )
      );
    }
  }

  return rect;
};

const staysWhole = (veil: Glaze, ctx: RuleContext): boolean =>
  veil.fore !== null ||
  (coversPage(shownPart(veil.el), ctx, headOver(veil)) &&
    !shapedAbove(veil.el));

const showsWhole = ({ el, full }: Pinned): boolean =>
  !full || (coversView(shownPart(el)) && !shapedAbove(el));

const PAGE_VIEWS = 2;

const backsPage = (pin: Element): boolean => {
  if (
    !hasPrefix(getComputedStyle(pin).zIndex, "-") ||
    flatClosestOf(pin, DIALOGS) !== null
  ) {
    return false;
  }

  let host = flatParentOf(pin);

  while (host !== null && !holdsSunk(host)) {
    host = flatParentOf(host);
  }

  for (let at = host; at !== null; at = flatParentOf(at)) {
    if (FREE.has(getComputedStyle(at).position)) {
      return false;
    }
  }

  if (host === null) {
    return true;
  }

  const { height, width } = host.getBoundingClientRect();

  return (
    width >= DOC.view(document).clientWidth - SLACK &&
    height >= WIN.innerHeight * PAGE_VIEWS &&
    ![...host.querySelectorAll(DIALOGS)].some(opens)
  );
};

const upTo = (el: Element, top: Element | null): Element[] => {
  const line: Element[] = [];

  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    line.push(at);

    if (at === top) {
      break;
    }
  }

  return line;
};

const NUMBERS = /[\d.]+/gu;

const roundsLittle = (s: CSSStyleDeclaration): boolean =>
  !s.borderRadius.includes("%") &&
  (s.borderRadius.match(NUMBERS) ?? []).every(
    (size) => Number(size) <= MAX_ROUND
  );

const LOCKS: ReadonlySet<string> = new Set(["clip", "hidden"]);

const pageLocked = (): boolean => {
  const { overflowY } = getComputedStyle(DOC.documentElement(document));
  const body: Element | null = DOC.body(document);

  return overflowY === "visible" && body !== null
    ? LOCKS.has(getComputedStyle(body).overflowY)
    : LOCKS.has(overflowY);
};

const MAX_ROUND = 24;

const hidesView = ({ el, fixed, full }: Pinned, inset: number): boolean =>
  fixed &&
  full &&
  sealedBy(
    el,
    DOC.documentElement(document),
    new DOMRect(
      inset,
      inset,
      WIN.innerWidth - inset * 2,
      WIN.innerHeight - inset * 2
    )
  );

const sheetsOver = (ctx: RuleContext): readonly Element[] =>
  ctx.pass("cover:sheets", () =>
    pageLocked()
      ? indexOf(ctx).pinned.flatMap((pin) =>
          hidesView(pin, SLACK) && showsWhole(pin) ? [pin.el] : []
        )
      : []
  );

const hidesPage = (pin: Pinned): boolean =>
  hidesView(pin, MAX_ROUND) &&
  !pageLocked() &&
  !upTo(pin.el, null).some((at) => playingOn(at).some(scrubbed));

const veilsOver = (ctx: RuleContext): readonly Glaze[] =>
  ctx.pass("cover:veils", () => {
    const index = indexOf(ctx);

    const glazes = index.glazes.filter((veil) => staysWhole(veil, ctx));
    const pins = index.pinned
      .filter(
        (pin) =>
          (pin.veil ||
            ((hidesPage(pin) || dimsInside(pin, index, ctx)) &&
              !glazes.some(({ el }) => holdsFlat(pin.el, el)))) &&
          showsWhole(pin) &&
          !keepsRoom(pin.el) &&
          !backsPage(pin.el)
      )
      .map(({ el }): Glaze => ({ by: el, el, fore: null, low: false }));

    return [...pins, ...glazes].filter((veil) => dimsWords(veil, ctx));
  });

type Veils = {
  dim: readonly Element[];
  full: readonly Element[];
  looks: string;
};

const VEILS = new WeakMap<RuleContext, Veils>();

const NO_VEILS: Veils = { dim: [], full: [], looks: "" };

const alike = (one: readonly Element[], other: readonly Element[]): boolean =>
  one.length === other.length && one.every((el, at) => el === other[at]);

const veilsOf = (index: Index): Element[] =>
  index.pinned.flatMap((pin) => (pin.full ? [pin.el] : []));

const stillVeils = (el: Element): boolean =>
  el.isConnected &&
  checkVisibilityOf(el, SHOWN) &&
  fillsView(el.getBoundingClientRect());

const veilsMoved = (ctx: RuleContext, settled: boolean): boolean => {
  const { index } = boxOfPass(ctx);
  const before = VEILS.get(ctx) ?? NO_VEILS;

  if (index === null) {
    const gone =
      before.full.some((el) => !stillVeils(el)) ||
      before.dim.some((el) => backsPage(el));

    if (gone) {
      VEILS.set(ctx, NO_VEILS);
    }

    return gone;
  }

  const now: Veils = {
    dim: [...veilsOver(ctx), ...passesFor(ctx)].flatMap(({ by, el }) => [
      by,
      el,
    ]),
    full: veilsOf(index),
    looks: index.pinned
      .flatMap(({ look, veil }) => (veil || look === "none" ? [] : look))
      .join(" "),
  };

  VEILS.set(ctx, now);

  return (
    !settled &&
    !(
      alike(now.full, before.full) &&
      alike(now.dim, before.dim) &&
      now.looks === before.looks
    )
  );
};

const wholeShape = (s: CSSStyleDeclaration): boolean =>
  s.clipPath === "none" && roundsLittle(s);

const stopsTaps = (el: Element, ctx: RuleContext): boolean => {
  const s = getComputedStyle(el);

  return (
    (s.pointerEvents !== "none" &&
      s.visibility === "visible" &&
      wholeShape(s) &&
      coversView(el.getBoundingClientRect())) ||
    (mayHavePseudos(el, ctx) &&
      PSEUDOS.some((pseudo) => {
        const p = getComputedStyle(el, pseudo);

        return p.pointerEvents !== "none" && wholeShape(p) && dimsAs(el, p);
      }))
  );
};

const holdsPaint = (s: CSSStyleDeclaration): boolean =>
  s.overflowX !== "visible" ||
  s.overflowY !== "visible" ||
  PAINT_HELD.test(s.contain) ||
  s.contentVisibility === "auto";

const showsView = (el: Element, s: CSSStyleDeclaration): boolean =>
  !holdsPaint(s) || (roundsLittle(s) && coversView(el.getBoundingClientRect()));

const heldOpen = (layer: Element): boolean => {
  if (matchesOf(layer, TOP_LAYER)) {
    return true;
  }

  const roots = new Set<Element>([
    DOC.documentElement(document),
    DOC.body(document),
  ]);
  const pinned = PSEUDOS.some((pseudo) => {
    const p = getComputedStyle(layer, pseudo);

    return p.position === "fixed" && dimsAs(layer, p);
  });
  let free = pinned ? "fixed" : freeOf("", getComputedStyle(layer));

  return upTo(layer, null)
    .slice(1)
    .every((at) => {
      const s = getComputedStyle(at);
      const left = freed(free, s);

      free = freeOf(left, s);

      return (
        !clipsTaps(s) && (roots.has(at) || left !== "" || showsView(at, s))
      );
    });
};

const shutsTaps = (layer: Element, ctx: RuleContext): boolean => {
  const inside = [...layer.querySelectorAll("*")].slice(0, MAX_INSIDE);

  return (
    [layer, ...inside].some(
      (el) =>
        stopsTaps(el, ctx) &&
        !isInert(el) &&
        upTo(el, layer).every((at) => {
          const s = getComputedStyle(at);

          return !clipsTaps(s) && (at === el || showsView(at, s));
        })
    ) && heldOpen(layer)
  );
};

const newClosed = (): Map<Element, boolean> => new Map();

const closedBy = (layer: Element, ctx: RuleContext): boolean => {
  const known = ctx.pass("cover:shut", newClosed);
  const closed =
    known.get(layer) ??
    (matchesOf(layer, "dialog:modal") || shutsTaps(layer, ctx));

  known.set(layer, closed);

  return closed;
};

const lone = ({ el, fore }: Glaze): boolean =>
  fore === null ||
  NO_CONTENT.has(
    getComputedStyle(el, fore.last ? "::before" : "::after").content
  );

const unknownFrame = (el: Element): boolean =>
  (tagOf(el) === "iframe" || framesView(el)) &&
  flatClosestOf(el, DIALOGS) === null &&
  pageHeight() < WIN.innerHeight * PAGE_VIEWS;

const TAPPED =
  'a[href], button, input, select, textarea, summary, label, [role="button" i], [role="link" i], [onclick]';

const catches = ({ el, fore }: Glaze): boolean =>
  !isInert(el) &&
  [
    getComputedStyle(el),
    ...(fore === null
      ? []
      : [getComputedStyle(el, fore.last ? "::after" : "::before")]),
  ].some((s) => s.pointerEvents !== "none");

const speaks = (layer: Element): boolean =>
  flatClosestOf(layer, DIALOGS) !== null ||
  [...layer.querySelectorAll(DIALOGS)].some(opens);

const risesInside = (veil: Glaze, control: Element): boolean =>
  PSEUDOS.some((pseudo) => {
    const s = getComputedStyle(control, pseudo);

    return (
      s.position !== "static" &&
      s.content !== "none" &&
      s.content !== "normal" &&
      (!NO_CONTENT.has(s.content) || Number(s.zIndex) > 0)
    );
  }) ||
  [...control.querySelectorAll("*")]
    .slice(0, MAX_INSIDE)
    .some((part) => !glazed(veil, part));

const stuckUnder = (veil: Glaze, el: Element): boolean => {
  const control = flatClosestOf(el, TAPPED);

  return (
    control !== null &&
    glazed(veil, el) &&
    glazed(veil, control) &&
    getComputedStyle(control).pointerEvents !== "none" &&
    onView(el) &&
    !risesInside(veil, control)
  );
};

const blocksTaps = (veil: Glaze, ctx: RuleContext): boolean => {
  const { paints: seen, pinned } = indexOf(ctx);
  const stuck = ({ el }: { el: Element }): boolean => stuckUnder(veil, el);

  return (
    (catches(veil) || closedBy(veil.el, ctx)) &&
    (seen.some(stuck) || pinned.some(stuck))
  );
};

const clearLids = (ctx: RuleContext): readonly Glaze[] =>
  indexOf(ctx).pinned.flatMap((pin) =>
    pin.fixed &&
    pin.full &&
    !pin.veil &&
    flatClosestOf(pin.el, DIALOGS) !== null &&
    !hidesView(pin, MAX_ROUND) &&
    closedBy(pin.el, ctx)
      ? [{ by: pin.el, el: pin.el, fore: null, low: false }]
      : []
  );

const passesFor = (ctx: RuleContext): readonly Glaze[] =>
  ctx.pass("cover:passing", () => {
    const veils = veilsOver(ctx);
    const clear = clearLids(ctx).filter(
      ({ el }) => !veils.some((veil) => veil.el === el)
    );

    if (veils.length === 0) {
      return clear;
    }

    const { pinned } = indexOf(ctx);
    const dimming = veils.filter(
      (veil) =>
        !(
          veil.fore === null &&
          (unknownFrame(veil.el) ||
            pinned.some(
              (pin) => pin.el === veil.el && hidesView(pin, MAX_ROUND)
            ))
        ) &&
        lone(veil) &&
        (speaks(veil.el) || blocksTaps(veil, ctx))
    );

    return [...dimming, ...clear];
  });

const staying = (ctx: RuleContext): readonly Glaze[] => {
  const passes = new Set(passesFor(ctx));

  return veilsOver(ctx).filter((veil) => !passes.has(veil));
};

const isVeil = (el: Element, ctx: RuleContext): boolean =>
  staying(ctx).some(({ by }) => by === el);

const veilsSpeech = (el: Element, ctx: RuleContext): boolean =>
  staying(ctx).some(
    (veil) =>
      veil.by === el &&
      crowdsOn(ctx).some((crowd) =>
        crowd.some(
          (text) => !isUnexposed(text) && glazed(veil, text) && onView(text)
        )
      )
  );

const shaded = (
  el: Element,
  ctx: RuleContext,
  counts: (layer: Element, fore: Fore | null) => boolean
): boolean => {
  const veils = staying(ctx).filter((veil) => counts(veil.el, veil.fore));
  const lifted = veils.length > 0 && flatClosestOf(el, TOP_LAYER) !== null;

  return (
    veils.some(
      (veil) => (!lifted && matchesOf(veil.el, TOP_LAYER)) || glazed(veil, el)
    ) ||
    sheetsOver(ctx).some(
      (sheet) => counts(sheet, null) && paintsAbove(sheet, el)
    )
  );
};

const veiled = (el: Element, ctx: RuleContext): boolean =>
  shaded(el, ctx, () => true);

const tapsShut = (el: Element, ctx: RuleContext): boolean =>
  shaded(el, ctx, (layer) => closedBy(layer, ctx));

const liftedOver = (veil: Glaze, painter: Element): boolean =>
  painter === veil.el
    ? veil.fore === null
    : !laidOver(veil, painter) && !holdsFlat(painter, veil.el);

const hostsOf = (veils: readonly Glaze[]): ReadonlySet<Element> =>
  new Set(veils.flatMap(({ el, fore }) => (fore === null ? [] : [el])));

const clearedOf = (index: Index, veils: readonly Glaze[]): Index => {
  const known = new Map<Element, boolean>();

  const gone = (el: Element): boolean => {
    const held = known.get(el);

    if (held !== undefined) {
      return held;
    }

    const lost = veils.some((veil) => liftedOver(veil, el));

    known.set(el, lost);

    return lost;
  };

  const hosts = hostsOf(veils);

  const stays = (painter: Painter): boolean =>
    !gone(painter.el) && !(painter.fore && hosts.has(painter.el));

  const bands = new Map(
    [...index.bands].map(
      ([island, rows]) =>
        [
          island,
          new Map([...rows].map(([at, row]) => [at, row.filter(stays)])),
        ] as const
    )
  );

  return {
    ...index,
    bands,
    casting: null,
    glazes: index.glazes.filter(({ el }) => !hosts.has(el) && !gone(el)),
    held: null,
    moving: null,
    paints: index.paints.flatMap((paint) =>
      gone(paint.el)
        ? []
        : [{ ...paint, painters: paint.painters.filter(stays) }]
    ),
    pinned: index.pinned.filter(({ el }) => !gone(el)),
    roaming: null,
  };
};

const dialogOpen = (ctx: RuleContext): boolean => passesFor(ctx).length > 0;

const besideVeils = <T>(el: Element, ctx: RuleContext, run: () => T): T => {
  const veils = passesFor(ctx);

  if (veils.length === 0 || ctx.apart === undefined) {
    return run();
  }

  const lifted = flatClosestOf(el, TOP_LAYER) !== null;
  const over = veils.filter(
    (veil) => (!lifted && matchesOf(veil.el, TOP_LAYER)) || glazed(veil, el)
  );

  if (over.length === 0) {
    return run();
  }

  const full = indexOf(ctx);
  const lane = `${over.map((veil) => veils.indexOf(veil)).join(",")}|`;

  return ctx.apart(lane, () => {
    const box = boxOfPass(ctx);

    box.index ??= clearedOf(full, over);

    return sparing(hostsOf(over), run);
  });
};

const clearPath = (
  index: Index,
  {
    outer,
    reach,
    rests,
    root,
  }: { outer: Element | null; reach: DOMRect; rests: boolean; root: Element },
  query: Query
): boolean => {
  const pin = index.pinned.find((item) => item.el === root);
  const range = pin === undefined || pin.fixed ? null : travelOf(pin, outer);

  if (range === null) {
    return false;
  }

  const across = unstuckAcross(root)
    ? 0
    : Math.max(0, DOC.page(document).scrollWidth - WIN.innerWidth);

  const clear = (top: number, height: number, own: boolean): boolean => {
    const box = inIsland(
      new DOMRect(reach.left - across, top, reach.width + across * 2, height),
      outer,
      query.ctx
    );

    return !hitsIsland(
      index,
      outer,
      box,
      own ? { ...query, near: box } : query
    );
  };

  if (
    clear(reach.top + range.up, reach.height - range.up + range.down, false)
  ) {
    return true;
  }

  return (
    rests &&
    range.rest !== null &&
    clear(reach.top + range.rest, reach.height, true)
  );
};

const sweepsClear = (el: Element, rect: DOMRect, ctx: RuleContext): boolean => {
  const self = kinOf([el]);
  const index = indexOf(ctx);
  const root = pinnedRootOf(self, index);

  if (root === null) {
    return true;
  }

  const chain = chainOf(el, self, index);

  if (root !== el) {
    return chain.includes(root);
  }

  const outer = chain.at(-1) ?? null;
  const query = {
    after: -1,
    ctx,
    glyphs: ctx.pass("cover:glyphs", () => new Map<Painter, Box[]>()),
    harmless: null,
    kin: self,
    near: inIsland(rect, outer, ctx),
    seen: ctx.pass("cover:seen", () => new Map<Element, boolean>()),
    skip: root,
    visual: true,
  };
  const rest = restRect(index, root, rect, outer);

  if (rest !== null) {
    const place = inIsland(rest, outer, ctx);

    return !hitsIsland(index, outer, place, { ...query, near: place });
  }

  return clearPath(index, { outer, reach: rect, rests: false, root }, query);
};

const sweptBy = (
  root: Element,
  rect: DOMRect,
  outer: Island,
  ctx: RuleContext
): Box => {
  const index = indexOf(ctx);
  const pin = index.pinned.find((item) => item.el === root);
  const box = inIsland(rect, outer, ctx);
  const range = pin === undefined || pin.fixed ? null : travelOf(pin, outer);

  if (range !== null) {
    return {
      ...box,
      bottom: box.bottom + range.down,
      top: box.top + range.up,
    };
  }

  let low = 0;
  let high = 0;

  for (const band of index.bands.get(outer)?.keys() ?? []) {
    low = Math.min(low, band);
    high = Math.max(high, band);
  }

  const fixed = outer === null && pin?.fixed === true;
  const scroll = pageHeight() - WIN.innerHeight;

  return {
    ...box,
    bottom: fixed
      ? Math.min((high + 1) * BAND, rect.bottom + scroll)
      : (high + 1) * BAND,
    top: fixed ? rect.top : low * BAND,
  };
};

const scrolledBy = (outer: Element | null): { x: number; y: number } | null => {
  const root = DOC.documentElement(document);
  const body = DOC.body(document);
  let x = 0;
  let y = 0;

  for (let node = outer; node && node !== root && node !== body;) {
    const { position } = styleAt(node);

    if (position === "sticky") {
      return null;
    }

    x += node.scrollLeft;
    y += node.scrollTop;

    if (position === "fixed") {
      return { x, y };
    }

    node = flatParentOf(node);
  }

  return { x: x + WIN.scrollX, y: y + WIN.scrollY };
};

const restRect = (
  index: Index,
  root: Element,
  rect: DOMRect,
  outer: Element | null
): DOMRect | null => {
  const pin = index.pinned.find((item) => item.el === root);

  if (pin === undefined) {
    return null;
  }

  if (pin.fixed) {
    const moved = scrolledBy(outer);

    return moved === null
      ? null
      : new DOMRect(
          rect.left - moved.x,
          rect.top - moved.y,
          rect.width,
          rect.height
        );
  }

  const up = stickyRest(pin, outer);

  return up === null
    ? null
    : new DOMRect(rect.left, rect.top + up, rect.width, rect.height);
};

const stickyRest = (pin: Pinned, outer: Element | null): number | null => {
  const style = getComputedStyle(pin.el);

  if (
    !unstuckAcross(pin.el) &&
    (WIN.scrollX !== 0 || (outer !== null && outer.scrollLeft !== 0))
  ) {
    return null;
  }

  if (style.bottom === "auto") {
    const range = travelOf(pin, outer);

    return range?.rest ?? null;
  }

  if (style.top !== "auto" || !hasSuffix(style.bottom, "px")) {
    return null;
  }

  const around = portAround(pin, outer);

  if (around === null || around === "still") {
    return around === null ? null : 0;
  }

  const { block, port } = around;
  const own = pin.el.getBoundingClientRect();
  const lowest = port.bottom - leadingNumber(style.bottom) - own.height;

  return Math.min(
    0,
    Math.max(
      lowest - own.top - port.moved,
      block.getBoundingClientRect().top - own.top
    )
  );
};

const thin = ({ height, width }: DOMRect): boolean =>
  width <= SLACK * 2 || height <= SLACK * 2;

const hairline = (el: Element): boolean =>
  thin(el.getBoundingClientRect()) && pseudoReach(el).every(thin);

const underSeal = (
  index: Index,
  el: Element,
  { deepest, root }: { deepest: Island; root: Element },
  rect: DOMRect,
  { ctx, harmless }: { ctx: RuleContext; harmless: Harmless | null }
): Harmless => {
  let seal: boolean | undefined;

  return (node, style, shadow, away, spill, at) => {
    seal ??=
      levelOf(el, ctx)?.el === root && sealed(index, el, deepest, rect, ctx);

    return (
      (seal && !paintsAbove(node, el)) ||
      harmless?.(node, style, shadow, away, spill, at) === true
    );
  };
};

const ownSweep = (
  reach: DOMRect,
  scroller: Element,
  ctx: RuleContext
): DOMRect =>
  scrolls(getComputedStyle(scroller)) ? sweep(reach, scroller, ctx) : reach;

const kinWith = (
  el: Element,
  allowed: readonly Element[],
  self: Kin,
  taps: boolean
): Kin =>
  allowed.length === 0 ? self : kinOf([el, ...allowed], false, false, taps);

const restOfRoot = (
  index: Index,
  el: Element,
  root: Element | null,
  rect: DOMRect,
  chain: readonly Element[]
): { rest: DOMRect; root: Element } | null => {
  if (
    root === null ||
    (root !== el && chain.some((scroller) => holdsFlat(root, scroller)))
  ) {
    return null;
  }

  const rest = restRect(index, root, rect, chain.at(-1) ?? null);

  return rest === null ? null : { rest, root };
};

const homeRect = (el: Element, ctx: RuleContext): DOMRect => {
  const rect = el.getBoundingClientRect();
  const index = indexOf(ctx);
  const self = kinOf([el]);
  const root = pinnedRootOf(self, index);
  const home = restOfRoot(index, el, root, rect, chainOf(el, self, index));

  const { left, top } = home?.rest ?? rect;

  if (
    home === null &&
    index.pinned.some((pin) => pin.fixed && pin.el === root)
  ) {
    return rect;
  }

  return new DOMRect(
    left + WIN.scrollX,
    top + WIN.scrollY,
    rect.width,
    rect.height
  );
};

type Resting = {
  after: number;
  ctx: RuleContext;
  deepest: Island;
  glyphs: Map<Painter, Box[]>;
  harmless: Harmless | null;
  kin: Kin;
  onTop: boolean;
  seen: Map<Element, boolean>;
};

const overPinned = (
  node: Element,
  root: Element,
  el: Element,
  ctx: RuleContext
): boolean => {
  if (holdsFlat(root, node)) {
    return paintsOver(node, el);
  }

  const known = ctx.pass(
    "cover:over-pinned",
    () => new Map<Element, Map<Element, boolean>>()
  );
  let over = known.get(root);

  if (over === undefined) {
    over = new Map();
    known.set(root, over);
  }

  let result = over.get(node);

  if (result === undefined) {
    result = paintsOver(node, root);
    over.set(node, result);
  }

  return result;
};

const restingHit = (
  index: Index,
  { el, root }: { el: Element; root: Element },
  rect: DOMRect,
  resting: DOMRect,
  { after, ctx, deepest, glyphs, harmless, kin, onTop, seen }: Resting
): boolean => {
  const place = inIsland(resting, deepest, ctx);
  const inner = (node: Element): boolean =>
    root !== el && holdsFlat(root, node);
  const here = inIsland(rect, deepest, ctx);

  const at = root === el ? undefined : resting;

  return (
    hitsIsland(index, deepest, place, {
      after,
      at,
      ctx,
      glyphs,
      harmless: (node, style, shadow, away, spill, moved) =>
        inner(node) ||
        harmless?.(node, style, shadow, away, spill, moved) === true,
      kin,
      near: place,
      place,
      seen,
      self: { el, island: deepest },
      skip: null,
      visual: !onTop,
    }) ||
    (root !== el &&
      hitsIsland(index, deepest, here, {
        after,
        ctx,
        glyphs,
        harmless: (node, style, shadow, away, spill) =>
          !inner(node) || harmless?.(node, style, shadow, away, spill) === true,
        kin,
        near: here,
        place: here,
        seen,
        self: { el, island: deepest },
        skip: null,
        visual: !onTop,
      })) ||
    hitsIsland(index, deepest, sweptBy(root, rect, deepest, ctx), {
      after: -1,
      ctx,
      glyphs,
      harmless: (node, style, shadow, away, spill) =>
        inner(node) ||
        !overPinned(node, root, el, ctx) ||
        harmless?.(node, style, shadow, away, spill) === true,
      kin,
      near: place,
      place,
      seen,
      skip: root,
      visual: true,
    })
  );
};

const asTallAsPage = (scroller: Element): boolean =>
  (scroller === DOC.body(document) ||
    scroller.clientHeight > WIN.innerHeight) &&
  scroller.scrollHeight <= scroller.clientHeight;

const holdsStill = (scroller: Element): boolean =>
  asTallAsPage(scroller) && scroller.scrollWidth <= scroller.clientWidth;

const ridesIn = (el: Element, port: Element): boolean => {
  let free = freeOf("", getComputedStyle(el));

  for (
    let node = flatParentOf(el);
    node && node !== port;
    node = flatParentOf(node)
  ) {
    const s = getComputedStyle(node);

    if (s.display !== "contents") {
      free = freeOf(freed(free, s), s);
    }
  }

  return freed(free, getComputedStyle(port)) === "";
};

const carriedBy = (
  scroller: Element | null,
  el: Element,
  reach: DOMRect,
  ctx: RuleContext
): DOMRect =>
  scroller === null || !ridesIn(el, scroller)
    ? reach
    : sweep(reach, scroller, ctx);

const neverTravels = (pin: Pinned, ctx: RuleContext): boolean => {
  const range = pageTravel(pin, ctx);

  return range !== null && range.down === 0 && range.up === 0;
};

const reachRect = (
  el: Element,
  rect: DOMRect,
  chain: readonly Element[],
  index: Index,
  ctx: RuleContext
): DOMRect | null => {
  const outer = chain.find((scroller) => !holdsStill(scroller));

  if (outer === undefined) {
    return rect;
  }

  if (
    chain.some((island) =>
      index.pinned.some((pin) => pin.el === island && !neverTravels(pin, ctx))
    )
  ) {
    return null;
  }

  if (!ridesIn(el, outer)) {
    return null;
  }

  const port = outer.getBoundingClientRect();
  const across = acrossOf(el, rect);
  const left = Math.max(port.left, across.left);
  const right = Math.min(port.right, across.right);
  const { height, top } =
    chain
      .find((scroller) => !asTallAsPage(scroller))
      ?.getBoundingClientRect() ?? rect;

  return new DOMRect(left, top, Math.max(0, right - left), height);
};

const barAt = (
  index: Index,
  root: Element | null,
  rect: DOMRect,
  chain: readonly Element[]
): Rest | null => {
  if (root === null || chain.length > 1 || (chain[0] ?? root) !== root) {
    return null;
  }

  const { bottom, position, top } = getComputedStyle(root);

  if (position !== "sticky" || !hasSuffix(top, "px") || bottom !== "auto") {
    return null;
  }

  const rest = restRect(index, root, rect, null);

  if (rest === null) {
    return null;
  }

  const { height, left, width } = rest;
  const inset = rect.top - root.getBoundingClientRect().top;

  return {
    at: new DOMRect(left + WIN.scrollX, rest.top + WIN.scrollY, width, height),
    stuck: new DOMRect(left, leadingNumber(top) + inset, width, height),
  };
};

const behindScreen = (
  scroller: Element | null
): ((node: Element, style: CSSStyleDeclaration) => boolean) => {
  let known = false;
  let screen: Element | null = null;

  return (node, style) => {
    if (scroller === null || style.content !== "normal") {
      return false;
    }

    if (!known) {
      known = true;
      screen = screenOf(scroller, scroller.getBoundingClientRect()) ?? null;
    }

    return screen !== null && paintsBelow(node, screen);
  };
};

const shownBy = (
  { left, right, top, bottom }: DOMRect,
  node: Element,
  { overflowX, overflowY }: CSSStyleDeclaration
): DOMRect | null => {
  const box = node.getBoundingClientRect();
  const [x0, x1] =
    overflowX === "visible"
      ? [left, right]
      : [Math.max(left, box.left), Math.min(right, box.right)];
  const [y0, y1] =
    overflowY === "visible"
      ? [top, bottom]
      : [Math.max(top, box.top), Math.min(bottom, box.bottom)];

  return x1 > x0 && y1 > y0 ? new DOMRect(x0, y0, x1 - x0, y1 - y0) : null;
};

const UNCUT = /^(?:inline$|ruby|table(?!-cell|-caption))/u;

type Clipped = { cut: Element | null; rect: DOMRect };

const inClips = (el: Element, rect: DOMRect, index: Index): Clipped => {
  let free = freeOf("", getComputedStyle(el));
  let seen = rect;

  for (
    let node = flatParentOf(el);
    node && !index.islands.has(node) && !viewportFlow(node);
    node = flatParentOf(node)
  ) {
    const s = getComputedStyle(node);

    if (s.display !== "contents") {
      free = freed(free, s);

      if (free === "" && s.overflowX === "hidden" && !UNCUT.test(s.display)) {
        const shown = shownBy(seen, node, s);

        if (shown === null) {
          return { cut: node, rect };
        }

        seen = shown;
      }

      free = freeOf(free, s);
    }
  }

  return { cut: null, rect: seen };
};

const flatLine = (el: Element): Element[] => {
  const line: Element[] = [];

  for (let node: Element | null = el; node; node = flatParentOf(node)) {
    line.push(node);
  }

  return line;
};

const pinnedAt = (el: Element, index: Index): boolean =>
  index.pinned.some((pin) => pin.el === el);

const pastCut = (
  cut: Element | null,
  harmless: Harmless | null,
  index: Index
): Harmless | null => {
  if (cut === null) {
    return harmless;
  }

  const box = cut.getBoundingClientRect();
  const line = flatLine(cut);
  const stop = line.findIndex(
    (node) => index.islands.has(node) || pinnedAt(node, index)
  );

  const apart = (el: Element): boolean => {
    let shell = el;

    for (let node: Element | null = el; node; node = flatParentOf(node)) {
      const met = line.indexOf(node);

      if (met !== -1) {
        return (
          met > 0 &&
          (stop === -1 || met <= stop) &&
          !meets(shell.getBoundingClientRect(), box)
        );
      }

      if (pinnedAt(node, index)) {
        return false;
      }

      if (index.islands.has(node) && ridesIn(shell, node)) {
        shell = node;
      }
    }

    return false;
  };

  return (node, style, shadow, away, spill, at) =>
    (!shadow && style.content === "normal" && apart(node)) ||
    harmless?.(node, style, shadow, away, spill, at) === true;
};

const flowTop = (node: Element, section: Element): number | null => {
  let { top } = node.getBoundingClientRect();
  let free: Free = "";

  for (
    let at: Element | null = node;
    at !== null && !holdsFlat(at, section);
    at = flatParentOf(at)
  ) {
    const s = getComputedStyle(at);

    if (s.position === "sticky" || s.order !== "0") {
      return null;
    }

    if (at !== node && s.display !== "contents") {
      free = freed(free, s);

      if (free === "" && CLIPS.has(s.overflowY)) {
        top = Math.max(top, at.getBoundingClientRect().top);
      }
    }

    free = freeOf(free, s);
  }

  return free === "" ? top : null;
};

const LINES_UP: ReadonlySet<string> = new Set([
  "block",
  "flow-root",
  "inline",
  "list-item",
]);

const pilesKids = (s: CSSStyleDeclaration): boolean =>
  LINES_UP.has(s.display) ||
  (s.display === "flex" &&
    s.flexDirection === "column" &&
    s.flexWrap === "nowrap");

const SHIFTS = ["transform", "rotate", "scale", "translate"] as const;

const inPile = (s: CSSStyleDeclaration): boolean =>
  (s.position === "static" || s.position === "relative") &&
  s.float === "none" &&
  s.order === "0" &&
  !hasPrefix(s.display, "inline-") &&
  SHIFTS.every((name) => s[name] === undefined || s[name] === "none");

const FREE_HEIGHTS: ReadonlySet<string> = new Set([
  "auto",
  "fit-content",
  "max-content",
  "min-content",
]);

const boxedAbove = (el: Element): Element | null => {
  const above = flatParentOf(el);

  return above !== null && getComputedStyle(above).display === "contents"
    ? boxedAbove(above)
    : above;
};

const SIZED = /(?<![\w-])size\b|strict/u;

const mayShrink = (s: CSSStyleDeclaration, above: CSSStyleDeclaration) =>
  above.display === "flex" &&
  s.minHeight !== "auto" &&
  (s.flexShrink !== "0" || s.flexBasis !== "auto");

const growsFreely = (
  el: Element,
  s: CSSStyleDeclaration,
  above: CSSStyleDeclaration
): boolean =>
  CLIPS.has(s.overflowY) ||
  s.display === "inline" ||
  (s.maxHeight === "none" &&
    ["", "auto", undefined].includes(s.aspectRatio) &&
    !SIZED.test(`${s.contain} ${s.containerType}`) &&
    !mayShrink(s, above) &&
    typeof el.computedStyleMap === "function" &&
    FREE_HEIGHTS.has(String(el.computedStyleMap().get("height"))));

const pushesDown = (section: Element, other: Element): boolean => {
  for (
    let at: Element | null = section;
    at !== null && !holdsFlat(at, other);
    at = flatParentOf(at)
  ) {
    const s = getComputedStyle(at);

    if (s.display !== "contents") {
      const above = boxedAbove(at);

      if (above === null || !inPile(s)) {
        return false;
      }

      const outer = getComputedStyle(above);

      if (!pilesKids(outer) || !(at === section || growsFreely(at, s, outer))) {
        return false;
      }
    }
  }

  return true;
};

const comesAfter = (late: Element, early: Element, edge: number): boolean => {
  if (holdsFlat(early, late) || !precedes(early, late)) {
    return false;
  }

  const top = flowTop(late, early);

  return top !== null && top >= edge - 1;
};

const flowsUnder = (node: Element, section: Element): boolean =>
  comesAfter(node, section, section.getBoundingClientRect().bottom) &&
  pushesDown(section, node);

const flowsAbove = (
  node: Element,
  section: Element,
  bottom = node.getBoundingClientRect().bottom
): boolean =>
  comesAfter(section, node, bottom) &&
  flowTop(node, section) !== null &&
  pushesDown(section, node);

const paintedBands = (
  node: Element,
  style: CSSStyleDeclaration,
  shadow: boolean,
  spill: Tones | undefined
): readonly DOMRect[] | null => {
  const own = getComputedStyle(node);
  const pseudo = style.content !== "normal";

  if (
    spill !== undefined ||
    (pseudo && shadow) ||
    PSEUDOS.some((name) => haloed(getComputedStyle(node, name))) ||
    own.borderImageSource !== "none" ||
    bendsPaint(node)
  ) {
    return null;
  }

  const box = node.getBoundingClientRect();

  if (shadow) {
    return haloBands(node, own, box, []);
  }

  const reach = pseudoReach(node);

  return pseudo && reach.length === 0 && style.position !== "static"
    ? null
    : reach;
};

const hangsBy = (node: Element): number =>
  getComputedStyle(node).overflowY === "visible"
    ? Math.max(0, node.scrollHeight - node.clientHeight - 1)
    : 0;

const clearsLater = (
  node: Element,
  section: Element,
  bands: readonly DOMRect[]
): boolean => {
  const edge = section.getBoundingClientRect().bottom - 1;
  const { bottom } = node.getBoundingClientRect();

  return (
    (bands.every((band) => band.top >= edge) && flowsUnder(node, section)) ||
    flowsAbove(
      node,
      section,
      Math.max(bottom + hangsBy(node), ...bands.map((band) => band.bottom))
    )
  );
};

const skipsApart = (
  node: Element,
  section: Element | null,
  el: Element
): boolean => {
  const own = skippedIn(node);

  if (own === null || holdsFlat(own, section ?? el)) {
    return false;
  }

  return (
    flowsUnder(section ?? el, own) ||
    (section === null ? flowsAbove(el, own) : flowsUnder(own, section))
  );
};

const pastLazy = (
  el: Element,
  rect: DOMRect,
  harmless: Harmless | null,
  ctx: RuleContext
): Harmless | null => {
  const section = outgrown(el, () => rect, ctx)?.section ?? skippedIn(el);

  if (section === null && (harmless === null || indexOf(ctx).lazy.size === 0)) {
    return harmless;
  }

  const settles = (
    node: Element,
    style: CSSStyleDeclaration,
    shadow: boolean,
    spill: Tones | undefined
  ): boolean => {
    const bands =
      section === null ? null : paintedBands(node, style, shadow, spill);

    return (
      (section !== null &&
        bands !== null &&
        clearsLater(node, section, bands)) ||
      skipsApart(node, section, el)
    );
  };

  return (node, style, shadow, away, spill, at) =>
    settles(node, style, shadow, spill) ||
    harmless?.(node, style, shadow, away, spill, at) === true;
};

const innerBar = (node: Element, root: Element): Element | null =>
  sliceIn("cover:inner-bar", node, () => {
    const above = flatParentOf(node);

    if (node === root || above === null) {
      return null;
    }

    const s = styleAt(node);

    return s.position === "sticky" && pinsAt(s) ? node : innerBar(above, root);
  });

const stickPort = (bar: Element): Element | null => {
  for (let at = flatParentOf(bar); at; at = flatParentOf(at)) {
    const s = getComputedStyle(at);

    if (
      [s.overflowX, s.overflowY].some(
        (mode) => mode !== "visible" && mode !== "clip"
      )
    ) {
      return s.overflowY === "auto" || s.overflowY === "scroll" ? at : null;
    }
  }

  return null;
};

const branchOf = (el: Element, above: Element): Element[] => {
  const branch: Element[] = [];

  for (
    let at: Element | null = el;
    at !== null && at !== above;
    at = flatParentOf(at)
  ) {
    branch.push(at);
  }

  return branch;
};

const stacksKids = (el: Element): boolean => {
  const { columnCount, display, flexDirection, writingMode } =
    getComputedStyle(el);

  return (
    writingMode === "horizontal-tb" &&
    columnCount === "auto" &&
    (["block", "flow-root", "list-item"].includes(display) ||
      (display === "flex" && flexDirection === "column"))
  );
};

const NO_OFFSET: ReadonlySet<string> = new Set(["0px", "auto"]);

const shiftedInFlow = (el: Element, pinned: boolean): boolean => {
  const { bottom, position, scale, top, transform, translate } =
    getComputedStyle(el);

  return (
    transform !== "none" ||
    translate !== "none" ||
    scale !== "none" ||
    (!pinned &&
      position === "relative" &&
      !(NO_OFFSET.has(top) && NO_OFFSET.has(bottom)))
  );
};

const paintsInBar = (node: Element, bar: Element): boolean => {
  const own = bar.getBoundingClientRect();

  return (
    [bar, node].every((el) => inertFilter(getComputedStyle(el).filter)) &&
    staysIn(node.getBoundingClientRect(), own) &&
    pseudoReach(node).every((box) => staysIn(box, own))
  );
};

const inRow = (el: Element, bar: Element): boolean => {
  const { cssFloat, order, position } = getComputedStyle(el);

  return (
    cssFloat === "none" &&
    order === "0" &&
    (el === bar || position === "static" || position === "relative") &&
    !shiftedInFlow(el, el === bar)
  );
};

const restsInFlow = (bar: Element, port: Element): boolean => {
  const { bottom, top } = getComputedStyle(bar);
  const stop = leadingNumber(top === "auto" ? bottom : top);

  if (stop <= 0) {
    return true;
  }

  const home = top === "auto" ? null : homeTop(bar);

  if (home === null) {
    return false;
  }

  const { line, moved } = stopIn(
    port,
    getComputedStyle(port),
    port.getBoundingClientRect()
  );

  return home + moved >= line + stop;
};

const flowsPast = (bar: Element, el: Element, text: DOMRect): boolean => {
  const port = stickPort(bar);

  if (port === null || holdsFlat(bar, el) || !holdsFlat(port, el)) {
    return false;
  }

  let shared = flatParentOf(bar);

  while (shared !== null && !holdsFlat(shared, el)) {
    shared = flatParentOf(shared);
  }

  if (shared === null || !stacksKids(shared)) {
    return false;
  }

  const under = branchOf(bar, shared);
  const beside = branchOf(el, shared).at(-1);

  if (
    beside === undefined ||
    !inRow(beside, bar) ||
    !under.every((at) => inRow(at, bar)) ||
    !restsInFlow(bar, port)
  ) {
    return false;
  }

  const last = precedes(beside, bar);
  const { bottom, top } = getComputedStyle(bar);
  const box = beside.getBoundingClientRect();
  const facing = [
    ...under.map((at) => [at, last ? "marginTop" : "marginBottom"] as const),
    [beside, last ? "marginBottom" : "marginTop"] as const,
  ];
  let pull = 0;

  for (const [at, edge] of facing) {
    pull += Math.min(0, leadingNumber(getComputedStyle(at)[edge]));
  }

  return last
    ? top === "auto" &&
        hasSuffix(bottom, "px") &&
        text.bottom <= box.bottom + pull
    : bottom === "auto" && hasSuffix(top, "px") && text.top >= box.top - pull;
};

const pastBars = (
  el: Element,
  text: DOMRect,
  root: Element | null,
  harmless: Harmless | null
): Harmless | null => {
  if (root === null) {
    return harmless;
  }

  const past = new Map<Element, boolean>();

  return (node, style, shadow, away, spill, at) => {
    const bar = holdsFlat(root, node) ? innerBar(node, root) : null;

    if (bar !== null && !shadow && paintsInBar(node, bar)) {
      const known = past.get(bar) ?? flowsPast(bar, el, text);

      past.set(bar, known);

      if (known) {
        return true;
      }
    }

    return harmless?.(node, style, shadow, away, spill, at) === true;
  };
};

const lanesOf = (
  chain: readonly Element[],
  root: Element | null,
  index: Index
): readonly (readonly Element[])[] => {
  if (
    root === null ||
    !index.pinned.some((pin) => pin.el === root && pin.fixed) ||
    !viewFixed(root)
  ) {
    return [chain];
  }

  const outer = chain.filter((node) => node !== root && holdsFlat(node, root));
  const rest = chain.filter((node) => !outer.includes(node));

  return outer.length === 0
    ? [chain]
    : [rest, ...outer.map((node) => [node, ...rest])];
};

type Way = { end: number; from: number; room: readonly [number, number] };

const standsIn = (
  [low, high]: readonly [number, number],
  { end, from }: Way,
  port: readonly [number, number]
): readonly [number, number] | null => {
  const first = Math.max(low, port[0] - from);
  const last = Math.min(high, port[1] - end);

  return first <= last ? [first, last] : null;
};

const passesOn = (
  way: Way,
  port: readonly [number, number],
  [start, stop]: readonly [number, number]
): boolean => {
  const range = standsIn(way.room, way, port);

  return (
    range !== null &&
    (way.end + range[0] <= start || way.from + range[1] >= stop)
  );
};

const bringsIn = (
  { end, from, room }: Way,
  port: readonly [number, number]
): boolean => from + room[1] >= port[0] && end + room[0] <= port[1];

const roomsOf = (chain: readonly Element[], ctx: RuleContext): Room[] =>
  chain.map((scroller) => {
    const { overflowX, overflowY } = getComputedStyle(scroller);
    const { box, x, y } = sliced(ctx, "cover:rooms", scroller, () =>
      roomOf(scroller)
    );

    return {
      box,
      x: SCROLLING.has(overflowX) ? x : [0, 0],
      y: SCROLLING.has(overflowY) ? y : [0, 0],
    };
  });

const fastened = ({ x, y }: Room): boolean => x[0] === x[1] && y[0] === y[1];

const scrollsClear = (
  node: Element,
  el: Element,
  text: DOMRect,
  chain: readonly Element[],
  index: Index,
  ctx: RuleContext
): boolean => {
  const scroller = chain.at(-1);
  const rooms = roomsOf(chain, ctx);
  const room = rooms.pop();

  if (
    scroller === undefined ||
    room === undefined ||
    !rooms.every(fastened) ||
    chain.some((at) => holdsFlat(at, node) || holdsFlat(node, at))
  ) {
    return false;
  }

  const s = getComputedStyle(scroller);
  const boxes = [room, ...rooms].map(({ box }) => box);
  const cover = node.getBoundingClientRect();
  const lines = textRects(el);
  const across = [
    Math.max(...boxes.map((box) => box.left)),
    Math.min(...boxes.map((box) => box.right)),
  ] as const;
  const down = [
    Math.max(...boxes.map((box) => box.top)),
    Math.min(...boxes.map((box) => box.bottom)),
  ] as const;

  return (
    !flipsDown(s) &&
    !s.scrollSnapType.includes("mandatory") &&
    (lines.length === 0 ? [text] : lines).every((line) => {
      const x: Way = { end: line.right, from: line.left, room: room.x };
      const y: Way = { end: line.bottom, from: line.top, room: room.y };

      return (
        bringsIn(x, across) &&
        standsIn(y.room, y, down) !== null &&
        (passesOn(x, across, [cover.left, cover.right]) ||
          passesOn(y, down, [cover.top, cover.bottom]))
      );
    }) &&
    paintsAbove(node, el) &&
    still(node, index)
  );
};

const placeIn = (index: Index, node: Element): number =>
  index.orders.get(node) ?? -1;

const overlappedOn = (
  chain: readonly Element[],
  el: Element,
  full: DOMRect,
  ctx: RuleContext,
  allowed: readonly Element[],
  onTop: boolean,
  given: Harmless | null,
  rooted: boolean,
  inner: boolean,
  spread: boolean,
  whole: boolean
): boolean => {
  const self = kinOf([el], inner, spread, onTop);
  const kin = kinWith(el, allowed, self, onTop);
  const index = indexOf(ctx);
  const { cut, rect } = inClips(el, full, index);
  const root = pinnedRootOf(self, index);
  const harmless = pastBars(
    el,
    rect,
    root,
    pastCut(cut, pastLazy(el, full, given, ctx), index)
  );
  const seen = ctx.pass("cover:seen", () => new Map<Element, boolean>());
  const glyphs = ctx.pass("cover:glyphs", () => new Map<Painter, Box[]>());
  const fixed = fixedRoot(el, root, chain, index);

  if (
    pinnedCover(
      index,
      el,
      self,
      root,
      reachRect(el, rect, chain, index, ctx),
      seen,
      ctx,
      harmless,
      rooted,
      {
        fixed,
        island: chain.at(-1) ?? null,
        rest: fixed
          ? { at: rect, stuck: rect }
          : barAt(index, root, rect, chain),
        taps: onTop,
        text: rect,
        whole,
      }
    )
  ) {
    return true;
  }

  const deepest = chain.at(-1) ?? null;
  const memo = ctx.pass("cover:order", () => new Map<Element, boolean>());
  const orderOf = (node: Element): number =>
    onTop && inOrder(node, memo) ? placeIn(index, node) : -1;
  const after = orderOf(el);
  const resting = restOfRoot(index, el, root, rect, chain);

  if (resting !== null) {
    return restingHit(index, { el, root: resting.root }, rect, resting.rest, {
      after,
      ctx,
      deepest,
      glyphs,
      harmless,
      kin,
      onTop,
      seen,
    });
  }

  if (
    hitsIsland(index, deepest, inIsland(rect, deepest, ctx), {
      after: onTop ? placeIn(index, el) : -1,
      ctx,
      mixed: after === -1,
      self: { el, island: deepest },
      harmless,
      kin,
      glyphs,
      seen,
      skip: null,
      visual: !onTop,
    })
  ) {
    return true;
  }

  let reach = rect;

  for (let level = chain.length - 1; level >= 0; level -= 1) {
    const scroller = chain[level] ?? null;
    const outer = level === 0 ? null : (chain[level - 1] ?? null);

    if (scroller !== null && scroller === root) {
      reach = ownSweep(reach, scroller, ctx);

      const held = underSeal(index, el, { deepest, root: scroller }, rect, {
        ctx,
        harmless,
      });
      const rest = restRect(index, scroller, reach, outer);
      const range = reach;
      const overRoot = (spare: Harmless | null): Harmless | null =>
        onTop
          ? (node, ...facts) =>
              !overPinned(node, scroller, el, ctx) ||
              spare?.(node, ...facts) === true
          : spare;
      const swept = (spare: Harmless, path: boolean): boolean =>
        path
          ? !clearPath(
              index,
              { outer, reach: range, rests: harmless !== null, root: scroller },
              {
                after: -1,
                ctx,
                glyphs,
                harmless: overRoot(spare),
                kin,
                near: inIsland(rect, outer, ctx),
                seen,
                skip: scroller,
                visual: true,
              }
            )
          : hitsIsland(index, outer, sweptBy(scroller, range, outer, ctx), {
              after: -1,
              ctx,
              glyphs,
              place: inIsland(rect, outer, ctx),
              near: inIsland(rect, outer, ctx),
              harmless: (node, style, shadow, away, spill) =>
                hairline(node) || spare(node, style, shadow, away, spill),
              kin,
              seen,
              skip: scroller,
              visual: true,
            });

      if (opaqueWithin(el, scroller, rect, index)) {
        return false;
      }

      if (rest === null) {
        return swept(held, rooted);
      }

      const place = inIsland(rest, outer, ctx);

      return (
        hitsIsland(index, outer, place, {
          after: -1,
          at: rest,
          ctx,
          glyphs,
          harmless: rooted
            ? overRoot(harmless)
            : (node, style, shadow, away, spill, at) =>
                hairline(node) || held(node, style, shadow, away, spill, at),
          kin,
          near: place,
          place,
          seen,
          skip: scroller,
          visual: true,
        }) ||
        swept(
          (node, style, shadow, away, spill) =>
            !overPinned(node, scroller, el, ctx) ||
            held(node, style, shadow, away, spill),
          false
        )
      );
    }

    reach = carriedBy(scroller, el, reach, ctx);

    const behind = behindScreen(scroller);

    if (
      scroller !== null &&
      hitsIsland(index, outer, inIsland(reach, outer, ctx), {
        after: orderOf(scroller),
        ctx,
        glyphs,
        place: inIsland(rect, outer, ctx),
        near: inIsland(rect, outer, ctx),
        harmless: (node, style, shadow, away, spill, at) =>
          (!shadow &&
            spill === undefined &&
            style.content === "normal" &&
            scrollsClear(node, el, rect, chain.slice(level), index, ctx)) ||
          harmless?.(node, style, shadow, away, spill, at) === true ||
          behind(node, style),
        kin,
        seen,
        skip: scroller,
        visual: !onTop,
      })
    ) {
      return true;
    }
  }

  return false;
};

const overlapped = (
  el: Element,
  full: DOMRect,
  ctx: RuleContext,
  allowed: readonly Element[],
  onTop: boolean,
  given: Harmless | null,
  rooted: boolean,
  inner: boolean,
  spread: boolean,
  whole: boolean
): boolean => {
  const self = kinOf([el], inner, spread);
  const index = indexOf(ctx);
  const chain = chainOf(el, self, index);

  return lanesOf(chain, pinnedRootOf(self, index), index).some((lane) =>
    overlappedOn(
      lane,
      el,
      full,
      ctx,
      allowed,
      onTop,
      given,
      rooted,
      inner,
      spread,
      whole
    )
  );
};

const mightBeCovered = (
  el: Element,
  rect: DOMRect,
  ctx: RuleContext,
  allowed: readonly Element[] = [],
  harmless: Harmless | null = null,
  spread = false
): boolean =>
  overlapped(
    el,
    rect,
    ctx,
    allowed,
    false,
    harmless,
    true,
    false,
    spread,
    false
  );

const stirredBy = (el: Element, met: boolean, ctx: RuleContext): boolean => {
  STIR.on ||= met && arriving(el, indexOf(ctx));

  return met;
};

const underOthers = (
  el: Element,
  rect: DOMRect,
  ctx: RuleContext,
  harmless: Harmless,
  rooted: boolean,
  inner = false,
  spread = false,
  whole = false
): boolean =>
  stirredBy(
    el,
    overlapped(
      el,
      rect,
      ctx,
      [],
      false,
      (node, style, ...rest) => {
        if (scalesPaint(style)) {
          wakeOnSwell(node, el, ctx);
        }

        return harmless(node, style, ...rest);
      },
      rooted,
      inner,
      spread,
      whole
    ),
    ctx
  );

const textCovered = (el: Element, rect: DOMRect, ctx: RuleContext): boolean =>
  stirredBy(
    el,
    overlapped(el, rect, ctx, [], false, null, true, true, false, false),
    ctx
  );

const lazyBoxes = (ctx: RuleContext): readonly Element[] =>
  [...indexOf(ctx).lazy].filter(
    (el) => el.isConnected && getComputedStyle(el).contentVisibility === "auto"
  );

type Stretch = { box: Box; fore: Fore; el: Element; island: Island };

const heldClips = (
  { clips, el, island, style }: Paint,
  holder: Element | null,
  ctx: RuleContext
): readonly Clip[] => {
  const outer = clips.filter(
    (clip) => holder !== null && holdsFlat(clip.el, holder)
  );
  const cut = upTo(el, null).filter(
    (at) => getComputedStyle(at).clipPath !== "none"
  );
  const clipOf = (at: Element, x: boolean, y: boolean): Clip => ({
    box: inIsland(at.getBoundingClientRect(), island, ctx),
    el: at,
    held: true,
    x,
    y,
  });

  return [
    ...outer,
    ...(holder === el && CLIPPING.has(style.display)
      ? [
          clipOf(
            el,
            style.overflowX !== "visible",
            style.overflowY !== "visible"
          ),
        ]
      : []),
    ...cut.map((at) => clipOf(at, true, true)),
  ];
};

const stretchedBy = (
  paint: Paint,
  index: Index,
  ctx: RuleContext
): Stretch[] => {
  const { el, hosts, island } = paint;

  if (
    !hosts ||
    !ownText(el) ||
    !mayPlacePseudos(el, ctx) ||
    drawnPseudo(el) ||
    index.pinned.some((pin) => pin.el === el) ||
    isInert(el)
  ) {
    return [];
  }

  const holder = holderOf(el, "absolute");

  if (island !== null && (holder === null || !holdsFlat(island, holder))) {
    return [];
  }

  const clips = heldClips(paint, holder, ctx);

  return PSEUDOS.flatMap((pseudo): Stretch[] => {
    const style = getComputedStyle(el, pseudo);
    const area =
      style.pointerEvents === "none" || style.position === "fixed"
        ? null
        : reachFrom(el, pseudo);

    if (area === null) {
      return [];
    }

    const box = clipped(inIsland(area, island, ctx), clips);

    return empty(box)
      ? []
      : [{ box, el, fore: { last: pseudo === "::after", style }, island }];
  });
};

const stretchesOf = (ctx: RuleContext): readonly Stretch[] =>
  ctx.pass("cover:stretches", () => {
    const index = indexOf(ctx);

    return index.paints.flatMap((paint) => stretchedBy(paint, index, ctx));
  });

const underStretch = (
  el: Element,
  rect: DOMRect,
  ctx: RuleContext,
  allowed: readonly Element[]
): boolean => {
  const stretches = stretchesOf(ctx);

  const index = indexOf(ctx);

  if (stretches.length === 0 || index.pinned.some((pin) => pin.el === el)) {
    return false;
  }

  const island = chainOf(el, kinOf([el], false, false), index).at(-1) ?? null;
  const box = inIsland(rect, island, ctx);

  return stretches.some(
    (stretch) =>
      stretch.island === island &&
      meets(stretch.box, box) &&
      !allowed.includes(stretch.el) &&
      !holdsFlat(stretch.el, el) &&
      !holdsFlat(el, stretch.el) &&
      !beforeEither(stretch, { el, fore: null })
  );
};

const mightBeHidden = (
  el: Element,
  rect: DOMRect,
  ctx: RuleContext,
  allowed: readonly Element[] = []
): boolean =>
  overlapped(el, rect, ctx, allowed, true, null, true, false, false, false) ||
  underStretch(el, rect, ctx, allowed);

export type { Harmless, Layer };
export {
  drawnPseudo,
  paintedPseudos,
  sealsUp,
  stirAnew,
  quietIn,
  stirs,
  coverHolds,
  drawnBox,
  coverNow,
  coverReads,
  freed,
  freeOf,
  homeRect,
  besideVeils,
  dialogOpen,
  isVeil,
  layersAt,
  lazyBoxes,
  mightBeCovered,
  mightBeHidden,
  opensBehind,
  inkOver,
  outOfReach,
  pageSides,
  reachStop,
  shutBox,
  pagePainters,
  pinnedRoots,
  outOfPlace,
  slidAlone,
  stanceOf,
  sweepsClear,
  prepareCover,
  textCovered,
  textRects,
  projectInto,
  pseudoReach,
  hazeOver,
  slides,
  underOthers,
  tilted,
  upright,
  uncharted,
  tapsShut,
  veiled,
  veilsSpeech,
  veilsMoved,
  viewFixed,
  viewportFlow,
  withCover,
  roversOver,
};
