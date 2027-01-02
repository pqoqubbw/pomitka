import { hasPrefix, hasSuffix } from "../core/affix";
import { rgbaOf } from "../core/color";
import { viewportFlow } from "../core/cover";
import { DOC } from "../core/doc";
import { tagOf, removeNode } from "../core/dom";
import {
  checkVisibilityOf,
  flatParentOf,
  parentOf,
  previousSiblingOf,
  upOf,
} from "../core/el";
import { escapeOf, holds as holdsEscape } from "../core/holds";
import { SCROLLING, CLIPS } from "../core/keywords";
import { indexed, microtask } from "../core/native";
import { leadingNumber } from "../core/number";
import { WIN } from "../core/win";
import { undoZoom, zoomOf } from "../core/zoom";
import type { Issue, Tier } from "../types";
import { areasOf, modeOf, shownFor, textOnly, unionOf } from "./area";
import type { Mode } from "./area";
import { TIER_RANK } from "./category";
import {
  CHIP_CLEAR,
  CHIP_GAP,
  CHIP_H,
  CHIP_REACH,
  CHIP_SLOP_X,
  CHIP_SLOP_Y,
  createChipStamps,
  layoutChip,
  soloOf,
} from "./chips/chip";
import type { ChipLayout, ChipStamps } from "./chips/chip";
import { joinedParts, outlineOf } from "./chips/outline";
import {
  HALO_OFF,
  HALO_OUT,
  HALO_W,
  RING_OFF,
  RING_OUT,
  RING_W,
  TONES,
  haloColor,
  ringColor,
} from "./chips/ring";
import type { Tone } from "./chips/ring";
import { EDGE, cardLeft, cardMax, cardTop, clearOf } from "./dock";
import type { Side } from "./dock";
import { sealed } from "./dom";
import type { GroupId } from "./groups";
import { EASE, FAST } from "./metrics";
import { REPLAY_BLOCK } from "./replay";
import { watchGamut, wideCanvas } from "./tokens";
import type { Theme } from "./tokens";

type ChipBox = {
  el: Element;
  key: string | null;
  left: number;
  top: number;
  w: number;
  h: number;
};

type Shown = {
  el: Element;
  issues: Issue[];
  tier: Tier;
  active: boolean;
  chips: ChipSpec[];
};

type Look = { theme: Theme; rings: boolean };

type ChipSpec = {
  group: GroupId | null;
  hollow: boolean;
  key: string | null;
  text: string;
  tier: Tier;
};

type ChipHit = { box: Box; el: Element; keys: readonly (string | null)[] };

type Stats = { rings: number; items: number; merged: number };

type Overlay = {
  setShown: (groups: Shown[]) => void;
  applyShown: (groups: Shown[], removed: Element[]) => void;
  setHover: (els: readonly Element[], pointer: Element | null) => void;
  setLook: (look: Look) => void;
  refresh: () => void;
  pick: (x: number, y: number) => Element | null;
  chipBox: (x: number, y: number) => ChipBox | null;
  boxOf: (el: Element) => DOMRect | null;
  dock: (el: Element | null, node: HTMLElement | null) => boolean;
  request: () => void;
  stats: () => Stats;
  idle: () => boolean;
  destroy: () => void;
};

type Box = { x: number; y: number; w: number; h: number };

type Point = { x: number; y: number };

type Kind =
  | "page"
  | "raised"
  | "fixed"
  | "scroller"
  | "sticky"
  | "loose"
  | "top";

type Block = { el: Element; box: Box };

type Pin = { el: Element; z: number; boxes: Box[] };

type PinScan = {
  height: number;
  node: Node | null;
  out: Pin[];
  rest: boolean;
  root: number;
  roots: Node[];
  version: number;
  walker: TreeWalker | null;
  width: number;
};

type Surface = {
  blocked: Block[];
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dpr: number;
  live: boolean;
  floor: number;
  ceil: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  hits: ChipHit[];
  ox: number;
  oy: number;
};

type Placed = {
  image: HTMLCanvasElement | OffscreenCanvas;
  x: number;
  y: number;
};

type Span = { x0: number; y0: number; x1: number; y1: number };

type Grid = {
  owner: Layer | null;
  rows: Map<number, Set<Entry>>;
  tall: Set<Entry>;
  size: number;
};

type Entry = {
  el: Element;
  group: Shown;
  slot: number;
  grid: Grid | null;
  from: number;
  to: number;
  x: number;
  y: number;
  w: number;
  h: number;
  radius: number;
  layer: Layer | null;
  layerAt: number;
  epoch: number;
  mark: number;
  cuts: readonly Cut[];
  mode: Mode;
  lookAt: number;
  parts: readonly Box[];
};

type Cut = { el: Element; x: boolean; y: boolean };

type StickyPlan = {
  clip: string;
  content: string;
  width: number;
  left: number;
  top: number;
  height: number;
  pin: number;
};

type ScrollerView = {
  width: number;
  height: number;
  full: number;
  open: boolean;
  scrolls: boolean;
};

type ScrollerPlace = {
  clip: string | null;
  max: Extent;
  scroll: Extent;
  view: ScrollerView;
  rest: Point | null;
};

type Plan = {
  layer: Layer;
  width: number;
  entries: Entry[];
  place: ScrollerPlace | null;
  sticky: StickyPlan | null;
};

type Layer = {
  kind: Kind;
  key: Element | string;
  host: Host | null;
  source: Element | null;
  sticky: Element | null;
  parent: Layer | null;
  clip: HTMLDivElement;
  content: HTMLDivElement;
  canvas: HTMLCanvasElement;
  surface: Surface;
  animations: Animation[];
  max: Extent;
  bandTop: number;
  bandHeight: number;
  bandLeft: number;
  dirty: boolean;
  drawn: number;
  merged: number;
  mounted: boolean;
  dropped: boolean;
  whole: boolean;
  shift: string;
  grid: Grid;
  items: Entry[];
  free: HTMLDivElement | null;
  freeRoot: HTMLDivElement | null;
  freeAnimations: Animation[];
  seen: Extent | null;
  clipsY: boolean;
};

type Host = {
  z: number;
  key: string;
  el: HTMLElement;
  inner: HTMLDivElement;
  shadow: ShadowRoot;
  untrack: () => void;
  users: number;
  flows: boolean;
};

type Dock = { el: Element; node: HTMLElement; side: Side | null };

type Region = { left: number; top: number; right: number; bottom: number };

type Walk = {
  chain: Element[];
  fixed: boolean;
  loose: boolean;
  spun: boolean;
  sticky: Element | null;
  z: number;
};

type Ring = {
  box: Box;
  parts: readonly Box[];
  el: Element | null;
  radius: number;
  tier: Shown["tier"];
  chips: ChipSpec[];
  issues: readonly Issue[];
  hover: boolean;
};

type Paint = {
  look: Look;
  wide: boolean;
  forced: boolean;
  ink: string;
  paper: string;
  stamps: ChipStamps;
  widthOf: (font: string, text: string) => number;
};

type Cell = { entries: Entry[]; boxes: Box[] };

type Probe = {
  crossing: Crossing;
  strict: boolean;
  taken: Set<number> | null;
  w: number;
};

type Crossing = {
  rings: readonly Ring[];
  outers: readonly Box[];
  cells: Map<number, number[]>;
  wide: number[];
};

type Mutated = { node: Node; stamp: number };

type Follow = { list: Entry[]; until: number; version: number };

type Extent = { x: number; y: number };

type TimelineCtor = new (options: {
  source: Element;
  axis: string;
}) => AnimationTimeline;

const CARD_Z = 2_147_483_647;

const TOP_LOOSE = "top:loose";
const LOOSE_KEYS = ["loose", TOP_LOOSE] as const;

const PICK_SLOP = 3;
const CROSS_CAP = 400;
const BAND = 2;
const BAND_MIN = 1.5;
const MAX_PIXELS = 12_000_000;
const CROP = 32;
const PINCH_SETTLE_MS = 120;
const PINCH_BUDGET = 1.5;
const SCROLL_IDLE = 140;
const STICKY_PAD = 40;
const FOLLOW_MS = 600;
const STILL_FRAMES = 6;
const ROW = 256;
const MAX_ROWS = 64;
const CELL = 96;
const MERGE_AT = 2;
const MERGE_SIZE = CELL * 2;
const DENSE_AT = 150;
const CHIP_COL = 24;
const CROSS_CELL = 128;
const CROSS_SPAN = 64;
const PLACE_ORDER: readonly Tone[] = TONES.toReversed();
const WHOLE_MAX = 256;
const WHOLE_PAD = 8;
const OPEN_REACH: number = CHIP_REACH + WHOLE_PAD;
const WHOLE_CHIP = 160;
const WHOLE_SIDE = 4096;
const AHEAD = 6;
const AHEAD_MS = 2;
const NEW_MS = 3;
const SWEEP_MS = 1;
const CLOCK_EVERY = 64;
const LOG_CAP = 256;
const WIDTH_CAP = 2048;
const LOOSE_PROBE = 8;
const PROBE_SAMPLES = 8;
const PROBE_SCOPES = 32;
const FOLLOW_CAP = 256;
const PIN_MS = 500;
const PIN_PROBE = 64;
const PIN_SLICE = 4;
const PIN_CHECK = 64;
const PAINT_ONLY = new Set([
  "backdrop-filter",
  "background-position",
  "background-position-x",
  "background-position-y",
  "background-size",
  "box-shadow",
  "clip-path",
  "fill",
  "fill-opacity",
  "filter",
  "mask-position",
  "mask-size",
  "offset-anchor",
  "offset-distance",
  "offset-path",
  "offset-position",
  "offset-rotate",
  "opacity",
  "outline-offset",
  "outline-width",
  "perspective",
  "perspective-origin",
  "rotate",
  "scale",
  "stroke",
  "stroke-dashoffset",
  "stroke-opacity",
  "text-shadow",
  "transform",
  "transform-origin",
  "translate",
]);
const FRAME_KEYS = new Set(["composite", "computedOffset", "easing", "offset"]);

const required = <T>(value: T | null | undefined): T => {
  if (value === null || value === undefined) {
    throw new TypeError("pomitka: missing value");
  }

  return value;
};

const makeSurface = (canvas: HTMLCanvasElement, wide: boolean): Surface => {
  canvas.width = 1;
  canvas.height = 1;
  canvas.style.width = "0px";
  canvas.style.height = "0px";

  return {
    blocked: [],
    bottom: Number.POSITIVE_INFINITY,
    canvas,
    ctx: required(
      canvas.getContext("2d", wide ? { colorSpace: "display-p3" } : undefined)
    ),
    ceil: Number.POSITIVE_INFINITY,
    dpr: 0,
    floor: 0,
    height: 0,
    hits: [],
    left: 0,
    live: false,
    ox: 0,
    oy: 0,
    right: Number.POSITIVE_INFINITY,
    top: Number.NEGATIVE_INFINITY,
    width: 0,
  };
};

type Room = Pick<
  Element,
  | "clientHeight"
  | "clientLeft"
  | "clientTop"
  | "clientWidth"
  | "scrollHeight"
  | "scrollLeft"
  | "scrollTop"
  | "scrollWidth"
>;

const roomOf = (el: Element): Room => {
  const zoom = zoomOf(el);

  if (zoom === 1) {
    return el;
  }

  return {
    clientHeight: el.clientHeight * zoom,
    clientLeft: el.clientLeft * zoom,
    clientTop: el.clientTop * zoom,
    clientWidth: el.clientWidth * zoom,
    scrollHeight: el.scrollHeight * zoom,
    scrollLeft: el.scrollLeft * zoom,
    scrollTop: el.scrollTop * zoom,
    scrollWidth: el.scrollWidth * zoom,
  };
};

const spanX = (source: Room): { left: number; width: number } => {
  const view = source.clientWidth;
  const width = Math.min(view * 2, source.scrollWidth);
  const left = Math.max(
    0,
    Math.min(
      Math.floor(source.scrollLeft - view / 2),
      source.scrollWidth - width
    )
  );

  return { left, width };
};

const pinchOf = (): number =>
  Math.max(1, globalThis.visualViewport?.scale ?? 1);

const deviceRatio = () => (devicePixelRatio || 1) * pinchOf();

const budget = (): number => MAX_PIXELS * Math.min(PINCH_BUDGET, pinchOf());

const pageView = (): { readonly top: number; readonly height: number } => {
  const visual = globalThis.visualViewport;

  return visual && visual.scale > 1
    ? { height: visual.height, top: visual.pageTop }
    : { height: WIN.innerHeight, top: WIN.scrollY };
};

const ratioFor = (w: number, h: number) => {
  const device = deviceRatio();
  const most = Math.sqrt(budget() / Math.max(1, w * h));

  return most < device ? Math.max(1, Math.floor(most * 4) / 4) : device;
};

const sizeSurface = (s: Surface, w: number, h: number) => {
  s.width = w;
  s.height = h;
  s.dpr = ratioFor(w, h);
  s.live = true;
  s.hits = [];
};

const setCanvas = (
  s: Surface,
  w: number,
  h: number,
  cw: number,
  ch: number
) => {
  if (s.canvas.width !== w || s.canvas.height !== h) {
    s.canvas.width = w;
    s.canvas.height = h;
  } else {
    s.ctx.setTransform(1, 0, 0, 1, 0, 0);
    s.ctx.clearRect(0, 0, w, h);
  }

  const width = `${cw}px`;
  const height = `${ch}px`;

  if (s.canvas.style.width !== width) {
    s.canvas.style.width = width;
  }

  if (s.canvas.style.height !== height) {
    s.canvas.style.height = height;
  }
};

const exact = (v: number) => Math.abs(v - Math.round(v)) < 1e-6;

const unitOf = (dpr: number): number => {
  for (let k = 1; k <= CROP; k += 1) {
    if (exact(k * dpr)) {
      return k * Math.ceil(CROP / k);
    }
  }

  return 0;
};

const fitSurface = (s: Surface, span: Span | null) => {
  const fullW = Math.max(1, Math.round(s.width * s.dpr));
  const fullH = Math.max(1, Math.round(s.height * s.dpr));
  const unit =
    exact(s.width * s.dpr) && exact(s.height * s.dpr) ? unitOf(s.dpr) : 0;
  const x0 =
    span && unit > 0 ? Math.max(0, Math.floor(span.x0 / unit) * unit) : 0;
  const y0 =
    span && unit > 0 ? Math.max(0, Math.floor(span.y0 / unit) * unit) : 0;
  const x1 = span && unit > 0 ? Math.ceil(span.x1 / unit) * unit : s.width;
  const y1 = span && unit > 0 ? Math.ceil(span.y1 / unit) * unit : s.height;
  const left = Math.round(x0 * s.dpr);
  const top = Math.round(y0 * s.dpr);
  const right = x1 >= s.width ? fullW : Math.round(x1 * s.dpr);
  const bottom = y1 >= s.height ? fullH : Math.round(y1 * s.dpr);

  if (span === null || right <= left || bottom <= top) {
    s.ox = 0;
    s.oy = 0;
    setCanvas(s, 1, 1, 0, 0);

    return false;
  }

  s.ox = x0;
  s.oy = y0;

  setCanvas(
    s,
    right - left,
    bottom - top,
    Math.min(x1, s.width) - x0,
    Math.min(y1, s.height) - y0
  );

  s.ctx.setTransform(s.dpr, 0, 0, s.dpr, -left, -top);
  s.ctx.textBaseline = "alphabetic";

  return true;
};

const releaseSurface = (s: Surface) => {
  s.hits = [];

  if (!s.live && s.width === 0) {
    return;
  }

  s.canvas.width = 1;
  s.canvas.height = 1;
  s.canvas.style.width = "0px";
  s.canvas.style.height = "0px";
  s.width = 0;
  s.height = 0;
  s.ox = 0;
  s.oy = 0;
  s.live = false;
};

const makeGrid = (owner: Layer | null): Grid => ({
  owner,
  rows: new Map(),
  size: 0,
  tall: new Set(),
});

const gridAdd = (grid: Grid, e: Entry) => {
  e.grid = grid;
  grid.size += 1;
  e.from = Math.floor(e.y / ROW);
  e.to = Math.floor((e.y + e.h) / ROW);

  if (e.to - e.from > MAX_ROWS) {
    grid.tall.add(e);

    return;
  }

  for (let row = e.from; row <= e.to; row += 1) {
    const set = grid.rows.get(row);

    if (set) {
      set.add(e);
    } else {
      grid.rows.set(row, new Set([e]));
    }
  }
};

const gridRemove = (e: Entry) => {
  const { grid } = e;

  if (!grid) {
    return;
  }

  e.grid = null;
  grid.size -= 1;

  if (e.to - e.from > MAX_ROWS) {
    grid.tall.delete(e);

    return;
  }

  for (let row = e.from; row <= e.to; row += 1) {
    const set = grid.rows.get(row);

    if (set) {
      set.delete(e);

      if (set.size === 0) {
        grid.rows.delete(row);
      }
    }
  }
};

const gridEntries = (grid: Grid): Entry[] => {
  const out = new Set<Entry>(grid.tall);

  for (const set of grid.rows.values()) {
    for (const e of set) {
      out.add(e);
    }
  }

  return [...out];
};

const takeInto = (
  set: Iterable<Entry>,
  top: number,
  bottom: number,
  mark: number,
  out: Entry[]
) => {
  for (const e of set) {
    if (e.mark !== mark && e.y <= bottom && e.y + e.h >= top) {
      e.mark = mark;
      out.push(e);
    }
  }
};

const gridQuery = (
  grid: Grid,
  top: number,
  bottom: number,
  mark: number,
  out: Entry[]
) => {
  takeInto(grid.tall, top, bottom, mark, out);

  const from = Math.floor(top / ROW);
  const to = Math.floor(bottom / ROW);

  if (!(to - from <= grid.rows.size)) {
    for (const set of grid.rows.values()) {
      takeInto(set, top, bottom, mark, out);
    }

    return;
  }

  for (let row = from; row <= to; row += 1) {
    const set = grid.rows.get(row);

    if (set) {
      takeInto(set, top, bottom, mark, out);
    }
  }
};

const div = (css: string) => {
  const el = DOC.createElement(document, "div");

  el.style.cssText = css;

  return el;
};

const scrollable = (el: Element, style: CSSStyleDeclaration) => {
  const y =
    (SCROLLING.has(style.overflowY) ||
      (style.overflowY === "hidden" && SCROLLING.has(style.overflowX))) &&
    el.scrollHeight > el.clientHeight;
  const x = SCROLLING.has(style.overflowX) && el.scrollWidth > el.clientWidth;

  return x || y;
};

const CLIPS_OWN: ReadonlySet<string> = new Set([
  "-webkit-box",
  "block",
  "flex",
  "flow-root",
  "grid",
  "inline-block",
  "inline-flex",
  "inline-grid",
  "list-item",
  "table-cell",
]);

const clipsFlush = ({ overflowClipMargin }: CSSStyleDeclaration): boolean =>
  ["", undefined].includes(overflowClipMargin) ||
  hasPrefix(overflowClipMargin, "0px");

const cutOf = (parent: Element, style: CSSStyleDeclaration): Cut | null => {
  const x = CLIPS.has(style.overflowX);
  const y = CLIPS.has(style.overflowY);

  return (x || y) && CLIPS_OWN.has(style.display) && clipsFlush(style)
    ? { el: parent, x, y }
    : null;
};

const NO_CUTS: readonly Cut[] = [];

const CUT_MEMO = new Map<Element, readonly Cut[]>();

const loops = (style: CSSStyleDeclaration): boolean =>
  style.animationName !== "none" &&
  style.animationIterationCount.includes("infinite") &&
  style.animationPlayState.includes("running");

const leavesFlow = (style: CSSStyleDeclaration): boolean =>
  style.position === "absolute" || style.position === "fixed" || loops(style);

const opaqueHost = (parent: Element): boolean =>
  parent === DOC.documentElement(document) ||
  parent === DOC.body(document) ||
  tagOf(parent).includes("-");

const kept = (node: Element, cuts: readonly Cut[]): readonly Cut[] => {
  if (CUT_MEMO.size === 0) {
    microtask(() => {
      CUT_MEMO.clear();
    });
  }

  CUT_MEMO.set(node, cuts);

  return cuts;
};

const cutsAbove = (node: Element, own: CSSStyleDeclaration): readonly Cut[] => {
  const known = CUT_MEMO.get(node);

  if (known !== undefined) {
    return known;
  }

  const parent = flatParentOf(node);

  if (parent === null || leavesFlow(own) || opaqueHost(parent)) {
    return kept(node, NO_CUTS);
  }

  const style = getComputedStyle(parent);

  if (SCROLLING.has(style.overflowX) || SCROLLING.has(style.overflowY)) {
    return kept(node, NO_CUTS);
  }

  const cut = cutOf(parent, style);
  const rest = cutsAbove(parent, style);

  return kept(node, cut === null ? rest : [cut, ...rest]);
};

const cutsOf = (el: Element): readonly Cut[] =>
  cutsAbove(el, getComputedStyle(el));

const cutsPart = (axis: string): boolean =>
  CLIPS.has(axis) || SCROLLING.has(axis);

const portsOf = (el: Element): readonly Cut[] => {
  const cuts: Cut[] = [];
  const own = getComputedStyle(el);
  let escape = escapeOf(own);
  let turns = loops(own);

  for (
    let at = flatParentOf(el);
    at !== null && at !== DOC.documentElement(document) && !turns;
    at = flatParentOf(at)
  ) {
    const style = getComputedStyle(at);

    turns = loops(style);

    if (holdsEscape(escape, style)) {
      const x = cutsPart(style.overflowX);
      const y = cutsPart(style.overflowY);

      if (
        (x || y) &&
        CLIPS_OWN.has(style.display) &&
        clipsFlush(style) &&
        !viewportFlow(at)
      ) {
        cuts.push({ el: at, x, y });
      }

      escape = escapeOf(style);
    }
  }

  return cuts;
};

const cutRect = (r: DOMRect, cuts: readonly Cut[]): DOMRect | null => {
  let { bottom, left, right, top } = r;

  for (const cut of cuts) {
    const box = cut.el.getBoundingClientRect();

    if (cut.x) {
      left = Math.max(left, box.left);
      right = Math.min(right, box.right);
    }

    if (cut.y) {
      top = Math.max(top, box.top);
      bottom = Math.min(bottom, box.bottom);
    }
  }

  return right > left && bottom > top
    ? new DOMRect(left, top, right - left, bottom - top)
    : null;
};

type Area = { rect: DOMRect; parts: readonly DOMRect[] };

const areaOf = (el: Element, mode: Mode, cuts: readonly Cut[]): Area | null => {
  const parts = areasOf(el, mode).flatMap((part) => cutRect(part, cuts) ?? []);
  const rect = unionOf(parts);

  return rect === null ? null : { parts, rect };
};

const NO_PARTS: readonly Box[] = [];

const samePart = (a: Box, b: Box | undefined): boolean =>
  b !== undefined &&
  Math.abs(a.x - b.x) < 0.5 &&
  Math.abs(a.y - b.y) < 0.5 &&
  Math.abs(a.w - b.w) < 0.5 &&
  Math.abs(a.h - b.h) < 0.5;

const partsWithin = ({ parts, rect }: Area): readonly Box[] =>
  parts.length < 2
    ? NO_PARTS
    : parts.map((part) => ({
        h: part.height,
        w: part.width,
        x: part.left - rect.left,
        y: part.top - rect.top,
      }));

const clips = (style: CSSStyleDeclaration) =>
  style.overflowX !== "visible" || style.overflowY !== "visible";

const zOf = (style: CSSStyleDeclaration) => {
  if (style.position === "static") {
    return null;
  }

  const z = Math.trunc(Number(style.zIndex));

  return Number.isNaN(z) ? null : z;
};

const takeZ = (walk: Walk, style: CSSStyleDeclaration) => {
  const z = zOf(style);

  if (z !== null) {
    walk.z = z;
  }
};

const outOfFlow = (style: CSSStyleDeclaration) =>
  style.display === "none" ||
  style.position === "absolute" ||
  style.position === "fixed";

const isTransformed = (style: CSSStyleDeclaration) =>
  style.transform !== "none" || style.filter !== "none";

const visitFixed = (
  node: Element,
  style: CSSStyleDeclaration,
  walk: Walk,
  stop: Element | null
) => {
  walk.fixed = true;

  if (walk.sticky) {
    walk.loose = true;
  }

  if (isTransformed(style)) {
    walk.spun = true;
  }

  let up = parentOf(node);

  while (up && up !== DOC.documentElement(document)) {
    const upStyle = getComputedStyle(up);

    takeZ(walk, upStyle);

    if (isTransformed(upStyle) || upStyle.contain.includes("paint")) {
      walk.loose = true;
    }

    up = up === stop ? null : parentOf(up);
  }
};

const visitSticky = (node: Element, style: CSSStyleDeclaration, walk: Walk) => {
  if (walk.sticky || walk.chain.length > 0) {
    walk.loose = true;
  }

  walk.sticky ??= node;

  const parent = parentOf(node);
  const parentDisplay = parent ? getComputedStyle(parent).display : "block";

  if (parentDisplay.includes("grid") || parentDisplay === "contents") {
    walk.loose = true;
  }

  if (style.top === "auto" || style.bottom !== "auto") {
    walk.loose = true;
  }
};

const sticks = (el: Element): boolean => {
  for (let node = upOf(el); node !== null; node = upOf(node)) {
    const style = getComputedStyle(node);

    if (viewportFlow(node)) {
      return true;
    }

    if (style.overflowX !== "clip" && clips(style)) {
      return scrollable(node, style);
    }
  }

  return true;
};

const addScroller = (node: Element, walk: Walk) => {
  if (walk.sticky) {
    walk.loose = true;
  }

  walk.chain.unshift(node);
};

const walkChain = (el: Element, stop: Element | null = null) => {
  const walk: Walk = {
    chain: [],
    fixed: false,
    loose: false,
    spun: false,
    sticky: null,
    z: 0,
  };

  for (
    let node: Element | null = el;
    node && node !== DOC.documentElement(document);
    node = upOf(node)
  ) {
    const style = getComputedStyle(node);

    takeZ(walk, style);

    if (node === stop) {
      if (node !== el && scrollable(node, style)) {
        addScroller(node, walk);
      }

      break;
    }

    if (node === DOC.body(document)) {
      if (scrollable(node, style)) {
        walk.chain.unshift(node);
      }

      break;
    }

    if (style.position === "fixed") {
      if (node !== el && scrollable(node, style)) {
        addScroller(node, walk);
      }

      visitFixed(node, style, walk, stop);

      break;
    }

    if (style.position === "sticky" && sticks(node)) {
      visitSticky(node, style, walk);
    } else if (walk.sticky && clips(style)) {
      walk.loose = true;
    }

    if (node !== el && scrollable(node, style)) {
      addScroller(node, walk);
    }
  }

  return walk;
};

const clipCss = (kind: Kind) => {
  if (kind === "scroller") {
    return "position:absolute;overflow:hidden;";
  }

  if (kind === "sticky") {
    return "position:absolute;display:flow-root;";
  }

  if (kind === "fixed" || kind === "loose" || kind === "top") {
    return "position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden;";
  }

  return "position:absolute;left:0;top:0;";
};

const canvasCss = (kind: Kind) =>
  kind === "scroller"
    ? "position:absolute;left:0;top:0;"
    : "position:absolute;left:0;top:0;will-change:transform;";

const viewOf = (layer: Layer, place: ScrollerPlace | null): void => {
  const s = layer.surface;

  s.ceil = Number.POSITIVE_INFINITY;
  s.top = Number.NEGATIVE_INFINITY;
  s.bottom = Number.POSITIVE_INFINITY;
  layer.seen = place && place.scroll;
  layer.clipsY = false;

  if (place === null) {
    s.left = 0;
    s.right = Number.POSITIVE_INFINITY;

    return;
  }

  const { scroll, view } = place;

  s.left = scroll.x - layer.bandLeft;
  s.right = scroll.x + view.width - layer.bandLeft;

  if (view.open) {
    s.floor = 0;

    return;
  }

  if (view.scrolls) {
    s.ceil = view.full - layer.bandTop;

    return;
  }

  layer.clipsY = true;
  s.top = scroll.y - layer.bandTop;
  s.bottom = s.top + view.height;
  s.floor = Math.max(s.floor, s.top);
  s.ceil = s.bottom;
};

const floorOf = (plan: Plan) => {
  if (plan.sticky) {
    return Math.max(0, -plan.sticky.pin);
  }

  return plan.layer.whole ? Math.max(0, -plan.layer.bandTop) : 0;
};

const unclipped = (css: string): string =>
  css.replace(/overflow[^;]*;?/gu, "").replace(/clip-path:[^;]*;?/u, "");

const maxOf = (layer: Layer): Extent => {
  const s = roomOf(required(layer.source));

  return {
    x: Math.max(0, s.scrollWidth - s.clientWidth),
    y: Math.max(0, s.scrollHeight - s.clientHeight),
  };
};

const setScrollKeyframes = (animations: readonly Animation[], max: Extent) => {
  const [y, x] = animations;
  const yEffect = y?.effect;

  if (
    yEffect instanceof KeyframeEffect &&
    typeof yEffect.setKeyframes === "function"
  ) {
    yEffect.setKeyframes([
      { transform: "translateY(0px)" },
      { transform: `translateY(${-max.y}px)` },
    ]);
  }

  const xEffect = x?.effect;

  if (
    xEffect instanceof KeyframeEffect &&
    typeof xEffect.setKeyframes === "function"
  ) {
    xEffect.setKeyframes([
      { transform: "translateX(0px)" },
      { transform: `translateX(${-max.x}px)` },
    ]);
  }
};

const applyKeyframes = (layer: Layer, max: Extent) => {
  if (max.y === layer.max.y && max.x === layer.max.x) {
    return;
  }

  layer.max = max;

  setScrollKeyframes(layer.animations, max);
  setScrollKeyframes(layer.freeAnimations, max);
};

const bodyEnd = () => {
  const body = DOC.body(document);
  const margin =
    (leadingNumber(getComputedStyle(body).marginBottom) || 0) * zoomOf(body);

  return Math.ceil(body.getBoundingClientRect().bottom + WIN.scrollY + margin);
};

const pageRoot = (): Element =>
  DOC.scrollingElement(document) ?? DOC.documentElement(document);

const topOf = (el: Element): Element | null => {
  for (let node: Element | null = el; node; node = upOf(node)) {
    if (
      (node.localName === "dialog" && node.matches(":modal")) ||
      (node.hasAttribute("popover") && node.matches(":popover-open"))
    ) {
      return node;
    }
  }

  return null;
};

const isPageKind = (kind: Kind) => kind === "page" || kind === "raised";

const isTimelineCtor = (value: unknown): value is TimelineCtor =>
  typeof value === "function";

const TIMELINE: TimelineCtor | null = (() => {
  const value: unknown = (globalThis as { ScrollTimeline?: unknown })
    .ScrollTimeline;

  return isTimelineCtor(value) ? value : null;
})();

const paintOnly = (name: string) =>
  PAINT_ONLY.has(name) ||
  hasSuffix(name, "-color") ||
  hasSuffix(name, "-radius");

const kebabOf = (key: string) =>
  key.replace(/[A-Z]/gu, (c) => `-${c.toLowerCase()}`);

const framesPaintOnly = (effect: KeyframeEffect): boolean =>
  effect
    .getKeyframes()
    .every((frame) =>
      Object.keys(frame).every(
        (key) => FRAME_KEYS.has(key) || paintOnly(kebabOf(key))
      )
    );

const movesOnlyInside = (event: Event, target: Element): boolean => {
  if (event instanceof TransitionEvent) {
    return paintOnly(event.propertyName);
  }

  if (!(event instanceof AnimationEvent)) {
    return false;
  }

  const own = target
    .getAnimations({ subtree: true })
    .filter(
      (animation) =>
        animation instanceof CSSAnimation &&
        animation.animationName === event.animationName &&
        animation.effect instanceof KeyframeEffect &&
        animation.effect.target === target &&
        (animation.effect.pseudoElement ?? "") === event.pseudoElement
    );

  return (
    own.length > 0 &&
    own.every(
      (animation) =>
        animation.effect instanceof KeyframeEffect &&
        framesPaintOnly(animation.effect)
    )
  );
};

const isOwnNode = (node: Node) =>
  node instanceof Element && hasPrefix(tagOf(node), "pomitka");

const paintsBox = (style: CSSStyleDeclaration) =>
  style.backgroundImage !== "none" ||
  (rgbaOf(style.backgroundColor)?.a ?? 0) > 0;

const shownChildren = (el: Element): Element[] => {
  if (el instanceof HTMLSlotElement) {
    const slotted = el.assignedElements({ flatten: true });

    if (slotted.length > 0) {
      return slotted;
    }
  }

  return [...(el.shadowRoot ?? el).children];
};

const paintersOf = (el: Element, style: CSSStyleDeclaration): Element[] => {
  if (paintsBox(style)) {
    return [el];
  }

  const out: Element[] = [];
  const queue = shownChildren(el);

  for (let i = 0; i < queue.length && i < PIN_PROBE; i += 1) {
    const next = required(queue[i]);
    const s = getComputedStyle(next);

    if (s.display === "none" || s.opacity === "0") {
      continue;
    }

    if (s.visibility === "visible" && paintsBox(s)) {
      out.push(next);
    } else {
      queue.push(...shownChildren(next));
    }
  }

  return out;
};

const nextOf = (walker: TreeWalker): Node | null => {
  for (;;) {
    const sibling = walker.nextSibling();

    if (sibling) {
      return sibling;
    }

    if (!walker.parentNode()) {
      return null;
    }
  }
};

const pinsKeyOf = (pins: readonly Pin[]) =>
  pins
    .map(
      (pin) =>
        `${pin.z}:${pin.boxes.map((b) => `${Math.round(b.x)},${Math.round(b.y)},${Math.round(b.w)},${Math.round(b.h)}`).join(";")}`
    )
    .join("|");

const composedContains = (node: Node, el: Element) => {
  let current: Node = el;

  for (;;) {
    if (node.contains(current)) {
      return true;
    }

    const root = current.getRootNode();

    if (!(root instanceof ShadowRoot)) {
      return false;
    }

    current = root.host;
  }
};

const unionBox = (boxes: Box[]): Box => {
  let left = Number.POSITIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;

  for (const b of boxes) {
    left = Math.min(left, b.x);
    top = Math.min(top, b.y);
    right = Math.max(right, b.x + b.w);
    bottom = Math.max(bottom, b.y + b.h);
  }

  return { h: bottom - top, w: right - left, x: left, y: top };
};

const cellKey = (cx: number, cy: number) => (cy + 4096) * 16_384 + cx + 4096;

const hiddenOrSkipped = (el: Element): "hidden" | "skipped" | null => {
  if (typeof el.checkVisibility !== "function") {
    return null;
  }

  if (checkVisibilityOf(el, { contentVisibilityAuto: true })) {
    return null;
  }

  return checkVisibilityOf(el) ? "skipped" : "hidden";
};

const boxOf = (el: Element): DOMRect | null =>
  el.isConnected ? el.getBoundingClientRect() : null;

const lineOf = (s: Surface, lw: number) =>
  Math.max(1, Math.round(lw * s.dpr)) / s.dpr;

const snapLine = (s: Surface, v: number, lw: number) => {
  const d = Math.max(1, Math.round(lw * s.dpr));

  return (Math.round(v * s.dpr - d / 2) + d / 2) / s.dpr;
};

const ringPath = (
  s: Surface,
  box: Box,
  off: number,
  radius: number,
  lw: number
) => {
  const edge = 1 + lw / 2;
  const x = Math.max(edge, snapLine(s, box.x - off, lw));
  const y = Math.max(edge, snapLine(s, box.y - off, lw));
  const right = Math.min(s.width - edge, snapLine(s, box.x + box.w + off, lw));
  const bottom = Math.min(
    s.height - edge,
    snapLine(s, box.y + box.h + off, lw)
  );
  const w = Math.max(0, right - x);
  const h = Math.max(0, bottom - y);

  s.ctx.roundRect(x, y, w, h, Math.max(0, Math.min(radius, w / 2, h / 2)));
};

const toneOf = (ring: Ring): Tone =>
  ring.chips.length > 0 && ring.chips.every((chip) => chip.hollow)
    ? "ignored"
    : ring.tier;

const outerBox = (s: Surface, box: Box): Box => {
  const half = lineOf(s, RING_W) / 2;
  const x = snapLine(s, box.x - RING_OFF, RING_W) - half;
  const y = snapLine(s, box.y - RING_OFF, RING_W) - half;
  const right = snapLine(s, box.x + box.w + RING_OFF, RING_W) + half;
  const bottom = snapLine(s, box.y + box.h + RING_OFF, RING_W) + half;

  return { h: bottom - y, w: right - x, x, y };
};

const outerOf = (s: Surface, ring: Ring): Box =>
  outerBox(s, ring.parts[0] ?? ring.box);

const outlinePath = (
  s: Surface,
  points: readonly Point[],
  radius: number,
  lw: number
) => {
  const edge = 1 + lw / 2;
  const at = points.map(({ x, y }) => ({
    x: Math.max(edge, Math.min(s.width - edge, snapLine(s, x, lw))),
    y: Math.max(edge, Math.min(s.height - edge, snapLine(s, y, lw))),
  }));
  const last = at.at(-1);
  const [first] = at;

  if (first === undefined || last === undefined) {
    return;
  }

  s.ctx.moveTo((last.x + first.x) / 2, (last.y + first.y) / 2);

  for (const [i, point] of indexed(at)) {
    const before = at[i - 1] ?? last;
    const after = at[i + 1] ?? first;
    const room = Math.min(
      Math.hypot(point.x - before.x, point.y - before.y),
      Math.hypot(after.x - point.x, after.y - point.y)
    );

    s.ctx.arcTo(point.x, point.y, after.x, after.y, Math.min(radius, room / 2));
  }

  s.ctx.closePath();
};

const tracePath = (s: Surface, ring: Ring, off: number, lw: number) => {
  for (const group of joinedParts(ring.parts, RING_OUT)) {
    const [only] = group;

    if (group.length === 1 && only !== undefined) {
      ringPath(s, only, off, ring.radius + off, lw);
    } else {
      outlinePath(s, outlineOf(group, off), ring.radius + off, lw);
    }
  }
};

const strokeRings = (
  s: Surface,
  rings: readonly Ring[],
  tone: Tone,
  halo: boolean,
  color: string
) => {
  const off = halo ? HALO_OFF : RING_OFF;
  const lw = halo ? HALO_W : RING_W;
  let drawn = false;

  s.ctx.beginPath();

  for (const ring of rings) {
    if ((!halo || ring.hover) && toneOf(ring) === tone) {
      tracePath(s, ring, off, lw);
      drawn = true;
    }
  }

  if (drawn) {
    s.ctx.lineWidth = lineOf(s, lw);
    s.ctx.strokeStyle = color;
    s.ctx.stroke();
  }
};

const paintRings = (s: Surface, rings: readonly Ring[], paint: Paint) => {
  const { forced, look, wide } = paint;
  const color = (tone: Tone, lit: boolean) =>
    ringColor(tone, look.theme, wide, forced, lit);

  if (forced) {
    const lit = rings.filter((ring) => ring.hover);

    for (const tone of TONES) {
      strokeRings(s, rings, tone, false, color(tone, false));
      strokeRings(s, lit, tone, false, color(tone, true));
    }

    return;
  }

  for (const tone of TONES) {
    strokeRings(s, rings, tone, true, haloColor(tone, look.theme, wide));
  }

  for (const tone of TONES) {
    strokeRings(s, rings, tone, false, color(tone, false));
  }
};

const spotsFor = (s: Surface, o: Box, w: number, ring: Ring): Point[] => {
  const clamped = Math.max(0, Math.min(o.x, s.width - w));
  const left = clamped + w > o.x && clamped < o.x + o.w ? clamped : o.x;
  const right = o.x + o.w - w;
  const above = o.y - CHIP_GAP - CHIP_H;
  const below = o.y + o.h + CHIP_GAP;

  const middle = o.y + o.h / 2 - CHIP_H / 2;
  const spots = [
    { x: left, y: above },
    { x: right, y: above },
    { x: left, y: below },
    { x: right, y: below },
    { x: o.x + o.w + CHIP_GAP, y: middle },
    { x: o.x - CHIP_GAP - w, y: middle },
  ];

  if (
    !spots.some((spot) =>
      pinned(s, { h: CHIP_H, w, x: spot.x, y: spot.y }, ring, true)
    )
  ) {
    return spots;
  }

  const sides = s.blocked.flatMap((block) =>
    underBlock(block, ring)
      ? [block.box.x - CHIP_GAP - w, block.box.x + block.box.w + CHIP_GAP]
      : []
  );

  return [
    ...spots,
    { x: o.x - CHIP_GAP - w, y: above },
    { x: o.x - CHIP_GAP - w, y: below },
    ...sides.flatMap((x) => [middle, above, below].map((y) => ({ x, y }))),
  ];
};

const meets = (a: Box, b: Box): boolean =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

const holds = (b: Box, x: number, y: number): boolean =>
  x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

const underBlock = (block: Block, ring: Ring): boolean =>
  holds(block.box, ring.box.x + ring.box.w / 2, ring.box.y + ring.box.h / 2) &&
  !(ring.el !== null && composedContains(block.el, ring.el));

const pinned = (s: Surface, b: Box, ring: Ring, strict = false): boolean => {
  const cx = ring.box.x + ring.box.w / 2;
  const cy = ring.box.y + ring.box.h / 2;

  return s.blocked.some(
    (block) =>
      meets(b, block.box) &&
      (strict || !holds(block.box, cx, cy)) &&
      !(ring.el !== null && composedContains(block.el, ring.el))
  );
};

const fits = (s: Surface, b: Box) =>
  b.x >= Math.max(0, s.left) &&
  b.y >= s.floor &&
  b.x + b.w <= Math.min(s.width, s.right) &&
  b.y + b.h <= Math.min(s.height, s.ceil);

const cellsOf = (b: Box): number[] => {
  const keys: number[] = [];

  for (
    let cy = Math.floor(b.y / CHIP_H);
    cy <= Math.floor((b.y + b.h) / CHIP_H);
    cy += 1
  ) {
    for (
      let cx = Math.floor(b.x / CHIP_COL);
      cx <= Math.floor((b.x + b.w) / CHIP_COL);
      cx += 1
    ) {
      keys.push(cellKey(cx, cy));
    }
  }

  return keys;
};

const nearBox = (b: Box, o: Box, by: number) =>
  b.x < o.x + o.w + by &&
  b.x + b.w > o.x - by &&
  b.y < o.y + o.h + by &&
  b.y + b.h > o.y - by;

const within = (b: Box, o: Box, by: number) =>
  b.x >= o.x + by &&
  b.y >= o.y + by &&
  b.x + b.w <= o.x + o.w - by &&
  b.y + b.h <= o.y + o.h - by;

const spanOf = (from: number, to: number) =>
  [
    Math.floor(Math.min(from, to) / CROSS_CELL),
    Math.floor(Math.max(from, to) / CROSS_CELL),
  ] as const;

const crossingOf = (s: Surface, shown: readonly Ring[]): Crossing => {
  const rings = shown.flatMap((ring) => ring.parts.map(() => ring));
  const outers = shown.flatMap((ring) =>
    ring.parts.map((part) => outerBox(s, part))
  );
  const cells = new Map<number, number[]>();
  const wide: number[] = [];

  for (const [i, o] of indexed(outers)) {
    const [x0, x1] = spanOf(o.x, o.x + o.w);
    const [y0, y1] = spanOf(o.y, o.y + o.h);

    if (!((x1 - x0 + 1) * (y1 - y0 + 1) <= CROSS_SPAN)) {
      wide.push(i);
      continue;
    }

    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cx = x0; cx <= x1; cx += 1) {
        const key = cellKey(cx, cy);
        const list = cells.get(key);

        if (list) {
          list.push(i);
        } else {
          cells.set(key, [i]);
        }
      }
    }
  }

  return { cells, outers, rings, wide };
};

const crossesAt = (
  s: Surface,
  b: Box,
  ring: Ring,
  crossing: Crossing,
  i: number
) => {
  const o = required(crossing.outers[i]);

  return (
    crossing.rings[i] !== ring &&
    nearBox(b, o, CHIP_CLEAR) &&
    (!within(ring.box, o, 0) || !within(b, o, lineOf(s, RING_W) + CHIP_CLEAR))
  );
};

const crosses = (s: Surface, b: Box, ring: Ring, crossing: Crossing) => {
  for (const i of crossing.wide) {
    if (crossesAt(s, b, ring, crossing, i)) {
      return true;
    }
  }

  const [x0, x1] = spanOf(b.x - CHIP_CLEAR, b.x + b.w + CHIP_CLEAR);
  const [y0, y1] = spanOf(b.y - CHIP_CLEAR, b.y + b.h + CHIP_CLEAR);

  if (!((x1 - x0 + 1) * (y1 - y0 + 1) <= CROSS_SPAN)) {
    return crossing.outers.some((_, i) => crossesAt(s, b, ring, crossing, i));
  }

  for (let cy = y0; cy <= y1; cy += 1) {
    for (let cx = x0; cx <= x1; cx += 1) {
      for (const i of crossing.cells.get(cellKey(cx, cy)) ?? []) {
        if (crossesAt(s, b, ring, crossing, i)) {
          return true;
        }
      }
    }
  }

  return false;
};

const systemColor = (s: Surface, keyword: string) => {
  s.ctx.fillStyle = keyword;

  return s.ctx.fillStyle;
};

const clampBox = (s: Surface, x: number, y: number, w: number): Box => ({
  h: CHIP_H,
  w,
  x: Math.max(Math.max(0, s.left), Math.min(x, Math.min(s.width, s.right) - w)),
  y: Math.max(s.floor, Math.min(y, Math.min(s.height, s.ceil) - CHIP_H)),
});

const onOther = (box: Box, ring: Ring, rings: readonly Ring[]): boolean =>
  rings.some(
    (other) => other !== ring && other.parts.some((part) => meets(box, part))
  );

const forcedSpot = (
  s: Surface,
  ring: Ring,
  w: number,
  taken: Set<number>,
  rings: readonly Ring[]
): Box => {
  const o = outerOf(s, ring);
  const spots = [
    ...spotsFor(s, o, w, ring),
    { x: o.x + CHIP_GAP, y: o.y + CHIP_GAP },
    { x: o.x + o.w - w - CHIP_GAP, y: o.y + CHIP_GAP },
    { x: o.x + CHIP_GAP, y: o.y + o.h - CHIP_H - CHIP_GAP },
  ].map((spot) => clampBox(s, spot.x, spot.y, w));
  const open = spots.filter((box) =>
    cellsOf(box).every((key) => !taken.has(key))
  );
  const free =
    open.find(
      (box) => !pinned(s, box, ring, true) && !onOther(box, ring, rings)
    ) ??
    open.find((box) => !pinned(s, box, ring) && !onOther(box, ring, rings)) ??
    open.find((box) => !pinned(s, box, ring)) ??
    open[0];
  const box =
    free ??
    spots.find((spot) => !pinned(s, spot, ring)) ??
    spots[0] ??
    clampBox(s, o.x, o.y, w);

  for (const key of cellsOf(box)) {
    taken.add(key);
  }

  return box;
};

const inView = (s: Surface, ring: Ring): boolean =>
  ring.box.x + ring.box.w > Math.max(0, s.left) &&
  ring.box.x < Math.min(s.width, s.right) &&
  ring.box.y + ring.box.h + RING_OUT > s.top &&
  ring.box.y - RING_OUT < s.bottom;

const onOwn = (s: Surface, box: Box, ring: Ring): boolean =>
  ring.parts.length > 1 &&
  ring.parts.some((part) => nearBox(box, outerBox(s, part), CHIP_CLEAR));

const chipAt = (
  s: Surface,
  ring: Ring,
  spot: Point,
  { crossing, strict, taken, w }: Probe
): Box | null => {
  const box = { h: CHIP_H, w, x: spot.x, y: spot.y };

  if (
    !fits(s, box) ||
    pinned(s, box, ring, strict) ||
    onOwn(s, box, ring) ||
    crosses(s, box, ring, crossing)
  ) {
    return null;
  }

  return taken !== null && cellsOf(box).some((key) => taken.has(key))
    ? null
    : box;
};

const placeChip = (
  s: Surface,
  ring: Ring,
  w: number,
  taken: Set<number> | null,
  crossing: Crossing,
  commit = true
): Box | null => {
  const last = ring.parts.length > 1 ? ring.parts.at(-1) : undefined;
  const spots = [
    ...spotsFor(s, outerOf(s, ring), w, ring),
    ...(last === undefined ? [] : spotsFor(s, outerBox(s, last), w, ring)),
  ];

  for (const strict of s.blocked.length > 0 ? [true, false] : [false]) {
    for (const spot of spots) {
      const box = chipAt(s, ring, spot, { crossing, strict, taken, w });

      if (box !== null) {
        if (commit && taken !== null) {
          for (const key of cellsOf(box)) {
            taken.add(key);
          }
        }

        return box;
      }
    }
  }

  return null;
};

const lastSpot = (
  s: Surface,
  ring: Ring,
  w: number,
  taken: Set<number>,
  open: Crossing,
  rings: readonly Ring[]
): Box => {
  const near = placeChip(s, ring, w, taken, open, false);

  if (near === null || onOther(near, ring, rings)) {
    return forcedSpot(s, ring, w, taken, rings);
  }

  for (const key of cellsOf(near)) {
    taken.add(key);
  }

  return near;
};

const paintChip = (
  s: Surface,
  ring: Ring,
  layout: ChipLayout,
  box: Box,
  paint: Paint,
  placed: Placed[]
) => {
  const stamp = paint.stamps.get(
    {
      dpr: s.dpr,
      forced: paint.forced,
      ink: paint.ink,
      paper: paint.paper,
      theme: paint.look.theme,
      wide: paint.wide,
    },
    layout
  );

  if (stamp === null) {
    return;
  }

  placed.push({
    image: stamp.image,
    x: Math.round(box.x * s.dpr) - stamp.inset,
    y: Math.round(box.y * s.dpr) - stamp.inset,
  });

  if (ring.el) {
    s.hits.push({
      box,
      el: ring.el,
      keys: layout.tiles.map((tile) => tile.key),
    });
  }
};

const inkSpan = (
  s: Surface,
  rings: readonly Ring[],
  placed: readonly Placed[]
): Span => {
  const out = HALO_OUT + 2;
  const span: Span = {
    x0: Number.POSITIVE_INFINITY,
    x1: Number.NEGATIVE_INFINITY,
    y0: Number.POSITIVE_INFINITY,
    y1: Number.NEGATIVE_INFINITY,
  };

  for (const { box } of rings) {
    span.x0 = Math.min(span.x0, box.x - out);
    span.y0 = Math.min(span.y0, box.y - out);
    span.x1 = Math.max(span.x1, box.x + box.w + out);
    span.y1 = Math.max(span.y1, box.y + box.h + out);
  }

  for (const chip of placed) {
    const { height, width } = chip.image;

    span.x0 = Math.min(span.x0, chip.x / s.dpr);
    span.y0 = Math.min(span.y0, chip.y / s.dpr);
    span.x1 = Math.max(span.x1, (chip.x + width) / s.dpr);
    span.y1 = Math.max(span.y1, (chip.y + height) / s.dpr);
  }

  return span;
};

const worstOf = (list: Entry[]): Shown["tier"] => {
  let worst: Shown["tier"] = "improve";

  for (const e of list) {
    if (TIER_RANK[e.group.tier] < TIER_RANK[worst]) {
      worst = e.group.tier;
    }
  }

  return worst;
};

const chipsKey = (group: Shown) =>
  group.chips
    .map(
      (chip) =>
        `${chip.tier}${chip.hollow ? "o" : ""}${chip.group ?? ""}${chip.key ?? ""}${chip.text}`
    )
    .join("\u0000");

const changed = (a: Shown, b: Shown) =>
  a.tier !== b.tier || chipsKey(a) !== chipsKey(b) || a.active !== b.active;

const ownList = (nodes: NodeList) => {
  for (const node of nodes) {
    if (!isOwnNode(node)) {
      return false;
    }
  }

  return true;
};

const isRoot = (node: Node | null) =>
  node === null ||
  node === DOC.documentElement(document) ||
  node === DOC.body(document);

const scopesOf = (record: MutationRecord): (Node | null)[] => {
  const { target } = record;

  if (record.type === "childList") {
    return isRoot(target) ? [...record.addedNodes] : [target];
  }

  if (isRoot(target)) {
    return [null];
  }

  return [isRoot(target.parentNode) ? target : target.parentNode];
};

const UNTRACKED_STOP = (): void => undefined;

const UNBLOCKED = (): DOMRect | null => null;

const UNTRACKED = (): (() => void) => UNTRACKED_STOP;

const createOverlay = (
  shadow: ShadowRoot,
  snap: (value: number) => number = (value) => value,
  track: (root: ShadowRoot) => () => void = UNTRACKED,
  blocked: () => DOMRect | null = UNBLOCKED
): Overlay => {
  const scroller =
    DOC.scrollingElement(document) ?? DOC.documentElement(document);
  const panelHost = shadow.host;
  const topRoot = div("position:fixed;inset:0;pointer-events:none;");

  shadow.prepend(topRoot);
  const hosts = new Map<string, Host>();
  const widths = new Map<string, number>();
  const layers = new Map<Element | string, Layer>();
  const naturalTops = new WeakMap<Element, number>();
  const entries = new Map<Element, Entry>();
  const all: Entry[] = [];
  const unplaced = new Set<Entry>();
  const pending = makeGrid(null);
  const far = new WeakSet<Element>();
  const origins = new Map<Layer, Point>();
  const leafStamps = new WeakMap<Element, number>();
  const wake: { request: (() => void) | null } = { request: null };
  let log: Mutated[] = [];
  let hovered = new Set<Element>();
  let pointed: Element | null = null;
  let epoch = 1;
  let lookStamp = 1;
  let layerStamp = 1;
  let layerFloor = 0;
  let mark = 0;
  let cursor = 0;
  let sweepLeft = 0;
  let docHeight = 0;
  let frame = 0;
  let animationUntil = 0;
  let probing = false;
  let shifts = 0;
  let probeWide = false;
  let settleEarly = false;
  let stillFrames = 0;
  const probeScopes = new Set<Node>();
  let scrollTimer = 0;
  let dprQuery: MediaQueryList | null = null;
  let pageAt: Point = { x: 0, y: 0 };
  let nearY = Number.NaN;
  let reaching = false;
  let version = 0;
  const follows = new Map<Element, Follow>();
  const stills = new WeakMap<Element, number>();

  const sources = new IntersectionObserver(
    (entriesSeen) => {
      let flipped = false;

      for (const { isIntersecting, target: source } of entriesSeen) {
        const layer = layers.get(source);

        if (!layer) {
          continue;
        }

        const was = far.has(source);

        if (isIntersecting) {
          far.delete(source);
        } else {
          far.add(source);
        }

        if (was !== !isIntersecting && (isIntersecting || !layer.whole)) {
          layer.dirty = true;
          flipped = true;
        }
      }

      if (flipped) {
        wake.request?.();
      }
    },
    { rootMargin: "100% 0px 100% 0px" }
  );

  const pageBand = () => {
    const total = docHeight;
    const ratio = deviceRatio();
    const view = pageView();
    const height = Math.min(
      total,
      view.height * BAND,
      Math.max(
        view.height * BAND_MIN,
        budget() / (Math.max(1, WIN.innerWidth) * ratio * ratio)
      )
    );
    const top = Math.round(
      Math.min(
        Math.max(0, total - height),
        Math.max(0, view.top - (height - view.height) / 2)
      )
    );

    return { height, top };
  };

  const held = { bottom: 0, wide: false, width: 0 };

  const holdPage = (host: Host, width: string, height: string) => {
    const { style } = host.el;

    if (style.width !== width) {
      style.setProperty("width", width, "important");
    }

    if (style.height !== height) {
      style.setProperty("height", height, "important");
    }
  };

  const fitHost = (host: Host) => {
    const box = host.el.getBoundingClientRect();
    const top = Math.max(0, box.top + WIN.scrollY);
    const left = Math.max(0, box.left + WIN.scrollX);

    holdPage(
      host,
      held.wide ? `${Math.max(0, held.width - left)}px` : "100%",
      `${Math.max(0, held.bottom - top)}px`
    );
  };

  const attachHost = (host: Host) => {
    if (host.el.isConnected) {
      return;
    }

    undoZoom(host.el);
    DOC.documentElement(document).append(host.el);

    if (host.flows) {
      fitHost(host);
    }
  };

  const fitPage = () => {
    for (const { el } of hosts.values()) {
      undoZoom(el);
    }

    const root = pageRoot();
    const end = bodyEnd();
    const own = [...hosts.values()].filter(
      (host) => host.flows && host.el.isConnected
    );

    if (
      held.wide ||
      (root.scrollHeight > Math.max(root.clientHeight, end) &&
        root.scrollHeight <= held.bottom + 1)
    ) {
      for (const host of own) {
        holdPage(host, "100%", "0px");
      }
    }

    const { clientWidth, scrollHeight, scrollWidth } = root;

    docHeight = Math.max(
      WIN.innerHeight,
      roomOf(DOC.body(document)).scrollHeight,
      scrollHeight,
      end
    );

    const near = pageBand();
    let bottom = near.top + near.height;

    for (const layer of layers.values()) {
      if (isPageKind(layer.kind) && layer.mounted) {
        bottom = Math.max(bottom, layer.bandTop + layer.bandHeight);
      }
    }

    held.bottom = Math.min(scrollHeight - 1, bottom);
    held.width = scrollWidth - 1;
    held.wide = scrollWidth > clientWidth;

    for (const host of own) {
      fitHost(host);
    }
  };

  const hostFor = (fixed: boolean, z: number) => {
    const key = `${fixed ? "f" : "a"}:${z}`;
    let host = hosts.get(key);

    if (!host) {
      const el = DOC.createElement(
        document,
        fixed ? "pomitka-fixed" : "pomitka-page"
      );

      el.className = REPLAY_BLOCK;

      el.style.cssText = sealed(
        fixed
          ? `display:block;position:fixed;inset:0;width:100vw;height:100vh;margin:0;padding:0;border:0;pointer-events:none;z-index:${z};contain:strict;`
          : `display:block;position:absolute;left:0;top:0;width:100%;height:0;margin:0;padding:0;border:0;overflow:clip;pointer-events:none;z-index:${z};`
      );

      const inner = div(
        fixed ? "position:absolute;inset:0;" : "position:absolute;left:0;top:0;"
      );

      const own = el.attachShadow({ mode: shadow.mode });

      own.append(inner);

      host = {
        el,
        flows: !fixed,
        inner,
        key,
        shadow: own,
        untrack: track(own),
        users: 0,
        z,
      };

      hosts.set(key, host);
    }

    return host;
  };

  const releaseHost = (host: Host | null) => {
    if (!host) {
      return;
    }

    host.users -= 1;

    if (host.users <= 0) {
      host.untrack();
      removeNode(host.el);
      hosts.delete(host.key);
    }
  };

  let wide = wideCanvas();
  const forced = matchMedia("(forced-colors: active)");
  const meter = required(
    DOC.createElement(document, "canvas").getContext("2d")
  );
  let look: Look = { rings: true, theme: "light" };

  meter.textRendering = "geometricPrecision";

  const widthOf = (font: string, text: string) => {
    const key = `${font}\u0000${text}`;
    let w = widths.get(key);

    if (w === undefined) {
      if (widths.size >= WIDTH_CAP) {
        widths.clear();
      }

      meter.font = font;
      w = meter.measureText(text).width;
      widths.set(key, w);
    }

    return w;
  };

  const stamps = createChipStamps();

  const paintState = (s: Surface): Paint => {
    const on = forced.matches;

    return {
      forced: on,
      ink: on ? systemColor(s, "CanvasText") : "",
      look,
      paper: on ? systemColor(s, "Canvas") : "",
      stamps,
      wide,
      widthOf,
    };
  };

  const scrollWith = (source: Element, layer: Layer) => {
    const Timeline = TIMELINE;

    if (!Timeline) {
      return;
    }

    const inner = div("position:absolute;left:0;top:0;");

    layer.content.append(inner);

    layer.animations = [
      layer.content.animate(
        [{ transform: "translateY(0px)" }, { transform: "translateY(0px)" }],
        {
          easing: "linear",
          fill: "both",
          timeline: new Timeline({ axis: "y", source }),
        }
      ),
      inner.animate(
        [{ transform: "translateX(0px)" }, { transform: "translateX(0px)" }],
        {
          easing: "linear",
          fill: "both",
          timeline: new Timeline({ axis: "x", source }),
        }
      ),
    ];

    layer.content = inner;
  };

  const makeLayer = (
    kind: Kind,
    key: Element | string,
    parent: Layer | null,
    source: Element | null,
    sticky: Element | null,
    z: number
  ) => {
    let host: Host | null = null;

    if (!parent && kind !== "top") {
      host = hostFor(kind === "fixed" || kind === "loose", z);
      host.users += 1;
    }

    const clip = div(clipCss(kind));
    const content = div(
      kind === "sticky" ? "position:sticky;" : "position:absolute;left:0;top:0;"
    );

    clip.append(content);
    const canvas = DOC.createElement(document, "canvas");

    canvas.style.cssText = canvasCss(kind);

    const layer: Layer = {
      animations: [],
      bandHeight: 0,
      bandLeft: 0,
      bandTop: -1,
      canvas,
      clip,
      content,
      dirty: true,
      drawn: 0,
      dropped: false,
      free: null,
      clipsY: false,
      freeAnimations: [],
      seen: null,
      freeRoot: null,
      grid: makeGrid(null),
      host,
      items: [],
      key,
      kind,
      max: { x: -1, y: -1 },
      merged: 0,
      mounted: false,
      parent,
      shift: "",
      source,
      sticky,
      surface: makeSurface(canvas, wide),
      whole: false,
    };

    layer.grid.owner = layer;

    if (kind === "scroller" && source) {
      sources.observe(source);
    }

    layers.set(key, layer);

    return layer;
  };

  const mount = (layer: Layer) => {
    if (layer.mounted || layer.dropped) {
      return;
    }

    let container: HTMLElement;

    if (layer.parent) {
      mount(layer.parent);
      container = layer.parent.content;
    } else if (layer.host) {
      attachHost(layer.host);
      container = layer.host.inner;
    } else {
      container = topRoot;
    }

    container.append(layer.clip);

    if (layer.kind === "scroller" && layer.source) {
      scrollWith(layer.source, layer);
    }

    layer.content.append(layer.canvas);
    layer.mounted = true;
  };

  const familyOf = (layer: Layer | null): Element | string | null => {
    let up = layer;

    while (up?.parent) {
      up = up.parent;
    }

    if (!up) {
      return null;
    }

    if (isPageKind(up.kind) || up.kind === "fixed") {
      return up.kind === "fixed" ? "fixed" : "page";
    }

    return up.key;
  };

  const homeless = (found: Layer, parent: Layer | null): boolean =>
    found.parent !== parent &&
    (found.parent?.dropped === true ||
      familyOf(found.parent) !== familyOf(parent));

  const get = (
    kind: Kind,
    key: Element | string,
    parent: Layer | null,
    source: Element | null,
    sticky: Element | null,
    z: number
  ) => {
    const found = layers.get(key);

    if (found && !found.dropped && !homeless(found, parent)) {
      return found;
    }

    if (found && !found.dropped) {
      dropLayer(found);
    }

    return makeLayer(kind, key, parent, source, sticky, z);
  };

  const pickLayer = (walk: Walk): Layer => {
    if (walk.loose || walk.spun) {
      return get("loose", "loose", null, null, null, 2_147_483_646);
    }

    if (walk.sticky) {
      return get(
        "sticky",
        walk.sticky,
        null,
        null,
        walk.sticky,
        Math.max(walk.z, 1)
      );
    }

    let layer: Layer;

    if (walk.fixed) {
      layer = get("fixed", `fixed:${walk.z}`, null, null, null, walk.z);
    } else if (walk.z > 0) {
      layer = get("raised", `raised:${walk.z}`, null, scroller, null, walk.z);
    } else {
      layer = get("page", "page", null, scroller, null, 0);
    }

    for (const source of walk.chain) {
      layer = get("scroller", source, layer, source, null, 0);
    }

    return layer;
  };

  const layerFor = (el: Element): Layer => {
    const top = topOf(el);

    if (!top) {
      return pickLayer(walkChain(el));
    }

    const walk = walkChain(el, top);
    let layer = get("top", "top", null, null, null, 0);

    if (walk.loose || walk.spun) {
      return get("loose", TOP_LOOSE, layer, null, null, 0);
    }

    for (const source of walk.chain) {
      layer = get("scroller", source, layer, source, null, 0);
    }

    return layer;
  };

  const originNow = (layer: Layer): Point => {
    if (isPageKind(layer.kind)) {
      if (layer.mounted && layer.host?.el.isConnected === true) {
        const r = layer.host.inner.getBoundingClientRect();

        return { x: r.left, y: r.top };
      }

      return { x: -WIN.scrollX, y: -WIN.scrollY };
    }

    if (layer.kind === "sticky" && layer.sticky) {
      const r = layer.sticky.getBoundingClientRect();

      return { x: r.left, y: r.top };
    }

    if (layer.kind === "scroller" && layer.source) {
      const s = roomOf(layer.source);
      const r = layer.source.getBoundingClientRect();

      return {
        x: r.left + s.clientLeft - s.scrollLeft,
        y: r.top + s.clientTop - s.scrollTop,
      };
    }

    return { x: 0, y: 0 };
  };

  const originOf = (layer: Layer): Point => {
    let o = origins.get(layer);

    if (!o) {
      o = originNow(layer);
      origins.set(layer, o);
    }

    return o;
  };

  const touches = (layer: Layer, e: Entry) =>
    layer.bandTop < 0 ||
    layer.whole ||
    !(isPageKind(layer.kind) || layer.kind === "scroller") ||
    (e.y + e.h >= layer.bandTop - CHIP_REACH &&
      e.y <= layer.bandTop + layer.bandHeight + CHIP_REACH);

  const settle = (e: Entry, layer: Layer | null, area: Area) => {
    const r = area.rect;
    const parts = partsWithin(area);
    const o = layer ? originOf(layer) : pageAt;
    const x = r.left - o.x;
    const y = r.top - o.y;
    const grid = layer ? layer.grid : pending;

    if (
      e.grid === grid &&
      Math.abs(x - e.x) < 0.5 &&
      Math.abs(y - e.y) < 0.5 &&
      Math.abs(r.width - e.w) < 0.5 &&
      Math.abs(r.height - e.h) < 0.5 &&
      parts.length === e.parts.length &&
      parts.every((part, at) => samePart(part, e.parts[at]))
    ) {
      return;
    }

    const before = e.grid?.owner ?? null;

    if (before && touches(before, e)) {
      before.dirty = true;
    }

    shifts += 1;
    gridRemove(e);
    e.x = x;
    e.y = y;
    e.w = r.width;
    e.h = r.height;
    e.parts = parts;
    gridAdd(grid, e);

    if (layer && touches(layer, e)) {
      layer.dirty = true;
    }
  };

  const zeroArea = (e: Entry, layer: Layer | null): Area => {
    const o = layer ? originOf(layer) : pageAt;

    return { parts: [], rect: new DOMRect(e.x + o.x, e.y + o.y, 0, 0) };
  };

  const relook = (e: Entry) => {
    e.lookAt = lookStamp;
    e.mode = modeOf(e.el, e.group.issues);
  };

  const round = (e: Entry, { parts, rect }: Area) => {
    const r = parts[0] ?? rect;
    const shown = shownFor(e.el);
    const { borderTopLeftRadius: corner } = getComputedStyle(shown);
    const unit = corner.includes("%") ? r.width / 100 : zoomOf(shown);

    e.radius = Math.min(
      (leadingNumber(corner) || 0) * unit,
      r.width / 2,
      r.height / 2
    );
  };

  const cutsFor = (e: Entry): readonly Cut[] =>
    e.layer?.kind === "loose"
      ? portsOf(shownFor(e.el))
      : cutsOf(shownFor(e.el));

  const measure = (e: Entry) => {
    e.epoch = epoch;

    if (e.layer?.dropped === true) {
      e.layer = null;
    }

    const state = e.el.isConnected ? hiddenOrSkipped(e.el) : "hidden";

    if (state === "skipped" && e.grid) {
      return;
    }

    if (e.cuts.length > 0) {
      e.cuts = state === "hidden" ? [] : cutsFor(e);
    }

    const { mode } = e;

    if (
      state === null &&
      e.lookAt !== lookStamp &&
      (e.lookAt === 0 || textOnly(e.group.issues))
    ) {
      relook(e);
    }

    const area = state === "hidden" ? null : areaOf(e.el, e.mode, e.cuts);

    if (area !== null && mode !== e.mode) {
      round(e, area);
    }

    settle(e, e.layer, area ?? zeroArea(e, e.layer));
  };

  const resolve = (e: Entry) => {
    const layer = e.el.isConnected ? layerFor(e.el) : null;

    if (layer) {
      watchRoots(e.el);
    }

    e.layer = layer;
    e.layerAt = layerStamp;
    e.epoch = epoch;

    const state = e.el.isConnected ? hiddenOrSkipped(e.el) : "hidden";

    e.cuts = state === null ? cutsFor(e) : [];

    if (state === null) {
      relook(e);
    }

    const seen = state === null ? areaOf(e.el, e.mode, e.cuts) : null;
    const area = seen ?? zeroArea(e, layer);

    if (seen !== null) {
      round(e, seen);
    }

    settle(e, layer, area);
  };

  const layerValid = (e: Entry) => {
    const { layer } = e;

    if (!layer || e.layerAt < layerFloor) {
      return false;
    }

    for (let up: Layer | null = layer; up; up = up.parent) {
      if (up.dropped) {
        return false;
      }
    }

    if (e.layerAt === layerStamp) {
      return true;
    }

    if ((leafStamps.get(e.el) ?? 0) > e.layerAt) {
      return false;
    }

    for (let i = log.length - 1; i >= 0; i -= 1) {
      const item = log[i];

      if (!item || item.stamp <= e.layerAt) {
        break;
      }

      if (composedContains(item.node, e.el)) {
        return false;
      }
    }

    e.layerAt = layerStamp;

    return true;
  };

  const invalidateAll = () => {
    layerStamp += 1;
    layerFloor = layerStamp;
    log = [];
  };

  const invalidateUnder = (node: Node) => {
    if (node === DOC.documentElement(document) || node === DOC.body(document)) {
      invalidateAll();

      return;
    }

    layerStamp += 1;

    if (node instanceof Element && node.firstElementChild === null) {
      leafStamps.set(node, layerStamp);

      return;
    }

    log.push({ node, stamp: layerStamp });

    if (log.length > LOG_CAP) {
      const cut = log.length - LOG_CAP / 2;

      layerFloor = Math.max(layerFloor, log[cut - 1]?.stamp ?? layerFloor);
      log = log.slice(cut);
    }
  };

  const bump = () => {
    epoch += 1;
    sweepLeft = all.length;
  };

  const isFar = (layer: Layer): boolean => {
    for (let up: Layer | null = layer; up; up = up.parent) {
      if (up.kind === "scroller" && up.source && far.has(up.source)) {
        return true;
      }
    }

    return false;
  };

  const nearRange = (layer: Layer): [number, number] | null => {
    if (isPageKind(layer.kind)) {
      const o = originOf(layer);

      return [-o.y - WIN.innerHeight, -o.y + WIN.innerHeight * 2];
    }

    if (layer.kind === "scroller") {
      if (isFar(layer) || !layer.source) {
        return null;
      }

      const s = roomOf(layer.source);

      return [s.scrollTop - s.clientHeight, s.scrollTop + s.clientHeight * 2];
    }

    return [Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY];
  };

  const reachAhead = (deadline: number) => {
    if (scrollTimer || pending.size === 0) {
      return;
    }

    mark += 1;

    const ahead: Entry[] = [];

    gridQuery(
      pending,
      nearY - WIN.innerHeight * AHEAD,
      nearY + WIN.innerHeight * (AHEAD + 1),
      mark,
      ahead
    );

    for (const [i, e] of indexed(ahead)) {
      if (i % CLOCK_EVERY === 0 && performance.now() > deadline) {
        reaching = true;

        return;
      }

      if (e.epoch !== epoch) {
        measure(e);
      }

      if (e.grid === pending) {
        resolve(e);
      }
    }

    reaching = false;
  };

  const placeNew = (deadline: number) => {
    let n = 0;

    for (const e of unplaced) {
      n += 1;

      if (n % CLOCK_EVERY === 0 && performance.now() > deadline) {
        return;
      }

      unplaced.delete(e);
      e.layer = null;
      measure(e);
    }
  };

  const processNear = () => {
    mark += 1;

    const near: Entry[] = [];

    nearY = -pageAt.y;

    gridQuery(
      pending,
      nearY - WIN.innerHeight,
      nearY + WIN.innerHeight * 2,
      mark,
      near
    );

    for (const e of near) {
      if (e.epoch !== epoch) {
        measure(e);
      }

      if (e.grid === pending) {
        resolve(e);
      }
    }

    for (const layer of layers.values()) {
      if (layer.grid.size === 0 || layer.dropped) {
        continue;
      }

      const range = nearRange(layer);

      if (!range) {
        continue;
      }

      const list: Entry[] = [];

      gridQuery(layer.grid, range[0], range[1], mark, list);

      for (const e of list) {
        if (!layerValid(e)) {
          resolve(e);
        } else if (e.epoch !== epoch) {
          measure(e);
        }
      }
    }
  };

  const sweep = (deadline: number) => {
    let n = 0;

    while (sweepLeft > 0 && all.length > 0) {
      n += 1;

      if (n % CLOCK_EVERY === 0 && performance.now() > deadline) {
        return;
      }

      sweepLeft -= 1;
      cursor %= all.length;
      const e = all[cursor];

      cursor += 1;

      if (e && e.epoch !== epoch && !unplaced.has(e)) {
        measure(e);
      }
    }
  };

  const bandFor = (layer: Layer) => {
    if (isPageKind(layer.kind)) {
      return pageBand();
    }

    if (layer.kind === "scroller" && layer.source) {
      const s = roomOf(layer.source);
      const view = s.clientHeight;
      const height = Math.min(s.scrollHeight, view * 4);
      const top = Math.round(
        Math.min(
          Math.max(0, s.scrollHeight - height),
          Math.max(0, s.scrollTop - (height - view) / 2)
        )
      );

      return { height, top };
    }

    return { height: WIN.innerHeight, top: 0 };
  };

  const covers = (layer: Layer) => {
    if (layer.whole) {
      return true;
    }

    if (layer.bandTop < 0) {
      return false;
    }

    const page = isPageKind(layer.kind);
    const s = roomOf(required(layer.source));

    if (!page) {
      const right = layer.bandLeft + spanX(s).width;
      const edge = s.clientWidth * 0.15;

      if (
        (layer.bandLeft > 0 && s.scrollLeft < layer.bandLeft + edge) ||
        (right < s.scrollWidth - 1 &&
          s.scrollLeft + s.clientWidth > right - edge)
      ) {
        return false;
      }
    }

    const shown = pageView();
    const view = page ? shown.height : s.clientHeight;
    const total = page ? docHeight : s.scrollHeight;
    const top = page ? shown.top : s.scrollTop;
    const slack = view * 0.15;
    const atTop = layer.bandTop === 0;
    const atBottom = layer.bandTop + layer.bandHeight >= total - 1;

    return (
      (atTop || top >= layer.bandTop + slack) &&
      (atBottom || top + view <= layer.bandTop + layer.bandHeight - slack)
    );
  };

  const restOfScroller = (layer: Layer, source: Element): Point | null => {
    const root = rootLayer(layer);
    const page = isPageKind(root.kind);

    if (!page && root.kind !== "fixed") {
      return null;
    }

    const s = roomOf(source);
    const r = source.getBoundingClientRect();
    let x = r.left + s.clientLeft - s.scrollLeft + (page ? WIN.scrollX : 0);
    let y = r.top + s.clientTop - s.scrollTop + (page ? WIN.scrollY : 0);

    for (let up = layer.parent; up?.kind === "scroller"; up = up.parent) {
      if (up.source) {
        const { scrollLeft, scrollTop } = roomOf(up.source);

        x += scrollLeft;
        y += scrollTop;
      }
    }

    return { x, y };
  };

  const measureScroller = (layer: Layer): ScrollerPlace => {
    const source = required(layer.source);
    const s = roomOf(source);
    const { overflowY } = getComputedStyle(source);
    const open =
      layer.whole &&
      s.scrollHeight <= s.clientHeight &&
      (s.scrollWidth > s.clientWidth ||
        overflowY === "hidden" ||
        overflowY === "clip");
    let clip: string | null = null;

    if (layer.parent) {
      const r = source.getBoundingClientRect();
      const o = originOf(layer.parent);
      const left = r.left + s.clientLeft - o.x;
      const top = r.top + s.clientTop - o.y;
      const cut = open
        ? `overflow-x:clip;overflow-y:visible;clip-path:inset(${-OPEN_REACH}px 0px);`
        : "overflow:hidden;";

      clip = `position:absolute;left:${left}px;top:${top}px;width:${s.clientWidth}px;height:${s.clientHeight}px;${cut}`;
    }

    return {
      clip,
      max: maxOf(layer),
      rest: pins.length > 0 ? restOfScroller(layer, source) : null,
      scroll: { x: s.scrollLeft, y: s.scrollTop },
      view: {
        full: Math.max(s.scrollHeight, s.clientHeight),
        height: s.clientHeight,
        open,
        scrolls: overflowY === "auto" || overflowY === "scroll",
        width: s.clientWidth,
      },
    };
  };

  const applyScroller = (layer: Layer, place: ScrollerPlace) => {
    if (place.clip !== null && layer.clip.style.cssText !== place.clip) {
      layer.clip.style.cssText = place.clip;

      if (layer.freeRoot) {
        layer.freeRoot.style.cssText = unclipped(place.clip);
      }
    }

    applyKeyframes(layer, place.max);

    if (TIMELINE === null) {
      const shift = `translate(${-place.scroll.x}px, ${-place.scroll.y}px)`;

      layer.content.style.transform = shift;

      if (layer.free) {
        layer.free.style.transform = shift;
      }
    }
  };

  const freeOf = (layer: Layer): HTMLElement => {
    if (layer.kind !== "scroller") {
      return layer.content;
    }

    if (layer.free) {
      return layer.free;
    }

    const base = layer.parent
      ? freeOf(layer.parent)
      : (layer.host?.inner ?? topRoot);
    const root = div(unclipped(layer.clip.style.cssText));
    const y = div("position:absolute;left:0;top:0;");
    const x = div("position:absolute;left:0;top:0;");
    const Timeline = TIMELINE;

    y.append(x);
    root.append(y);
    base.append(root);

    if (Timeline && layer.source) {
      const { source } = layer;

      layer.freeAnimations = [
        y.animate(
          [
            { transform: "translateY(0px)" },
            { transform: `translateY(${-layer.max.y}px)` },
          ],
          {
            easing: "linear",
            fill: "both",
            timeline: new Timeline({ axis: "y", source }),
          }
        ),
        x.animate(
          [
            { transform: "translateX(0px)" },
            { transform: `translateX(${-layer.max.x}px)` },
          ],
          {
            easing: "linear",
            fill: "both",
            timeline: new Timeline({ axis: "x", source }),
          }
        ),
      ];
    } else if (layer.source) {
      const { scrollLeft, scrollTop } = roomOf(layer.source);

      x.style.transform = `translate(${-scrollLeft}px, ${-scrollTop}px)`;
    }

    layer.free = x;
    layer.freeRoot = root;

    return x;
  };

  const naturalTop = (el: Element, rect: DOMRect, inset: number) => {
    const docTop = rect.top + WIN.scrollY;

    if (rect.top > inset + 0.5) {
      naturalTops.set(el, docTop);

      return docTop;
    }

    const known = naturalTops.get(el);

    if (known !== undefined) {
      return known;
    }

    const parent = required(parentOf(el));
    const p = getComputedStyle(parent);
    const zoom = zoomOf(parent);
    const margin =
      (leadingNumber(getComputedStyle(el).marginTop) || 0) * zoomOf(el);
    const contentTop =
      parent.getBoundingClientRect().top +
      WIN.scrollY +
      (parent.clientTop + (leadingNumber(p.paddingTop) || 0)) * zoom;
    const row =
      p.display.includes("flex") && !hasPrefix(p.flexDirection, "column");
    let prev = previousSiblingOf(el);

    while (prev && outOfFlow(getComputedStyle(prev))) {
      prev = previousSiblingOf(prev);
    }

    if (row || !prev) {
      return contentTop + margin;
    }

    const prevMargin =
      (leadingNumber(getComputedStyle(prev).marginBottom) || 0) * zoomOf(prev);
    const gap = p.display.includes("flex")
      ? prevMargin + margin + (leadingNumber(p.rowGap) || 0) * zoom
      : Math.max(margin, prevMargin);

    return prev.getBoundingClientRect().bottom + WIN.scrollY + gap;
  };

  const readSticky = (layer: Layer, list: Entry[]): StickyPlan | null => {
    const el = layer.sticky;
    const parent = el?.isConnected === true ? parentOf(el) : null;

    if (!el || !parent) {
      return null;
    }

    const r = el.getBoundingClientRect();
    const o = originOf(layer);
    let extent: Region | null = null;

    for (const e of list) {
      const left = e.x + o.x;
      const top = e.y + o.y;

      extent = extent
        ? {
            bottom: Math.max(extent.bottom, top + e.h),
            left: Math.min(extent.left, left),
            right: Math.max(extent.right, left + e.w),
            top: Math.min(extent.top, top),
          }
        : { bottom: top + e.h, left, right: left + e.w, top };
    }

    extent ??= { bottom: r.bottom, left: r.left, right: r.right, top: r.top };

    const style = getComputedStyle(el);
    const p = getComputedStyle(parent);
    const pr = parent.getBoundingClientRect();
    const zoom = zoomOf(parent);
    const room = roomOf(parent);
    const inset = (leadingNumber(style.top) || 0) * zoomOf(el);
    const padTop = (leadingNumber(p.paddingTop) || 0) * zoom;
    const padLeft = (leadingNumber(p.paddingLeft) || 0) * zoom;
    const left = pr.left + WIN.scrollX + room.clientLeft + padLeft;
    const top = pr.top + WIN.scrollY + room.clientTop + padTop;
    const width =
      room.clientWidth - padLeft - (leadingNumber(p.paddingRight) || 0) * zoom;
    const height =
      room.clientHeight - padTop - (leadingNumber(p.paddingBottom) || 0) * zoom;
    const natural = naturalTop(el, r, inset);
    const viewportWidth = DOC.view(document).clientWidth;
    const minX = Math.max(
      -r.left,
      Math.min(0, extent.left - r.left) - STICKY_PAD
    );
    const maxX = Math.min(
      viewportWidth - r.left,
      Math.max(r.width, extent.right - r.left) + STICKY_PAD
    );
    const minY = Math.min(0, extent.top - r.top) - STICKY_PAD;
    const maxY = Math.max(r.height, extent.bottom - r.top) + STICKY_PAD;

    return {
      clip: `position:absolute;display:flow-root;left:${left}px;top:${top}px;width:${width}px;height:${height}px;`,
      content: `position:sticky;top:${inset}px;margin-top:${natural - top}px;margin-left:${r.left + WIN.scrollX - left}px;width:${r.width}px;height:${r.height}px;`,
      height: maxY - minY,
      left: minX,
      pin: inset + minY,
      top: minY,
      width: Math.max(1, maxX - minX),
    };
  };

  let pins: Pin[] = [];
  let pinsKey = "";
  let pinsVersion = -1;
  let pinsWidth = -1;
  let pinsHeight = -1;
  let pinsRest = false;
  let pinsAt = Number.NEGATIVE_INFINITY;
  let pinsTimer = 0;
  let scan: PinScan | null = null;

  const restShift = (
    el: Element,
    style: CSSStyleDeclaration,
    walk: Walk,
    rest: boolean
  ): Point | null => {
    if (rest) {
      return { x: 0, y: 0 };
    }

    if (walk.loose) {
      return null;
    }

    if (style.position === "fixed") {
      return { x: 0, y: 0 };
    }

    if (style.position === "absolute") {
      return { x: WIN.scrollX, y: WIN.scrollY };
    }

    const r = el.getBoundingClientRect();

    return {
      x: WIN.scrollX,
      y:
        naturalTop(el, r, (leadingNumber(style.top) || 0) * zoomOf(el)) - r.top,
    };
  };

  const readPin = (
    el: Element,
    style: CSSStyleDeclaration,
    rest: boolean
  ): Pin | null => {
    if (style.visibility === "hidden" || style.opacity === "0") {
      return null;
    }

    const walk = walkChain(el);

    if (walk.z <= 0 || walk.chain.length > 0) {
      return null;
    }

    const shift = restShift(el, style, walk, rest);

    if (shift === null) {
      return null;
    }

    const boxes: Box[] = [];

    for (const painter of paintersOf(el, style)) {
      const b = painter.getBoundingClientRect();

      if (b.width > 0 && b.height > 0) {
        boxes.push({
          h: b.height,
          w: b.width,
          x: b.left + shift.x,
          y: b.top + shift.y,
        });
      }
    }

    return boxes.length > 0 ? { boxes, el, z: walk.z } : null;
  };

  const visitPin = (job: PinScan, node: Node): boolean => {
    if (!(node instanceof Element) || node === panelHost || isOwnNode(node)) {
      return false;
    }

    const style = getComputedStyle(node);

    if (style.display === "none") {
      return false;
    }

    if (
      style.position === "fixed" ||
      style.position === "sticky" ||
      (style.position === "absolute" && (zOf(style) ?? 0) > 0)
    ) {
      const pin = readPin(node, style, job.rest);

      if (pin) {
        job.out.push(pin);
      }

      return false;
    }

    if (node.shadowRoot) {
      job.roots.push(node.shadowRoot);
    }

    return true;
  };

  const advance = (job: PinScan, until: number): boolean => {
    let count = 0;

    while (job.root < job.roots.length) {
      if (job.walker === null) {
        job.walker = DOC.createTreeWalker(
          document,
          required(job.roots[job.root]),
          NodeFilter.SHOW_ELEMENT
        );

        job.node = job.walker.firstChild();
      }

      const { walker } = job;
      let { node } = job;

      while (node) {
        if (count % PIN_CHECK === 0 && performance.now() > until) {
          job.node = node;

          return false;
        }

        count += 1;

        const enter = visitPin(job, node);

        node = (enter ? walker.firstChild() : null) ?? nextOf(walker);
      }

      job.walker = null;
      job.node = null;
      job.root += 1;
    }

    return true;
  };

  const commitPins = (job: PinScan, now: number) => {
    pins = job.out;
    pinsVersion = job.version;
    pinsWidth = job.width;
    pinsHeight = job.height;
    pinsRest = job.rest;
    pinsAt = now;

    const key = pinsKeyOf(pins);

    if (key !== pinsKey) {
      pinsKey = key;

      for (const layer of layers.values()) {
        layer.dirty = true;
      }
    }
  };

  const stale = (job: PinScan, rest: boolean) =>
    job.rest !== rest ||
    job.width !== WIN.innerWidth ||
    job.height !== WIN.innerHeight ||
    (job.node !== null && !job.node.isConnected);

  const refreshPins = (now: number) => {
    if (scrollTimer) {
      scan = null;

      return;
    }

    const rest = WIN.scrollX === 0 && WIN.scrollY === 0;

    if (scan && stale(scan, rest)) {
      scan = null;
    }

    const resized =
      WIN.innerWidth !== pinsWidth || WIN.innerHeight !== pinsHeight;

    if (scan === null) {
      if (!resized && !(rest && (pinsVersion !== version || !pinsRest))) {
        return;
      }

      if (!resized && now - pinsAt < PIN_MS) {
        if (!pinsTimer) {
          pinsTimer = window.setTimeout(
            () => {
              pinsTimer = 0;
              wake.request?.();
            },
            PIN_MS - (now - pinsAt)
          );
        }

        return;
      }

      scan = {
        height: WIN.innerHeight,
        node: null,
        out: [],
        rest,
        root: 0,
        roots: [DOC.body(document)],
        version,
        walker: null,
        width: WIN.innerWidth,
      };
    }

    const until = resized
      ? Number.POSITIVE_INFINITY
      : performance.now() + PIN_SLICE;

    if (advance(scan, until)) {
      commitPins(scan, now);
      scan = null;
    }
  };

  const restOrigin = (
    layer: Layer,
    place: ScrollerPlace | null
  ): Point | null => {
    if (isPageKind(layer.kind) || layer.kind === "fixed") {
      return { x: layer.bandLeft, y: layer.bandTop };
    }

    if (layer.kind === "sticky" && layer.sticky) {
      const el = layer.sticky;
      const r = el.getBoundingClientRect();
      const inset = (leadingNumber(getComputedStyle(el).top) || 0) * zoomOf(el);

      return {
        x: r.left + WIN.scrollX + layer.bandLeft,
        y: naturalTop(el, r, inset) + layer.bandTop,
      };
    }

    if (layer.kind === "scroller" && place?.rest) {
      return {
        x: place.rest.x + layer.bandLeft,
        y: place.rest.y + layer.bandTop,
      };
    }

    return null;
  };

  const blocksOf = (layer: Layer, place: ScrollerPlace | null): Block[] => {
    const z = rootLayer(layer).host?.z;

    if (z === undefined || pins.length === 0) {
      return [];
    }

    const at = restOrigin(layer, place);

    if (at === null) {
      return [];
    }

    const out: Block[] = [];

    for (const pin of pins) {
      if (
        pin.z <= z ||
        (layer.sticky !== null && composedContains(pin.el, layer.sticky))
      ) {
        continue;
      }

      for (const b of pin.boxes) {
        out.push({
          box: { h: b.h, w: b.w, x: b.x - at.x, y: b.y - at.y },
          el: pin.el,
        });
      }
    }

    return out;
  };

  const ringsOf = (layer: Layer, list: Entry[]) => {
    const dx = -layer.bandLeft;
    const dy = -layer.bandTop;
    const cells = new Map<number, Cell>();
    const rings: Ring[] = [];
    const items: Entry[] = [];
    let merged = 0;

    const single = (e: Entry, box: Box, hover: boolean): Ring => {
      const { group } = e;

      return {
        box,
        parts:
          e.parts.length === 0
            ? [box]
            : e.parts.map((part) => ({
                ...part,
                x: part.x + box.x,
                y: part.y + box.y,
              })),
        chips: group.chips,
        el: e.el,
        hover: hover || group.active,
        issues: group.issues,
        radius: e.radius,
        tier: group.tier,
      };
    };

    const boxes: Box[] = [];

    for (const e of list) {
      if (e.w === 0 || e.h === 0 || !e.el.isConnected) {
        continue;
      }

      items.push(e);
      boxes.push({ h: e.h, w: e.w, x: e.x + dx, y: e.y + dy });
    }

    const dense =
      (items.length * WIN.innerHeight) /
        Math.max(WIN.innerHeight, layer.bandHeight) >
      DENSE_AT;

    for (const [i, e] of indexed(items)) {
      const box = required(boxes[i]);
      const hover = hovered.has(e.el) || e.el === pointed;

      if (
        !dense ||
        e.group.active ||
        hover ||
        e.w > MERGE_SIZE ||
        e.h > MERGE_SIZE
      ) {
        rings.push(single(e, box, hover));
        continue;
      }

      const key = cellKey(
        Math.floor((box.x + box.w / 2) / CELL),
        Math.floor((box.y + box.h / 2) / CELL)
      );
      const cell = cells.get(key);

      if (cell) {
        cell.entries.push(e);
        cell.boxes.push(box);
      } else {
        cells.set(key, { boxes: [box], entries: [e] });
      }
    }

    for (const cell of cells.values()) {
      if (cell.entries.length < MERGE_AT) {
        for (const [i, e] of indexed(cell.entries)) {
          rings.push(single(e, required(cell.boxes[i]), false));
        }

        continue;
      }

      const tier = worstOf(cell.entries);

      merged += 1;

      const box = unionBox(cell.boxes);

      rings.push({
        box,
        parts: [box],
        chips: [
          {
            group: null,
            hollow: cell.entries.every((e) =>
              e.group.chips.every((chip) => chip.hollow)
            ),
            key: null,
            text: `${cell.entries.length} findings`,
            tier,
          },
        ],
        el: null,
        hover: false,
        issues: [],
        radius: 0,
        tier,
      });
    }

    return { items, merged, rings };
  };

  const paint = (s: Surface, rings: Ring[]) => {
    const state = paintState(s);

    if (!state.look.rings) {
      fitSurface(s, null);

      return;
    }

    const placed: Placed[] = [];
    const taken = new Set<number>();
    const loose: [Ring, ChipLayout][] = [];
    const crossing = crossingOf(s, rings.length <= CROSS_CAP ? rings : []);

    for (const tone of PLACE_ORDER) {
      for (const ring of rings) {
        if (toneOf(ring) !== tone || !inView(s, ring)) {
          continue;
        }

        const layout = layoutChip(ring.chips, widthOf);
        const box = layout && placeChip(s, ring, layout.w, taken, crossing);

        if (box) {
          paintChip(s, ring, required(layout), box, state, placed);
        } else if (layout) {
          loose.push([ring, layout]);
        }
      }
    }

    const stuck: [Ring, ChipLayout][] = [];

    for (const [ring, layout] of loose) {
      const solo = soloOf(layout);
      const box = solo && placeChip(s, ring, solo.w, taken, crossing);

      if (box) {
        paintChip(s, ring, required(solo), box, state, placed);
      } else {
        stuck.push([ring, solo ?? layout]);
      }
    }

    const open = stuck.length > 0 ? crossingOf(s, []) : crossing;

    for (const [ring, solo] of stuck) {
      paintChip(
        s,
        ring,
        solo,
        lastSpot(s, ring, solo.w, taken, open, rings),
        state,
        placed
      );
    }

    if (!fitSurface(s, inkSpan(s, rings, placed))) {
      return;
    }

    paintRings(s, rings, state);
    const left = Math.round(s.ox * s.dpr);
    const top = Math.round(s.oy * s.dpr);

    s.ctx.setTransform(1, 0, 0, 1, -left, -top);

    for (const chip of placed) {
      s.ctx.drawImage(chip.image, chip.x, chip.y);
    }

    s.ctx.setTransform(s.dpr, 0, 0, s.dpr, -left, -top);
  };

  const reattachHosts = () => {
    for (const host of hosts.values()) {
      if (host.users > 0) {
        attachHost(host);
      }
    }
  };

  const dropLayer = (layer: Layer) => {
    for (const animation of layer.animations) {
      animation.cancel();
    }

    for (const e of gridEntries(layer.grid)) {
      gridRemove(e);
      e.layer = null;
      e.epoch = 0;
      unplaced.add(e);
    }

    for (const animation of layer.freeAnimations) {
      animation.cancel();
    }

    removeNode(layer.freeRoot);
    layer.free = null;
    layer.freeRoot = null;
    releaseSurface(layer.surface);
    removeNode(layer.clip);
    layer.dropped = true;
    layer.mounted = false;
    layers.delete(layer.key);

    if (layer.kind === "scroller" && layer.source) {
      sources.unobserve(layer.source);
    }

    releaseHost(layer.host);

    for (const child of layers.values()) {
      if (child.parent === layer && !child.dropped) {
        dropLayer(child);
      }
    }
  };

  const planWhole = (layer: Layer): Plan | null => {
    if (layer.grid.size > WHOLE_MAX) {
      return null;
    }

    const list = gridEntries(layer.grid);
    let top = Number.POSITIVE_INFINITY;
    let bottom = Number.NEGATIVE_INFINITY;
    let left = Number.POSITIVE_INFINITY;
    let right = Number.NEGATIVE_INFINITY;

    for (const e of list) {
      top = Math.min(top, e.y);
      bottom = Math.max(bottom, e.y + e.h);
      left = Math.min(left, e.x);
      right = Math.max(right, e.x + e.w);
    }

    const reach = OPEN_REACH;

    top = Math.floor(top - reach);
    left = Math.floor(left - HALO_OUT - WHOLE_PAD);

    const height = Math.ceil(bottom + reach) - top;
    const edge = layer.source
      ? roomOf(layer.source).scrollWidth
      : right + WHOLE_CHIP;
    const width = Math.ceil(Math.min(right + WHOLE_CHIP, edge)) - left;

    if (height > WHOLE_SIDE || width > WHOLE_SIDE) {
      return null;
    }

    layer.whole = true;
    layer.bandTop = top;
    layer.bandLeft = left;
    layer.bandHeight = height;

    return {
      entries: list,
      layer,
      place: measureScroller(layer),
      sticky: null,
      width,
    };
  };

  const planLayer = (layer: Layer): Plan | null => {
    if (layer.kind === "scroller") {
      const whole = planWhole(layer);

      if (whole) {
        return whole;
      }

      layer.whole = false;
    }

    if (layer.kind === "scroller" && isFar(layer)) {
      return { entries: [], layer, place: null, sticky: null, width: 0 };
    }

    if (layer.kind === "sticky") {
      const list = gridEntries(layer.grid);
      const sticky = readSticky(layer, list);

      if (!sticky) {
        return null;
      }

      layer.bandLeft = sticky.left;
      layer.bandTop = sticky.top;
      layer.bandHeight = sticky.height;

      return { entries: list, layer, place: null, sticky, width: sticky.width };
    }

    const place = layer.kind === "scroller" ? measureScroller(layer) : null;
    const band = bandFor(layer);

    const span =
      layer.kind === "scroller" && layer.source
        ? spanX(roomOf(layer.source))
        : null;

    layer.bandTop = band.top;
    layer.bandHeight = band.height;
    layer.bandLeft = span?.left ?? 0;

    const list: Entry[] = [];

    mark += 1;

    gridQuery(
      layer.grid,
      band.top - CHIP_REACH,
      band.top + band.height + CHIP_REACH,
      mark,
      list
    );

    const width = span?.width ?? DOC.view(document).clientWidth;

    return { entries: list, layer, place, sticky: null, width };
  };

  let docked: Dock | null = null;
  let raised: Host | null = null;

  const raise = (host: Host | null) => {
    if (raised === host) {
      return;
    }

    raised?.el.style.setProperty("z-index", String(raised.z), "important");
    host?.el.style.setProperty("z-index", String(CARD_Z), "important");
    raised = host;
  };

  const rootLayer = (layer: Layer): Layer =>
    layer.parent ? rootLayer(layer.parent) : layer;

  const placeDock = () => {
    if (!docked) {
      return;
    }

    const e = entries.get(docked.el);
    const layer = e?.layer;

    if (!e || !layer || !layer.mounted) {
      return;
    }

    const { el, node } = docked;
    const { host } = rootLayer(layer);

    raise(host);

    if (host && host.shadow.adoptedStyleSheets.length === 0) {
      host.shadow.adoptedStyleSheets = [...shadow.adoptedStyleSheets];
    }

    const into = freeOf(layer);

    if (node.parentNode !== into) {
      into.append(node);
    }

    const areas = areasOf(e.el, e.mode);
    const r = unionOf(areas) ?? e.el.getBoundingClientRect();
    const w = node.offsetWidth;
    const chip = layer.surface.hits.find((hit) => hit.el === el)?.box;
    const chipTop = chip === undefined ? 0 : chip.y + layer.bandTop;
    const under =
      chip !== undefined && chipTop >= e.y + e.h
        ? Math.max(0, chipTop + chip.h - RING_OFF - e.y - e.h)
        : 0;
    const over =
      chip !== undefined && chipTop + chip.h <= e.y
        ? Math.max(0, e.y - chipTop - RING_OFF)
        : 0;
    const edges = {
      bottom: r.bottom + under,
      inner: r.top,
      left: r.left,
      top: r.top - over,
    };

    docked.side = cardMax(node, edges, docked.side).side;

    const { side } = docked;

    node.dataset.above = String(side === "above");

    const left = e.x + cardLeft(areas[0] ?? r, w) - r.left;
    const top = cardTop(
      {
        bottom: e.y + e.h + under,
        floor: e.y - r.top + EDGE,
        inner: e.y,
        top: e.y - over,
      },
      side
    );

    const x = Math.round(left);
    const y = Math.round(top);

    node.style.transform = `translate(${x}px, ${y}px)`;

    const at = node.getBoundingClientRect();
    const shift = clearOf(at, blocked());

    node.style.transform = `translate(${x + snap(at.left + shift) - at.left}px, ${y + snap(at.top) - at.top}px)`;
  };

  const dock = (el: Element | null, node: HTMLElement | null) => {
    if (docked && (docked.node !== node || docked.el !== el)) {
      removeNode(docked.node);
    }

    if (!el || !node || !entries.has(el)) {
      docked = null;
      raise(null);

      return false;
    }

    if (!docked || docked.el !== el || docked.node !== node) {
      docked = { el, node, side: null };
    }

    placeDock();

    return node.isConnected;
  };

  const applyPlan = (plan: Plan) => {
    const { layer } = plan;

    layer.dirty = false;
    mount(layer);

    if (plan.place) {
      applyScroller(layer, plan.place);
    }

    if (plan.sticky) {
      if (layer.clip.style.cssText !== plan.sticky.clip) {
        layer.clip.style.cssText = plan.sticky.clip;
      }

      if (layer.content.style.cssText !== plan.sticky.content) {
        layer.content.style.cssText = plan.sticky.content;
      }
    }

    const { items, merged, rings } = ringsOf(layer, plan.entries);

    layer.items = items;
    layer.drawn = rings.length;
    layer.merged = merged;

    if (rings.length === 0) {
      releaseSurface(layer.surface);
    } else {
      const s = layer.surface;

      sizeSurface(s, plan.width, layer.bandHeight);
      s.floor = floorOf(plan);
      s.blocked = blocksOf(layer, plan.place);
      viewOf(layer, plan.place);
      paint(s, rings);

      const shift = `translate(${layer.bandLeft + s.ox}px, ${layer.bandTop + s.oy}px)`;

      if (shift !== layer.shift) {
        layer.shift = shift;
        layer.canvas.style.transform = shift;
      }
    }

    if (docked && entries.get(docked.el)?.layer === layer) {
      placeDock();
    }

    if (
      layer.kind === "loose" &&
      !scrollTimer &&
      layer.clip.style.visibility === "hidden"
    ) {
      layer.clip.style.visibility = "";

      if (typeof layer.clip.animate === "function") {
        layer.clip.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: FAST,
          easing: EASE,
        });
      }
    }

    if (layer.kind === "scroller" && TIMELINE === null && !scrollTimer) {
      layer.clip.style.visibility = "";
    }
  };

  const busy = () =>
    follows.size > 0 ||
    unplaced.size > 0 ||
    sweepLeft > 0 ||
    reaching ||
    scan !== null ||
    performance.now() < animationUntil;

  const probe = (scopes: readonly (Node | null)[]) => {
    probing = true;

    for (const scope of scopes) {
      if (scope === null || probeScopes.size >= PROBE_SCOPES) {
        probeWide = true;
      } else {
        probeScopes.add(scope);
      }
    }

    wake.request?.();
  };

  const nearScope = (el: Element) => {
    for (const scope of probeScopes) {
      if (composedContains(scope, el) || (el.contains(scope) && el !== scope)) {
        return true;
      }
    }

    return false;
  };

  const probeNear = () => {
    mark += 1;

    for (const layer of layers.values()) {
      const range =
        layer.grid.size === 0 || layer.dropped ? null : nearRange(layer);

      if (range) {
        const list: Entry[] = [];

        gridQuery(layer.grid, range[0], range[1], mark, list);

        const step = Math.max(1, Math.floor(list.length / PROBE_SAMPLES));

        for (const [index, e] of indexed(list)) {
          if (!layerValid(e)) {
            resolve(e);
          } else if (index % step === 0 || nearScope(e.el)) {
            measure(e);
          } else {
            e.epoch = epoch;
          }
        }
      }
    }
  };

  const startProbe = (now: number) => {
    if (!probing || probeWide || now < animationUntil) {
      if (probing) {
        bump();
      }

      return false;
    }

    epoch += 1;
    probeNear();

    return true;
  };

  const endProbe = (shifted: boolean, start: number, light: boolean) => {
    if (probing) {
      probing = false;
      probeWide = false;
      probeScopes.clear();

      if (shifted) {
        settleEarly ||= start >= animationUntil;
        stillFrames = 0;
        animationUntil = Math.max(animationUntil, start + FOLLOW_MS);

        if (light) {
          bump();
          wake.request?.();
        }
      }
    }
  };

  const settleFollow = (shifted: boolean, start: number) => {
    if (!settleEarly || !(start < animationUntil)) {
      settleEarly = false;

      return;
    }

    stillFrames = shifted ? 0 : stillFrames + 1;

    if (stillFrames >= STILL_FRAMES) {
      animationUntil = 0;
      settleEarly = false;
    }
  };

  const draw = () => {
    frame = 0;

    if (!panelHost.isConnected) {
      return;
    }

    const start = performance.now();

    if (start < animationUntil) {
      bump();
    }

    const shiftsBefore = shifts;
    const heightBefore = docHeight;

    origins.clear();
    pageAt = { x: -WIN.scrollX, y: -WIN.scrollY };
    fitPage();

    const light = startProbe(start);

    placeNew(start + NEW_MS);
    processNear();
    sweep(performance.now() + SWEEP_MS);
    reachAhead(performance.now() + AHEAD_MS);

    trackFollows(start);

    const shifted = shifts !== shiftsBefore || docHeight !== heightBefore;

    endProbe(shifted, start, light);
    settleFollow(shifted, start);

    refreshPins(start);

    const plans: Plan[] = [];
    const drop: Layer[] = [];
    const parents = new Set<Layer>();

    for (const layer of layers.values()) {
      if (layer.parent) {
        parents.add(layer.parent);
      }
    }

    for (const layer of layers.values()) {
      if (
        layer.grid.size === 0 &&
        layer.kind !== "page" &&
        !parents.has(layer)
      ) {
        drop.push(layer);
        continue;
      }

      if (
        !layer.dirty &&
        (layer.kind === "page" || layer.kind === "raised") &&
        !covers(layer)
      ) {
        layer.dirty = true;
      }

      if (!layer.dirty) {
        continue;
      }

      const plan = planLayer(layer);

      if (plan) {
        plans.push(plan);
      } else {
        drop.push(layer);
      }
    }

    for (const layer of drop) {
      dropLayer(layer);
    }

    reattachHosts();

    for (const plan of plans) {
      applyPlan(plan);
    }

    if (busy()) {
      frame = requestAnimationFrame(draw);
    }
  };

  const request = () => {
    if (!frame) {
      frame = requestAnimationFrame(draw);
    }
  };

  wake.request = request;

  const redrawAll = () => {
    for (const layer of layers.values()) {
      layer.dirty = true;
    }

    request();
  };

  const onForced = () => {
    stamps.clear();
    redrawAll();
  };

  const followInside = (target: Element): boolean => {
    const until = performance.now() + FOLLOW_MS;
    const known = follows.get(target);

    if (known && known.version === version) {
      known.until = until;
      request();

      return true;
    }

    if (stills.get(target) === version) {
      return true;
    }

    const list: Entry[] = [];

    for (const e of all) {
      if (composedContains(target, e.el)) {
        if (list.length >= FOLLOW_CAP) {
          return false;
        }

        list.push(e);
      }
    }

    if (list.length === 0) {
      stills.set(target, version);

      return true;
    }

    follows.set(target, { list, until, version });
    request();

    return true;
  };

  const trackFollows = (now: number) => {
    for (const [target, { list, until }] of follows) {
      if (until <= now) {
        follows.delete(target);
        continue;
      }

      for (const e of list) {
        if (entries.get(e.el) === e && !unplaced.has(e)) {
          measure(e);
        }
      }
    }
  };

  const follow = () => {
    settleEarly = false;
    animationUntil = performance.now() + FOLLOW_MS;
    bump();
    request();
  };

  const onLoad = (event: Event) => {
    if (event.target instanceof Element && !isOwnNode(event.target)) {
      probe([event.target.parentNode]);
    }
  };

  const removeEntry = (e: Entry) => {
    const owner = e.grid?.owner;

    if (owner && touches(owner, e)) {
      owner.dirty = true;
    }

    gridRemove(e);
    unplaced.delete(e);
    entries.delete(e.el);
    version += 1;

    const tail = all.pop();

    if (tail && tail !== e) {
      all[e.slot] = tail;
      tail.slot = e.slot;
    }
  };

  const upsert = (group: Shown) => {
    const e = entries.get(group.el);

    if (e) {
      const owner = e.grid?.owner;

      const other = changed(e.group, group);

      if (owner && other) {
        owner.dirty = true;
      }

      if (
        other ||
        (e.group.issues !== group.issues && textOnly(group.issues))
      ) {
        e.epoch = 0;
        e.lookAt = 0;
      }

      e.group = group;

      return;
    }

    const entry: Entry = {
      el: group.el,
      epoch: 0,
      from: 0,
      grid: null,
      group,
      h: 0,
      layer: null,
      cuts: [],
      layerAt: 0,
      mark: 0,
      mode: "box",
      lookAt: 0,
      parts: NO_PARTS,
      radius: 0,
      slot: all.length,
      to: 0,
      w: 0,
      x: 0,
      y: 0,
    };

    entries.set(group.el, entry);
    version += 1;
    all.push(entry);
    unplaced.add(entry);
  };

  const setShown = (groups: Shown[]) => {
    const next = new Map<Element, Shown>();

    for (const group of groups) {
      next.set(group.el, group);
    }

    for (const e of entries.values()) {
      if (!next.has(e.el)) {
        removeEntry(e);
      }
    }

    for (const group of next.values()) {
      upsert(group);
    }

    request();
  };

  const applyShown = (groups: Shown[], removed: Element[]) => {
    for (const el of removed) {
      const e = entries.get(el);

      if (e) {
        removeEntry(e);
      }
    }

    for (const group of groups) {
      upsert(group);
    }

    request();
  };

  const setHover = (els: readonly Element[], pointer: Element | null) => {
    if (
      pointer === pointed &&
      els.length === hovered.size &&
      els.every((el) => hovered.has(el))
    ) {
      return;
    }

    hovered = new Set(els);
    pointed = pointer;
    redrawAll();
  };

  const setLook = (next: Look) => {
    if (next.theme === look.theme && next.rings === look.rings) {
      return;
    }

    look = next;
    redrawAll();
  };

  const refresh = () => {
    widths.clear();
    stamps.clear();
    redrawAll();
  };

  const moved = (layer: Layer) => {
    const o = originNow(layer);

    for (const e of layer.items.slice(0, LOOSE_PROBE)) {
      const r = areaOf(e.el, e.mode, e.cuts)?.rect ?? null;

      if (
        r !== null &&
        (Math.abs(r.top - o.y - e.y) > 0.5 ||
          Math.abs(r.left - o.x - e.x) > 0.5)
      ) {
        return true;
      }
    }

    return false;
  };

  const restale = (layer: Layer) => {
    for (const e of gridEntries(layer.grid)) {
      e.epoch = 0;
    }
  };

  const shifted = (layer: Layer): boolean => {
    const { seen, source } = layer;

    if (!layer.surface.live || source === null || seen === null) {
      return false;
    }

    const { scrollLeft, scrollTop } = roomOf(source);

    if (scrollLeft !== seen.x) {
      return true;
    }

    return (
      scrollTop !== seen.y && (layer.clipsY || layer.surface.blocked.length > 0)
    );
  };

  const settleScroll = () => {
    scrollTimer = 0;

    for (const layer of layers.values()) {
      if (layer.kind === "loose") {
        restale(layer);

        if (layer.clip.style.visibility === "hidden") {
          layer.dirty = true;
        }
      }

      if (layer.kind === "sticky") {
        restale(layer);
      }

      if (layer.kind === "scroller" && (TIMELINE === null || shifted(layer))) {
        layer.dirty = true;
      }
    }

    request();
  };

  const extentWaits = new Map<Element, Layer>();

  const extents = new ResizeObserver((records) => {
    for (const record of records) {
      const layer = extentWaits.get(record.target);

      extentWaits.delete(record.target);
      extents.unobserve(record.target);

      if (layer && !layer.dropped && layer.source === record.target) {
        applyKeyframes(layer, maxOf(layer));
      }
    }
  });

  const onScroll = (event: Event) => {
    const target = event.target instanceof Element ? event.target : scroller;

    window.clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(settleScroll, SCROLL_IDLE);

    for (const key of LOOSE_KEYS) {
      const loose = layers.get(key);

      if (loose && loose.clip.style.visibility !== "hidden" && moved(loose)) {
        loose.clip.style.visibility = "hidden";
      }
    }

    if (target === scroller) {
      for (const layer of layers.values()) {
        if (isPageKind(layer.kind) && !covers(layer)) {
          layer.dirty = true;
          request();
        }
      }

      if (
        pending.size > 0 &&
        !(Math.abs(WIN.scrollY - nearY) < WIN.innerHeight / 2)
      ) {
        request();
      }

      return;
    }

    const layer = layers.get(target);

    if (!layer) {
      if (all.length > 0) {
        bump();
        request();
      }

      return;
    }

    if (layer.source && !extentWaits.has(layer.source)) {
      extentWaits.set(layer.source, layer);
      extents.observe(layer.source);
    }

    if (TIMELINE === null) {
      layer.clip.style.visibility = "hidden";

      return;
    }

    if (!covers(layer)) {
      layer.dirty = true;
      request();
    }
  };

  const onLayout = () => {
    fitPage();
    pinsVersion = -1;
    invalidateAll();
    bump();
    redrawAll();
  };

  const onVisible = () => {
    if (DOC.visibilityState(document) === "visible") {
      onLayout();
    }
  };

  const bindDpr = (listener: () => void) => {
    dprQuery?.removeEventListener("change", listener);
    dprQuery = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
    dprQuery.addEventListener("change", listener);
  };

  const onDpr = () => {
    bindDpr(onDpr);
    stamps.clear();
    onLayout();
  };

  let pinch = pinchOf();
  let pinchTimer = 0;

  const onPinch = () => {
    window.clearTimeout(pinchTimer);

    pinchTimer = window.setTimeout(() => {
      const next = pinchOf();

      if (next !== pinch) {
        pinch = next;
        stamps.clear();
        onLayout();

        return;
      }

      for (const layer of layers.values()) {
        if (isPageKind(layer.kind) && !covers(layer)) {
          layer.dirty = true;
          request();
        }
      }
    }, PINCH_SETTLE_MS);
  };

  const onGamut = () => {
    const next = wideCanvas();

    if (next === wide) {
      return;
    }

    wide = next;

    for (const layer of layers.values()) {
      const fresh = DOC.createElement(document, "canvas");

      fresh.style.cssText = canvasCss(layer.kind);
      layer.shift = "";
      layer.canvas.replaceWith(fresh);
      layer.canvas = fresh;
      layer.surface = makeSurface(fresh, wide);
    }

    refresh();
  };

  const onFollow = (event: Event) => {
    const { target } = event;

    if (target instanceof Node && isOwnNode(target)) {
      return;
    }

    lookStamp += 1;

    if (event.type === "toggle" && target instanceof Element) {
      invalidateUnder(target);
    }

    if (
      target instanceof Element &&
      movesOnlyInside(event, target) &&
      followInside(target)
    ) {
      return;
    }

    follow();
  };

  const toggleRoots = new Set<ShadowRoot>();

  const unwatchRoot = (root: ShadowRoot) => {
    root.removeEventListener("toggle", onFollow, true);
    toggleRoots.delete(root);
  };

  const watchRoots = (el: Element) => {
    let root = el.getRootNode();

    if (!(root instanceof ShadowRoot) || toggleRoots.has(root)) {
      return;
    }

    for (const old of toggleRoots) {
      if (!old.host.isConnected) {
        unwatchRoot(old);
      }
    }

    while (root instanceof ShadowRoot && !toggleRoots.has(root)) {
      toggleRoots.add(root);
      root.addEventListener("toggle", onFollow, true);
      root = root.host.getRootNode();
    }
  };

  const onRendered = () => {
    bump();
    request();
  };

  const ringsText = (text: Node): boolean => {
    for (let at = text.parentElement; at !== null; at = at.parentElement) {
      const mode = entries.get(at)?.mode;

      if (mode !== undefined && mode !== "box") {
        return true;
      }
    }

    return false;
  };

  const isOwnTarget = (target: Node) =>
    target === panelHost || panelHost.contains(target) || isOwnNode(target);

  const mutation = new MutationObserver((records) => {
    let relevant = false;
    const scopes: (Node | null)[] = [];

    for (const record of records) {
      const { target } = record;

      if (isOwnTarget(target)) {
        continue;
      }

      if (record.type === "characterData") {
        if (ringsText(target)) {
          relevant = true;
          scopes.push(target.parentNode);
        }

        continue;
      }

      if (record.type === "childList") {
        if (ownList(record.addedNodes) && ownList(record.removedNodes)) {
          continue;
        }

        for (const node of record.addedNodes) {
          if (node instanceof Element && !isOwnNode(node)) {
            invalidateUnder(node);
          }
        }
      } else {
        invalidateUnder(target);
      }

      relevant = true;
      scopes.push(...scopesOf(record));
    }

    if (relevant) {
      version += 1;
      lookStamp += 1;
      probe(scopes);
    }
  });

  mutation.observe(DOC.documentElement(document), {
    attributeFilter: ["class", "style", "hidden", "open", "popover"],
    attributes: true,
    characterData: true,
    childList: true,
    subtree: true,
  });

  let observedBody = DOC.body(document);
  let observedRoot = DOC.documentElement(document);
  const bodySize = new ResizeObserver(onLayout);

  bodySize.observe(observedBody);

  const rebindBody = (_: MutationRecord[], watch: MutationObserver) => {
    const root: HTMLElement | null = DOC.documentElement(document);
    const body: HTMLElement | null = DOC.body(document);

    if (root !== null && root !== observedRoot) {
      observedRoot = root;
      watch.observe(root, { childList: true });
    }

    if (body === null || body === observedBody) {
      return;
    }

    bodySize.disconnect();
    observedBody = body;
    bodySize.observe(body);
  };

  const bodyWatch = new MutationObserver(rebindBody);

  bodyWatch.observe(document, { childList: true });
  bodyWatch.observe(observedRoot, { childList: true });

  get("page", "page", null, scroller, null, 0);

  DOC.addEventListener(document, "scroll", onScroll, {
    capture: true,
    passive: true,
  });

  window.addEventListener("resize", onLayout);
  DOC.addEventListener(document, "visibilitychange", onVisible);
  DOC.addEventListener(document, "transitionrun", onFollow, true);
  DOC.addEventListener(document, "animationstart", onFollow, true);
  DOC.addEventListener(document, "transitionend", onFollow, true);
  DOC.addEventListener(document, "toggle", onFollow, true);
  DOC.addEventListener(document, "load", onLoad, true);

  DOC.addEventListener(
    document,
    "contentvisibilityautostatechange",
    onRendered,
    true
  );

  DOC.fonts(document).addEventListener("loadingdone", onLayout);
  forced.addEventListener("change", onForced);
  bindDpr(onDpr);
  globalThis.visualViewport?.addEventListener("resize", onPinch);
  globalThis.visualViewport?.addEventListener("scroll", onPinch);

  const unwatchGamut = watchGamut(onGamut);

  const destroy = () => {
    removeNode(docked?.node);
    docked = null;
    sources.disconnect();
    mutation.disconnect();
    bodySize.disconnect();
    bodyWatch.disconnect();
    extents.disconnect();
    extentWaits.clear();
    cancelAnimationFrame(frame);
    window.clearTimeout(scrollTimer);
    window.clearTimeout(pinsTimer);
    DOC.removeEventListener(document, "scroll", onScroll, true);
    window.removeEventListener("resize", onLayout);
    DOC.removeEventListener(document, "visibilitychange", onVisible);
    DOC.removeEventListener(document, "transitionrun", onFollow, true);
    DOC.removeEventListener(document, "animationstart", onFollow, true);
    DOC.removeEventListener(document, "transitionend", onFollow, true);
    DOC.removeEventListener(document, "toggle", onFollow, true);

    for (const root of toggleRoots) {
      unwatchRoot(root);
    }

    DOC.removeEventListener(document, "load", onLoad, true);

    DOC.removeEventListener(
      document,
      "contentvisibilityautostatechange",
      onRendered,
      true
    );

    DOC.fonts(document).removeEventListener("loadingdone", onLayout);
    dprQuery?.removeEventListener("change", onDpr);
    globalThis.visualViewport?.removeEventListener("resize", onPinch);
    globalThis.visualViewport?.removeEventListener("scroll", onPinch);
    window.clearTimeout(pinchTimer);
    forced.removeEventListener("change", onForced);
    unwatchGamut();

    for (const layer of layers.values()) {
      dropLayer(layer);
    }

    entries.clear();
    follows.clear();
    all.length = 0;
    unplaced.clear();
    removeNode(topRoot);
  };

  const showsAt = (layer: Layer, x: number, y: number): boolean => {
    for (let up: Layer | null = layer; up !== null; up = up.parent) {
      if (up.clip.style.visibility === "hidden") {
        return false;
      }

      if (up.kind === "scroller") {
        const box = up.clip.getBoundingClientRect();
        const reach = up.clip.style.clipPath === "" ? 0 : OPEN_REACH;

        if (
          x < box.left ||
          x > box.right ||
          y < box.top - reach ||
          y > box.bottom + reach
        ) {
          return false;
        }
      }
    }

    return true;
  };

  const pick = (x: number, y: number): Element | null => {
    let best: Element | null = null;
    let area = Number.POSITIVE_INFINITY;

    for (const layer of layers.values()) {
      if (layer.items.length === 0 || !showsAt(layer, x, y)) {
        continue;
      }

      const o = originNow(layer);

      for (const e of layer.items) {
        const left = e.x + o.x;
        const top = e.y + o.y;

        if (
          x < left - PICK_SLOP ||
          x > left + e.w + PICK_SLOP ||
          y < top - PICK_SLOP ||
          y > top + e.h + PICK_SLOP
        ) {
          continue;
        }

        const a = e.w * e.h;

        if (
          a < area &&
          (e.parts.length === 0 ||
            e.parts.some(
              (part) =>
                x >= left + part.x - PICK_SLOP &&
                x <= left + part.x + part.w + PICK_SLOP &&
                y >= top + part.y - PICK_SLOP &&
                y <= top + part.y + part.h + PICK_SLOP
            ))
        ) {
          area = a;
          best = e.el;
        }
      }
    }

    return best;
  };

  const chipBox = (x: number, y: number): ChipBox | null => {
    let best: ChipBox | null = null;
    let nearest = Number.POSITIVE_INFINITY;

    for (const layer of layers.values()) {
      const { hits } = layer.surface;

      if (hits.length === 0 || !showsAt(layer, x, y)) {
        continue;
      }

      const r = layer.canvas.getBoundingClientRect();
      const { ox, oy } = layer.surface;

      for (const hit of hits) {
        const { box } = hit;
        const left = r.left - ox + box.x;
        const top = r.top - oy + box.y;
        const dx = Math.max(left - x, 0, x - left - box.w);
        const dy = Math.max(top - y, 0, y - top - box.h);
        const gap = Math.hypot(dx, dy);

        if (dx <= CHIP_SLOP_X && dy <= CHIP_SLOP_Y && gap < nearest) {
          const tile = Math.max(0, Math.floor((x - left) / CHIP_H));

          nearest = gap;

          best = {
            el: hit.el,
            h: box.h,
            key: hit.keys[tile] ?? null,
            left,
            top,
            w: box.w,
          };

          if (gap === 0) {
            return best;
          }
        }
      }
    }

    return best;
  };

  const idle = (): boolean =>
    frame === 0 && scrollTimer === 0 && pinsTimer === 0 && !busy();

  const stats = (): Stats => {
    const out: Stats = { items: 0, merged: 0, rings: 0 };

    for (const layer of layers.values()) {
      out.items += layer.items.length;
      out.rings += layer.drawn;
      out.merged += layer.merged;
    }

    return out;
  };

  return {
    applyShown,
    boxOf,
    chipBox,
    destroy,
    dock,
    idle,
    pick,
    refresh,
    request: redrawAll,
    setHover,
    setLook,
    setShown,
    stats,
  };
};

export type { ChipBox, ChipSpec, Overlay, Shown };
export { createOverlay };
