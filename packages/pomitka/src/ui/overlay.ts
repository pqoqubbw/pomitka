import { DOC } from "../core/doc";
import { tagOf } from "../core/dom";
import { leadingNumber } from "../core/number";
import type { Issue, Tier } from "../types";
import { CARD_GAP, RING_OFF, cardLeft, cardMax } from "./dock";
import { sealed } from "./dom";
import { drawIcon } from "./icons";
import type { Icon } from "./icons";
import { EASE, FAST } from "./metrics";
import { colorOf } from "./palette";
import type { Theme } from "./palette";
import { REPLAY_BLOCK } from "./replay";
import { wideCanvas } from "./tokens";

type ChipBox = { el: Element; left: number; top: number; w: number; h: number };

type ChipSpec = { icon: Icon | null; text: string; tier: Tier };

type Shown = {
  el: Element;
  issues: Issue[];
  tier: Tier;
  active: boolean;
  chips: ChipSpec[];
};

type Look = { theme: Theme; rings: boolean };

type ChipHit = { box: Box; el: Element };

type Stats = { rings: number; items: number; merged: number };

type Overlay = {
  setShown: (groups: Shown[]) => void;
  applyShown: (groups: Shown[], removed: Element[]) => void;
  setHover: (els: readonly Element[], pointer: Element | null) => void;
  setLook: (look: Look) => void;
  refresh: () => void;
  pick: (x: number, y: number) => Element | null;
  chipAt: (x: number, y: number) => Element | null;
  chipBox: (x: number, y: number) => ChipBox | null;
  boxOf: (el: Element) => DOMRect | null;
  dock: (el: Element | null, node: HTMLElement | null) => boolean;
  layerKind: (el: Element) => Kind;
  request: () => void;
  stats: () => Stats;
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

type Surface = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dpr: number;
  live: boolean;
  floor: number;
  hits: ChipHit[];
};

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
};

type StickyPlan = {
  clip: string;
  content: string;
  width: number;
  left: number;
  top: number;
  height: number;
  pin: number;
};

type ScrollerPlace = { clip: string | null; max: Extent; scroll: Extent };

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
};

type Host = {
  key: string;
  el: HTMLElement;
  inner: HTMLDivElement;
  shadow: ShadowRoot;
  users: number;
};

type Dock = { el: Element; node: HTMLElement; above: boolean | null };

type Region = { left: number; top: number; right: number; bottom: number };

type Walk = {
  chain: Element[];
  fixed: boolean;
  loose: boolean;
  sticky: Element | null;
  z: number;
};

type Ring = {
  box: Box;
  el: Element | null;
  radius: number;
  tier: Shown["tier"];
  chips: ChipSpec[];
  hover: boolean;
};

type Tone = {
  ring: string;
  chip: string;
  text: string;
  tint: string;
  edge: string;
  shadow: string;
  blur: number;
  spread: number;
};

type Paint = {
  look: Look;
  wide: boolean;
  forced: boolean;
  widthOf: (font: string, spacing: string, text: string) => number;
};

type Cell = { entries: Entry[]; boxes: Box[] };

type Mutated = { node: Node; stamp: number };

type Extent = { x: number; y: number };

type TimelineCtor = new (options: {
  source: Element;
  axis: string;
}) => AnimationTimeline;

const CHIP_SLOP_X = 4;
const CHIP_SLOP_Y = 6;
const PICK_SLOP = 3;
const TIERS = ["improve", "review", "certain"] as const;

const CHIP = {
  font: "500 11px pomitka-sans, system-ui, sans-serif",
  gap: 4,
  h: 18,
  icon: 12,
  left: 5,
  numeric: "500 11px pomitka-tnum, pomitka-sans, system-ui, sans-serif",
  right: 7,
  spacing: "0.055px",
};
const GAP = 4;
const DIGIT = /\d/gu;
const LETTER = /\p{L}/gu;
const BETWEEN = 2;
const DOT = 8;
const DOT_GAP = 1.5;
const MAX_CHIPS = 3;
const CROSS_CAP = 400;
const BAND = 2;
const MAX_PIXELS = 12_000_000;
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
const CORNER = 1 - Math.SQRT1_2;
const WHOLE_MAX = 256;
const WHOLE_PAD = 8;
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

const HAS_TIMELINE =
  typeof (globalThis as { ScrollTimeline?: unknown }).ScrollTimeline ===
  "function";

const required = <T>(value: T | null | undefined): T => {
  if (value === null || value === undefined) {
    throw new TypeError("pomitka: missing value");
  }

  return value;
};

const makeSurface = (canvas: HTMLCanvasElement, wide: boolean): Surface => ({
  canvas,
  ctx: required(
    canvas.getContext("2d", wide ? { colorSpace: "display-p3" } : undefined)
  ),
  dpr: 0,
  floor: 0,
  height: 0,
  hits: [],
  live: false,
  width: 0,
});

const ratioFor = (w: number, h: number) =>
  Math.min(
    devicePixelRatio || 1,
    2,
    Math.sqrt(MAX_PIXELS / Math.max(1, w * h))
  );

const sizeSurface = (s: Surface, w: number, h: number) => {
  const ratio = ratioFor(w, h);

  if (w !== s.width || h !== s.height || ratio !== s.dpr || !s.live) {
    s.width = w;
    s.height = h;
    s.dpr = ratio;
    s.live = true;
    s.canvas.width = Math.max(1, Math.round(w * ratio));
    s.canvas.height = Math.max(1, Math.round(h * ratio));
    s.canvas.style.width = `${w}px`;
    s.canvas.style.height = `${h}px`;
  }

  s.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  s.ctx.clearRect(0, 0, w, h);
  s.ctx.textBaseline = "alphabetic";
  s.hits = [];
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
    (style.overflowY === "auto" || style.overflowY === "scroll") &&
    el.scrollHeight > el.clientHeight;
  const x =
    (style.overflowX === "auto" || style.overflowX === "scroll") &&
    el.scrollWidth > el.clientWidth;

  return x || y;
};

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

const isTransformed = (style: CSSStyleDeclaration) =>
  style.transform !== "none" || style.filter !== "none";

const visitFixed = (node: Element, style: CSSStyleDeclaration, walk: Walk) => {
  walk.fixed = true;

  if (walk.sticky) {
    walk.loose = true;
  }

  if (isTransformed(style)) {
    walk.loose = true;
  }

  let up = node.parentElement;

  while (up && up !== DOC.documentElement(document)) {
    const upStyle = getComputedStyle(up);

    takeZ(walk, upStyle);

    if (isTransformed(upStyle) || upStyle.contain.includes("paint")) {
      walk.loose = true;
    }

    up = up.parentElement;
  }
};

const visitSticky = (node: Element, style: CSSStyleDeclaration, walk: Walk) => {
  if (walk.sticky || walk.chain.length > 0) {
    walk.loose = true;
  }

  walk.sticky ??= node;

  const parent = node.parentElement;
  const parentDisplay = parent ? getComputedStyle(parent).display : "block";

  if (parentDisplay.includes("grid") || parentDisplay === "contents") {
    walk.loose = true;
  }

  if (style.top === "auto" || style.bottom !== "auto") {
    walk.loose = true;
  }
};

const walkChain = (el: Element) => {
  const walk: Walk = {
    chain: [],
    fixed: false,
    loose: false,
    sticky: null,
    z: 0,
  };

  for (
    let node: Element | null = el;
    node && node !== DOC.documentElement(document);
    node = node.parentElement
  ) {
    const style = getComputedStyle(node);

    takeZ(walk, style);

    if (node === DOC.body(document)) {
      if (scrollable(node, style)) {
        walk.chain.unshift(node);
      }

      break;
    }

    if (style.position === "fixed") {
      visitFixed(node, style, walk);

      break;
    }

    if (style.position === "sticky") {
      visitSticky(node, style, walk);
    } else if (walk.sticky && clips(style)) {
      walk.loose = true;
    }

    if (node !== el && scrollable(node, style)) {
      if (walk.sticky) {
        walk.loose = true;
      }

      walk.chain.unshift(node);
    }
  }

  return walk;
};

const kindOf = (walk: Walk): Kind => {
  if (walk.loose) {
    return "loose";
  }

  if (walk.sticky) {
    return "sticky";
  }

  if (walk.chain.length > 0) {
    return "scroller";
  }

  if (walk.fixed) {
    return "fixed";
  }

  return walk.z > 0 ? "raised" : "page";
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

const unclipped = (css: string): string =>
  css.replace(/overflow:\s*hidden;?/u, "overflow: visible;");

const maxOf = (layer: Layer): Extent => {
  const s = required(layer.source);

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

const documentHeight = () => {
  const { body } = document;
  const margin = leadingNumber(getComputedStyle(body).marginBottom) || 0;

  return Math.max(
    innerHeight,
    body.scrollHeight,
    (DOC.scrollingElement(document) ?? DOC.documentElement(document))
      .scrollHeight,
    Math.ceil(body.getBoundingClientRect().bottom + scrollY + margin)
  );
};

const inTopLayer = (el: Element) => {
  const dialog = el.closest("dialog");

  if (dialog?.matches(":modal") === true) {
    return true;
  }

  const popover = el.closest("[popover]");

  return popover?.matches(":popover-open") ?? false;
};

const isPageKind = (kind: Kind) => kind === "page" || kind === "raised";

const isTimelineCtor = (value: unknown): value is TimelineCtor =>
  typeof value === "function";

const timelineCtor = (): TimelineCtor | null => {
  const value: unknown = (globalThis as { ScrollTimeline?: unknown })
    .ScrollTimeline;

  return isTimelineCtor(value) ? value : null;
};

const isOwnNode = (node: Node) =>
  node instanceof Element && tagOf(node).startsWith("pomitka");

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

const RANKS: Record<Shown["tier"], number> = {
  certain: 2,
  improve: 0,
  review: 1,
};

const rank = (tier: Shown["tier"]) => RANKS[tier];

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

  if (el.checkVisibility({ contentVisibilityAuto: true })) {
    return null;
  }

  return el.checkVisibility() ? "skipped" : "hidden";
};

const black = (alpha: number): string => `rgb(0 0 0 / ${alpha})`;

const toneOf = (tier: Shown["tier"], paint: Paint): Tone => {
  const { theme } = paint.look;
  const light = theme === "light";
  const color = (name: string, alpha = 1) =>
    colorOf(name, theme, paint.wide, alpha);

  if (paint.forced) {
    return {
      blur: 0,
      chip: "CanvasText",
      edge: "Canvas",
      ring: "CanvasText",
      shadow: "transparent",
      spread: 0,
      text: "Canvas",
      tint: "Highlight",
    };
  }

  const edge = black(0.16);
  const shadow = light ? black(0.12) : black(0.4);
  const blur = 2;
  const spread = light ? -0.5 : 0.5;

  if (tier === "certain") {
    return {
      blur,
      chip: color("certain-solid"),
      edge,
      ring: color(light ? "c9" : "c10"),
      shadow,
      spread,
      text: "#fff",
      tint: colorOf("c9", "light", paint.wide, light ? 0.16 : 0.4),
    };
  }

  if (tier === "improve") {
    return {
      blur,
      chip: color("teal-solid"),
      edge,
      ring: color("teal-11"),
      shadow,
      spread,
      text: "#fff",
      tint: color("teal-11", light ? 0.16 : 0.4),
    };
  }

  return {
    blur,
    chip: color(light ? "n11" : "n8"),
    edge,
    ring: color(light ? "n9" : "n10"),
    shadow,
    spread,
    text: "#fff",
    tint: color(light ? "n9" : "n10", light ? 0.16 : 0.4),
  };
};

const boxOf = (el: Element): DOMRect | null =>
  el.isConnected ? el.getBoundingClientRect() : null;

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

  s.ctx.beginPath();
  s.ctx.roundRect(x, y, w, h, Math.max(0, Math.min(radius, w / 2, h / 2)));
};

const outerOf = (ring: Ring): Box => ({
  h: ring.box.h + RING_OFF * 2,
  w: ring.box.w + RING_OFF * 2,
  x: ring.box.x - RING_OFF,
  y: ring.box.y - RING_OFF,
});

const paintRings = (s: Surface, rings: Ring[], paint: Paint) => {
  const { ctx } = s;

  for (const tier of TIERS) {
    const tone = toneOf(tier, paint);

    for (const ring of rings) {
      if (ring.tier !== tier) {
        continue;
      }

      if (ring.hover) {
        ctx.lineWidth = 3;
        ctx.strokeStyle = tone.tint;
        ringPath(s, ring.box, RING_OFF + 2.5, ring.radius + RING_OFF + 2.5, 3);
        ctx.stroke();
      }

      ctx.lineWidth = 1;
      ctx.strokeStyle = tone.ring;
      ringPath(s, ring.box, RING_OFF + 0.5, ring.radius + RING_OFF + 0.5, 1);
      ctx.stroke();
    }
  }
};

type Laid = { box: Box; chip: ChipSpec };

const isNumeric = (text: string): boolean => {
  const digits = text.match(DIGIT)?.length ?? 0;

  return digits > 0 && digits >= (text.match(LETTER)?.length ?? 0);
};

const chipFont = (text: string): string =>
  isNumeric(text) ? CHIP.numeric : CHIP.font;

const chipWidth = (paint: Paint, chip: ChipSpec) =>
  Math.ceil(paint.widthOf(chipFont(chip.text), CHIP.spacing, chip.text)) +
  (chip.icon ? CHIP.icon + CHIP.gap + CHIP.left : CHIP.right) +
  CHIP.right;

const runOf = (ring: Ring, paint: Paint): Laid[] => {
  const chips =
    ring.chips.length > MAX_CHIPS
      ? [
          ...ring.chips.slice(0, MAX_CHIPS - 1),
          {
            icon: null,
            text: `+${ring.chips.length - MAX_CHIPS + 1}`,
            tier: ring.chips[MAX_CHIPS - 1]?.tier ?? "review",
          },
        ]
      : ring.chips;

  return chips.map((chip) => ({
    box: { h: CHIP.h, w: chipWidth(paint, chip), x: 0, y: 0 },
    chip,
  }));
};

const spots = (ring: Ring, width: number, height: number): Point[] => {
  const outer = outerOf(ring);
  const inset = Math.max(0, Math.min(8, ring.radius + RING_OFF - 10));
  const right = outer.x + outer.w;
  const bottom = outer.y + outer.h;

  return [
    { x: right + GAP, y: outer.y + outer.h / 2 - height / 2 },
    { x: outer.x + inset, y: outer.y - GAP - height },
    { x: outer.x + inset, y: bottom + GAP },
    { x: right - inset - width, y: outer.y - GAP - height },
    { x: right - inset - width, y: bottom + GAP },
  ];
};

const fits = (s: Surface, b: Box) =>
  b.x >= 0 && b.y >= s.floor && b.x + b.w <= s.width && b.y + b.h <= s.height;

const cellsOf = (b: Box): number[] => {
  const keys: number[] = [];

  for (
    let cy = Math.floor(b.y / CHIP.h);
    cy <= Math.floor((b.y + b.h) / CHIP.h);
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

const crosses = (b: Box, ring: Ring, others: readonly Ring[]) => {
  for (const other of others) {
    if (other === ring) {
      continue;
    }

    const o = outerOf(other);

    if (
      b.x < o.x + o.w &&
      b.x + b.w > o.x &&
      b.y < o.y + o.h &&
      b.y + b.h > o.y &&
      !(
        o.x <= ring.box.x &&
        o.y <= ring.box.y &&
        o.x + o.w >= ring.box.x + ring.box.w &&
        o.y + o.h >= ring.box.y + ring.box.h
      )
    ) {
      return true;
    }
  }

  return false;
};

const placeRun = (
  s: Surface,
  ring: Ring,
  run: Laid[],
  taken: Set<number>,
  others: readonly Ring[]
): boolean => {
  const width =
    run.reduce((sum, laid) => sum + laid.box.w, 0) + BETWEEN * (run.length - 1);
  const height = run[0]?.box.h ?? 0;
  const span = { h: height, w: width, x: 0, y: 0 };

  for (const spot of spots(ring, width, height)) {
    span.x = Math.round(spot.x);
    span.y = Math.round(spot.y);

    if (!fits(s, span)) {
      continue;
    }

    const keys = cellsOf(span);

    if (keys.some((key) => taken.has(key)) || crosses(span, ring, others)) {
      continue;
    }

    for (const key of keys) {
      taken.add(key);
    }

    let { x } = span;

    for (const laid of run) {
      laid.box.x = x;
      laid.box.y = span.y;
      x += laid.box.w + BETWEEN;
    }

    return true;
  }

  return false;
};

const capHeights = new Map<string, number>();

const capOf = (ctx: CanvasRenderingContext2D, font: string) => {
  let cap = capHeights.get(font);

  if (cap === undefined) {
    cap = ctx.measureText("H").actualBoundingBoxAscent || 8;
    capHeights.set(font, cap);
  }

  return cap;
};

const paintChip = (s: Surface, laid: Laid, paint: Paint) => {
  const { ctx } = s;
  const { box, chip } = laid;
  const tone = toneOf(chip.tier, paint);

  if (tone.shadow !== "transparent") {
    const far = s.width + box.w + 16;

    ctx.shadowColor = tone.shadow;
    ctx.shadowBlur = tone.blur * s.dpr;
    ctx.shadowOffsetX = far * s.dpr;
    ctx.shadowOffsetY = s.dpr;
    ctx.fillStyle = "#000";
    ctx.beginPath();

    ctx.roundRect(
      box.x - far - tone.spread,
      box.y - tone.spread,
      box.w + tone.spread * 2,
      box.h + tone.spread * 2,
      Math.max(0, 4 + tone.spread)
    );

    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  }

  ctx.fillStyle = tone.chip;
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.w, box.h, 4);
  ctx.fill();

  const edge = 1 / s.dpr;

  ctx.lineWidth = edge;
  ctx.strokeStyle = tone.edge;
  ctx.beginPath();

  ctx.roundRect(
    box.x - edge / 2,
    box.y - edge / 2,
    box.w + edge,
    box.h + edge,
    4 + edge / 2
  );

  ctx.stroke();

  let x = box.x + (chip.icon ? CHIP.left : CHIP.right);

  if (chip.icon) {
    drawIcon(
      ctx,
      chip.icon,
      x,
      box.y + (box.h - CHIP.icon) / 2,
      CHIP.icon,
      tone.text
    );

    x += CHIP.icon + CHIP.gap;
  }

  const font = chipFont(chip.text);

  ctx.font = font;
  ctx.letterSpacing = CHIP.spacing;
  ctx.fillStyle = tone.text;

  ctx.fillText(
    chip.text,
    x,
    Math.round(box.y + box.h / 2 + capOf(ctx, font) / 2)
  );
};

const paintRun = (
  s: Surface,
  ring: Ring,
  run: readonly Laid[],
  paint: Paint
) => {
  for (const laid of run) {
    paintChip(s, laid, paint);

    if (ring.el) {
      s.hits.push({ box: laid.box, el: ring.el });
    }
  }
};

const paintDot = (s: Surface, ring: Ring, paint: Paint): Box => {
  const { ctx } = s;
  const outer = outerOf(ring);
  const r = Math.min(ring.radius + RING_OFF, outer.w / 2, outer.h / 2);
  const cx = outer.x + outer.w - r * CORNER;
  const cy = outer.y + r * CORNER;
  const tone = toneOf(ring.chips[0]?.tier ?? "review", paint);

  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.arc(cx, cy, DOT / 2 + DOT_GAP, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = tone.chip;
  ctx.beginPath();
  ctx.arc(cx, cy, DOT / 2, 0, Math.PI * 2);
  ctx.fill();

  return { h: DOT + 4, w: DOT + 4, x: cx - DOT / 2 - 2, y: cy - DOT / 2 - 2 };
};

const worstOf = (list: Entry[]): Shown["tier"] => {
  let worst: Shown["tier"] = "improve";

  for (const e of list) {
    if (rank(e.group.tier) > rank(worst)) {
      worst = e.group.tier;
    }
  }

  return worst;
};

const chipsKey = (group: Shown) =>
  group.chips
    .map((chip) => `${chip.tier}${chip.icon ?? ""}${chip.text}`)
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

const layerKind = (el: Element): Kind =>
  inTopLayer(el) ? "top" : kindOf(walkChain(el));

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

const createOverlay = (
  shadow: ShadowRoot,
  snap: (value: number) => number = (value) => value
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
          : `display:block;position:absolute;left:0;top:0;width:0;height:0;margin:0;padding:0;border:0;overflow:visible;pointer-events:none;z-index:${z};`
      );

      const inner = div("position:absolute;left:0;top:0;");

      const own = el.attachShadow({ mode: shadow.mode });

      own.append(inner);
      host = { el, inner, key, shadow: own, users: 0 };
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
      host.el.remove();
      hosts.delete(host.key);
    }
  };

  const wide = wideCanvas();
  const forced = matchMedia("(forced-colors: active)");
  const meter = required(
    DOC.createElement(document, "canvas").getContext("2d")
  );
  let look: Look = { rings: true, theme: "light" };

  const widthOf = (font: string, spacing: string, text: string) => {
    const key = `${font}\u0000${text}`;
    let w = widths.get(key);

    if (w === undefined) {
      if (widths.size >= WIDTH_CAP) {
        widths.clear();
      }

      meter.font = font;
      meter.letterSpacing = spacing;
      w = meter.measureText(text).width;
      widths.set(key, w);
    }

    return w;
  };

  const paintState = (): Paint => ({
    forced: forced.matches,
    look,
    wide,
    widthOf,
  });

  const scrollWith = (source: Element, layer: Layer) => {
    const Timeline = timelineCtor();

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

    canvas.style.cssText =
      kind === "scroller"
        ? "position:absolute;left:0;top:0;"
        : "position:absolute;left:0;top:0;will-change:transform;";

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
      freeAnimations: [],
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
      if (!layer.host.el.isConnected) {
        DOC.documentElement(document).append(layer.host.el);
      }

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

  const get = (
    kind: Kind,
    key: Element | string,
    parent: Layer | null,
    source: Element | null,
    sticky: Element | null,
    z: number
  ) => {
    const found = layers.get(key);

    return found && !found.dropped
      ? found
      : makeLayer(kind, key, parent, source, sticky, z);
  };

  const pickLayer = (walk: Walk): Layer => {
    if (walk.loose) {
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

  const layerFor = (el: Element): Layer =>
    inTopLayer(el)
      ? get("top", "top", null, null, null, 0)
      : pickLayer(walkChain(el));

  const originNow = (layer: Layer): Point => {
    if (isPageKind(layer.kind)) {
      if (layer.mounted && layer.host?.el.isConnected === true) {
        const r = layer.host.inner.getBoundingClientRect();

        return { x: r.left, y: r.top };
      }

      return { x: -scrollX, y: -scrollY };
    }

    if (layer.kind === "sticky" && layer.sticky) {
      const r = layer.sticky.getBoundingClientRect();

      return { x: r.left, y: r.top };
    }

    if (layer.kind === "scroller" && layer.source) {
      const s = layer.source;
      const r = s.getBoundingClientRect();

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
    (e.y + e.h >= layer.bandTop - CHIP.h - GAP &&
      e.y <= layer.bandTop + layer.bandHeight + CHIP.h + GAP);

  const settle = (e: Entry, layer: Layer | null, r: DOMRect) => {
    const o = layer ? originOf(layer) : pageAt;
    const x = r.left - o.x;
    const y = r.top - o.y;
    const grid = layer ? layer.grid : pending;

    if (
      e.grid === grid &&
      Math.abs(x - e.x) < 0.5 &&
      Math.abs(y - e.y) < 0.5 &&
      Math.abs(r.width - e.w) < 0.5 &&
      Math.abs(r.height - e.h) < 0.5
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
    gridAdd(grid, e);

    if (layer && touches(layer, e)) {
      layer.dirty = true;
    }
  };

  const zeroRect = (e: Entry, layer: Layer | null): DOMRect => {
    const o = layer ? originOf(layer) : pageAt;

    return new DOMRect(e.x + o.x, e.y + o.y, 0, 0);
  };

  const measure = (e: Entry) => {
    e.epoch = epoch;

    if (e.layer?.dropped === true) {
      e.layer = null;
    }

    const state = e.el.isConnected ? hiddenOrSkipped(e.el) : "hidden";

    if (state === "skipped" && e.grid) {
      return;
    }

    const r =
      state === "hidden" ? zeroRect(e, e.layer) : e.el.getBoundingClientRect();

    settle(e, e.layer, r);
  };

  const resolve = (e: Entry) => {
    const layer = e.el.isConnected ? layerFor(e.el) : null;

    e.layer = layer;
    e.layerAt = layerStamp;
    e.epoch = epoch;

    const state = e.el.isConnected ? hiddenOrSkipped(e.el) : "hidden";
    const r =
      state === null ? e.el.getBoundingClientRect() : zeroRect(e, layer);

    if (state === null) {
      e.radius = Math.min(
        leadingNumber(getComputedStyle(e.el).borderTopLeftRadius) || 0,
        r.width / 2,
        r.height / 2
      );
    }

    settle(e, layer, r);
  };

  const layerValid = (e: Entry) => {
    const { layer } = e;

    if (!layer || layer.dropped || e.layerAt < layerFloor) {
      return false;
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

      return [-o.y - innerHeight, -o.y + innerHeight * 2];
    }

    if (layer.kind === "scroller") {
      if (isFar(layer) || !layer.source) {
        return null;
      }

      const s = layer.source;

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
      nearY - innerHeight * AHEAD,
      nearY + innerHeight * (AHEAD + 1),
      mark,
      ahead
    );

    for (const [i, e] of ahead.entries()) {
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
      nearY - innerHeight,
      nearY + innerHeight * 2,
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
      const total = docHeight;
      const height = Math.min(total, innerHeight * BAND);
      const top = Math.round(
        Math.min(
          Math.max(0, total - height),
          Math.max(0, scrollY - (height - innerHeight) / 2)
        )
      );

      return { height, top };
    }

    if (layer.kind === "scroller" && layer.source) {
      const s = layer.source;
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

    return { height: innerHeight, top: 0 };
  };

  const covers = (layer: Layer) => {
    if (layer.whole) {
      return true;
    }

    if (layer.bandTop < 0) {
      return false;
    }

    const page = isPageKind(layer.kind);
    const s = required(layer.source);
    const view = page ? innerHeight : s.clientHeight;
    const total = page ? docHeight : s.scrollHeight;
    const top = page ? scrollY : s.scrollTop;
    const slack = view * 0.15;
    const atTop = layer.bandTop === 0;
    const atBottom = layer.bandTop + layer.bandHeight >= total - 1;

    return (
      (atTop || top >= layer.bandTop + slack) &&
      (atBottom || top + view <= layer.bandTop + layer.bandHeight - slack)
    );
  };

  const measureScroller = (layer: Layer): ScrollerPlace => {
    const s = required(layer.source);
    let clip: string | null = null;

    if (layer.parent) {
      const r = s.getBoundingClientRect();
      const o = originOf(layer.parent);
      const left = r.left + s.clientLeft - o.x;
      const top = r.top + s.clientTop - o.y;

      clip = `position:absolute;left:${left}px;top:${top}px;width:${s.clientWidth}px;height:${s.clientHeight}px;overflow:hidden;`;
    }

    return {
      clip,
      max: maxOf(layer),
      scroll: { x: s.scrollLeft, y: s.scrollTop },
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

    if (!HAS_TIMELINE) {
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
    const Timeline = timelineCtor();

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
      x.style.transform = `translate(${-layer.source.scrollLeft}px, ${-layer.source.scrollTop}px)`;
    }

    layer.free = x;
    layer.freeRoot = root;

    return x;
  };

  const naturalTop = (el: Element, rect: DOMRect, inset: number) => {
    const docTop = rect.top + scrollY;

    if (rect.top > inset + 0.5) {
      naturalTops.set(el, docTop);

      return docTop;
    }

    const known = naturalTops.get(el);

    if (known !== undefined) {
      return known;
    }

    const parent = required(el.parentElement);
    const p = getComputedStyle(parent);
    const margin = leadingNumber(getComputedStyle(el).marginTop) || 0;
    const contentTop =
      parent.getBoundingClientRect().top +
      scrollY +
      parent.clientTop +
      (leadingNumber(p.paddingTop) || 0);
    const row =
      p.display.includes("flex") && !p.flexDirection.startsWith("column");
    const prev = el.previousElementSibling;

    if (row || !prev) {
      return contentTop + margin;
    }

    const prevMargin = leadingNumber(getComputedStyle(prev).marginBottom) || 0;
    const gap = p.display.includes("flex")
      ? prevMargin + margin + (leadingNumber(p.rowGap) || 0)
      : Math.max(margin, prevMargin);

    return prev.getBoundingClientRect().bottom + scrollY + gap;
  };

  const readSticky = (layer: Layer, list: Entry[]): StickyPlan | null => {
    const el = layer.sticky;

    if (el?.isConnected !== true || !el.parentElement) {
      return null;
    }

    const parent = el.parentElement;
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
    const inset = leadingNumber(style.top) || 0;
    const padTop = leadingNumber(p.paddingTop) || 0;
    const padLeft = leadingNumber(p.paddingLeft) || 0;
    const left = pr.left + scrollX + parent.clientLeft + padLeft;
    const top = pr.top + scrollY + parent.clientTop + padTop;
    const width =
      parent.clientWidth - padLeft - (leadingNumber(p.paddingRight) || 0);
    const height =
      parent.clientHeight - padTop - (leadingNumber(p.paddingBottom) || 0);
    const natural = naturalTop(el, r, inset);
    const viewportWidth = DOC.documentElement(document).clientWidth;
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
      content: `position:sticky;top:${inset}px;margin-top:${natural - top}px;margin-left:${r.left + scrollX - left}px;width:${r.width}px;height:${r.height}px;`,
      height: maxY - minY,
      left: minX,
      pin: inset + minY,
      top: minY,
      width: Math.max(1, maxX - minX),
    };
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
        chips: group.chips,
        el: e.el,
        hover: hover || group.active,
        radius: e.radius,
        tier: group.tier,
      };
    };

    const boxes: Box[] = [];

    for (const e of list) {
      if ((e.w === 0 && e.h === 0) || !e.el.isConnected) {
        continue;
      }

      items.push(e);
      boxes.push({ h: e.h, w: e.w, x: e.x + dx, y: e.y + dy });
    }

    const dense =
      (items.length * innerHeight) / Math.max(innerHeight, layer.bandHeight) >
      DENSE_AT;

    for (const [i, e] of items.entries()) {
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
        for (const [i, e] of cell.entries.entries()) {
          rings.push(single(e, required(cell.boxes[i]), false));
        }

        continue;
      }

      const tier = worstOf(cell.entries);

      merged += 1;

      rings.push({
        box: unionBox(cell.boxes),
        chips: [
          {
            icon: null,
            text: `${cell.entries.length} findings`,
            tier,
          },
        ],
        el: null,
        hover: false,
        radius: 0,
        tier,
      });
    }

    return { items, merged, rings };
  };

  const paint = (s: Surface, rings: Ring[]) => {
    const state = paintState();

    if (!state.look.rings) {
      return;
    }

    paintRings(s, rings, state);

    const taken = new Set<number>();
    const dots: Ring[] = [];
    const near = rings.length <= CROSS_CAP ? rings : [];

    for (const level of [2, 1, 0]) {
      for (const ring of rings) {
        if (ring.chips.length === 0 || rank(ring.tier) !== level) {
          continue;
        }

        const run = runOf(ring, state);

        if (placeRun(s, ring, run, taken, near)) {
          paintRun(s, ring, run, state);
        } else {
          dots.push(ring);
        }
      }
    }

    for (const ring of dots) {
      const hit = paintDot(s, ring, state);

      if (ring.el) {
        s.hits.push({ box: hit, el: ring.el });
      }
    }
  };

  const reattachHosts = () => {
    for (const host of hosts.values()) {
      if (host.users > 0 && !host.el.isConnected) {
        DOC.documentElement(document).append(host.el);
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

    layer.freeRoot?.remove();
    layer.free = null;
    layer.freeRoot = null;
    releaseSurface(layer.surface);
    layer.clip.remove();
    layer.dropped = true;
    layer.mounted = false;
    layers.delete(layer.key);

    if (layer.kind === "scroller" && layer.source) {
      sources.unobserve(layer.source);
    }

    releaseHost(layer.host);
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

    const reach = CHIP.h + GAP + WHOLE_PAD;

    top = Math.floor(top - reach);
    left = Math.floor(left - WHOLE_PAD);

    const height = Math.ceil(bottom + reach) - top;
    const edge = layer.source ? layer.source.scrollWidth : right + WHOLE_CHIP;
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

    layer.bandTop = band.top;
    layer.bandHeight = band.height;
    layer.bandLeft = 0;

    const list: Entry[] = [];

    mark += 1;

    gridQuery(
      layer.grid,
      band.top - CHIP.h - GAP,
      band.top + band.height + CHIP.h + GAP,
      mark,
      list
    );

    const width =
      layer.kind === "scroller" && layer.source
        ? layer.source.clientWidth
        : DOC.documentElement(document).clientWidth;

    return { entries: list, layer, place, sticky: null, width };
  };

  let docked: Dock | null = null;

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

    const { node } = docked;
    const { host } = rootLayer(layer);

    if (host && host.shadow.adoptedStyleSheets.length === 0) {
      host.shadow.adoptedStyleSheets = [...shadow.adoptedStyleSheets];
    }

    const into = freeOf(layer);

    if (node.parentNode !== into) {
      into.append(node);
    }

    const r = e.el.getBoundingClientRect();
    const w = node.offsetWidth;

    if (node.querySelector("[data-swapping]") === null) {
      docked.above = cardMax(node, r, docked.above).above;
    }

    const above = docked.above === true;

    node.dataset.above = String(above);

    const left = e.x + cardLeft(r, w) - r.left;
    const top = above
      ? e.y - RING_OFF - CARD_GAP
      : e.y + e.h + RING_OFF + CARD_GAP;

    const x = Math.round(left);
    const y = Math.round(top);

    node.style.transform = `translate(${x}px, ${y}px)`;

    const at = node.getBoundingClientRect();

    node.style.transform = `translate(${x + snap(at.left) - at.left}px, ${y + snap(at.top) - at.top}px)`;
  };

  const dock = (el: Element | null, node: HTMLElement | null) => {
    if (docked && (docked.node !== node || docked.el !== el)) {
      docked.node.remove();
    }

    if (!el || !node) {
      docked = null;

      return false;
    }

    if (!entries.has(el)) {
      docked = null;

      return false;
    }

    if (!docked || docked.el !== el || docked.node !== node) {
      docked = { above: null, el, node };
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

    if (docked && entries.get(docked.el)?.layer === layer) {
      placeDock();
    }

    layer.items = items;
    layer.drawn = rings.length;
    layer.merged = merged;

    if (rings.length === 0) {
      releaseSurface(layer.surface);
    } else {
      const shift = `translate(${layer.bandLeft}px, ${layer.bandTop}px)`;

      if (shift !== layer.shift) {
        layer.shift = shift;
        layer.canvas.style.transform = shift;
      }

      sizeSurface(layer.surface, plan.width, layer.bandHeight);
      layer.surface.floor = plan.sticky ? Math.max(0, -plan.sticky.pin) : 0;
      paint(layer.surface, rings);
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

    if (layer.kind === "scroller" && !HAS_TIMELINE && !scrollTimer) {
      layer.clip.style.visibility = "";
    }
  };

  const busy = () =>
    unplaced.size > 0 ||
    sweepLeft > 0 ||
    reaching ||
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

        for (const [index, e] of list.entries()) {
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
    pageAt = { x: -scrollX, y: -scrollY };
    docHeight = documentHeight();

    const light = startProbe(start);

    placeNew(start + NEW_MS);
    processNear();
    sweep(performance.now() + SWEEP_MS);
    reachAhead(performance.now() + AHEAD_MS);

    const shifted = shifts !== shiftsBefore || docHeight !== heightBefore;

    endProbe(shifted, start, light);
    settleFollow(shifted, start);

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

      if (owner && changed(e.group, group)) {
        owner.dirty = true;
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
      layerAt: 0,
      mark: 0,
      radius: 0,
      slot: all.length,
      to: 0,
      w: 0,
      x: 0,
      y: 0,
    };

    entries.set(group.el, entry);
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
    capHeights.clear();
    redrawAll();
  };

  const moved = (layer: Layer) => {
    const o = originNow(layer);

    for (const e of layer.items.slice(0, LOOSE_PROBE)) {
      const r = e.el.getBoundingClientRect();

      if (
        Math.abs(r.top - o.y - e.y) > 0.5 ||
        Math.abs(r.left - o.x - e.x) > 0.5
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

      if (!HAS_TIMELINE && layer.kind === "scroller") {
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
    const loose = layers.get("loose");

    if (loose && loose.clip.style.visibility !== "hidden" && moved(loose)) {
      loose.clip.style.visibility = "hidden";
    }

    if (target === scroller) {
      for (const layer of layers.values()) {
        if (isPageKind(layer.kind) && !covers(layer)) {
          layer.dirty = true;
          request();
        }
      }

      if (pending.size > 0 && !(Math.abs(scrollY - nearY) < innerHeight / 2)) {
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

    if (!HAS_TIMELINE) {
      layer.clip.style.visibility = "hidden";

      return;
    }

    if (!covers(layer)) {
      layer.dirty = true;
      request();
    }
  };

  const onLayout = () => {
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
    onLayout();
  };

  const onFollow = (event: Event) => {
    if (event.target instanceof Node && isOwnNode(event.target)) {
      return;
    }

    follow();
  };

  const onRendered = () => {
    bump();
    request();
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
      probe(scopes);
    }
  });

  mutation.observe(DOC.documentElement(document), {
    attributeFilter: ["class", "style", "hidden", "open", "popover"],
    attributes: true,
    childList: true,
    subtree: true,
  });

  let observedBody = DOC.body(document);
  const bodySize = new ResizeObserver(onLayout);

  bodySize.observe(observedBody);

  const rebindBody = () => {
    if (DOC.body(document) === observedBody) {
      return;
    }

    bodySize.disconnect();
    observedBody = DOC.body(document);
    bodySize.observe(observedBody);
  };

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
  bindDpr(onDpr);

  const bodyTimer = window.setInterval(rebindBody, 2000);

  const destroy = () => {
    docked?.node.remove();
    docked = null;
    sources.disconnect();
    mutation.disconnect();
    bodySize.disconnect();
    extents.disconnect();
    extentWaits.clear();
    cancelAnimationFrame(frame);
    window.clearTimeout(scrollTimer);
    window.clearInterval(bodyTimer);
    DOC.removeEventListener(document, "scroll", onScroll, true);
    window.removeEventListener("resize", onLayout);
    DOC.removeEventListener(document, "visibilitychange", onVisible);
    DOC.removeEventListener(document, "transitionrun", onFollow, true);
    DOC.removeEventListener(document, "animationstart", onFollow, true);
    DOC.removeEventListener(document, "transitionend", onFollow, true);
    DOC.removeEventListener(document, "toggle", onFollow, true);
    DOC.removeEventListener(document, "load", onLoad, true);

    DOC.removeEventListener(
      document,
      "contentvisibilityautostatechange",
      onRendered,
      true
    );

    DOC.fonts(document).removeEventListener("loadingdone", onLayout);
    dprQuery?.removeEventListener("change", onDpr);

    for (const layer of layers.values()) {
      dropLayer(layer);
    }

    for (const host of hosts.values()) {
      host.el.remove();
    }

    entries.clear();
    all.length = 0;
    unplaced.clear();
    topRoot.remove();
  };

  const pick = (x: number, y: number): Element | null => {
    let best: Element | null = null;
    let area = Number.POSITIVE_INFINITY;

    for (const layer of layers.values()) {
      if (layer.items.length === 0) {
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

        if (a < area) {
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

      if (hits.length === 0) {
        continue;
      }

      const r = layer.canvas.getBoundingClientRect();

      for (const hit of hits) {
        const { box } = hit;
        const left = r.left + box.x;
        const top = r.top + box.y;
        const dx = Math.max(left - x, 0, x - left - box.w);
        const dy = Math.max(top - y, 0, y - top - box.h);
        const gap = Math.hypot(dx, dy);

        if (dx <= CHIP_SLOP_X && dy <= CHIP_SLOP_Y && gap < nearest) {
          nearest = gap;
          best = { el: hit.el, h: box.h, left, top, w: box.w };

          if (gap === 0) {
            return best;
          }
        }
      }
    }

    return best;
  };

  const chipAt = (x: number, y: number): Element | null =>
    chipBox(x, y)?.el ?? null;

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
    chipAt,
    chipBox,
    destroy,
    dock,
    layerKind,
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
