import { accessibleName, labelsOf } from "../core/accname";
import { hasPrefix } from "../core/affix";
import { roleOf } from "../core/aria";
import {
  besideVeils,
  dialogOpen,
  coverHolds,
  coverNow,
  mightBeHidden,
  outOfReach,
  prepareCover,
  tapsShut,
  viewportFlow,
  withCover,
} from "../core/cover";
import { DOC } from "../core/doc";
import {
  cutAway,
  describe,
  isDisabled,
  isInert,
  isInvisible,
  isUnexposed,
  probeControl,
  tagOf,
  visuallyHidden,
} from "../core/dom";
import {
  attrOf,
  checkVisibilityOf,
  closestOf,
  flatClosestOf,
  domIdOf,
  firstChildOf,
  flatParentOf,
  hasAttrOf,
  isClobbered,
  isElementNode,
  isTextNode,
  matchesOf,
  nextSiblingOf,
  parentOf,
} from "../core/el";
import { reachOfPseudo } from "../core/fills";
import { glidesFor } from "../core/glide";
import { pageHeight, pageLift } from "../core/held-page";
import {
  canClip,
  CONTAINED,
  escapeOf,
  holds,
  holdsAbsolute,
} from "../core/holds";
import { hoverPoints } from "../core/hover";
import { OUT_OF_FLOW, WEB_PROTOCOLS, LAYOUTS, PSEUDOS } from "../core/keywords";
import { recheckLater, remeasureLater } from "../core/later";
import { leadingNumber, pixelsOf } from "../core/number";
import { paintsBefore } from "../core/order";
import { mayHavePseudos } from "../core/pseudo";
import { CHANGED_REASON } from "../core/reasons";
import { code, note } from "../core/sheet";
import { mayResize, skippedIn } from "../core/skipped";
import { cutToClips, tapSize } from "../core/tap-area";
import { discOf, spotsIn, tapsOn } from "../core/taps";
import type { Spot, Taps } from "../core/taps";
import { WIN } from "../core/win";
import type {
  CardCopy,
  Data,
  Evidence,
  Finding,
  Fix,
  Issue,
  Mark,
  Rule,
  RuleContext,
  SheetRow,
  Target,
  TargetSize,
} from "../types";

const RULE_ID = "target";

type Entry = {
  el: Element;
  x: number;
  y: number;
  w: number;
  h: number;
  sw: number;
  sh: number;
  lines: readonly Box[] | undefined;
  frame: Element | null | undefined;
  clear: boolean | undefined;
  usable: boolean | undefined;
  rect: DOMRect;
  reading: Reading;
  sx: number;
  sy: number;
  alive: boolean | undefined;
  href?: string | null;
  named?: string;
  clips?: Element[];
  peeks?: boolean;
  grows: boolean;
  section: Element | undefined;
};

type Live = (t: Entry) => boolean;

type Box = { x: number; y: number; w: number; h: number };

type Line = { band: Box | null; beside: number; stacked: boolean };

type Seen = { top: number; bottom: number };

type Bucket = Entry | Entry[];

type Grid = Map<number, Map<number, Bucket>>;

type Equivalents = {
  hrefs: Map<string, Entry[]>;
  links: Map<string, Entry[]>;
  names: Map<string, Entry[]>;
};

type Step = Generator<number | undefined, undefined, undefined>;

type Reason = { rank: number; text: string };

type Soft = Reason | null;

type Hit = { other: Entry; reason: Soft; scrolls?: boolean; taps: Taps };

type Memo = {
  cover: object;
  frames: Map<Element, Spot>;
  mark: Mark;
  findings: Finding[];
  target: Target;
  size: TargetSize | undefined;
};

type Asked = Map<string, Map<Element, Element>>;

type State = {
  asked: Asked;
  memo: Memo | null;
  root: Element;
  byEl: Map<Element, Entry>;
  grid: Grid;
  indexes: Map<number, Equivalents>;
  scrollX: number;
  scrollY: number;
  vw: number;
  vh: number;
};

type Damage = { boxes: Box[]; reread: Set<Element>; budget: number };

type Area = { findings: Finding[]; owners: readonly Element[] };

type Spec = {
  limit: number;
  level: "aa" | "aaa";
  wcag: string;
  spacing: boolean;
  preset?: "wcag" | "platform";
};

const TARGETS =
  'a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="link"], [role="checkbox"], [role="radio"], [role="switch"], [role="tab"], [role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="option"], [role="slider"]';

const TARGET_TAGS: ReadonlySet<string> = new Set([
  "a",
  "button",
  "input",
  "select",
  "textarea",
  "summary",
]);

const TURNED_OFF = '[aria-disabled="true" i]';

const INLINE = new Set([
  "inline",
  "inline-block",
  "inline-flex",
  "inline-grid",
]);

const FLOWING = new Set([...INLINE, "contents"]);

const ATOMS = new Set(["inline-block", "inline-flex", "inline-grid"]);

const CLIPPING = new Set(["hidden", "clip"]);
const SCROLLING = new Set(["auto", "scroll"]);
const RIGHT_TO_LEFT = new Set(["vertical-rl", "sideways-rl"]);
const PIXELS = /(?<px>-?[\d.]+)px/u;
const MATRIX = /^matrix\((?<values>[^)]*)\)$/u;
const DEGREES = /^(?<deg>-?[\d.e+-]+)deg$/u;
const FLAT = 1e-6;
const FRAMES = new Set(["fixed", "sticky"]);
const NATIVE_BOX = new Set(["checkbox", "radio"]);
const NATIVE_DEFAULT = new Set([
  "checkbox",
  "date",
  "datetime-local",
  "email",
  "file",
  "month",
  "number",
  "password",
  "radio",
  "range",
  "search",
  "tel",
  "text",
  "time",
  "url",
  "week",
]);
const UNSKINNED = new Set(["file"]);
const NATIVE_FACE = new Set(["button", "submit", "reset", "color", "file"]);

const AA_SIZE = 24;
const DECIDE_WEIGHT = 32;
const AAA_SIZE = 44;
const CELL = 48;
const WALK_BATCH = 32;
const ROUND = 0.05;

const BAND = 0.5;
const TEXT_MIN = 2;
const PROSE_LIMIT = 1500;
const ROW_LIMIT = 160;
const NORMAL_LEADING = 1.2;
const NATIVE_MIN = 12;
const NATIVE_MAX = 16;

const REGION_LIMIT = 4000;
const BOX_LIMIT = 64;

const WHITESPACE = /\s+/gu;

const STATES = new WeakMap<RuleContext, State>();

const FIRM = 1;
const LOOSE = 2;

const AROUND: Reason = {
  rank: 0,
  text: "it sits inside a larger target, so a near miss can press that one instead",
};

const SAME_PLACE: Reason = {
  rank: 1,
  text: "the target next to it goes to the same place, so the two may count as one",
};

const WRAP: Reason = {
  rank: 2,
  text: "it or the target next to it wraps onto several lines, and WCAG measures a wrapped target as if it sat on one line",
};

const RUN: Reason = {
  rank: 3,
  text: "it runs straight into the link next to it as one piece of link text, so the inline exception may apply",
};

const BESIDE_NAMED: Reason = {
  rank: 4,
  text: "the element next to it has a role but no tabindex and no pointer cursor, so it may not be a target",
};

const format = (value: number): string =>
  Math.abs(value - Math.round(value)) < ROUND
    ? String(Math.round(value))
    : value.toFixed(1);

const under = (entry: Entry, limit: number): boolean =>
  entry.sw < limit - ROUND || entry.sh < limit - ROUND;

const meets = (entry: Entry, limit: number): boolean => !under(entry, limit);

const frameOf = (
  el: Element,
  cache: Map<Element, Element | null>
): Element | null => {
  const chain: Element[] = [];
  let found: Element | null = null;

  for (
    let node: Element | null = el;
    node && node !== DOC.body(document);
    node = parentOf(node)
  ) {
    const known = cache.get(node);

    if (known !== undefined) {
      found = known;
      break;
    }

    chain.push(node);

    if (FRAMES.has(getComputedStyle(node).position)) {
      found = node;
      break;
    }
  }

  for (const node of chain) {
    cache.set(node, found);
  }

  return found;
};

type Run = {
  aside: Element | null;
  length: number;
  quiet: boolean;
  seg: number;
};

type Prose = { runs: Run[]; segs: Map<Element, number>; full: boolean };

type Words = { same: number; quiet: number; other: number; long: boolean };

type Axis = {
  lo: number;
  hi: number;
  scrolls: boolean;
  moves: boolean;
  back: number;
  ahead: number;
};

type Linear = { a: number; b: number; c: number; d: number };

type Clip = { x: Axis | null; y: Axis | null; ox: number; oy: number };

type Edges = { left: number; top: number; right: number; bottom: number };

type Reading = {
  held: boolean;
  hits: number;
  blocks: Map<Element, Prose>;
  frames: Map<Element, Element | null>;
  clips: Map<Element, Clip | null>;
  floor: number | null;
  height: number;
  lift: number;
  unlocked: boolean;
  view: { height: number; left: number; right: number };
  width: number;
  sx: number;
  sy: number;
  pairs: Map<Element, readonly [Entry, Entry]>;
};

const look = (reading: Reading): void => {
  reading.sx = WIN.scrollX;
  reading.sy = WIN.scrollY;
};

const marginOf = (style: CSSStyleDeclaration): number => {
  const px = PIXELS.exec(style.overflowClipMargin ?? "")?.groups?.px;

  return px === undefined ? 0 : Math.max(0, Number(px));
};

const flexOf = (style: CSSStyleDeclaration): boolean =>
  style.display === "flex" || style.display === "inline-flex";

const flippedOf = (
  style: CSSStyleDeclaration,
  axis: "x" | "y",
  scroll: number
): boolean => {
  if (scroll !== 0) {
    return scroll < 0;
  }

  const inline = hasPrefix(style.writingMode, "horizontal") === (axis === "x");
  const reverse =
    flexOf(style) &&
    style.flexDirection === (inline ? "row-reverse" : "column-reverse");
  const start = inline
    ? style.direction === "rtl"
    : axis === "x" && RIGHT_TO_LEFT.has(style.writingMode);

  return start !== reverse;
};

const IDENTITY: Linear = { a: 1, b: 0, c: 0, d: 1 };

const times = (m: Linear, n: Linear): Linear => ({
  a: m.a * n.a + m.c * n.b,
  b: m.b * n.a + m.d * n.b,
  c: m.a * n.c + m.c * n.d,
  d: m.b * n.c + m.d * n.d,
});

const matrixOf = (transform: string): Linear | null => {
  if (transform === "none") {
    return IDENTITY;
  }

  const values = MATRIX.exec(transform)?.groups?.values;

  if (values === undefined) {
    return null;
  }

  const [a = 1, b = 0, c = 0, d = 1] = values.split(",").map(Number);

  return { a, b, c, d };
};

const scaleOf = (scale: string): Linear | null => {
  if (scale === "none" || scale === "") {
    return IDENTITY;
  }

  const [x = 1, y = x] = scale.split(" ").map(Number);

  return Number.isFinite(x) && Number.isFinite(y)
    ? { a: x, b: 0, c: 0, d: y }
    : null;
};

const rotateOf = (rotate: string): Linear | null => {
  if (rotate === "none" || rotate === "") {
    return IDENTITY;
  }

  const degrees = DEGREES.exec(rotate)?.groups?.deg;

  if (degrees === undefined) {
    return null;
  }

  const turn = (Number(degrees) * Math.PI) / 180;

  return {
    a: Math.cos(turn),
    b: Math.sin(turn),
    c: -Math.sin(turn),
    d: Math.cos(turn),
  };
};

const linearOf = (node: Element): Linear | null => {
  let total = IDENTITY;

  for (let at: Element | null = node; at; at = parentOf(at)) {
    const style = getComputedStyle(at);
    const rotate = rotateOf(style.rotate);
    const scale = scaleOf(style.scale);
    const transform = matrixOf(style.transform);

    if (rotate === null || scale === null || transform === null) {
      return null;
    }

    total = times(times(times(rotate, scale), transform), total);
  }

  return Math.abs(total.b) < FLAT && Math.abs(total.c) < FLAT ? total : null;
};

const STAYS = [0, 0] as const;
const ANYWHERE = [Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY] as const;

const cutOf = (
  lo: number,
  hi: number,
  moves: boolean,
  [back, ahead]: readonly [number, number] = STAYS
): Axis => ({
  ahead,
  back,
  hi,
  lo,
  moves,
  scrolls: false,
});

type Span = {
  near: number;
  far: number;
  outer: number;
  layout: number;
  inset: number;
  size: number;
  full: number;
  scroll: number;
};

const spanOf = (node: Element, rect: DOMRect, axis: "x" | "y"): Span => {
  const layout = hasLayout(node);

  if (axis === "x") {
    return {
      far: rect.right,
      full: node.scrollWidth,
      inset: node.clientLeft,
      layout: layout ? node.offsetWidth : 0,
      near: rect.left,
      outer: rect.width,
      scroll: node.scrollLeft,
      size: node.clientWidth,
    };
  }

  return {
    far: rect.bottom,
    full: node.scrollHeight,
    inset: node.clientTop,
    layout: layout ? node.offsetHeight : 0,
    near: rect.top,
    outer: rect.height,
    scroll: node.scrollTop,
    size: node.clientHeight,
  };
};

const axisOf = (
  overflow: string,
  style: CSSStyleDeclaration,
  axis: "x" | "y",
  node: Element,
  linear: Linear | null
): Axis | null => {
  const cuts = CLIPPING.has(overflow);

  if (
    !(cuts || SCROLLING.has(overflow)) ||
    node === DOC.documentElement(document) ||
    (!cuts && viewportFlow(node))
  ) {
    return null;
  }

  const span = spanOf(node, node.getBoundingClientRect(), axis);
  const moves = overflow !== "clip" && span.full > span.size + 1;

  if (linear === null || span.layout <= 0) {
    return cuts ? cutOf(span.near, span.far, moves, ANYWHERE) : null;
  }

  const sign = (axis === "x" ? linear.a : linear.d) < 0 ? -1 : 1;
  const scale = (sign * span.outer) / span.layout;
  const origin = sign > 0 ? span.near : span.far;
  const margin = overflow === "clip" ? marginOf(style) : 0;
  const ends = [
    origin + scale * (span.inset - margin),
    origin + scale * (span.inset + span.size + margin),
  ];
  const lo = Math.min(...ends);
  const hi = Math.max(...ends);

  const range = Math.max(0, span.full - span.size);
  const [first, last] = flippedOf(style, axis, span.scroll)
    ? [-range, 0]
    : [0, range];
  const shifts = [
    -scale * (first - span.scroll),
    -scale * (last - span.scroll),
  ];

  const back = Math.min(...shifts);
  const ahead = Math.max(...shifts);

  if (cuts) {
    return cutOf(lo, hi, moves, moves ? [back, ahead] : STAYS);
  }

  return {
    ahead,
    back,
    hi,
    lo,
    moves,
    scrolls: true,
  };
};

const clipOf = (node: Element, reading: Reading): Clip | null => {
  const known = reading.clips.get(node);

  if (known !== undefined) {
    return known;
  }

  const style = getComputedStyle(node);
  const open =
    (reading.unlocked && viewportFlow(node)) ||
    (!(CLIPPING.has(style.overflowX) || SCROLLING.has(style.overflowX)) &&
      !(CLIPPING.has(style.overflowY) || SCROLLING.has(style.overflowY)));
  const linear = open ? null : linearOf(node);
  const x = open ? null : axisOf(style.overflowX, style, "x", node, linear);
  const y = open ? null : axisOf(style.overflowY, style, "y", node, linear);
  const clip = x || y ? { ox: WIN.scrollX, oy: WIN.scrollY, x, y } : null;

  reading.clips.set(node, clip);

  return clip;
};

const clippersOf = (el: Element, reading: Reading): Element[] => {
  const clippers: Element[] = [];
  let escape = escapeOf(getComputedStyle(el));

  for (let node = flatParentOf(el); node; node = flatParentOf(node)) {
    const style = getComputedStyle(node);

    if (holds(escape, style)) {
      escape = escapeOf(style);

      if (clipOf(node, reading)) {
        clippers.push(node);
      }
    }
  }

  return clippers;
};

const windowOf = (
  axes: (Axis | null)[],
  from: number
): { lo: number; hi: number } | null => {
  const own = axes[from];

  if (!own) {
    return null;
  }

  let { lo, hi } = own;

  for (let at = from + 1; at < axes.length; at += 1) {
    const outer = axes[at];

    if (outer?.scrolls === true) {
      break;
    }

    if (outer) {
      lo = Math.max(lo, outer.lo);
      hi = Math.min(hi, outer.hi);
    }
  }

  return lo > hi ? null : { hi, lo };
};

const along = (axes: (Axis | null)[], start: number): number | null => {
  let at = start;

  for (let index = 0; index < axes.length; index += 1) {
    const axis = axes[index];

    if (axis?.scrolls === true) {
      const view = windowOf(axes, index);
      const lo = Math.max(at + axis.back, view?.lo ?? Infinity);
      const hi = Math.min(at + axis.ahead, view?.hi ?? -Infinity);

      if (lo > hi + ROUND) {
        return null;
      }

      at = Math.min(Math.max(at, lo), Math.max(lo, hi));
    } else if (axis && (at < axis.lo || at > axis.hi)) {
      return null;
    }
  }

  return at;
};

const reachedAt = (
  el: Element,
  rect: DOMRect,
  reading: Reading
): Edges | null => {
  const xs: (Axis | null)[] = [];
  const ys: (Axis | null)[] = [];

  for (const node of clippersOf(el, reading)) {
    const clip = clipOf(node, reading);

    if (clip) {
      xs.push(clip.x);
      ys.push(clip.y);
    }
  }

  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const cx = along(xs, x);
  const cy = along(ys, y);

  if (cx === null || cy === null) {
    return null;
  }

  return {
    bottom: rect.bottom + cy - y,
    left: rect.left + cx - x,
    right: rect.right + cx - x,
    top: rect.top + cy - y,
  };
};

const eligible = (el: Element, ctx: RuleContext): boolean =>
  !(
    ctx.isOwn(el) ||
    matchesOf(el, ":disabled") ||
    flatClosestOf(el, TURNED_OFF) !== null ||
    isUnexposed(el) ||
    isInvisible(el)
  );

const looseBox = (el: Element): Element | null => {
  const root = DOC.documentElement(document);
  let box: Element | null = null;
  let escape = "";

  for (
    let node: Element | null = el;
    node && node !== root;
    node = flatParentOf(node)
  ) {
    const style = getComputedStyle(node);

    if (holds(escape, style)) {
      escape = escapeOf(style);
      box = escape === "absolute" ? node : null;
    }
  }

  return box;
};

const parkedBelow = (el: Element, rect: Edges, reading: Reading): boolean => {
  if (reading.floor === null || rect.top + WIN.scrollY < reading.floor) {
    return false;
  }

  const box = looseBox(el);

  return (
    box !== null &&
    box.getBoundingClientRect().top + WIN.scrollY >= reading.floor - ROUND
  );
};

const outside = (
  el: Element,
  rect: Edges,
  frame: Element | null,
  reading: Reading
): boolean => {
  if (frame !== null && getComputedStyle(frame).position === "fixed") {
    return (
      rect.right <= reading.view.left ||
      rect.bottom <= 0 ||
      rect.left >= reading.view.right ||
      rect.top >= reading.view.height
    );
  }

  return (
    rect.right + WIN.scrollX <= 0 ||
    rect.bottom + WIN.scrollY + reading.lift <= 0 ||
    rect.left + WIN.scrollX >= reading.width ||
    rect.top + WIN.scrollY >= reading.height ||
    parkedBelow(el, rect, reading)
  );
};

const hangsIn = (el: Element, frame: Element): boolean => {
  for (
    let node: Element | null = el;
    node !== null && node !== frame;
    node = parentOf(node)
  ) {
    const holder = parentOf(node);

    if (
      getComputedStyle(node).position === "absolute" &&
      holder !== null &&
      !outOfReach(holder, holder.getBoundingClientRect())
    ) {
      return true;
    }
  }

  return false;
};

const parkedIn = (el: Element, rect: DOMRect, frame: Element | null): boolean =>
  frame !== null &&
  getComputedStyle(frame).position === "sticky" &&
  outOfReach(el, rect) &&
  hangsIn(el, frame);

const unreachable = (
  el: Element,
  rect: DOMRect,
  frame: Element | null,
  reading: Reading
): boolean => {
  const reach = reachedAt(el, rect, reading);

  return (
    reach === null ||
    outside(el, reach, frame, reading) ||
    cutAway(el) ||
    parkedIn(el, rect, frame)
  );
};

const holdsBlock = (el: Element): boolean => {
  for (let child = firstChildOf(el); child; child = nextSiblingOf(child)) {
    const { display } = getComputedStyle(child);

    if (!INLINE.has(display) && display !== "contents" && display !== "none") {
      return true;
    }
  }

  return false;
};

const linesOf = (el: Element, sx: number, sy: number): Box[] | undefined => {
  const rects = el.getClientRects();

  if (
    rects.length < 2 ||
    getComputedStyle(el).display !== "inline" ||
    holdsBlock(el)
  ) {
    return undefined;
  }

  const lines: Box[] = [];

  for (const rect of rects) {
    if (rect.width <= 0 || rect.height <= 0) {
      continue;
    }

    const y = rect.top + sy;
    const line = lines.find(
      (box) =>
        Math.abs(box.y - y) < BAND && Math.abs(box.h - rect.height) < BAND
    );

    if (line) {
      const right = Math.max(line.x + line.w, rect.right + sx);

      line.x = Math.min(line.x, rect.left + sx);
      line.w = right - line.x;
    } else {
      lines.push({ h: rect.height, w: rect.width, x: rect.left + sx, y });
    }
  }

  return lines.length > 1 ? lines : undefined;
};

const lacksSize = (img: HTMLImageElement, side: "height" | "width"): boolean =>
  (side === "width" ? img.offsetWidth : img.offsetHeight) === 0 ||
  (getComputedStyle(img).aspectRatio === "auto" &&
    typeof img.computedStyleMap === "function" &&
    String(img.computedStyleMap().get(side)) === "auto");

const DEFERRED = /^data-.*src/u;

const awaitsSource = (img: HTMLImageElement): boolean =>
  (img.currentSrc === "" || hasPrefix(img.currentSrc, "data:")) &&
  img.getAttributeNames().some((name) => DEFERRED.test(name));

const mayGrow = (el: Element, sw: number, sh: number): boolean =>
  (sw < AA_SIZE || sh < AA_SIZE) &&
  [...el.querySelectorAll("img")].some(
    (img) =>
      (!img.complete || awaitsSource(img)) &&
      checkVisibilityOf(img) &&
      ((sw < AA_SIZE && lacksSize(img, "width")) ||
        (sh < AA_SIZE && lacksSize(img, "height")))
  );

const readEntry = (
  el: Element,
  reading: Reading,
  ctx: RuleContext
): Entry | null => {
  if (!eligible(el, ctx)) {
    return null;
  }

  const rect = el.getBoundingClientRect();
  const { width, height } = rect;

  if (width <= 1 || height <= 1) {
    return null;
  }

  const { left, top } = rect;
  const { sx, sy } = reading;
  const lines = linesOf(el, sx, sy);

  const { h: sh, w: sw } = tapSize(
    el,
    {
      h: lines ? Math.max(...lines.map((line) => line.h)) : height,
      w: lines ? lines.reduce((sum, line) => sum + line.w, 0) : width,
      x: left,
      y: top,
    },
    TARGETS
  );

  const grows = mayGrow(el, sw, sh);

  if (grows && countOf(el) === 0) {
    return null;
  }

  return {
    alive: undefined,
    clear: undefined,
    el,
    frame: undefined,
    grows,
    h: height,
    lines,
    reading,
    rect,
    section: undefined,
    sh,
    sw,
    sx,
    sy,
    usable: undefined,
    w: width,
    x: left + sx,
    y: top + sy,
  };
};

const frameIn = (t: Entry): Element | null => {
  if (t.frame === undefined) {
    t.frame = frameOf(t.el, t.reading.frames);
  }

  return t.frame;
};

const rectOf = (t: Entry): DOMRect =>
  WIN.scrollX === t.sx && WIN.scrollY === t.sy
    ? t.rect
    : t.el.getBoundingClientRect();

const liveIn = (): Live => (t) => {
  t.alive ??= !unreachable(t.el, rectOf(t), frameIn(t), t.reading);

  return t.alive;
};

const hiddenBy = (
  el: Element,
  rect: DOMRect,
  ctx: RuleContext,
  allowed: readonly Element[] = []
): boolean => besideVeils(el, ctx, () => mightBeHidden(el, rect, ctx, allowed));

const clearOf = (t: Entry, ctx: RuleContext): boolean => {
  if (t.clear === undefined) {
    const clear = !hiddenBy(t.el, t.el.getBoundingClientRect(), ctx);

    t.reading.hits += 1;
    t.clear = clear;
  }

  return t.clear;
};

const mayCrop = (el: Element): boolean => {
  for (let node = flatParentOf(el); node !== null; node = flatParentOf(node)) {
    const style = getComputedStyle(node);

    if (
      style.clipPath !== "none" ||
      CONTAINED.test(style.contain) ||
      (style.contentVisibility ?? "visible") !== "visible"
    ) {
      return true;
    }
  }

  return false;
};

const openCenter = (t: Entry, ctx: RuleContext): boolean => {
  if (t.lines !== undefined) {
    return false;
  }

  const { height, left, top, width } = t.el.getBoundingClientRect();
  const spot = new DOMRect(
    left + (width - AAA_SIZE) / 2,
    top + (height - AAA_SIZE) / 2,
    AAA_SIZE,
    AAA_SIZE
  );

  return (
    Math.min(height, width) >= AAA_SIZE &&
    !mayCrop(t.el) &&
    !hiddenBy(t.el, spot, ctx)
  );
};

const usable = (t: Entry, ctx: RuleContext): boolean => {
  t.usable ??= clearOf(t, ctx) || openCenter(t, ctx);

  return t.usable;
};

const middleShows = (t: Entry, ctx: RuleContext): boolean => {
  if (clearOf(t, ctx)) {
    return true;
  }

  if (t.lines !== undefined) {
    return false;
  }

  const { height, left, top, width } = t.el.getBoundingClientRect();

  return !hiddenBy(
    t.el,
    new DOMRect(left + width / 4, top + height / 4, width / 2, height / 2),
    ctx
  );
};

const clearBeside = (t: Entry, other: Entry, ctx: RuleContext): boolean =>
  clearOf(t, ctx) ||
  !hiddenBy(t.el, t.el.getBoundingClientRect(), ctx, [other.el]);

const partBeside = (t: Entry, other: Entry): DOMRect | null => {
  if (t.lines !== undefined || other.lines !== undefined) {
    return null;
  }

  const own = rectOf(t);
  const all = rectOf(other);
  const x = own.left + own.width / 2;
  const y = own.top + own.height / 2;
  const reach = AA_SIZE / 2;
  const left = Math.max(all.left, x - reach);
  const top = Math.max(all.top, y - reach);
  const width = Math.min(all.right, x + reach) - left;
  const height = Math.min(all.bottom, y + reach) - top;

  return width > ROUND && height > ROUND
    ? new DOMRect(left, top, width, height)
    : null;
};

const openBeside = (t: Entry, other: Entry, ctx: RuleContext): boolean => {
  const part = clearOf(other, ctx) ? null : partBeside(t, other);

  return part === null
    ? clearBeside(other, t, ctx)
    : !hiddenBy(other.el, part, ctx, [t.el]);
};

const NO_ENTRIES: readonly Entry[] = [];

const EMPTY_COLUMN: ReadonlyMap<number, Bucket> = new Map();

const listOf = (bucket: Bucket | undefined): readonly Entry[] => {
  if (bucket === undefined) {
    return NO_ENTRIES;
  }

  return Array.isArray(bucket) ? bucket : [bucket];
};

const cellAt = (grid: Grid, cx: number, cy: number): readonly Entry[] =>
  listOf(grid.get(cx)?.get(cy));

const gridAdd = (grid: Grid, t: Entry): void => {
  const x0 = Math.floor((t.x - AA_SIZE) / CELL);
  const x1 = Math.floor((t.x + t.w + AA_SIZE) / CELL);
  const y0 = Math.floor((t.y - AA_SIZE) / CELL);
  const y1 = Math.floor((t.y + t.h + AA_SIZE) / CELL);

  for (let cx = x0; cx <= x1; cx += 1) {
    let column = grid.get(cx);

    if (!column) {
      column = new Map();
      grid.set(cx, column);
    }

    for (let cy = y0; cy <= y1; cy += 1) {
      const bucket = column.get(cy);

      if (bucket === undefined) {
        column.set(cy, t);
      } else if (Array.isArray(bucket)) {
        bucket.push(t);
      } else {
        column.set(cy, [bucket, t]);
      }
    }
  }
};

const unbucket = (column: Map<number, Bucket>, cy: number, t: Entry): void => {
  const bucket = column.get(cy);

  if (bucket === t) {
    column.delete(cy);
  } else if (Array.isArray(bucket)) {
    const at = bucket.indexOf(t);

    if (at !== -1) {
      bucket.splice(at, 1);
    }

    if (bucket.length === 0) {
      column.delete(cy);
    }
  }
};

const gridRemove = (grid: Grid, t: Entry): void => {
  const x0 = Math.floor((t.x - AA_SIZE) / CELL);
  const x1 = Math.floor((t.x + t.w + AA_SIZE) / CELL);
  const y0 = Math.floor((t.y - AA_SIZE) / CELL);
  const y1 = Math.floor((t.y + t.h + AA_SIZE) / CELL);

  for (let cx = x0; cx <= x1; cx += 1) {
    const column = grid.get(cx);

    if (column) {
      for (let cy = y0; cy <= y1; cy += 1) {
        unbucket(column, cy, t);
      }

      if (column.size === 0) {
        grid.delete(cx);
      }
    }
  }
};

const buildGrid = function* buildGrid(entries: Entry[], grid: Grid): Step {
  for (const t of entries) {
    gridAdd(grid, t);

    yield;
  }
};

const blockOf = (el: Element): Element | null => {
  let block = parentOf(el);

  while (block && FLOWING.has(getComputedStyle(block).display)) {
    block = parentOf(block);
  }

  return block;
};

const distanceToBox = (x: number, y: number, box: Box): number => {
  const dx = Math.max(box.x - x, 0, x - (box.x + box.w));
  const dy = Math.max(box.y - y, 0, y - (box.y + box.h));

  return Math.hypot(dx, dy);
};

const boxesOf = (t: Entry): readonly Box[] => t.lines ?? [t];

const centersOf = (t: Entry): Spot[] =>
  boxesOf(t).map((box) => ({ x: box.x + box.w / 2, y: box.y + box.h / 2 }));

const nearBox = (centers: readonly Spot[], boxes: readonly Box[]): boolean =>
  centers.some((center) =>
    boxes.some(
      (box) => distanceToBox(center.x, center.y, box) < AA_SIZE / 2 - ROUND
    )
  );

const nearCircle = (
  centers: readonly Spot[],
  circles: readonly Spot[]
): boolean =>
  centers.some((center) =>
    circles.some(
      (circle) =>
        Math.hypot(circle.x - center.x, circle.y - center.y) < AA_SIZE - ROUND
    )
  );

const touches = (
  centers: readonly Spot[],
  boxes: readonly Box[],
  circles: readonly Spot[]
): boolean => nearBox(centers, boxes) || nearCircle(centers, circles);

const reachOf = (t: Entry, other: Entry): number => {
  const boxes = boxesOf(other);
  const centers = centersOf(t);
  const circles = under(other, AA_SIZE) ? centersOf(other) : [];

  if (!touches(centers, boxes, circles)) {
    return 0;
  }

  return t.lines || (other.lines && !nearBox(centers, boxes)) ? LOOSE : FIRM;
};

const liveBoxesOf = (t: Entry): DOMRect[] =>
  t.lines === undefined
    ? [rectOf(t)]
    : t.lines.map(
        ({ h, w, x, y }) => new DOMRect(x - WIN.scrollX, y - WIN.scrollY, w, h)
      );

const LINKS = 'a[href], [role="link" i]';

const sameLine = (a: Box, b: Box): boolean =>
  Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) >= Math.min(a.h, b.h) / 2;

const insetOf = (el: Element, side: string): number => {
  const style = getComputedStyle(el);

  return (
    pixelsOf(style.getPropertyValue(`padding-${side}`)) +
    pixelsOf(style.getPropertyValue(`border-${side}-width`))
  );
};

const textLink = (el: Element): boolean =>
  matchesOf(el, LINKS) &&
  getComputedStyle(el).display === "inline" &&
  countOf(el) > 0;

const abuts = (t: Entry, other: Entry, a: Box, b: Box): boolean => {
  const [left, right, first, second] =
    a.x <= b.x ? [t.el, other.el, a, b] : [other.el, t.el, b, a];

  return (
    sameLine(a, b) &&
    second.x -
      (first.x + first.w) +
      insetOf(left, "right") +
      insetOf(right, "left") <=
      1
  );
};

const fragments = (t: Entry, other: Entry): boolean =>
  textLink(t.el) &&
  textLink(other.el) &&
  blockOf(t.el) === blockOf(other.el) &&
  boxesOf(t).some((a) => boxesOf(other).some((b) => abuts(t, other, a, b)));

const NOWHERE =
  /^(?:#!?|javascript:\s*(?:void\s*(?:0|\(\s*0?\s*\)))?[\s;]*)$/iu;

const PLACEHOLDER = "#";

const hrefOf = (el: Element): string | null => {
  if (!(el instanceof HTMLAnchorElement)) {
    return null;
  }

  return NOWHERE.test((attrOf(el, "href") ?? "").trim())
    ? PLACEHOLDER
    : el.href;
};

const nameOf = (el: Element): string => {
  const own = accessibleName(el);

  return own.unsure ? "" : own.name.trim().toLowerCase();
};

const ROW_LINKS = 3;

const inBlankRow = (el: Element): boolean => {
  const own = parentOf(el);
  const row = own?.childElementCount === 1 ? parentOf(own) : own;

  return (
    row !== null &&
    row.childElementCount >= ROW_LINKS &&
    [...row.children].every((item) => {
      const link = item.childElementCount === 1 ? item.children[0] : item;

      return (
        link !== undefined &&
        hrefOf(link) === PLACEHOLDER &&
        nameOf(link) === ""
      );
    })
  );
};

const sameDestination = (t: Entry, other: Entry): boolean => {
  const href = hrefOf(t.el);

  if (href === null || href === "" || href !== hrefOf(other.el)) {
    return false;
  }

  if (href !== PLACEHOLDER) {
    return true;
  }

  const names = [nameOf(t.el), nameOf(other.el)];

  return names.includes("") ? !inBlankRow(t.el) : names[0] === names[1];
};

const POINTED = new WeakMap<Element, boolean>();

const pointsAtRest = (el: Element, ctx: RuleContext): boolean => {
  const points = getComputedStyle(el).cursor === "pointer";

  if (points && POINTED.get(el) === false && hoverPoints(el, ctx)) {
    return false;
  }

  POINTED.set(el, points);

  return points;
};

const onlyNamed = (el: Element, ctx: RuleContext): boolean =>
  !hasAttrOf(el, "tabindex") &&
  !hasAttrOf(el, "onclick") &&
  !pointsAtRest(el, ctx);

const mayIgnoreClicks = (el: Element, ctx: RuleContext): boolean =>
  !TARGET_TAGS.has(el.localName) &&
  !matchesOf(el, '[role="option"]') &&
  onlyNamed(el, ctx) &&
  closestOf(el, "[aria-activedescendant]") === null;

const softOf = (
  t: Entry,
  other: Entry,
  reach: number,
  ctx: RuleContext
): Soft => {
  if (other.el.contains(t.el)) {
    return AROUND;
  }

  if (fragments(t, other)) {
    return RUN;
  }

  if (reach === LOOSE) {
    return WRAP;
  }

  if (sameDestination(t, other)) {
    return SAME_PLACE;
  }

  return mayIgnoreClicks(other.el, ctx) ? BESIDE_NAMED : null;
};

const clipsOf = (t: Entry): Element[] => {
  t.clips ??= clippersOf(t.el, t.reading);

  return t.clips;
};

const within = (axis: Axis | null, at: number, offset: number): boolean =>
  axis === null ||
  (at >= axis.lo + offset - ROUND && at <= axis.hi + offset + ROUND);

const SEEN_TOGETHER = 0;
const NEVER_TOGETHER = 1;
const MAYBE_TOGETHER = 2;

const cutBy = (box: Box, { ox, oy, x, y }: Clip): Box[] => {
  const left = Math.max(box.x, x === null ? box.x : x.lo + ox);
  const top = Math.max(box.y, y === null ? box.y : y.lo + oy);
  const right = Math.min(box.x + box.w, x === null ? Infinity : x.hi + ox);
  const bottom = Math.min(box.y + box.h, y === null ? Infinity : y.hi + oy);

  return right > left && bottom > top
    ? [{ h: bottom - top, w: right - left, x: left, y: top }]
    : [];
};

const seenThrough = (clips: readonly Clip[], { x, y }: Spot): boolean =>
  clips.every(
    (clip) => within(clip.x, x, clip.ox) && within(clip.y, y, clip.oy)
  );

const clipsBeside = (t: Entry, other: Entry): Clip[] => {
  const shared = new Set(clipsOf(other));

  return clipsOf(t).flatMap((node) => {
    const clip = shared.has(node) ? null : clipOf(node, t.reading);

    return clip ? [clip] : [];
  });
};

const hitOf = (t: Entry, other: Entry): Spot => {
  const [center = { x: t.x + t.w / 2, y: t.y + t.h / 2 }] = centersOf(t);
  let box: Box = other;
  let gap = Infinity;

  for (const next of boxesOf(other)) {
    const distance = distanceToBox(center.x, center.y, next);

    if (distance < gap) {
      gap = distance;
      box = next;
    }
  }

  const x = Math.min(Math.max(center.x, box.x), box.x + box.w);
  const y = Math.min(Math.max(center.y, box.y), box.y + box.h);

  return { x: (center.x + x) / 2, y: (center.y + y) / 2 };
};

const STILL: Spot = { x: 0, y: 0 };

const carried = (el: Element, clippers: readonly Element[]): boolean => {
  const last = clippers.at(-1) ?? el;

  for (
    let node: Element | null = el;
    node && node !== last;
    node = flatParentOf(node)
  ) {
    const { transform, translate } = getComputedStyle(node);

    if (transform !== "none" || translate !== "none") {
      return true;
    }
  }

  return false;
};

const peeksOut = (t: Entry): boolean => {
  if (t.peeks === undefined) {
    const clips = clipsOf(t).flatMap((node) => clipOf(node, t.reading) ?? []);
    let shown = boxesOf(t);

    for (const clip of clips) {
      shown = shown.flatMap((box) => cutBy(box, clip));
    }

    t.peeks =
      shown.length > 0 &&
      clips.every(({ x, y }) => x?.scrolls !== true && y?.scrolls !== true) &&
      !outside(t.el, rectOf(t), frameIn(t), t.reading) &&
      !cutAway(t.el) &&
      !carried(t.el, clipsOf(t));
  }

  return t.peeks;
};

const shiftsOf = ([clip]: readonly Clip[]): Spot[] => {
  const xs = [clip?.x?.back ?? 0, clip?.x?.ahead ?? 0];
  const ys = [clip?.y?.back ?? 0, clip?.y?.ahead ?? 0];

  return xs.flatMap((x) => ys.map((y) => ({ x, y })));
};

const movedBy = <T extends Spot>(spots: readonly T[], { x, y }: Spot): T[] =>
  spots.map((spot) => ({ ...spot, x: spot.x + x, y: spot.y + y }));

type Pair = {
  t: Entry;
  other: Entry;
  own: readonly Clip[];
  theirs: readonly Clip[];
};

const boxesMeet = (pair: Pair, a: Spot, b: Spot): boolean => {
  let boxes = movedBy(boxesOf(pair.other), b);

  for (const clip of pair.theirs) {
    boxes = boxes.flatMap((box) => cutBy(box, clip));
  }

  return nearBox(
    movedBy(centersOf(pair.t), a).filter((at) => seenThrough(pair.own, at)),
    boxes
  );
};

const circlesMeet = (pair: Pair, a: Spot, b: Spot): boolean =>
  under(pair.other, AA_SIZE) &&
  nearCircle(
    movedBy(centersOf(pair.t), a).filter((at) => seenThrough(pair.own, at)),
    movedBy(centersOf(pair.other), b).filter((at) =>
      seenThrough(pair.theirs, at)
    )
  );

const alwaysMeet = (pair: Pair): boolean =>
  pair.t.lines === undefined &&
  pair.other.lines === undefined &&
  pair.own.length <= 1 &&
  pair.theirs.length <= 1 &&
  [boxesMeet, circlesMeet].some((meet) =>
    shiftsOf(pair.own).every((a) =>
      shiftsOf(pair.theirs).every((b) => meet(pair, a, b))
    )
  );

const meetsNow = (pair: Pair): boolean =>
  boxesMeet(pair, STILL, STILL) || circlesMeet(pair, STILL, STILL);

type Lane = { from: number; side: "x" | "y"; to: number };

type Stretch = { across: number; from: number; to: number };

const lanesOf = ({ ox, oy, x, y }: Clip): Lane[] => [
  ...(x === null
    ? []
    : [{ from: x.lo + ox, side: "x", to: x.hi + ox } as const]),
  ...(y === null
    ? []
    : [{ from: y.lo + oy, side: "y", to: y.hi + oy } as const]),
];

const boxOn = (el: Element): Box => {
  const { height, left, top, width } = el.getBoundingClientRect();

  return { h: height, w: width, x: left + WIN.scrollX, y: top + WIN.scrollY };
};

const stretchOf = ({ h, w, x, y }: Box, { side }: Lane): Stretch =>
  side === "x"
    ? { across: y, from: x, to: x + w }
    : { across: x, from: y, to: y + h };

const fillsLane = (box: Box, lane: Lane): boolean => {
  const { from, to } = stretchOf(box, lane);

  return to - from >= Math.max(AA_SIZE * 2, lane.to - lane.from - AA_SIZE);
};

const alongLane = (box: Box, { from, side, to }: Lane): Box =>
  side === "x"
    ? { ...box, w: to - from, x: from }
    : { ...box, h: to - from, y: from };

const PRESSABLE = { opacityProperty: true, visibilityProperty: true } as const;

const targetsUnder = (slide: Element, t: Entry, lane: Lane): Box[] =>
  [slide, ...slide.querySelectorAll(TARGETS)]
    .filter(
      (el) =>
        matchesOf(el, TARGETS) &&
        !isDisabled(el) &&
        !isInert(el) &&
        checkVisibilityOf(el, PRESSABLE) &&
        getComputedStyle(el).pointerEvents !== "none"
    )
    .map(boxOn)
    .filter((box) => nearBox(centersOf(t), [alongLane(box, lane)]));

const paddedUpTo = (
  node: Element,
  strip: Element,
  side: "Bottom" | "Left" | "Right" | "Top"
): number => {
  let room = 0;

  for (let at: Element | null = node; at; at = flatParentOf(at)) {
    const s = getComputedStyle(at);

    if (at !== node) {
      room += leadingNumber(s[`padding${side}`]);
    }

    if (at === strip) {
      break;
    }

    room += Math.max(0, leadingNumber(s[`margin${side}`]));
  }

  return room;
};

const reachAcross = (t: Entry, boxes: readonly Box[], lane: Lane): number => {
  const far = Math.max(
    ...centersOf(t).flatMap(({ x, y }) =>
      boxes.map((box) => distanceToBox(x, y, alongLane(box, lane)))
    )
  );

  return Math.sqrt(Math.max(0, (AA_SIZE / 2 - ROUND) ** 2 - far ** 2));
};

const trackOf = (
  node: Element,
  strip: Element,
  lane: Lane,
  first: number
): { from: number; to: number } => {
  const flat = lane.side === "x";
  const style = getComputedStyle(strip);
  const scrolls =
    node === strip || SCROLLING.has(flat ? style.overflowX : style.overflowY);

  if (!scrolls) {
    const parts = [node, ...node.children].map((part) =>
      stretchOf(boxOn(part), lane)
    );

    return {
      from:
        Math.min(...parts.map(({ from }) => from)) -
        paddedUpTo(node, strip, flat ? "Left" : "Top"),
      to:
        Math.max(...parts.map(({ to }) => to)) +
        paddedUpTo(node, strip, flat ? "Right" : "Bottom"),
    };
  }

  const own = stretchOf(boxOn(strip), lane);
  const shift = flat ? strip.scrollLeft : strip.scrollTop;
  const long = flat ? strip.scrollWidth : strip.scrollHeight;

  return shift < 0 || first < own.from - shift - 1
    ? { from: own.to - shift - long, to: own.to - shift }
    : { from: own.from - shift, to: own.from - shift + long };
};

const alwaysUnder = (
  t: Entry,
  boxes: readonly Box[],
  { lane, node, strip }: { lane: Lane; node: Element; strip: Element }
): boolean => {
  const reach = reachAcross(t, boxes, lane);
  const row = boxes
    .map((box) => stretchOf(box, lane))
    .toSorted((a, b) => a.from - b.from);
  const first = row[0]?.from ?? 0;
  const track = trackOf(node, strip, lane, first);
  let last = first;
  let gap = 0;

  for (const { from, to } of row) {
    gap = Math.max(gap, from - last);
    last = Math.max(last, to);
  }

  return centersOf(t).every((spot) => {
    const at = spot[lane.side];

    return (
      gap <= Math.min(reach, at - lane.from) + Math.min(reach, lane.to - at) &&
      at >= lane.from + first - track.from - reach &&
      at <= lane.to - (track.to - last) + reach
    );
  });
};

const ridesAlong = (kid: Element, lane: Lane): boolean => {
  const { position } = getComputedStyle(kid);

  return (
    fillsLane(boxOn(kid), lane) ||
    !(OUT_OF_FLOW.has(position) || position === "sticky")
  );
};

const followsOn = (kids: readonly Element[], lane: Lane): boolean => {
  const slides = kids
    .map(boxOn)
    .filter((box) => fillsLane(box, lane))
    .map((box) => stretchOf(box, lane));

  return (
    Math.max(...slides.map(({ from }) => from)) >=
    Math.min(...slides.map(({ to }) => to)) - 1
  );
};

const carouselAt = (
  t: Entry,
  other: Entry,
  strip: Element,
  lane: Lane
): boolean | null => {
  if (!fillsLane(boxOn(other.el), lane)) {
    return null;
  }

  for (
    let node = flatParentOf(other.el);
    node && strip.contains(node);
    node = flatParentOf(node)
  ) {
    const kids = [...node.children];

    if (followsOn(kids, lane)) {
      const boxes = kids
        .filter((kid) => ridesAlong(kid, lane))
        .flatMap((kid) => targetsUnder(kid, t, lane));

      return alwaysUnder(t, boxes, { lane, node, strip });
    }
  }

  return null;
};

const underCarousel = (t: Entry, other: Entry): boolean | null => {
  const shared = new Set(clipsOf(t));

  for (const strip of clipsOf(other)) {
    const clip = shared.has(strip) ? null : clipOf(strip, t.reading);
    const answers =
      clip === null
        ? []
        : lanesOf(clip).flatMap(
            (lane) => carouselAt(t, other, strip, lane) ?? []
          );

    if (answers.length > 0) {
      return answers.every(Boolean);
    }
  }

  return null;
};

const togetherAt = (t: Entry, other: Entry): number => {
  const own = clipsBeside(t, other);
  const theirs = clipsBeside(other, t);
  const pair = { other, own, t, theirs };

  const atSlides = theirs.length > 0 ? underCarousel(t, other) : null;

  if (atSlides !== null) {
    return atSlides ? SEEN_TOGETHER : NEVER_TOGETHER;
  }

  if (
    [...own, ...theirs].some(
      ({ x, y }) => x?.moves === true || y?.moves === true
    )
  ) {
    if (alwaysMeet(pair)) {
      return SEEN_TOGETHER;
    }

    return seenThrough([...own, ...theirs], hitOf(t, other))
      ? MAYBE_TOGETHER
      : NEVER_TOGETHER;
  }

  return meetsNow(pair) ? SEEN_TOGETHER : NEVER_TOGETHER;
};

const PRESSED = [
  "a[href]",
  "button",
  "summary",
  ...["button", "link", "menuitem", "option", "tab"].map(
    (role) => `[role="${role}" i]`
  ),
].join(", ");

const TOGGLES = [
  'input[type="checkbox" i]',
  'input[type="radio" i]',
  ...["checkbox", "menuitemcheckbox", "menuitemradio", "radio", "switch"].map(
    (role) => `[role="${role}" i]`
  ),
].join(", ");

const GOES = 'a[href], [role="link" i], [role="tab" i]';

const PANEL = '[role="tabpanel" i]';

const inPanelOf = (el: Element, tab: Element): boolean => {
  const panel = closestOf(el, PANEL);

  if (panel === null || panel === tab || !tab.contains(panel)) {
    return false;
  }

  const box = panel.getBoundingClientRect();
  const all = tab.getBoundingClientRect();
  const { height, width, x, y } = el.getBoundingClientRect();
  const [across, down] = [x + width / 2, y + height / 2];
  const reach = AA_SIZE / 2;

  return (
    Math.max(across - reach, all.left) >= box.left - ROUND &&
    Math.min(across + reach, all.right) <= box.right + ROUND &&
    Math.max(down - reach, all.top) >= box.top - ROUND &&
    Math.min(down + reach, all.bottom) <= box.bottom + ROUND
  );
};

const around = (t: Entry, other: Entry, ctx: RuleContext): boolean =>
  other.el.contains(t.el) &&
  !inPanelOf(t.el, other.el) &&
  (!matchesOf(t.el, TOGGLES) || matchesOf(other.el, GOES)) &&
  Math.max(other.w - t.w, other.h - t.h) >= AA_SIZE * 2 &&
  matchesOf(other.el, PRESSED) &&
  !mayIgnoreClicks(other.el, ctx) &&
  !sameDestination(t, other) &&
  getComputedStyle(t.el).pointerEvents !== "none";

const unrelated = (t: Entry, other: Entry, ctx: RuleContext): boolean =>
  !other.el.isConnected ||
  frameIn(other) !== frameIn(t) ||
  (other.el.contains(t.el) && !around(t, other, ctx)) ||
  t.el.contains(other.el);

const unlaid = (t: Entry, other: Entry): boolean => {
  const section = skippedIn(t.el);

  if (section === null || section.contains(other.el) || !mayResize(section)) {
    return false;
  }

  t.section = section;

  return true;
};

const adrift = (t: Entry, other: Entry): boolean =>
  unlaid(t, other) || unlaid(other, t);

const NEARBY = discOf(AA_SIZE / 2);

const tapsBeside = (t: Entry, other: Entry, ctx: RuleContext): Taps => {
  const small = under(other, AA_SIZE) ? centersOf(other) : [];

  if (
    nearCircle(centersOf(t), small) &&
    getComputedStyle(other.el).pointerEvents !== "none"
  ) {
    return "free";
  }

  const spots = liveBoxesOf(t).flatMap(({ height, left, top, width }) =>
    liveBoxesOf(other).flatMap((box) =>
      spotsIn({ x: left + width / 2, y: top + height / 2 }, NEARBY, box)
    )
  );
  const taps = tapsOn(t.el, other.el, spots, ctx);

  return taps === "none" && (t.lines ?? other.lines) !== undefined
    ? "unsure"
    : taps;
};

const EDGES = [-1 / 8, 1 / 8] as const;

const closeWhenCut = (t: Entry, other: Entry): boolean => {
  if (t.lines !== undefined || other.lines !== undefined) {
    return false;
  }

  const own = rectOf(t);
  const box = rectOf(other);
  const small = under(other, AA_SIZE);
  const spot = { x: box.left + box.width / 2, y: box.top + box.height / 2 };

  return EDGES.every((across) =>
    EDGES.every((down) => {
      const x = own.left + own.width * (1 / 2 + across);
      const y = own.top + own.height * (1 / 2 + down);
      const dx = Math.max(box.left - x, 0, x - box.right);
      const dy = Math.max(box.top - y, 0, y - box.bottom);

      return (
        Math.hypot(dx, dy) < AA_SIZE / 2 - ROUND ||
        (small && Math.hypot(x - spot.x, y - spot.y) < AA_SIZE - ROUND)
      );
    })
  );
};

const clearPair = (
  t: Entry,
  { other, taps }: Pick<Hit, "other" | "taps">,
  ctx: RuleContext
): boolean =>
  taps === "free" &&
  (clearBeside(t, other, ctx) ||
    (closeWhenCut(t, other) && middleShows(t, ctx))) &&
  openBeside(t, other, ctx);

type Meeting = { taps: Taps; together: number };

const takesPointer = (el: Element, pseudo?: string): boolean =>
  getComputedStyle(el, pseudo).pointerEvents !== "none";

const untouchable = ({ el }: Entry): boolean =>
  !takesPointer(el) &&
  takesPointer(DOC.body(document)) &&
  !PSEUDOS.some((pseudo) => takesPointer(el, pseudo)) &&
  ![...el.querySelectorAll("*")].some((part) => takesPointer(part));

const meetingOf = (
  t: Entry,
  other: Entry,
  live: Live,
  ctx: RuleContext
): Meeting => {
  const taps =
    (live(other) || peeksOut(other)) && !untouchable(other) && !adrift(t, other)
      ? tapsBeside(t, other, ctx)
      : "none";

  return {
    taps,
    together: taps === "none" ? NEVER_TOGETHER : togetherAt(t, other),
  };
};

const laidSince = ({ el, section }: Entry): boolean =>
  section !== undefined && skippedIn(el) !== section;

const conflictOf = (
  t: Entry,
  grid: Grid,
  live: Live,
  ctx: RuleContext
): Hit | null => {
  const seen = new Set<Entry>([t]);
  let unsure: Hit | null = null;
  let soft: Hit | null = null;

  for (const center of centersOf(t)) {
    for (const other of cellAt(
      grid,
      Math.floor(center.x / CELL),
      Math.floor(center.y / CELL)
    )) {
      const reach = seen.has(other) ? 0 : reachOf(t, other);

      if (reach === 0 || unrelated(t, other, ctx)) {
        continue;
      }

      seen.add(other);

      if (spreadsAbove(t, other, ctx)) {
        continue;
      }

      const { taps, together } = meetingOf(t, other, live, ctx);

      if (together !== NEVER_TOGETHER) {
        const reason = softOf(t, other, reach, ctx);

        if (reason !== null) {
          soft =
            soft === null || reason.rank > (soft.reason?.rank ?? 0)
              ? { other, reason, taps }
              : soft;
        } else if (together === MAYBE_TOGETHER) {
          unsure ??= { other, reason, scrolls: true, taps };
        } else if (clearPair(t, { other, taps }, ctx)) {
          return { other, reason, taps };
        } else {
          unsure ??= { other, reason, taps };
        }
      }
    }
  }

  return unsure ?? soft;
};

const MUTED = "script, style, template, title, desc";

const ARIA_HIDDEN = '[aria-hidden="true" i]';

const NO_WORDS: Words = { long: false, other: 0, quiet: 0, same: 0 };

const shows = (style: CSSStyleDeclaration): boolean =>
  style.visibility === "visible" && pixelsOf(style.fontSize) > 0;

const countOf = (node: Node): number =>
  (node.textContent ?? "").replace(WHITESPACE, "").length;

const offPage = (el: Element): boolean => {
  const rect = el.getBoundingClientRect();

  return rect.right + WIN.scrollX <= 0 || rect.bottom + WIN.scrollY <= 0;
};

const asideOf = (
  node: Element,
  boxes: ReadonlySet<Element>,
  block: Element
): Element | null => {
  for (let at: Element | null = node; at && at !== block; at = parentOf(at)) {
    if (boxes.has(at)) {
      return at;
    }
  }

  return null;
};

const inAtom = (el: Element, block: Element): boolean => {
  for (let node = parentOf(el); node && node !== block; node = parentOf(node)) {
    const { display } = getComputedStyle(node);

    if (display !== "inline" && display !== "contents") {
      return true;
    }
  }

  return false;
};

const proseOf = (block: Element): Prose => {
  const prose: Prose = { full: false, runs: [], segs: new Map() };
  const asides = new Set<Element>();
  let seg = 0;
  let budget = PROSE_LIMIT;
  const filter: NodeFilter = {
    acceptNode: (node) => {
      budget -= 1;

      if (budget < 0) {
        prose.full = true;

        return NodeFilter.FILTER_REJECT;
      }

      if (isTextNode(node)) {
        return NodeFilter.FILTER_ACCEPT;
      }

      if (!isElementNode(node)) {
        return NodeFilter.FILTER_REJECT;
      }

      if (matchesOf(node, TARGETS)) {
        prose.segs.set(node, seg);

        return NodeFilter.FILTER_REJECT;
      }

      if (node.localName === "br") {
        seg += 1;

        return NodeFilter.FILTER_REJECT;
      }

      if (matchesOf(node, MUTED)) {
        return NodeFilter.FILTER_REJECT;
      }

      const style = getComputedStyle(node);

      if (style.display === "contents") {
        return NodeFilter.FILTER_SKIP;
      }

      if (style.display === "none") {
        return NodeFilter.FILTER_REJECT;
      }

      if (!INLINE.has(style.display) && !inAtom(node, block)) {
        if (OUT_OF_FLOW.has(style.position) || style.float !== "none") {
          asides.add(node);

          return visuallyHidden(node) || offPage(node)
            ? NodeFilter.FILTER_REJECT
            : NodeFilter.FILTER_SKIP;
        }

        seg += 1;

        return NodeFilter.FILTER_REJECT;
      }

      return visuallyHidden(node)
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_SKIP;
    },
  };
  const walker = DOC.createTreeWalker(
    document,
    block,
    NodeFilter.SHOW_ELEMENT + NodeFilter.SHOW_TEXT,
    filter
  );

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const length = countOf(node);
    const parent = parentOf(node);

    if (length > 0 && parent && shows(getComputedStyle(parent))) {
      const aside = asides.size > 0 ? asideOf(parent, asides, block) : null;

      prose.runs.push({
        aside,
        length,
        quiet: closestOf(parent, ARIA_HIDDEN) !== null,
        seg: aside === null ? seg : -1,
      });
    }
  }

  return prose;
};

const lineBoxOf = (style: CSSStyleDeclaration): number => {
  const height = leadingNumber(style.lineHeight);

  return Number.isNaN(height)
    ? pixelsOf(style.fontSize) * NORMAL_LEADING
    : height;
};

const lineItemOf = (el: Element): Element | null => {
  if (INLINE.has(getComputedStyle(el).display)) {
    return el;
  }

  let item: Element | null = null;

  for (
    let node = parentOf(el);
    node && ATOMS.has(getComputedStyle(node).display);
    node = parentOf(node)
  ) {
    item = node;
  }

  return item;
};

const fitsLine = (item: Element): boolean => {
  const parent = parentOf(item);

  return (
    parent !== null &&
    item.getBoundingClientRect().height <=
      lineBoxOf(getComputedStyle(parent)) + ROUND
  );
};

const clearsLines = (aside: Element | null, item: Element): boolean => {
  if (aside === null || getComputedStyle(aside).float === "none") {
    return false;
  }

  const a = aside.getBoundingClientRect();
  const b = item.getBoundingClientRect();

  return (
    getComputedStyle(item).writingMode === "horizontal-tb" &&
    (a.bottom <= b.top + ROUND || a.top >= b.bottom - ROUND)
  );
};

const inlineText = (el: Element, blocks: Map<Element, Prose>): Words => {
  const item = lineItemOf(el);

  if (!item) {
    return NO_WORDS;
  }

  const block = blockOf(item);

  if (!block || (closestOf(block, TARGETS) && !matchesOf(el, LINKS))) {
    return NO_WORDS;
  }

  const prose = blocks.get(block) ?? proseOf(block);
  let seg: number | undefined;

  blocks.set(block, prose);

  for (
    let node: Element | null = el;
    node && node !== block && seg === undefined;
    node = parentOf(node)
  ) {
    seg = prose.segs.get(node);
  }

  if (prose.full) {
    return { ...NO_WORDS, long: true };
  }

  if (seg === undefined) {
    return NO_WORDS;
  }

  const words: Words = { ...NO_WORDS };

  for (const run of prose.runs) {
    if (run.seg !== seg) {
      words.other += clearsLines(run.aside, item) ? 0 : run.length;
    } else if (run.quiet) {
      words.quiet += run.length;
    } else {
      words.same += run.length;
    }
  }

  if (item !== el && !fitsLine(item)) {
    return {
      ...words,
      other: words.other + words.same + words.quiet,
      quiet: 0,
      same: 0,
    };
  }

  return words;
};

const rowOf = (el: Element): Element | null => {
  const item = INLINE.has(getComputedStyle(el).display) ? blockOf(el) : el;
  const row = item ? parentOf(item) : null;

  return row && LAYOUTS.has(getComputedStyle(row).display) ? item : null;
};

const itemIn = (node: Node, row: Element): Node => {
  let item = node;

  for (
    let parent = parentOf(node);
    parent && parent !== row;
    parent = parentOf(parent)
  ) {
    if (getComputedStyle(parent).display !== "contents") {
      item = parent;
    }
  }

  return item;
};

const seenOf = (node: Node, item: Node): Seen | null => {
  let top = Number.NEGATIVE_INFINITY;
  let bottom = Number.POSITIVE_INFINITY;

  if (node === item) {
    return { bottom, top };
  }

  for (let el = parentOf(node); el; el = el === item ? null : parentOf(el)) {
    const style = getComputedStyle(el);

    if (
      OUT_OF_FLOW.has(style.position) ||
      style.getPropertyValue("-webkit-line-clamp") === "1"
    ) {
      return null;
    }

    if (CLIPPING.has(style.overflowY)) {
      const rect = el.getBoundingClientRect();

      top = Math.max(top, rect.top);
      bottom = Math.min(bottom, rect.bottom);
    }
  }

  return { bottom, top };
};

const stackOn = (line: Line, seen: Seen | null, rect: DOMRect): void => {
  const mid = (rect.top + rect.bottom) / 2;

  if (!seen || mid <= seen.top || mid >= seen.bottom) {
    return;
  }

  const band = { h: rect.height, w: rect.width, x: rect.left, y: rect.top };

  line.band ??= band;
  line.stacked ||= !sameLine(line.band, band);
};

const besideText = (t: Entry, item: Element): boolean => {
  const row = parentOf(item);
  const box = rectOf(t);
  const middle = (box.top + box.bottom) / 2;
  let budget = ROW_LIMIT;
  let length = 0;

  if (row === null) {
    return false;
  }

  const walker = DOC.createTreeWalker(
    document,
    row,
    NodeFilter.SHOW_ELEMENT + NodeFilter.SHOW_TEXT,
    {
      acceptNode: (node) => {
        budget -= 1;

        if (budget < 0 || node === item) {
          return NodeFilter.FILTER_REJECT;
        }

        if (isTextNode(node)) {
          return NodeFilter.FILTER_ACCEPT;
        }

        if (!isElementNode(node) || matchesOf(node, `${TARGETS}, ${MUTED}`)) {
          return NodeFilter.FILTER_REJECT;
        }

        const { display } = getComputedStyle(node);

        if (display === "contents") {
          return NodeFilter.FILTER_SKIP;
        }

        return display === "none" || visuallyHidden(node)
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_SKIP;
      },
    }
  );
  const range = DOC.createRange(document);
  const items = new Map<Node, Line>();

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const count = countOf(node);
    const parent = parentOf(node);
    const style = count > 0 && parent ? getComputedStyle(parent) : null;

    if (style && shows(style)) {
      const key = itemIn(node, row);
      const line = items.get(key) ?? { band: null, beside: 0, stacked: false };
      const seen = seenOf(node, key);
      let beside = false;

      items.set(key, line);
      range.selectNodeContents(node);

      for (const rect of range.getClientRects()) {
        if (rect.width <= 0) {
          continue;
        }

        const mid = (rect.top + rect.bottom) / 2;

        stackOn(line, seen, rect);

        beside ||=
          t.sh <= Math.max(lineBoxOf(style), rect.height) + ROUND &&
          ((mid >= box.top && mid <= box.bottom) ||
            (middle >= rect.top && middle <= rect.bottom));
      }

      if (beside) {
        line.beside += count;
      }
    }
  }

  for (const line of items.values()) {
    if (!line.stacked) {
      length += line.beside;
    }
  }

  return length >= TEXT_MIN;
};

const SET_MIN = 3;

const isBlank = (node: Node): boolean =>
  isElementNode(node)
    ? (node.textContent ?? "").trim() === "" ||
      getComputedStyle(node).display === "none"
    : !isTextNode(node) || node.data.trim() === "";

const keepsOrder = (node: Node): boolean =>
  !isElementNode(node) || getComputedStyle(node).order === "0";

const isLive = (el: Element): boolean => {
  const target = matchesOf(el, TARGETS) ? el : el.querySelector(TARGETS);

  return target !== null && !isInvisible(target) && !isDisabled(target);
};

const flanked = (row: readonly Node[], set: readonly Element[]): boolean => {
  const at = set.map((el) => row.indexOf(el));
  const start = Math.min(...at);
  const end = Math.max(...at);
  const worded = row.flatMap((node, index) => (isBlank(node) ? [] : [index]));

  return (
    !row.every(keepsOrder) ||
    (worded.some((index) => index > start) &&
      worded.some((index) => index < end))
  );
};

const inSet = (item: Element): boolean => {
  if (!isBlank(item)) {
    return false;
  }

  const { height, width } = item.getBoundingClientRect();
  const row = parentOf(item);
  const alike = [...(row?.children ?? [])].filter((other) => {
    const rect = other.getBoundingClientRect();

    return (
      Math.abs(rect.width - width) <= ROUND &&
      Math.abs(rect.height - height) <= ROUND &&
      isBlank(other) &&
      isLive(other)
    );
  });

  return (
    alike.length >= SET_MIN && !flanked([...(row?.childNodes ?? [])], alike)
  );
};

const rowText = (t: Entry): boolean => {
  const item = rowOf(t.el);

  return item !== null && besideText(t, item) && !inSet(item);
};

const wrapText = (t: Entry): boolean => {
  const item = rowOf(t.el);
  const row = item ? parentOf(item) : null;

  if (!row) {
    return false;
  }

  const style = getComputedStyle(row);
  let length = 0;

  if (style.flexWrap === "nowrap") {
    return false;
  }

  for (const node of row.childNodes) {
    if (isTextNode(node)) {
      length += countOf(node);
    }
  }

  return length >= TEXT_MIN && shows(style);
};

const UA_PROBES = new WeakMap<Document, Map<string, string>>();

const hasLayout = (el: Element): el is HTMLElement => "offsetWidth" in el;

const sizeOf = (el: Element): string =>
  hasLayout(el) ? `${el.offsetWidth}x${el.offsetHeight}` : "";

const faceOf = (el: Element): string => {
  const style = getComputedStyle(el);

  return [
    style.borderTopStyle,
    style.borderTopWidth,
    style.borderTopLeftRadius,
    style.paddingTop,
    style.paddingLeft,
    style.backgroundColor,
  ].join(" ");
};

const probe = (
  el: Element,
  fontSize: string,
  read: (control: Element) => string
): string => {
  const doc = el.ownerDocument;
  const known = UA_PROBES.get(doc) ?? new Map<string, string>();
  const type = attrOf(el, "type") ?? "";
  const key = `${read === sizeOf}:${el.localName}:${type}:${fontSize}`;
  const cached = known.get(key);

  UA_PROBES.set(doc, known);

  if (cached !== undefined) {
    return cached;
  }

  const value = probeControl(
    doc,
    el.localName,
    (control) => {
      control.setAttribute("type", type);

      if (hasLayout(control)) {
        control.style.fontSize = fontSize;
      }
    },
    read
  );

  known.set(key, value);

  return value;
};

const nativeDefault = (t: Entry): boolean => {
  if (!(t.el instanceof HTMLInputElement) || !NATIVE_DEFAULT.has(t.el.type)) {
    return false;
  }

  const style = getComputedStyle(t.el);

  if (style.appearance !== "auto" && !UNSKINNED.has(t.el.type)) {
    return false;
  }

  if (
    NATIVE_BOX.has(t.el.type) &&
    !(
      t.sw >= NATIVE_MIN &&
      t.sw <= NATIVE_MAX &&
      t.sh >= NATIVE_MIN &&
      t.sh <= NATIVE_MAX
    )
  ) {
    return false;
  }

  return sizeOf(t.el) === probe(t.el, style.fontSize, sizeOf);
};

const NATIVE_BORDERS = new Set(["outset", "inset", "groove", "ridge"]);

const looksUnstyled = (el: Element): boolean => {
  const style = getComputedStyle(el);
  const face =
    el instanceof HTMLButtonElement ||
    el instanceof HTMLSelectElement ||
    (el instanceof HTMLInputElement && NATIVE_FACE.has(el.type));

  return (
    face &&
    style.appearance === "auto" &&
    (NATIVE_BORDERS.has(style.borderTopStyle) ||
      faceOf(el) === probe(el, style.fontSize, faceOf))
  );
};

const UNTURNED = ["clip-path", "filter", "rotate", "scale", "transform"];

const SHIFT_ONLY = "matrix(1, 0, 0, 1, ";

const isTurned = (style: CSSStyleDeclaration): boolean =>
  UNTURNED.some((name) => {
    const value = style.getPropertyValue(name);

    return (
      value !== "none" &&
      !(
        name === "transform" &&
        style.animationName === "none" &&
        hasPrefix(value, SHIFT_ONLY)
      )
    );
  });

const takesClicks = (style: CSSStyleDeclaration): boolean =>
  style.content !== "none" &&
  style.content !== "normal" &&
  style.display !== "none" &&
  style.position === "absolute" &&
  style.pointerEvents !== "none";

const holdsArea = (outer: Box, inner: Box): boolean =>
  outer.x <= inner.x + ROUND &&
  outer.y <= inner.y + ROUND &&
  outer.x + outer.w >= inner.x + inner.w - ROUND &&
  outer.y + outer.h >= inner.y + inner.h - ROUND;

const areaOf = (el: Element): Box => {
  const { height, width, x, y } = el.getBoundingClientRect();

  return { h: height, w: width, x, y };
};

const cutsOwnPseudos = (el: Element): boolean => {
  const style = getComputedStyle(el);

  return (
    style.overflowY === "hidden" && canClip(el, style) && holdsAbsolute(style)
  );
};

const pseudoAreas = (el: Element): (Box | null)[] =>
  (["::before", "::after"] as const).flatMap((pseudo) => {
    const style = getComputedStyle(el, pseudo);

    if (!takesClicks(style)) {
      return [];
    }

    if (isTurned(style)) {
      return cutsOwnPseudos(el) ? [] : [null];
    }

    const area = cutToClips(
      el,
      reachOfPseudo(el, "absolute", style),
      "absolute"
    );

    if (style.visibility === "visible" && !hasPrefix(style.zIndex, "-")) {
      return [area];
    }

    return holdsArea(areaOf(el), area) ? [] : [null];
  });

const enlargedByPseudo = (el: Element): boolean =>
  pseudoAreas(el).some((area) => area === null || !holdsArea(areaOf(el), area));

const spillsOut = (el: Element, own: Box): boolean =>
  el.getClientRects().length > 1 ||
  [...el.querySelectorAll("*")].some((kid) => {
    const area = areaOf(kid);

    return (
      (area.w > 0 && area.h > 0 && !holdsArea(own, area)) ||
      pseudoAreas(kid).some((more) => more === null || !holdsArea(own, more))
    );
  });

const grownArea = (el: Element): Box | null => {
  const own = areaOf(el);
  let area = own;

  if (spillsOut(el, own)) {
    return null;
  }

  for (const added of pseudoAreas(el)) {
    if (added === null) {
      return null;
    }

    const x = Math.min(area.x, added.x);
    const y = Math.min(area.y, added.y);

    area = {
      h: Math.max(area.y + area.h, added.y + added.h) - y,
      w: Math.max(area.x + area.w, added.x + added.w) - x,
      x,
      y,
    };
  }

  const centered =
    Math.abs(area.x * 2 + area.w - own.x * 2 - own.w) < BAND &&
    Math.abs(area.y * 2 + area.h - own.y * 2 - own.h) < BAND;

  return centered && !holdsArea(own, area) ? area : null;
};

const stillSmall = (t: Entry, limit: number, ctx: RuleContext): Box | null => {
  const area = mayHavePseudos(t.el, ctx) ? grownArea(t.el) : null;

  return area !== null && Math.min(area.w, area.h) < limit - BAND ? area : null;
};

const spreadOf = (el: Element, limit: number): Box | null => {
  const own = areaOf(el);
  const middle = {
    h: limit,
    w: limit,
    x: own.x + (own.w - limit) / 2,
    y: own.y + (own.h - limit) / 2,
  };

  return (
    pseudoAreas(el).find(
      (area) =>
        area !== null &&
        Math.min(area.w, area.h) >= limit - ROUND &&
        (holdsArea(area, own) || holdsArea(area, middle))
    ) ?? null
  );
};

const spreadsOver = (el: Element, limit: number): boolean =>
  spreadOf(el, limit) !== null;

const sharesSpace = (a: Box, b: Box): boolean =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

const underPseudo = (el: Element, own: Box): boolean => {
  for (
    let node = parentOf(el);
    node !== null && node !== DOC.body(document);
    node = parentOf(node)
  ) {
    if (
      pseudoAreas(node).some((area) => area === null || sharesSpace(area, own))
    ) {
      return true;
    }
  }

  return false;
};

const spreadsAbove = (t: Entry, other: Entry, ctx: RuleContext): boolean => {
  if (
    !mayHavePseudos(t.el, ctx) ||
    pseudoAreas(other.el).length > 0 ||
    !paintsBefore(other.el, t.el)
  ) {
    return false;
  }

  const area = spreadOf(t.el, AA_SIZE);

  return (
    area !== null &&
    !hiddenBy(t.el, new DOMRect(area.x, area.y, area.w, area.h), ctx) &&
    !underPseudo(t.el, area)
  );
};

const leavesRoom = (area: Box, taken: Box, limit: number): boolean => {
  const right = taken.x + taken.w;
  const bottom = taken.y + taken.h;
  const wide = Math.max(taken.x - area.x, area.x + area.w - right);
  const tall = Math.max(taken.y - area.y, area.y + area.h - bottom);
  const need = limit - ROUND;

  return (wide >= need && area.h >= need) || (tall >= need && area.w >= need);
};

const sharesSpread = (t: Entry, other: Entry, limit: number): boolean =>
  !other.el.contains(t.el) &&
  !t.el.contains(other.el) &&
  pseudoAreas(t.el).some(
    (area) =>
      area !== null &&
      [areaOf(other.el), ...pseudoAreas(other.el)].some(
        (taken) => taken === null || !leavesRoom(area, taken, limit)
      )
  );

const mayEnlarge = (el: Element, ctx: RuleContext): boolean =>
  tagOf(el).includes("-") || el.shadowRoot !== null || mayHavePseudos(el, ctx);

const push = (map: Map<string, Entry[]>, key: string, entry: Entry): void => {
  const list = map.get(key);

  if (list) {
    list.push(entry);
  } else {
    map.set(key, [entry]);
  }
};

const webLink = (el: Element): el is HTMLAnchorElement => {
  if (!(el instanceof HTMLAnchorElement) || !WEB_PROTOCOLS.has(el.protocol)) {
    return false;
  }

  const raw = (attrOf(el, "href") ?? "").trim();

  return raw !== "" && !hasPrefix(raw, "#");
};

const addTo = (out: Equivalents, limit: number, other: Entry): void => {
  if (webLink(other.el)) {
    push(out.links, other.el.href, other);
  }

  if (meets(other, limit)) {
    other.href ??= hrefOf(other.el);

    if (other.href !== null) {
      push(out.hrefs, other.href, other);
    }

    if (other.named === undefined) {
      const theirs = accessibleName(other.el);

      other.named = theirs.unsure ? "" : theirs.name.toLowerCase();
    }

    if (other.named !== "") {
      push(out.names, other.named, other);
    }
  }
};

const pull = (map: Map<string, Entry[]>, key: string, entry: Entry): void => {
  const list = map.get(key);
  const at = list?.indexOf(entry) ?? -1;

  if (list && at !== -1) {
    list.splice(at, 1);
  }
};

const unindex = (out: Equivalents, other: Entry): void => {
  if (webLink(other.el)) {
    pull(out.links, other.el.href, other);
  }

  if (other.href !== undefined && other.href !== null) {
    pull(out.hrefs, other.href, other);
  }

  if (other.named !== undefined && other.named !== "") {
    pull(out.names, other.named, other);
  }
};

const buildEquivalents = function* buildEquivalents(
  entries: Iterable<Entry>,
  limit: number,
  out: Equivalents
): Step {
  for (const other of entries) {
    addTo(out, limit, other);

    yield;
  }
};

const apart = (t: Entry, other: Entry): boolean =>
  other !== t && !other.el.contains(t.el) && !t.el.contains(other.el);

const parkedAbove = (t: Entry): boolean => {
  const frame = frameIn(t);
  const { bottom, left, right } = rectOf(t);
  const { view } = t.reading;

  return (
    bottom <= 0 &&
    bottom > -view.height &&
    right > view.left &&
    left < view.right &&
    frame !== null &&
    getComputedStyle(frame).position === "fixed" &&
    frame.getBoundingClientRect().width * 2 > view.right - view.left
  );
};

const pinnedOut = (t: Entry): boolean => {
  const { reading } = t;
  const { height, left, right } = reading.view;
  const frame = frameIn(t);
  const column = frame === null ? null : parentOf(frame);
  const reach = reachedAt(t.el, rectOf(t), reading);

  if (
    frame === null ||
    column === null ||
    reach === null ||
    column === DOC.body(document) ||
    getComputedStyle(frame).position !== "fixed" ||
    (reach.bottom > 0 && reach.top < height) ||
    reach.right <= left ||
    reach.left >= right ||
    cutAway(t.el)
  ) {
    return false;
  }

  const own = frame.getBoundingClientRect();
  const place = column.getBoundingClientRect();

  return (
    own.height > height &&
    place.height > height &&
    Math.abs(own.left - place.left) <= 1 &&
    Math.abs(own.right - place.right) <= 1
  );
};

const overlaps = (a: DOMRect, b: DOMRect): boolean =>
  Math.min(a.right, b.right) - Math.max(a.left, b.left) >= 1 &&
  Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) >= 1;

const slidesIn = (slide: Element, track: Element, frame: DOMRect): boolean => {
  const own = slide.getBoundingClientRect();
  const inView = new Set(
    [...track.children]
      .map((kid) => kid.getBoundingClientRect())
      .filter(
        ({ height, top, width }) =>
          height > 0 &&
          width > 0 &&
          Math.abs(top - own.top) <= 1 &&
          Math.abs(width - own.width) <= 1
      )
      .map((rect) => overlaps(rect, frame))
  );

  return inView.size === 2;
};

const strengthOf = (el: Element): number => {
  const { opacity, visibility } = getComputedStyle(el);

  return visibility === "visible" ? Number(opacity) : 0;
};

const alikeSlides = (a: Element, b: Element): boolean =>
  a.localName === b.localName &&
  (a.classList.length === 0
    ? b.classList.length === 0
    : [...a.classList].some((name) => b.classList.contains(name)));

const linksElsewhere = (el: Element, href: string): boolean => {
  const links = [
    ...(el.matches("a[href]") ? [el] : []),
    ...el.querySelectorAll("a[href]"),
  ];

  return (
    links.length > 0 &&
    links.every((link) => !webLink(link) || link.href !== href)
  );
};

const takesTurns = (slide: Element, track: Element, href: string): boolean => {
  if (
    isClobbered(track) ||
    track.children.length < 2 ||
    track.children.length > MAX_SLIDES
  ) {
    return false;
  }

  const own = slide.getBoundingClientRect();
  const others = [...track.children].filter((kid) => {
    if (kid === slide || !alikeSlides(kid, slide)) {
      return false;
    }

    const { left, top, width } = kid.getBoundingClientRect();

    return (
      Math.abs(left - own.left) <= 1 &&
      Math.abs(top - own.top) <= 1 &&
      Math.abs(width - own.width) <= 1 &&
      linksElsewhere(kid, href)
    );
  });

  const seen = [slide, ...others].map(strengthOf);

  return (
    others.length > 0 &&
    seen.some((strength) => strength > 0) &&
    (seen.includes(0) || seen.every((strength) => strength < 1))
  );
};

const onTrack = (t: Entry, small: Entry): boolean => {
  const tracks: { slide: Element; track: Element }[] = [];
  let slide = t.el;

  for (let at = flatParentOf(t.el); at !== null; at = flatParentOf(at)) {
    if (isClobbered(at)) {
      return false;
    }

    if (
      webLink(t.el) &&
      !slide.contains(small.el) &&
      takesTurns(slide, at, t.el.href)
    ) {
      return true;
    }

    const { overflowX, transform, translate } = getComputedStyle(at);

    if (overflowX !== "visible" && tracks.length > 0) {
      const frame = at.getBoundingClientRect();

      if (
        tracks.some(
          (each) =>
            !each.slide.contains(small.el) &&
            slidesIn(each.slide, each.track, frame)
        )
      ) {
        return true;
      }
    }

    if (
      transform !== "none" ||
      (translate !== undefined && translate !== "none")
    ) {
      tracks.push({ slide, track: at });
    }

    slide = at;
  }

  return false;
};

const returning =
  (live: Live, small: Entry): Live =>
  (t) =>
    live(t) || parkedAbove(t) || onTrack(t, small);

const equivalentTo = (
  t: Entry,
  index: Equivalents,
  live: Live
): Entry | null => {
  const href = hrefOf(t.el);
  const twins = href === null ? undefined : index.hrefs.get(href);

  if (twins === undefined && index.names.size === 0) {
    return null;
  }

  const back = returning(live, t);
  const own = accessibleName(t.el);
  const name = own.unsure ? "" : own.name.toLowerCase();

  if (name === "" && href === PLACEHOLDER && inBlankRow(t.el)) {
    return null;
  }

  const linked = twins?.find(
    (other) =>
      apart(t, other) &&
      (href !== PLACEHOLDER ||
        name === "" ||
        other.named === "" ||
        other.named === name) &&
      back(other)
  );

  if (linked !== undefined || name === "") {
    return linked ?? null;
  }

  return (
    index.names.get(name)?.find((other) => apart(t, other) && back(other)) ??
    null
  );
};

type Fold = {
  state: "closed" | "folded" | "open";
  width: number;
  y: number;
};

type Same = "maybe" | "no" | "yes";

type Twin = { link: WeakRef<Element>; same: Same; seal: string };

type Folds = {
  alike: WeakMap<Element, Twin | null>;
  links: WeakMap<Element, Fold>;
  rested: number | null;
  twins: WeakMap<Element, Twin | null>;
};

const FOLDS = new WeakMap<RuleContext, Folds>();

const PINNED = /^(?:fixed|sticky)$/u;

const pinOf = (el: Element, ctx: RuleContext): Element | null => {
  const pins = ctx.slice(
    "target:pins",
    (): Map<Element, Element | null> => new Map()
  );

  const known = pins.get(el);

  if (known !== undefined) {
    return known;
  }

  let pin: Element | null = el;

  while (pin !== null && !PINNED.test(getComputedStyle(pin).position)) {
    pin = flatParentOf(pin);
  }

  pins.set(el, pin);

  return pin;
};

const foldsOf = (ctx: RuleContext): Folds => {
  const folds: Folds = FOLDS.get(ctx) ?? {
    alike: new WeakMap<Element, Twin | null>(),
    links: new WeakMap<Element, Fold>(),
    rested: null,
    twins: new WeakMap<Element, Twin | null>(),
  };

  FOLDS.set(ctx, folds);

  return folds;
};

type Memory = "alike" | "twins";

const sealOf = (el: Element, twin: Element, memory: Memory): string =>
  memory === "twins"
    ? String(hrefOf(el) === hrefOf(twin))
    : [hrefOf(el) ?? "", hrefOf(twin) ?? "", nameOf(el)].join(" ");

const sawOpen = (
  t: Entry,
  twin: Entry,
  same: Same,
  memory: Memory,
  ctx: RuleContext
): void => {
  const { links, [memory]: twins } = foldsOf(ctx);

  if (twins.get(t.el) === null) {
    return;
  }

  twins.set(t.el, {
    link: new WeakRef(twin.el),
    same,
    seal: sealOf(t.el, twin.el, memory),
  });

  links.set(twin.el, {
    state: "open",
    width: WIN.innerWidth,
    y: Math.min(links.get(twin.el)?.y ?? Infinity, WIN.scrollY),
  });
};

const FULLY_SHOWN = {
  opacityProperty: true,
  visibilityProperty: true,
} as const;

const inHeader = (link: Element, fold: Fold, ctx: RuleContext): boolean => {
  const pin = pinOf(link, ctx);

  if (pin === null || !checkVisibilityOf(pin, FULLY_SHOWN)) {
    return false;
  }

  return (
    fold.state === "folded" ||
    pin.getBoundingClientRect().bottom * 2 <= WIN.innerHeight
  );
};

const squeezedOut = (link: Element, ctx: RuleContext): boolean => {
  const pin = pinOf(link, ctx);
  const rect = link.getBoundingClientRect();

  for (let at = flatParentOf(link); at && at !== pin; at = flatParentOf(at)) {
    const { bottom, top } = at.getBoundingClientRect();

    if (
      getComputedStyle(at).overflowY !== "visible" &&
      (bottom - top < 1 || rect.bottom <= top || rect.top >= bottom)
    ) {
      return pin !== null;
    }
  }

  return false;
};

const REST_MS = 2000;

const REST_SLACK_MS = 50;

const rested = (ctx: RuleContext): boolean => {
  const folds = foldsOf(ctx);

  if (folds.rested !== null) {
    return performance.now() - folds.rested >= REST_MS;
  }

  folds.rested = performance.now();
  recheckLater(ctx, REST_MS + REST_SLACK_MS);

  window.addEventListener(
    "scroll",
    () => {
      folds.rested = null;
    },
    { once: true, passive: true }
  );

  return false;
};

const foldAnswer = (link: Element, same: Same, ctx: RuleContext): Same => {
  const height = pinOf(link, ctx)?.getBoundingClientRect().height ?? 0;

  return height > 0 ? same : "maybe";
};

const foldedAway = (t: Entry, memory: Memory, ctx: RuleContext): Same => {
  const { links, [memory]: twins } = foldsOf(ctx);
  const twin = twins.get(t.el);
  const link = twin?.link.deref();
  const fold = link && links.get(link);

  if (
    !twin ||
    link === undefined ||
    fold === undefined ||
    !link.isConnected ||
    sealOf(t.el, link, memory) !== twin.seal
  ) {
    twins.set(t.el, null);

    return "no";
  }

  if (
    fold.width !== WIN.innerWidth ||
    (checkVisibilityOf(link, FULLY_SHOWN) && !squeezedOut(link, ctx))
  ) {
    return "no";
  }

  if (
    WIN.scrollY <= fold.y &&
    (fold.state === "open" || (fold.state === "folded" && rested(ctx)))
  ) {
    fold.state = "closed";
  }

  if (!inHeader(link, fold, ctx)) {
    return "no";
  }

  if (fold.state === "open") {
    fold.state = "folded";
  }

  return fold.state === "folded" ? foldAnswer(link, twin.same, ctx) : "no";
};

const waitsTurn = (link: HTMLAnchorElement): boolean => {
  let slide: Element = link;

  for (let at = flatParentOf(link); at !== null; at = flatParentOf(at)) {
    if (strengthOf(slide) === 0 && strengthOf(at) > 0) {
      return takesTurns(slide, at, link.href);
    }

    slide = at;
  }

  return false;
};

const waitingLinks = (ctx: RuleContext): Set<string> =>
  ctx.slice("target:waiting", () => {
    const hrefs = new Set<string>();

    for (const link of DOC.querySelectorAll(document, "a[href]")) {
      if (
        webLink(link) &&
        checkVisibilityOf(link) &&
        !checkVisibilityOf(link, FULLY_SHOWN)
      ) {
        const { height, width } = link.getBoundingClientRect();

        if (Math.min(height, width) >= AA_SIZE && waitsTurn(link)) {
          hrefs.add(link.href);
        }
      }
    }

    return hrefs;
  });

const SAME_REASON =
  "another target on the page does the same thing and is large enough";

const sameLink = (
  t: Entry,
  index: Equivalents,
  fits: Live,
  live: Live,
  ctx: RuleContext
): Same => {
  if (!webLink(t.el)) {
    return "no";
  }

  const { href } = t.el;
  const download = hasAttrOf(t.el, "download");
  const back = returning(live, t);

  let covered: Entry | undefined;

  const twin = (index.links.get(href) ?? []).find((other) => {
    if (
      hasAttrOf(other.el, "download") !== download ||
      !apart(t, other) ||
      !back(other)
    ) {
      return false;
    }

    if (!fits(other)) {
      return false;
    }

    if (onTrack(other, t) || !usable(other, ctx)) {
      covered ??= other;

      return false;
    }

    return true;
  });

  if (twin !== undefined) {
    sawOpen(t, twin, "yes", "twins", ctx);

    return "yes";
  }

  if (covered !== undefined && foldsOf(ctx).twins.get(t.el)?.same !== "yes") {
    sawOpen(t, covered, "maybe", "twins", ctx);

    return "maybe";
  }

  const pinned = (index.links.get(href) ?? []).find(
    (other) =>
      hasAttrOf(other.el, "download") === download &&
      apart(t, other) &&
      pinnedOut(other) &&
      fits(other)
  );

  if (pinned !== undefined) {
    const known = foldsOf(ctx).twins.get(t.el);

    return known?.link.deref() === pinned.el ? known.same : "maybe";
  }

  const folded = foldedAway(t, "twins", ctx);

  return folded === "no" &&
    (covered !== undefined || (!download && waitingLinks(ctx).has(href)))
    ? "maybe"
    : folded;
};

const TWIN_REASON =
  "a large enough link or button right beside it may do the same thing";

const COMBOBOX_REASON =
  "the large enough combobox right beside it may open the same popup";

const TWIN_TARGETS = 'a[href], button, [role="button"], [role="link"]';
const COMBOBOX = '[role="combobox" i]';
const BUTTONS = 'button, [role="button" i]';
const TWIN_GAP = 4;

const MAX_SLIDES = 40;

const touching = (t: Entry, other: Element, limit: number): boolean => {
  const rect = other.getBoundingClientRect();
  const gapX = Math.max(rect.left - t.rect.right, t.rect.left - rect.right);
  const gapY = Math.max(rect.top - t.rect.bottom, t.rect.top - rect.bottom);

  return (
    rect.width >= limit - ROUND &&
    rect.height >= limit - ROUND &&
    Math.max(gapX, gapY) <= TWIN_GAP
  );
};

const controlsOf = (el: Element): string[] =>
  (attrOf(el, "aria-controls") ?? "").split(WHITESPACE).filter(Boolean);

const popupName = (popup: Element): string =>
  (attrOf(popup, "aria-label") ?? "").trim().toLowerCase() || nameOf(popup);

const namedLikePopup = (el: Element, combobox: Element): boolean => {
  const name = nameOf(el);
  const root = combobox.getRootNode();

  return (
    name !== "" &&
    (root instanceof ShadowRoot || root instanceof Document) &&
    controlsOf(combobox).some((id) => {
      const selector = `#${CSS.escape(id)}`;
      const popup =
        root instanceof Document
          ? DOC.querySelector(root, selector)
          : root.querySelector(selector);

      return popup !== null && popupName(popup) === name;
    })
  );
};

const opensWith = (el: Element, combobox: Element, popup: boolean): boolean =>
  popup ||
  controlsOf(el).some((id) => controlsOf(combobox).includes(id)) ||
  namedLikePopup(el, combobox);

const besideLarger = (t: Entry, limit: number): string | null => {
  const parent = t.el.parentElement;

  if (!parent) {
    return null;
  }

  const popup =
    t.el.hasAttribute("aria-expanded") || t.el.hasAttribute("aria-haspopup");

  for (const holder of [parent, parent.parentElement]) {
    for (const other of holder?.children ?? []) {
      if (
        other !== t.el &&
        other.matches(COMBOBOX) &&
        opensWith(t.el, other, popup) &&
        touching(t, other, limit)
      ) {
        return COMBOBOX_REASON;
      }
    }
  }

  for (const other of parent.children) {
    if (popup && other.matches(TWIN_TARGETS) && touching(t, other, limit)) {
      return TWIN_REASON;
    }
  }

  return null;
};

const STEPPER_REASON =
  "it may step the number in the field beside it, and typing the number there does the same";

const NUMBER_FIELD =
  ':is(input[type="number" i], input[role="spinbutton" i], input[inputmode="numeric" i], input[inputmode="decimal" i], input[aria-valuenow]):not([readonly], :disabled)';

const STEPPER_LEVELS = 3;

const SAME_SIZE = 1;

const centerOf = ({ bottom, left, right, top }: DOMRect) => ({
  x: (left + right) / 2,
  y: (top + bottom) / 2,
});

const pairedAt = (one: DOMRect, other: DOMRect, field: DOMRect): boolean => {
  if (
    Math.abs(one.width - other.width) > SAME_SIZE ||
    Math.abs(one.height - other.height) > SAME_SIZE
  ) {
    return false;
  }

  const a = centerOf(one);
  const b = centerOf(other);
  const { x, y } = centerOf(field);
  const stacked =
    Math.abs(a.x - b.x) <= SAME_SIZE &&
    [a, b].every((at) => at.y > field.top && at.y < field.bottom) &&
    (a.y - y) * (b.y - y) < 0;
  const flanking =
    Math.abs(a.y - b.y) <= SAME_SIZE &&
    Math.min(a.x, b.x) < x &&
    Math.max(a.x, b.x) > x;

  return stacked || flanking;
};

const stepsNumber = (t: Entry, limit: number): boolean => {
  if (!t.el.matches(BUTTONS)) {
    return false;
  }

  const controls = controlsOf(t.el);
  let holder = t.el.parentElement;

  for (let level = 0; holder !== null && level < STEPPER_LEVELS; level += 1) {
    const [field, ...more] = holder.querySelectorAll(NUMBER_FIELD);

    if (field !== undefined) {
      return (
        more.length === 0 &&
        touching(t, field, limit) &&
        (controls.includes(domIdOf(field)) ||
          [...holder.querySelectorAll(BUTTONS)].some(
            (other) =>
              other !== t.el &&
              pairedAt(
                t.rect,
                other.getBoundingClientRect(),
                field.getBoundingClientRect()
              )
          ))
      );
    }

    holder = holder.parentElement;
  }

  return false;
};

const SLIDER_REASON =
  "the track of a slider counts as part of it, so the whole slider may be large enough";

const SLIDER = '[role="slider" i]';

const RAIL_LEVELS = 4;

const RAIL_RATIO = 2;

const railOf = (t: Entry): DOMRect | null => {
  let holder = t.el.parentElement;

  for (let level = 0; holder !== null && level < RAIL_LEVELS; level += 1) {
    const rect = holder.getBoundingClientRect();

    if (
      Math.max(rect.width / t.rect.width, rect.height / t.rect.height) >=
      RAIL_RATIO
    ) {
      return [...holder.querySelectorAll(TARGETS)].every((other) =>
        other.matches(SLIDER)
      )
        ? rect
        : null;
    }

    holder = holder.parentElement;
  }

  return null;
};

const sliderFits = (t: Entry, limit: number): boolean | null => {
  if (!t.el.matches(SLIDER) || Math.max(t.sw, t.sh) >= limit) {
    return null;
  }

  const rail = railOf(t);

  return rail !== null && Math.min(rail.width, rail.height) >= limit - ROUND;
};

const COVER_REASON = "another element might cover it";

const NAMED_REASON =
  "it has a role but no tabindex and no pointer cursor, so it may not take clicks";

const reviewReason = (
  t: Entry,
  index: Equivalents,
  limit: number,
  aaa: boolean,
  live: Live,
  ctx: RuleContext
): string | null => {
  if (Math.min(t.sw, t.sh) >= limit - BAND) {
    return `the target is within half a pixel of ${limit} px`;
  }

  if (mayIgnoreClicks(t.el, ctx)) {
    return NAMED_REASON;
  }

  if (looksUnstyled(t.el)) {
    return "this looks like a default control the author did not style";
  }

  if (t.el instanceof HTMLInputElement && labelsOf(t.el).length > 0) {
    return "a label may extend the hit area";
  }

  if (
    mayEnlarge(t.el, ctx) &&
    enlargedByPseudo(t.el) &&
    stillSmall(t, limit, ctx) === null
  ) {
    return "a pseudo-element may enlarge the hit area";
  }

  const equal = equivalentTo(t, index, live);

  if (equal !== null) {
    sawOpen(t, equal, "maybe", "alike", ctx);
  }

  if (equal !== null || foldedAway(t, "alike", ctx) !== "no") {
    return SAME_REASON;
  }

  const twin = besideLarger(t, limit);

  if (twin !== null) {
    return twin;
  }

  if (stepsNumber(t, limit)) {
    return STEPPER_REASON;
  }

  if (!middleShows(t, ctx) && (!aaa || under(t, AA_SIZE))) {
    return COVER_REASON;
  }

  return null;
};

const AA_SPEC: Spec = {
  level: "aa",
  limit: AA_SIZE,
  spacing: true,
  wcag: "2.5.8",
};

const AAA_SPEC: Spec = {
  level: "aaa",
  limit: AAA_SIZE,
  spacing: false,
  wcag: "2.5.5",
};

const NEIGHBOR_REASON =
  "another element might cover it or the target next to it";

const SCROLL_REASON =
  "the target next to it scrolls inside a box this one is outside of, so how close they get depends on the scroll position";

const PICTURE_REASON =
  "a picture in it or in the target next to it has not loaded yet, so the size may still change";

const INLINE_REASON =
  "it shares its line with a little non-target text, so the inline exception may apply";

const FLOW_REASON =
  "there is text in the same block, outside its run of text, so the inline exception may apply";

const LONG_REASON =
  "the block around it is too long to read in full, so the inline exception may apply";

const ROW_REASON =
  "text beside it on the same line is at least as tall, so the inline exception may apply";

const PRESET_REASON =
  "smaller than the 44px of WCAG 2.5.5, the target size this check is set to";
const PLATFORM_REASON =
  "meets 44px but is smaller than the 48px platform guideline this check is set to";

const textReason = (t: Entry, text: Words): string | null => {
  if (text.same > 0 || text.quiet > 0) {
    return INLINE_REASON;
  }

  if (text.other >= TEXT_MIN) {
    return FLOW_REASON;
  }

  if (text.long) {
    return LONG_REASON;
  }

  if (rowText(t)) {
    return ROW_REASON;
  }

  return wrapText(t) ? FLOW_REASON : null;
};

const conflictReason = (
  t: Entry,
  conflict: Hit | null,
  ctx: RuleContext
): string | null => {
  if (!conflict) {
    return null;
  }

  if (conflict.scrolls === true) {
    return SCROLL_REASON;
  }

  if (t.grows || conflict.other.grows) {
    return PICTURE_REASON;
  }

  if (!clearPair(t, conflict, ctx)) {
    return NEIGHBOR_REASON;
  }

  return conflict.reason?.text ?? null;
};

const presetOf = (t: Entry, size: number): Spec => ({
  ...AAA_SPEC,
  limit: size,
  preset: under(t, AAA_SIZE) ? "wcag" : "platform",
});

const spreads = (
  t: Entry,
  conflict: Hit | null,
  limit: number,
  ctx: RuleContext
): boolean =>
  mayHavePseudos(t.el, ctx) &&
  spreadsOver(t.el, limit) &&
  clearOf(t, ctx) &&
  (conflict === null || !sharesSpread(t, conflict.other, limit));

const unasked = (t: Entry, ctx: RuleContext): boolean =>
  nativeDefault(t) || tapsShut(t.el, ctx);

const measured = (
  t: Entry,
  limit: number,
  conflict: Hit | null,
  ctx: RuleContext
): Data => {
  const { h, w } = stillSmall(t, limit, ctx) ?? { h: t.sh, w: t.sw };

  return {
    h: Math.round(h),
    need: limit,
    size: `${format(w)}×${format(h)}`,
    w: Math.round(w),
    ...(conflict && { near: describe(conflict.other.el) }),
    short: `${w < limit - ROUND ? "w" : ""}${h < limit - ROUND ? "h" : ""}`,
  };
};

const decide = (
  t: Entry,
  index: Equivalents,
  conflict: Hit | null,
  spec: Spec,
  blocks: Map<Element, Prose>,
  live: Live,
  alone: Live,
  ctx: RuleContext
): Finding | null => {
  const { limit } = spec;
  const aaa = !spec.spacing;
  const data = measured(t, limit, conflict, ctx);

  const base: Finding = {
    data,
    level: spec.level,
    rule: RULE_ID,
    tier: "certain",
    wcag: spec.wcag,
    ...(spec.preset === "platform"
      ? { source: "platform guideline" as const }
      : {}),
  };

  const review = (reason: string): Finding => ({
    ...base,
    reason,
    tier: "review",
  });

  const text = inlineText(t.el, blocks);

  if (
    text.same >= TEXT_MIN ||
    unasked(t, ctx) ||
    spreads(t, conflict, limit, ctx)
  ) {
    return null;
  }

  const same = sameLink(
    t,
    index,
    (other) => meets(other, limit) || (spec.spacing && alone(other)),
    live,
    ctx
  );

  if (same === "yes") {
    return null;
  }

  const fits = sliderFits(t, limit);

  if (fits !== null) {
    return fits ? null : review(SLIDER_REASON);
  }

  if (conflict?.reason === AROUND) {
    return review(AROUND.text);
  }

  const reason =
    reviewReason(t, index, limit, aaa, live, ctx) ??
    (same === "maybe" ? SAME_REASON : null);

  const worded =
    reason === null || reason === COVER_REASON ? textReason(t, text) : null;

  if (reason !== null) {
    return review(worded ?? reason);
  }

  const unsure = worded ?? conflictReason(t, conflict, ctx);

  if (unsure !== null) {
    return review(unsure);
  }

  if (spec.preset !== undefined) {
    return review(spec.preset === "wcag" ? PRESET_REASON : PLATFORM_REASON);
  }

  return base;
};

const isTarget = (el: Element): boolean =>
  (TARGET_TAGS.has(el.localName) || hasAttrOf(el, "role")) &&
  matchesOf(el, TARGETS);

type IndexFor = (
  limit: number
) => Generator<number | undefined, Equivalents, undefined>;

const indexer = (
  indexes: Map<number, Equivalents>,
  entries: () => Iterable<Entry>
) =>
  function* indexFor(
    limit: number
  ): Generator<number | undefined, Equivalents, undefined> {
    const known = indexes.get(limit);

    if (known) {
      return known;
    }

    const built: Equivalents = {
      hrefs: new Map(),
      links: new Map(),
      names: new Map(),
    };

    yield* buildEquivalents(entries(), limit, built);
    indexes.set(limit, built);

    return built;
  };

const unsettled = (t: Entry, finding: Finding | null): boolean =>
  under(t, AAA_SIZE) && (finding === null || finding.reason === AROUND.text);

const judge = function* judge(
  t: Entry,
  grid: Grid,
  indexFor: IndexFor,
  ctx: RuleContext,
  reading: Reading
): Generator<number | undefined, Finding | null, undefined> {
  const aaa = ctx.target === "aaa";
  const { hits } = reading;
  const live = liveIn();
  const own = aaa ? AAA_SIZE : AA_SIZE;
  const preset = Math.max(ctx.targetSize ?? AA_SIZE, own);

  const alone: Live = (other) => {
    if (preset !== AA_SIZE) {
      return false;
    }

    const hit = conflictOf(
      other,
      grid,
      live(other) ? live : returning(live, t),
      ctx
    );

    return hit === null || hit.reason === AROUND;
  };

  if (!under(t, preset)) {
    return null;
  }

  let finding: Finding | null = null;
  let decided = false;

  if (under(t, AA_SIZE)) {
    const conflict = yield* withCover(ctx, () =>
      conflictOf(t, grid, live, ctx)
    );

    if (conflict && !live(t)) {
      yield DECIDE_WEIGHT * (reading.hits - hits);

      return null;
    }

    if (conflict) {
      decided = true;
      reading.pairs.set(t.el, [t, conflict.other]);

      const equivalents = yield* indexFor(AA_SIZE);

      finding = yield* withCover(ctx, () =>
        decide(
          t,
          equivalents,
          conflict,
          AA_SPEC,
          reading.blocks,
          live,
          alone,
          ctx
        )
      );

      if (finding === null) {
        yield DECIDE_WEIGHT * (1 + reading.hits - hits);

        return null;
      }
    }
  }

  if (aaa && unsettled(t, finding)) {
    if (!live(t)) {
      yield DECIDE_WEIGHT * (reading.hits - hits);

      return null;
    }

    decided = true;

    const equivalents = yield* indexFor(AAA_SIZE);

    finding =
      (yield* withCover(ctx, () =>
        decide(t, equivalents, null, AAA_SPEC, reading.blocks, live, alone, ctx)
      )) ?? finding;
  }

  if (finding === null && preset > own && under(t, preset)) {
    if (!live(t)) {
      yield DECIDE_WEIGHT * (reading.hits - hits);

      return null;
    }

    decided = true;

    const equivalents = yield* indexFor(preset);

    finding = yield* withCover(ctx, () =>
      decide(
        t,
        equivalents,
        null,
        presetOf(t, preset),
        reading.blocks,
        live,
        alone,
        ctx
      )
    );
  }

  if (decided || reading.hits > hits) {
    yield DECIDE_WEIGHT * ((decided ? 1 : 0) + reading.hits - hits);
  }

  return finding;
};

const viewportStyle = (): CSSStyleDeclaration => {
  const style = getComputedStyle(DOC.documentElement(document));
  const body = DOC.body(document);

  return body !== null && style.overflow === "visible"
    ? getComputedStyle(body)
    : style;
};

const VIEW: { key: string; size: Reading["view"] } = {
  key: "",
  size: { height: 0, left: 0, right: 0 },
};

const nearly = (length: number, whole: number): boolean =>
  length > whole / 2 && length <= whole + 1;

const measuredView = (): Reading["view"] => {
  const box = probeControl(
    document,
    "div",
    (control) => {
      control.style.cssText =
        "all: initial; position: fixed; inset: 0; visibility: hidden; pointer-events: none";
    },
    (control) => control.getBoundingClientRect()
  );
  const sound =
    box.top === 0 &&
    box.left >= 0 &&
    nearly(box.width, WIN.innerWidth) &&
    nearly(box.height, WIN.innerHeight);

  return sound
    ? { height: box.height, left: box.left, right: box.right }
    : {
        height: WIN.innerHeight,
        left: 0,
        right: Math.min(WIN.innerWidth, DOC.view(document).clientWidth),
      };
};

const viewSize = (root: Element): Reading["view"] => {
  const view = DOC.view(document);
  const key = [
    WIN.innerWidth,
    WIN.innerHeight,
    visualViewport?.width,
    view.clientWidth,
    view.clientHeight,
    root.getBoundingClientRect().width,
    devicePixelRatio,
  ].join(" ");

  if (VIEW.key !== key) {
    VIEW.size = measuredView();
    VIEW.key = key;
  }

  return VIEW.size;
};

const newReading = (ctx: RuleContext): Reading => {
  const root = DOC.documentElement(document);
  const { overflowX, overflowY } = viewportStyle();
  const end = (DOC.body(document) ?? root).getBoundingClientRect().bottom;
  const view = viewSize(root);
  const page = DOC.page(document);
  const unlocked = CLIPPING.has(overflowY) && dialogOpen(ctx);

  return {
    blocks: new Map(),
    clips: new Map(),
    floor:
      CLIPPING.has(overflowY) && !unlocked
        ? Math.max(view.height, end + WIN.scrollY)
        : null,
    frames: new Map(),
    height: pageHeight(),
    lift: pageLift(),
    held: false,
    hits: 0,
    pairs: new Map(),
    sx: WIN.scrollX,
    sy: WIN.scrollY,
    unlocked,
    view,
    width: CLIPPING.has(overflowX) ? view.right : page.scrollWidth,
  };
};

const memoFor = (root: Element, ctx: RuleContext): State | null => {
  const state = STATES.get(ctx);
  const memo = state?.memo;
  const touched = memo ? (ctx.world?.touched(memo.mark) ?? null) : null;

  return state &&
    memo &&
    touched?.every((el) => el === null) === true &&
    state.root === root &&
    memo.target === ctx.target &&
    memo.size === ctx.targetSize &&
    state.vw === WIN.innerWidth &&
    state.vh === WIN.innerHeight
    ? state
    : null;
};

const stays = (t: Entry, memo: Memo, scrolled: boolean): boolean | null => {
  if (!t.el.isConnected) {
    return null;
  }

  if (laidSince(t)) {
    return null;
  }

  const rect = t.el.getBoundingClientRect();
  const frame = scrolled ? frameIn(t) : null;

  if (frame === null) {
    return sameBox(t, rect) ? false : null;
  }

  const was = memo.frames.get(frame);
  const now = frame.getBoundingClientRect();

  return was !== undefined &&
    near(rect.left - now.left, t.rect.left - was.x) &&
    near(rect.top - now.top, t.rect.top - was.y) &&
    near(rect.width, t.rect.width) &&
    near(rect.height, t.rect.height)
    ? true
    : null;
};

const unmoved = function* unmoved(
  state: State,
  memo: Memo,
  scrolled: boolean
): Generator<number | undefined, Entry[] | null, undefined> {
  const framed: Entry[] = [];
  let walked = 0;

  for (const t of state.byEl.values()) {
    const kind = stays(t, memo, scrolled);

    if (kind === null) {
      return null;
    }

    if (kind) {
      framed.push(t);
    }

    walked += 1;

    if (walked === WALK_BATCH) {
      walked = 0;
      yield WALK_BATCH;
    }
  }

  return framed;
};

const framesOf = function* framesOf(
  entries: Iterable<Entry>
): Generator<number | undefined, Map<Element, Spot>, undefined> {
  const frames = new Map<Element, Spot>();
  let walked = 0;

  for (const t of entries) {
    const frame = frameIn(t);

    if (frame !== null && !frames.has(frame)) {
      const rect = frame.getBoundingClientRect();

      frames.set(frame, { x: rect.left, y: rect.top });
    }

    walked += 1;

    if (walked === WALK_BATCH) {
      walked = 0;
      yield WALK_BATCH;
    }
  }

  return frames;
};

const replay = function* replay(
  root: Element,
  ctx: RuleContext
): Generator<number | undefined, Finding[] | null, undefined> {
  const state = memoFor(root, ctx);
  const mark = ctx.world?.mark() ?? null;

  if (!state?.memo || (yield* coverHolds(ctx)) !== state.memo.cover) {
    return null;
  }

  const sx = WIN.scrollX;
  const sy = WIN.scrollY;
  const scrolled = state.scrollX !== sx || state.scrollY !== sy;
  const framed = yield* unmoved(state, state.memo, scrolled);
  const now = ctx.world?.mark() ?? null;

  if (
    framed === null ||
    mark === null ||
    now === null ||
    now.stamp !== mark.stamp ||
    now.text !== mark.text ||
    WIN.scrollX !== sx ||
    WIN.scrollY !== sy
  ) {
    return null;
  }

  if (scrolled) {
    const reading = newReading(ctx);

    for (const t of state.byEl.values()) {
      t.reading.clips.clear();
    }

    for (const t of framed) {
      const entry = readEntry(t.el, reading, ctx);

      forget(state, t);

      if (entry) {
        entry.section = t.section;
        remember(state, entry);
      }
    }

    state.memo.frames = yield* framesOf(state.byEl.values());
    state.scrollX = sx;
    state.scrollY = sy;
  }

  state.memo.mark = mark;

  return state.memo.findings.map((finding) => ({ ...finding }));
};

const RETRIES = 2;

const partedBy = ([t, other]: readonly [Entry, Entry]): boolean => {
  const a = t.el.getBoundingClientRect();
  const b = other.el.getBoundingClientRect();

  return !(
    near(a.left - b.left, t.x - other.x) && near(a.top - b.top, t.y - other.y)
  );
};

const doubted = (finding: Finding, parted: ReadonlySet<Element>): Finding =>
  finding.node && parted.has(finding.node)
    ? { ...finding, reason: CHANGED_REASON, tier: "review" }
    : finding;

type Measured = {
  answers: Answers;
  found: Finding[];
  parted: ReadonlySet<Element>;
};

const partedIn = (
  out: readonly Finding[],
  reading: Reading
): ReadonlySet<Element> => {
  const parted = new Set<Element>();

  for (const { node, tier } of out) {
    const pair = node && tier === "certain" ? reading.pairs.get(node) : null;

    if (node && pair && partedBy(pair)) {
      parted.add(node);
    }
  }

  return parted;
};

const entriesOf = function* entriesOf(
  root: Element,
  reading: Reading,
  ctx: RuleContext
): Generator<number | undefined, Entry[], undefined> {
  const entries: Entry[] = [];
  const walker = DOC.createTreeWalker(document, root, NodeFilter.SHOW_ELEMENT);

  let walked = 0;

  for (let el = walker.nextNode(); el; el = walker.nextNode()) {
    if (el instanceof Element && isTarget(el)) {
      const entry = readEntry(el, reading, ctx);

      if (entry) {
        entries.push(entry);
      }
    }

    walked += 1;

    if (walked === WALK_BATCH) {
      walked = 0;

      yield WALK_BATCH;
      look(reading);
    }
  }

  return entries;
};

const flowBlock = (
  t: Entry,
  finding: Finding,
  ctx: RuleContext
): Element | null =>
  finding.reason === FLOW_REASON && ctx.audits?.(t.el) !== false
    ? blockOf(t.el)
    : null;

const topicOf = (t: Entry, finding: Finding): string =>
  `${finding.wcag} ${roleOf(t.el)}`;

const asksFirst = (
  t: Entry,
  finding: Finding,
  asked: Asked,
  ctx: RuleContext
): boolean => {
  const block = flowBlock(t, finding, ctx);

  if (block === null) {
    return true;
  }

  const topic = topicOf(t, finding);
  const askers = asked.get(topic) ?? new Map<Element, Element>();

  if (askers.has(block)) {
    return false;
  }

  asked.set(topic, askers.set(block, t.el));

  return true;
};

const askerOf = (
  t: Entry,
  finding: Finding,
  block: Element,
  { asked }: State
): Element | null => {
  const asker = asked.get(topicOf(t, finding))?.get(block);

  return asker === undefined ||
    t.el.compareDocumentPosition(asker) === Node.DOCUMENT_POSITION_FOLLOWING
    ? null
    : asker;
};

const askersHold = (
  { asked }: State,
  owners: ReadonlySet<Element>,
  kept: ReadonlyMap<Element, Element>
): boolean => {
  for (const askers of asked.values()) {
    for (const [block, el] of askers) {
      if (!el.isConnected || (owners.has(el) && kept.get(el) !== block)) {
        return false;
      }
    }
  }

  return true;
};

type Told = {
  finding: Finding | null;
  other: WeakRef<Element> | null;
  size: number | undefined;
  target: RuleContext["target"];
  turned: number | null;
};

type Answers = WeakMap<Element, Told>;

const ANSWERS = new WeakMap<RuleContext, Answers>();

const GLIDE_MS = 3000;

const GLIDE_SLACK_MS = 50;

const sameAnswer = (a: Finding | null, b: Finding | null): boolean =>
  a?.tier === b?.tier && a?.reason === b?.reason && a?.wcag === b?.wcag;

const glideOf = (els: readonly (Element | null | undefined)[]): number =>
  Math.max(...els.map((el) => (el?.isConnected === true ? glidesFor(el) : 0)));

const keptSteady = (
  t: Entry,
  finding: Finding | null,
  reading: Reading,
  ctx: RuleContext,
  answers: Answers
): Finding | null => {
  const told = ANSWERS.get(ctx)?.get(t.el);
  const known =
    told?.target === ctx.target && told.size === ctx.targetSize ? told : null;
  const other = reading.pairs.get(t.el)?.[1].el ?? null;
  const same = known !== null && sameAnswer(known.finding, finding);
  const fresh: Told = {
    finding,
    other: other && new WeakRef(other),
    size: ctx.targetSize,
    target: ctx.target,
    turned: null,
  };

  if ((same || known === null) && finding === null) {
    answers.set(t.el, fresh);

    return finding;
  }

  const left = glideOf([t.el, other, known?.other?.deref()]);

  if (left === 0) {
    answers.set(t.el, fresh);

    return finding;
  }

  if (known === null) {
    return finding;
  }

  if (same) {
    reading.pairs.delete(t.el);
    answers.set(t.el, { ...fresh, other: fresh.other ?? known.other });

    return finding;
  }

  const now = performance.now();
  const turned = known.turned ?? now;
  const spare = GLIDE_MS - (now - turned);

  if (spare <= 0) {
    answers.set(t.el, fresh);

    return finding;
  }

  reading.pairs.delete(t.el);
  reading.held = true;
  answers.set(t.el, { ...known, turned });
  remeasureLater(ctx, Math.min(left, spare) + GLIDE_SLACK_MS, t.el);

  return known.finding;
};

const measure = function* measure(
  root: Element,
  ctx: RuleContext
): Generator<number | undefined, Measured, undefined> {
  STATES.delete(ctx);

  const mark = ctx.world?.mark() ?? null;
  const reading = newReading(ctx);
  const { sx, sy } = reading;
  const entries = yield* entriesOf(root, reading, ctx);
  const grid: Grid = new Map();

  yield* buildGrid(entries, grid);
  const out: Finding[] = [];
  const asked: Asked = new Map();
  const indexes = new Map<number, Equivalents>();
  const indexFor = indexer(indexes, () => entries);
  const answers: Answers = new WeakMap();

  for (const t of entries) {
    yield;

    const finding = keptSteady(
      t,
      yield* judge(t, grid, indexFor, ctx, reading),
      reading,
      ctx,
      answers
    );

    if (finding && asksFirst(t, finding, asked, ctx)) {
      out.push({ ...finding, node: t.el });
    }
  }

  const cover = coverNow(ctx);
  const still =
    mark !== null && cover !== null && sx === WIN.scrollX && sy === WIN.scrollY;
  const frames = still && !reading.held ? yield* framesOf(entries) : null;

  STATES.set(ctx, {
    asked,
    byEl: new Map(entries.map((t) => [t.el, t])),
    grid,
    indexes,
    memo: mark &&
      cover &&
      frames && {
        cover,
        findings: out,
        frames,
        mark,
        size: ctx.targetSize,
        target: ctx.target,
      },
    root,
    scrollX: WIN.scrollX,
    scrollY: WIN.scrollY,
    vh: WIN.innerHeight,
    vw: WIN.innerWidth,
  });

  return { answers, found: out, parted: partedIn(out, reading) };
};

const steps = function* steps(
  root: Element,
  ctx: RuleContext
): Generator<number | undefined, Finding[], undefined> {
  const known = yield* replay(root, ctx);

  if (known) {
    return known;
  }

  for (let left = RETRIES; ; left -= 1) {
    const { answers, found, parted } = yield* measure(root, ctx);

    if (parted.size === 0) {
      ANSWERS.set(ctx, answers);

      return found;
    }

    if (left === 0) {
      STATES.delete(ctx);

      for (const el of parted) {
        answers.delete(el);
      }

      ANSWERS.set(ctx, answers);

      return found.map((finding) => doubted(finding, parted));
    }
  }
};

const pageBox = (rect: DOMRect): Box => ({
  h: rect.height,
  w: rect.width,
  x: rect.left + WIN.scrollX,
  y: rect.top + WIN.scrollY,
});

const forget = (state: State, t: Entry): void => {
  gridRemove(state.grid, t);
  state.byEl.delete(t.el);

  for (const out of state.indexes.values()) {
    unindex(out, t);
  }
};

const remember = (state: State, t: Entry): void => {
  gridAdd(state.grid, t);
  state.byEl.set(t.el, t);

  for (const [limit, out] of state.indexes) {
    addTo(out, limit, t);
  }
};

const unionOf = (boxes: Box[]): Box => {
  let x0 = Number.POSITIVE_INFINITY;
  let y0 = Number.POSITIVE_INFINITY;
  let x1 = Number.NEGATIVE_INFINITY;
  let y1 = Number.NEGATIVE_INFINITY;

  for (const box of boxes) {
    x0 = Math.min(x0, box.x);
    y0 = Math.min(y0, box.y);
    x1 = Math.max(x1, box.x + box.w);
    y1 = Math.max(y1, box.y + box.h);
  }

  return { h: y1 - y0, w: x1 - x0, x: x0, y: y0 };
};

const near = (a: number, b: number): boolean => Math.abs(a - b) < ROUND;

const sameBox = (t: Entry, rect: DOMRect): boolean =>
  near(t.x, rect.left + WIN.scrollX) &&
  near(t.y, rect.top + WIN.scrollY) &&
  near(t.w, rect.width) &&
  near(t.h, rect.height);

const inside = (box: Box, x: number, y: number): boolean =>
  x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;

const collect = (state: State, box: Box, into: Set<Entry>): void => {
  const x0 = Math.floor(box.x / CELL);
  const x1 = Math.floor((box.x + box.w) / CELL);
  const y0 = Math.floor(box.y / CELL);
  const y1 = Math.floor((box.y + box.h) / CELL);

  for (let cx = x0; cx <= x1; cx += 1) {
    const column = state.grid.get(cx) ?? EMPTY_COLUMN;

    for (let cy = y0; cy <= y1; cy += 1) {
      for (const t of listOf(column.get(cy))) {
        into.add(t);
      }
    }
  }
};

const positioned = (el: Element, root: Element, boxes: Box[]): void => {
  for (
    let up = parentOf(el);
    up && up !== root && up !== DOC.body(document);
    up = parentOf(up)
  ) {
    if (getComputedStyle(up).position !== "static") {
      boxes.push(pageBox(up.getBoundingClientRect()));
    }
  }
};

const fresh = (state: State): boolean =>
  state.root.isConnected &&
  state.scrollX === WIN.scrollX &&
  state.scrollY === WIN.scrollY &&
  state.vw === WIN.innerWidth &&
  state.vh === WIN.innerHeight;

const spend = (damage: Damage, cost = 1): boolean => {
  damage.budget -= cost;

  return damage.budget >= 0;
};

const scanRemoved = (top: Node, state: State, damage: Damage): boolean => {
  const walker = DOC.createTreeWalker(document, top, NodeFilter.SHOW_ELEMENT);

  for (
    let node: Node | null = top instanceof Element ? top : walker.nextNode();
    node;
    node = walker.nextNode()
  ) {
    const t = node instanceof Element ? state.byEl.get(node) : undefined;

    if (!spend(damage)) {
      return false;
    }

    if (t) {
      damage.boxes.push(t);
      damage.reread.add(t.el);
    }
  }

  return true;
};

const scanChanged = (top: Element, state: State, damage: Damage): boolean => {
  positioned(top, state.root, damage.boxes);

  const walker = DOC.createTreeWalker(document, top, NodeFilter.SHOW_ELEMENT);

  for (let node: Node | null = top; node; node = walker.nextNode()) {
    if (!spend(damage)) {
      return false;
    }

    if (node instanceof Element) {
      const t = state.byEl.get(node);

      damage.boxes.push(pageBox(node.getBoundingClientRect()));

      if (t) {
        damage.boxes.push(t);
      }

      if (t || isTarget(node)) {
        damage.reread.add(node);
      }
    }
  }

  return true;
};

const scanShown = (shown: Set<Entry>, damage: Damage): boolean => {
  for (const t of shown) {
    if (!spend(damage)) {
      return false;
    }

    const rect = t.el.isConnected ? t.el.getBoundingClientRect() : null;

    if (rect === null || !sameBox(t, rect)) {
      damage.boxes.push(t);
      damage.reread.add(t.el);

      if (rect) {
        damage.boxes.push(pageBox(rect));
      }
    }
  }

  return true;
};

const hitStale = (t: Entry, damage: Damage): boolean =>
  !damage.reread.has(t.el) &&
  (t.alive !== undefined || t.clear !== undefined) &&
  damage.boxes.some((box) => inside(box, t.x + t.w / 2, t.y + t.h / 2));

const refresh = function* refresh(
  state: State,
  damage: Damage,
  judged: Set<Entry>,
  reading: Reading,
  ctx: RuleContext
): Step {
  for (const el of damage.reread) {
    const old = state.byEl.get(el);

    if (old) {
      forget(state, old);
      judged.delete(old);
    }

    const t =
      el.isConnected && state.root.contains(el) && isTarget(el)
        ? readEntry(el, reading, ctx)
        : null;

    if (t) {
      remember(state, t);
      judged.add(t);
    }

    yield;
    look(reading);
  }
};

const scan = function* scan(
  changed: readonly Element[],
  removed: readonly Node[],
  state: State,
  damage: Damage
): Generator<undefined, boolean, undefined> {
  for (const top of removed) {
    if (!scanRemoved(top, state, damage)) {
      return false;
    }

    yield;
  }

  for (const top of changed) {
    if (top.isConnected && state.root.contains(top)) {
      if (!scanChanged(top, state, damage)) {
        return false;
      }

      yield;
    }
  }

  return true;
};

const answersFor = (
  { reread }: Damage,
  { byEl }: State,
  ctx: RuleContext
): Answers => {
  const answers = ANSWERS.get(ctx) ?? new WeakMap<Element, Told>();

  for (const el of reread) {
    if (!byEl.has(el)) {
      answers.delete(el);
    }
  }

  return answers;
};

const region = function* region(
  changed: readonly Element[],
  removed: readonly Node[],
  ctx: RuleContext
): Generator<number | undefined, Area | null, undefined> {
  const state = STATES.get(ctx);
  const damage: Damage = {
    boxes: [],
    budget: REGION_LIMIT,
    reread: new Set(),
  };
  const shown = new Set<Entry>();

  if (
    !state ||
    !fresh(state) ||
    !(yield* scan(changed, removed, state, damage))
  ) {
    return null;
  }

  collect(
    state,
    { h: WIN.innerHeight, w: WIN.innerWidth, x: WIN.scrollX, y: WIN.scrollY },
    shown
  );

  if (!scanShown(shown, damage)) {
    return null;
  }

  if (damage.boxes.length > BOX_LIMIT) {
    damage.boxes.splice(0, damage.boxes.length, unionOf(damage.boxes));
  }

  const judged = new Set<Entry>(shown);

  for (const box of damage.boxes) {
    collect(state, box, judged);
  }

  for (const t of judged) {
    if (hitStale(t, damage)) {
      damage.reread.add(t.el);
    }
  }

  if (!spend(damage, damage.reread.size + judged.size)) {
    return null;
  }

  const reading = newReading(ctx);

  state.memo = null;

  const answers = answersFor(damage, state, ctx);

  yield* refresh(state, damage, judged, reading, ctx);

  const indexFor = indexer(state.indexes, () => state.byEl.values());
  const findings: Finding[] = [];
  const owners = new Set(damage.reread);
  const kept = new Map<Element, Element>();

  for (const t of judged) {
    owners.add(t.el);

    const finding = keptSteady(
      t,
      yield* judge(t, state.grid, indexFor, ctx, reading),
      reading,
      ctx,
      answers
    );
    const block = finding && flowBlock(t, finding, ctx);
    const asker = finding && block ? askerOf(t, finding, block, state) : t.el;

    if (asker === null) {
      return null;
    }

    if (finding && asker === t.el) {
      findings.push({ ...finding, node: t.el });
    }

    if (block && asker === t.el) {
      kept.set(asker, block);
    }
  }

  if (!askersHold(state, owners, kept)) {
    return null;
  }

  return { findings, owners: [...owners] };
};

const check = (root: Element, ctx: RuleContext): Finding[] => {
  const run = steps(root, ctx);

  for (let step = run.next(); ; step = run.next()) {
    if (step.done === true) {
      return step.value;
    }
  }
};

const headline = (issue: Issue): string =>
  `target ${issue.data?.size}, needs ${issue.data?.need}×${issue.data?.need} px`;

const SHORT: Record<string, string> = {
  h: "Only the height falls short",
  w: "Only the width falls short",
};

const card = (issue: Issue): CardCopy => {
  const need = Number(issue.data?.need);
  const short = String(issue.data?.short ?? "") || "wh";
  const sheet: SheetRow[] = [];

  if (short.includes("w")) {
    sheet.push(code("+", `min-width: ${need}px;`));
  }

  if (short.includes("h")) {
    sheet.push(code("+", `min-height: ${need}px;`));
  }

  if (need === AA_SIZE) {
    sheet.push(note(`or keep ${need} px clear around it`));
  }

  return {
    line: SHORT[short] ?? "Both sides fall short",
    sheet,
  };
};

const value = (issue: Issue): string => String(issue.data?.size);

const fix = (issue: Issue): Fix => {
  const need = Number(issue.data?.need);
  const w = Number(issue.data?.w);
  const h = Number(issue.data?.h);
  const x = Math.max(Math.ceil((need - w) / 2), 0);
  const y = Math.max(Math.ceil((need - h) / 2), 0);
  const padding = `add about ${x} px more horizontal and ${y} px more vertical padding`;

  return {
    code: `min-width: ${need}px; min-height: ${need}px;`,
    text:
      need === AA_SIZE
        ? `${padding}, or keep a ${AA_SIZE} px circle around it clear of other targets`
        : `${padding} to reach ${need} px, there is no spacing exception at this level`,
  };
};

const evidence = (issue: Issue): Evidence => {
  const pairs: [string, string][] = [
    ["size", String(issue.data?.size)],
    ["needs", `${issue.data?.need}×${issue.data?.need}`],
  ];

  if (issue.data?.near !== undefined) {
    pairs.push(["near", String(issue.data.near)]);
  }

  return { kind: "pairs", pairs };
};

const target: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Target size?",
    family: "targets",
    help: "make the target at least 24px, or keep a 24px circle around it free of other targets. At AAA the target must be 44px.",
    id: RULE_ID,
    label: "target",
    level: "aa",
    source: "WCAG 2.2",
    tier: "certain",
    title: "target is too small",
    wcag: "2.5.8",
  },
  region,
  prepare: prepareCover,
  scope: "page",
  steps,
  value,
};

export { target };
