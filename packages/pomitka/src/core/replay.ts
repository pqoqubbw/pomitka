import type { RuleContext } from "../types";
import { hasPrefix, hasSuffix } from "./affix";
import { playingOn } from "./animated";
import { nudged, wakeOnLoad, wakeOnShown } from "./awaited";
import { backdropIn, rangeIn, stripIn } from "./backdrop";
import type { Layer } from "./backdrop";
import { COLOR_TOKEN, blend, parseColor, toLinear } from "./color";
import type { Rgba } from "./color";
import { columnFill } from "./columns";
import { conjures } from "./conjure";
import {
  inkOver,
  outOfPlace,
  slides,
  roversOver,
  tilted,
  underOthers,
  viewFixed,
  textRects,
} from "./cover";
import { derived, flatSheet, sheetsFor } from "./css-rules";
import type { FlatItem, FlatSheet } from "./css-rules";
import { tokensOf } from "./depth";
import { DOC } from "./doc";
import { clippedAway, probeControl, tagOf } from "./dom";
import {
  attrOf,
  checkVisibilityOf,
  flatParentOf,
  holdsFlat,
  isPicture,
  isTextNode,
  loadFrom,
  matchesOf,
  nextSiblingOf,
  nodeAfter,
  parentOf,
  previousSiblingOf,
} from "./el";
import { indexIn } from "./epoch";
import { eraOf } from "./era";
import {
  areaOfPseudo,
  leavesHost,
  stretches,
  collapsed,
  besideRects,
  loneRects,
  clearerOf,
  blockOf,
  holds,
  inertFilter,
  haloBounds,
  outOfFlow,
  pseudoHalos,
  offsetIn,
  pseudoBox,
  blinks,
  pulsesIn,
  wordless,
  shadowTones,
  castsOver,
  haloBands,
  griddedBox,
  flowsBeside,
  pullsBack,
  seatRects,
  parkedBox,
  arriving,
  drawsContent,
  staysInItem,
  staysAside,
  sweptPseudo,
  unseen,
  wakers,
  GRADIENT_LAYER,
  SHADOW_SPLIT,
  visibleShadow,
  filledBox,
  insideCorners,
  legendOf,
  outlines,
  TABLES,
  sizeOfPseudo,
  tornOf,
} from "./fills";
import type { Free } from "./fills";
import { focusRing } from "./focus-ring";
import {
  framesBusy,
  framesIdle,
  framesIn,
  pooled,
  shadesIn,
  tilesOf,
} from "./frames";
import type { Snap, Tiles } from "./frames";
import { rootsBackdrop, sheeted, underRoot } from "./glass";
import { SOLID, inkCells, typeOf } from "./glyphs";
import type { Type } from "./glyphs";
import { styleAt } from "./held-page";
import { gradientHull, opaqueGradient, stripeAcross } from "./hull";
import { initialOf } from "./initial";
import { inkRects, inksMeet, lettersMeet } from "./ink";
import { PSEUDOS, SIDES, SCROLLING, GRADIENTS } from "./keywords";
import { holdRechecks } from "./later";
import {
  argsOfList,
  attachedOf,
  frameFills,
  noImage,
  zeroSized,
} from "./layers";
import { lazy as once } from "./lazy";
import { maskClears, maskIsInert } from "./mask";
import { driftOf, roams, scrubbed, stirring } from "./motion";
import { NATIVE_PROMISE, indexed, times } from "./native";
import { leadingNumber } from "./number";
import type { Fore, Painter } from "./order";
import {
  isGauge,
  MEDIA,
  beforeEither,
  buriedUnder,
  canvasOf,
  commonOf,
  foreAbove,
  inGecko,
  isolates,
  paintsAbove,
  paintsBefore,
  sinksUnder,
  sunkBelow,
} from "./order";
import {
  grown,
  mixOf,
  pictureIn,
  pictureMark,
  picturesBusy,
  picturesIdle,
  stretchOf,
} from "./picture";
import type { Box, Drawn, Levels, Picture } from "./picture";
import { pinsAt } from "./pinned";
import {
  drawingAt,
  neverDrawn,
  stillAt,
  pause,
  soleUrl,
  stillLoading,
  vectorAt,
  whenStill,
} from "./pixels";
import { mayHavePseudos } from "./pseudo";
import { everlasting, keysIn, pulsesOf, wakes } from "./pulse";
import { reelIn } from "./reel";
import { atRest, wakeAtRest } from "./rest";
import { RIM, rimWeight } from "./rim";
import { partReach } from "./svg-ink";
import { scalesPaint, wakeOnSwell } from "./swelling";
import { SVG_NS, HTML_NS } from "./text";
import { ownLinear, planeOf } from "./tilt";
import { withoutUnderlines } from "./underline";
import { WIN } from "./win";

type Point = { x: number; y: number };

type Veil = {
  fixed: boolean;
  haze: Haze | null;
  passed: readonly Element[];
  style: CSSStyleDeclaration;
  rect: DOMRect;
  last: boolean;
  over: boolean;
  backup: Haze | null;
};

type Node = {
  el: Element;
  style: CSSStyleDeclaration;
  rect: DOMRect;
  group: boolean;
  kids: Node[];
  clips: Element[];
  media: boolean;
  adrift: boolean;
  pinned: boolean;
  bare: boolean;
  fore: { last: boolean; over: boolean } | null;
  veils: Veil[];
  haze: Haze | null;
  backup?: Haze | null;
};

type Bound = readonly [readonly number[], readonly number[]];

type Haze = {
  alpha: number;
  near?: boolean;
  loading?: boolean;
  mode?: string;
  tones: Bound;
  whole?: boolean;
};

type Facts = {
  unknown: number;
  ground: readonly [readonly number[], readonly number[]] | null;
  foreign: number;
  spin: number;
  soft: boolean;
  flip: boolean;
  twist: boolean;
  harsh: boolean;
  mixed: boolean;
  sheer: boolean;
  haze: number;
  blur: number;
  mist: number;
  smear: number;
  loading: boolean;
  blank: boolean;
  roves: readonly Element[];
  sampling: boolean;
  pictures: Picture[];
  even: number;
  narrow: number;
  hazes: Bound[];
  blended: boolean;
  wide: boolean;
  masks: number;
};

type Request = {
  cast: (
    el: Element,
    style: CSSStyleDeclaration,
    text: DOMRect
  ) => Rgba[][] | null;
  el: Element;
  ink: Rgba;
  need: number;
  vivid: Rgba | null;
  canvas: Rgba | null;
  native: (el: Element, style: CSSStyleDeclaration) => boolean;
  coat: (
    el: Element,
    style: CSSStyleDeclaration,
    fore?: boolean
  ) => Rgba[][] | null;
};

type Witness = {
  best: number;
  seen: number;
  back: Rgba;
  ink: Rgba;
  bare: boolean;
};

type Spot = { seen: number; back: Rgba; ink: Rgba };

type Outcome = {
  worst: number;
  best: number;
  seen: number;
  back: Rgba;
  ink: Rgba;
  waits: boolean;
  loose: boolean;
  veiled: boolean;
  clear: readonly Element[];
  even: boolean;
  guessed: boolean;
  letters: readonly Witness[];
  spot: Spot | null;
};

type Whole = { box: Box; reach: Box; whole: Picture | Drawn };

type Stage = { body: string; mapped: string | null; facts: Facts; win: Box };

type Rim = { edges: readonly number[]; murky?: boolean; weight: number };

type Plan = {
  key: string;
  win: Box;
  lines: readonly Box[];
  glyphs: readonly Box[];
  letters: readonly Box[];
  type: Type | null;
  need: number;
  ink: Rgba;
  vivid: Rgba | null;
  twin: boolean;
  waits: boolean;
  blank: boolean;
  roves: readonly Element[];
  sampling: boolean;
  rested: boolean;
  veiled: boolean;
  clear: readonly Element[];
  rim: Rim | null;
  below: Stage | null;
  top: Stage;
};

type Placed = {
  letters: () => readonly DOMRect[];
  rects: readonly DOMRect[];
  strokes: readonly DOMRect[];
  type: Type | null;
  win: Box;
};

type Frame = { at: Point; el: Element; turn: number; zoom: number };

type Turned = {
  canvas: HTMLCanvasElement;
  host: Element;
  plain: Element | null;
};

type Scene = {
  el: Element;
  frame: Frame | null;
  loads: Element[];
  slip: Point;
  area: DOMRect;
  ctx: RuleContext;
  request: Request;
  chain: readonly Element[];
  inChain: ReadonlySet<Element>;
  scope: Element;
  open: boolean;
  pin: Element | null;
  rise: Point;
  reach: Box;
  rim: Rim | null;
  nodes: Map<Element, Node>;
  top: Node[];
  glass: Element | null;
  above: Set<Element>;
  clear: Set<Element>;
  floor: Element | null;
  capped: boolean;
  struck: { el: Element; last: boolean } | null;
  dense: boolean;
  spread: boolean;
  ink: readonly DOMRect[];
  lines: readonly DOMRect[];
  skip: Element | null;
  stirs: Animation[];
  hushed: Animation[];
  cloaks: Map<Element, Haze>;
  placed: Set<Element>;
  direct: Set<Element>;
  soft: Set<Element>;
  ok: boolean;
  sweep: Box | null;
  raw: boolean;
  lit: Element | null;
  turned: Map<Element, Turned>;
};

type Cell = {
  body: string;
  mapped: boolean;
  win: Box;
  vars: string;
  y: number;
};

type Bounds = { low: Uint8ClampedArray; high: Uint8ClampedArray };

type Job = {
  el: Element;
  astray: boolean;
  ctx: RuleContext;
  plan: Plan;
  release: () => void;
  range: readonly [readonly number[], readonly number[]] | null;
  solo: boolean;
  rough: Outcome | null;
};

type Seen = { best: number; worst: number };

type Done = {
  key: string;
  met: boolean;
  rested: boolean;
  outcome: Outcome | null;
  span: Seen | null;
  tries: number;
  since: number;
  last: string;
  still: number;
};

type Waiting = { key: string; asked: Set<RuleContext> };

type Shot = { data: Uint8ClampedArray; width: number };

const NON_SPACE = /\S/u;

const MAX_AREA = 524_288;

const MAX_SIDE = 4096;

const FINE = 2;

const CHANNELS = [0, 1, 2] as const;

const MAX_FINE = 2_097_152;

const MAX_ATLAS = 4_194_304;

const MAX_NODES = 256;

const MAX_BLUR = 160;

const MAX_GLASS_BLUR = 64;

const MAX_WHOLE = 262_144;

const MAX_BESIDE = 1_048_576;

const FAR = 9999;

const TOLERANCE = 2;

const APART = 2;

const SCROLLABLE: ReadonlySet<string> = new Set(["auto", "scroll", "hidden"]);

const HAZE = 6;

const SMEAR = 0.05;

const BYTE = 255;

const FLARE = 0.05;

const BATCH_MS = 16;

const JOB_MS = 4000;

const RESTLESS_TRIES = 3;

const RESTLESS_MS = 5000;

const HELD_MS = 500;

const RESTLESS_HOLD = 10_000;

const SLICE_MS = 8;

const MAX_TALL = 16_384;

const STRIP = 16;

const PROBES: readonly (readonly number[])[] = [
  [0, 0, 0],
  [255, 255, 255],
  [127, 58, 18],
  [18, 163, 127],
];

type Check = {
  css: string;
  inner: string;
  marks: readonly (readonly [number, number, boolean])[];
};

const CHECKS: readonly Check[] = [
  {
    css: "background-color:#000;background-image:radial-gradient(circle,#fff 10%,rgba(0,0,0,0) 5%);background-size:12px 12px",
    inner: "",
    marks: [
      [5, 5, true],
      [0, 0, false],
    ],
  },
  {
    css: "background:#fff",
    inner:
      '<div style="position:absolute;left:0;top:-8px;width:16px;height:8px;background:#000;box-shadow:0 6px 4px #000"></div>',
    marks: [
      [8, 3, false],
      [8, 13, true],
    ],
  },
  {
    css: "background:#fff;box-shadow:inset 0 6px 4px #000",
    inner: "",
    marks: [
      [8, 3, false],
      [8, 13, true],
    ],
  },
  {
    css: "background:#fff",
    inner:
      '<div style="width:16px;height:6px;border-radius:3px;overflow-x:clip;overflow-y:visible"><div style="height:16px;background:#000"></div></div>',
    marks: [
      [8, 3, false],
      [8, 13, false],
    ],
  },
  {
    css: "background:#fff",
    inner: `<svg xmlns="${SVG_NS}" viewBox="0 0 8 8" preserveAspectRatio="none" style="position:absolute;display:block;left:0;top:0;width:16px;height:16px"><defs><linearGradient id="check" x1="0" y1="1" x2="0" y2="0"><stop offset="0.25" style="stop-color:#000"/><stop offset="0.5" style="stop-color:#000;stop-opacity:0"/></linearGradient></defs><rect width="8" height="8" style="fill:url(&quot;#check&quot;)"/></svg>`,
    marks: [
      [8, 3, true],
      [8, 13, false],
    ],
  },
  {
    css: "background:#888",
    inner:
      '<div style="position:absolute;left:0;top:0;width:16px;height:16px;background:PICTURE 0 0/100% 100% no-repeat"></div>',
    marks: [
      [3, 8, false],
      [12, 8, true],
    ],
  },
];

const DRAWN_MARK = "linear-gradient(90deg,#000 50%,#fff 50%)";

const LIT = 192;

const DIM = 64;

const FUNCTION = /(?<name>[a-z-]+)\(/gu;

const BLUR = /blur\((?<radius>[\d.e-]+)px\)/gu;

const SYSTEM =
  /\b(?:canvas|canvastext|linktext|visitedtext|activetext|buttonface|buttontext|buttonborder|field|fieldtext|highlight|highlighttext|selecteditem|selecteditemtext|mark|marktext|graytext|accentcolor|accentcolortext)\b|light-dark\(/iu;

const SPREADING = /(?:blur|drop-shadow|url)\(/u;

const FILTER = /(?<name>[a-z-]+)\((?<amount>[^()]*)\)/gu;

const SOFT: ReadonlySet<string> = new Set(["grayscale", "sepia"]);

const PERCENT = 0.01;

const TONAL: ReadonlySet<string> = new Set([
  "brightness",
  "contrast",
  "grayscale",
  "hue-rotate",
  "invert",
  "opacity",
  "saturate",
  "sepia",
]);

const SHAPE =
  /^(?:inset|circle|ellipse|polygon|path|rect|xywh)\(.*\)(?: (?:border|padding|content)-box)?$/su;

const BOXES = /^(?:(?:border|padding|content)-box|no-clip)$/u;

const CONTAINED = /paint|strict|content/u;

const RENDERED = { contentVisibilityAuto: true } as CheckVisibilityOptions;

const lazy = (style: CSSStyleDeclaration): boolean =>
  style.contentVisibility === "auto";

const penned = (style: CSSStyleDeclaration): boolean =>
  CONTAINED.test(style.contain) || lazy(style);

const CLIPPABLE =
  /^(?:block|flow-root|inline-block|list-item|(?:inline-)?(?:flex|grid)|table-cell|table-caption|-webkit-(?:inline-)?box)$/u;

const PAINTED_GRADIENT =
  /^-webkit-(?:(?:repeating-)?(?:linear|radial)-)?gradient\(/u;

const SETTLED =
  /^(?:-webkit-|-moz-)?(?:accent|align|anchor|animation|app-region|appearance|aspect|baseline|block-size|border-(?:horizontal-|vertical-)?spacing|bottom|box-(?:align|decoration|direction|flex|lines|ordinal|orient|pack|sizing)|break|caption|caret|clear|color|column-(?:count|fill|gap|span|width)|(?:column|row)-rule-(?:color|width)|contain-intrinsic|container|counter|cursor|direction|display|dominant|field|fill|flex|float|flood|font|forced|glyph|grid|hanging|height|hyphen|image|ime|initial-letter|inline-size|inset|interactivity|interest|interpolate|justify|left|letter|lighting|line|list|locale|margin|marker|math|max-|min-|nbsp|object|order|orphans|osx|overflow-(?:anchor|wrap)|overlay|overscroll|padding|page|paint-order|(?:perspective|transform)-(?:box|origin|style)|perspective$|backface|pointer|position$|print|quotes|reading|resize|right|row-gap|rtl|ruby|scroll|shape|speak|stop|stroke|tab|table|tap|text|timeline|top|touch|transition|trigger|unicode|user|vector|vertical|view-timeline|white|widows|width|window-drag|word|wrap|writing|z-index)|^(?:cx|cy|d|r|rx|ry|x|y)$|-(?:block|inline)(?:-|$)|^border-(?:start|end)-(?:start|end)-radius$|^(?:-webkit-)?(?:border-image|mask-border|mask-box-image)(?:-(?:outset|repeat|slice|width))?$|^--|^(?:background-(?:attachment|blend-mode|clip|color|image|origin|position|position-x|position-y|repeat|size)|border-(?:top|right|bottom|left)-(?:color|style|width)|(?:border-(?:top|bottom)-(?:left|right)-radius|corner-(?:top|bottom|start|end)-(?:left|right|start|end)-shape)|border-collapse|box-shadow|opacity|filter|(?:-webkit-)?backdrop-filter|mix-blend-mode|isolation|clip-path|(?:-webkit-)?mask-(?:image|size|position|position-x|position-y|repeat|origin|clip|composite)|overflow-[xy]|overflow-clip-margin|contain|visibility|will-change|transform|translate|rotate|scale|zoom|outline-(?:color|offset|style|width)|view-transition-name)$/u;

const MONOTONE: ReadonlySet<string> = new Set([
  "normal",
  "multiply",
  "screen",
  "overlay",
  "darken",
  "lighten",
  "color-dodge",
  "color-burn",
  "hard-light",
  "soft-light",
  "plus-lighter",
]);

const CORNERS = [
  "top-left",
  "top-right",
  "bottom-right",
  "bottom-left",
] as const;

const NO_REPEAT = /^no-repeat(?: no-repeat)?$/u;

const UNTURNED = ["transform", "rotate", "scale", "translate"] as const;

const MASKS = [
  "mask-image",
  "mask-size",
  "mask-position",
  "mask-repeat",
  "mask-origin",
  "mask-clip",
  "mask-composite",
] as const;

const MASK_LISTS = MASKS.slice(0, 5);

const COMPOSITES =
  /^(?:add|subtract|intersect|exclude)(?:, (?:add|subtract|intersect|exclude))*$/u;

const RAISED = ":modal, :popover-open, :fullscreen";

const LUMA = new Float64Array(BYTE + 1);

const STATE: {
  beat: number;
  broken: boolean;
  failed: number;
  passed: number;
  running: boolean;
  soft: number | null;
  timer: number;
} = {
  beat: 0,
  broken: false,
  failed: 0,
  passed: 0,
  running: false,
  soft: null,
  timer: 0,
};

const IDLE: (() => void)[] = [];

const DONE = new WeakMap<Element, Done>();

const ASTRAY = new WeakMap<Element, Done>();

const WAITING = new WeakMap<Element, Waiting>();

const NUDGED = new WeakSet<Element>();

const HELD = new WeakSet<Element>();

const QUEUE: Job[] = [];

for (let level = 0; level <= BYTE; level += 1) {
  LUMA[level] = toLinear(level / BYTE);
}

const lumaOf = (r: number, g: number, b: number): number =>
  0.2126 * (LUMA[r] ?? 0) + 0.7152 * (LUMA[g] ?? 0) + 0.0722 * (LUMA[b] ?? 0);

const split = (value: string): string[] => {
  const parts: string[] = [];
  let depth = 0;
  let from = 0;

  for (let at = 0; at < value.length; at += 1) {
    const char = value[at];

    if (char === "(") {
      depth += 1;
    } else if (char === ")") {
      depth -= 1;
    } else if (char === "," && depth === 0) {
      parts.push(value.slice(from, at).trim());
      from = at + 1;
    }
  }

  parts.push(value.slice(from).trim());

  return parts;
};

const LENGTH = /(?<size>-?[\d.]+)px/gu;

const SHADOW_REST = /\s(?:-?[\d.e-]+px|inset)(?=\s|$)/gu;

const alphaOf = (color: string): number => parseColor(color)?.rgba.a ?? 1;

const hazy = (shadow: string): number => {
  let sum = 0;

  for (const layer of split(shadow)) {
    if (Number([...layer.matchAll(LENGTH)][2]?.groups?.size ?? 0) > 0) {
      sum += alphaOf(layer.replace(SHADOW_REST, "").trim());
    }
  }

  return sum;
};

const haloOf = (style: CSSStyleDeclaration): number => {
  const shadows = visibleShadow(style.boxShadow)
    ? split(style.boxShadow).map((layer) => {
        const [x = 0, y = 0, blur = 0, spread = 0] = [
          ...layer.matchAll(LENGTH),
        ].map((match) => Number(match.groups?.size ?? 0));

        return Math.max(Math.abs(x), Math.abs(y)) + blur * 2 + Math.abs(spread);
      })
    : [];
  const outline = outlines(style)
    ? leadingNumber(style.outlineWidth) +
      Math.abs(leadingNumber(style.outlineOffset) || 0)
    : 0;

  return Math.max(outline, ...shadows);
};

const SPACE = 32;

const BREAKS: ReadonlySet<number> = new Set([9, 10, 13]);

const printable = (value: string): string => {
  let out = "";

  for (const char of value) {
    const code = char.codePointAt(0) ?? 0;

    if (code >= SPACE || BREAKS.has(code)) {
      out += char;
    }
  }

  return out;
};

const escaped = (value: string): string =>
  printable(value)
    .replace(/&/gu, "&amp;")
    .replace(/</gu, "&lt;")
    .replace(/>/gu, "&gt;")
    .replace(/"/gu, "&quot;");

const within = (inner: Box, outer: Box): boolean =>
  inner.left >= outer.left &&
  inner.top >= outer.top &&
  inner.left + inner.width <= outer.left + outer.width &&
  inner.top + inner.height <= outer.top + outer.height;

const fits = (inner: Box, outer: Box, style: CSSStyleDeclaration): boolean => {
  const all = penned(style);

  return (
    ((!all && style.overflowX === "visible") ||
      (inner.left >= outer.left &&
        inner.left + inner.width <= outer.left + outer.width)) &&
    ((!all && style.overflowY === "visible") ||
      (inner.top >= outer.top &&
        inner.top + inner.height <= outer.top + outer.height))
  );
};

const meets = (a: Box, b: Box): boolean =>
  a.left < b.left + b.width &&
  b.left < a.left + a.width &&
  a.top < b.top + b.height &&
  b.top < a.top + a.height;

const hemmed = (
  win: Box,
  sigma: number,
  host: DOMRect
): { reach: Box; rim: Rim } => {
  const by = Math.ceil(sigma * 3) + 2;
  const rooms = [
    win.left - host.left,
    win.top - host.top,
    host.right - win.left - win.width,
    host.bottom - win.top - win.height,
  ];
  const inner = rooms.map((room) => Math.min(by, Math.ceil(Math.max(room, 0))));
  const [left = 0, top = 0, right = 0, bottom = 0] = inner.map((side) =>
    Math.min(by, side + RIM)
  );

  return {
    reach: {
      height: win.height + top + bottom,
      left: win.left - left,
      top: win.top - top,
      width: win.width + left + right,
    },
    rim: {
      edges: [left, top, right, bottom].map(
        (side, at) => side - (inner[at] ?? 0)
      ),
      weight: rimWeight(sigma, rooms),
    },
  };
};

const widthOf = (style: CSSStyleDeclaration, side: string): number =>
  leadingNumber(style.getPropertyValue(`border-${side}-width`)) || 0;

const bordered = (style: CSSStyleDeclaration): boolean =>
  SIDES.some(
    (side) =>
      widthOf(style, side) > 0 &&
      alphaOf(style.getPropertyValue(`border-${side}-color`)) > 0
  );

const paintsBox = (style: CSSStyleDeclaration): boolean =>
  style.visibility === "visible" &&
  (alphaOf(style.backgroundColor) > 0 ||
    frameFills(style) ||
    style.backgroundImage !== "none" ||
    visibleShadow(style.boxShadow) ||
    bordered(style));

const maskOf = (style: CSSStyleDeclaration, name: string): string =>
  style.getPropertyValue(name) || style.getPropertyValue(`-webkit-${name}`);

const masked = (style: CSSStyleDeclaration): boolean => {
  const image = maskOf(style, "mask-image");

  return image !== "" && image !== "none";
};

const backdropOf = (style: CSSStyleDeclaration): string =>
  style.getPropertyValue("backdrop-filter") ||
  style.getPropertyValue("-webkit-backdrop-filter") ||
  "none";

const DROPS_ONLY = /^(?:drop-shadow\((?:[^()]|\([^()]*\))*\)\s*)+$/u;

const toned = (style: CSSStyleDeclaration): boolean =>
  style.opacity !== "1" ||
  style.filter !== "none" ||
  style.mixBlendMode !== "normal" ||
  masked(style);

const shaped = (style: CSSStyleDeclaration): boolean =>
  toned(style) || style.clipPath !== "none";

const grouped = (style: CSSStyleDeclaration): boolean =>
  shaped(style) || backdropOf(style) !== "none";

const casts = (style: CSSStyleDeclaration): boolean =>
  DROPS_ONLY.test(style.filter) &&
  style.opacity === "1" &&
  style.mixBlendMode === "normal" &&
  style.clipPath === "none" &&
  !masked(style) &&
  backdropOf(style) === "none";

const clips = (style: CSSStyleDeclaration): boolean =>
  style.display !== "contents" &&
  style.display !== "inline" &&
  (style.overflowX !== "visible" ||
    style.overflowY !== "visible" ||
    penned(style));

const portal = (el: Element): boolean => {
  const html = DOC.documentElement(document);

  if (el === html) {
    return true;
  }

  if (el !== DOC.body(document)) {
    return false;
  }

  const root = getComputedStyle(html);

  return (
    root.overflowX === "visible" &&
    root.overflowY === "visible" &&
    root.contain === "none"
  );
};

const clipOf = (el: Element, style: CSSStyleDeclaration): string[] => {
  if (!clips(style) || portal(el)) {
    return [];
  }

  if (penned(style)) {
    return ["overflow:clip"];
  }

  if (style.overflowX !== "visible" && style.overflowY !== "visible") {
    return [
      style.overflowX === "clip" && style.overflowY === "clip"
        ? "overflow:clip"
        : "overflow:hidden",
    ];
  }

  return [
    `overflow-x:${style.overflowX === "visible" ? "visible" : "clip"}`,
    `overflow-y:${style.overflowY === "visible" ? "visible" : "clip"}`,
  ];
};

type Base = {
  names: readonly string[];
  values: readonly string[];
  media: string;
};

const BOUNDED: ReadonlySet<string> = new Set([
  "circle",
  "ellipse",
  "image",
  "line",
  "path",
  "polygon",
  "polyline",
  "rect",
  "text",
  "use",
]);

const snug = (el: Element): boolean => {
  const box = el.getBoundingClientRect();

  for (const part of el.querySelectorAll("*")) {
    const style = getComputedStyle(part);

    if (style.filter !== "none") {
      return false;
    }

    if (BOUNDED.has(tagOf(part)) && style.display !== "none") {
      const rect = part.getBoundingClientRect();
      const pad = (leadingNumber(style.strokeWidth) || 0) + 1;

      if (
        (rect.width > 0 || rect.height > 0) &&
        !within(
          {
            height: rect.height + pad * 2,
            left: rect.left - pad,
            top: rect.top - pad,
            width: rect.width + pad * 2,
          },
          box
        )
      ) {
        return false;
      }
    }
  }

  return true;
};

const framed = (el: Element): boolean =>
  MEDIA.has(tagOf(el)) && tagOf(el) !== "picture";

const wideOpen = (style: CSSStyleDeclaration): boolean =>
  style.overflowX === "visible" && style.overflowY === "visible";

const unfiltered = (el: Element): boolean =>
  [...el.querySelectorAll("*")].every(
    (part) => getComputedStyle(part).filter === "none"
  );

const spills = (el: Element, style: CSSStyleDeclaration): boolean =>
  (style.overflowX === "visible" || style.overflowY === "visible") &&
  !(tagOf(el) === "svg" && (snug(el) || (wideOpen(style) && unfiltered(el))));

const CUTS = new Set(["clip", "hidden"]);

const clipsTable = (el: Element, style: CSSStyleDeclaration): boolean =>
  style.display === "table" &&
  CUTS.has(style.overflowX) &&
  CUTS.has(style.overflowY) &&
  [...el.children].every(
    (child) => getComputedStyle(child).display !== "table-caption"
  );

const oddClip = (
  el: Element,
  style: CSSStyleDeclaration,
  base: Base
): boolean => {
  if (framed(el)) {
    return base.media !== "visible" && spills(el, style);
  }

  if (!clips(style) || portal(el)) {
    return false;
  }

  const margin = style.getPropertyValue("overflow-clip-margin");

  return (
    (margin !== "" && margin !== "0px") ||
    !(CLIPPABLE.test(style.display) || clipsTable(el, style))
  );
};

const BASES = new WeakMap<Document, Base>();

const baseOf = (): Base => {
  let base = BASES.get(document);

  if (base === undefined) {
    base = {
      media: probeControl(
        document,
        "img",
        (media) => {
          media.setAttribute("alt", "");
        },
        (media) => getComputedStyle(media).overflowX
      ),
      ...initialOf(SETTLED),
    };

    BASES.set(document, base);
  }

  return base;
};

const repeated = (value: string, initial: string | undefined): boolean =>
  initial !== undefined &&
  initial !== "" &&
  value.split(", ").every((layer) => layer === initial);

const offBase = (
  style: CSSStyleDeclaration,
  base: Base,
  spare: string
): boolean =>
  base.names.some((name, at) => {
    const value = style.getPropertyValue(name);

    return (
      name !== spare &&
      value !== base.values[at] &&
      !repeated(value, base.values[at]) &&
      (name !== "content" || value.includes("("))
    );
  });

const strange = (el: Element, ctx: RuleContext): boolean => {
  const seen = ctx.pass("replay:strange", () => new Map<Element, boolean>());
  let odd = seen.get(el);

  if (odd === undefined) {
    const style = getComputedStyle(el);
    const base = baseOf();

    odd =
      oddClip(el, style, base) ||
      offBase(
        style,
        base,
        el.namespaceURI !== SVG_NS && lazy(style) ? "content-visibility" : ""
      );

    seen.set(el, odd);
  }

  return odd;
};

const DOZE: { by: Element | null } = { by: null };

const dozes = (
  el: Element,
  inside: Element | null,
  ctx: RuleContext
): boolean | null => {
  if (!lazy(getComputedStyle(el))) {
    return false;
  }

  const seen = ctx.pass("replay:dozes", () => new Map<Element, boolean>());
  const known = seen.get(el);

  if (known !== undefined) {
    return known;
  }

  const kids =
    inside === null
      ? [...el.children, ...(el.shadowRoot?.children ?? [])]
      : [inside];
  const kid = kids.find((at) => checkVisibilityOf(at));

  if (kid === undefined) {
    return null;
  }

  const asleep = !checkVisibilityOf(kid, RENDERED);

  seen.set(el, asleep);

  return asleep;
};

const raised = (el: Element): boolean => {
  try {
    return matchesOf(el, RAISED);
  } catch {
    return false;
  }
};

const scrolls = (el: Element, style: CSSStyleDeclaration): boolean =>
  (SCROLLING.has(style.overflowY) && el.scrollHeight > el.clientHeight + 1) ||
  (SCROLLING.has(style.overflowX) && el.scrollWidth > el.clientWidth + 1) ||
  el.scrollTop !== 0 ||
  el.scrollLeft !== 0;

const drags = (el: Element, style: CSSStyleDeclaration): boolean =>
  raised(el) || (!portal(el) && scrolls(el, style));

const drifts = (el: Element, style: CSSStyleDeclaration): boolean =>
  pinsAt(style) || drags(el, style);

const linesOf = (el: Element): DOMRect[] => {
  const range = DOC.createRange(document);
  const rects: DOMRect[] = [];

  for (let node = el.firstChild; node; node = nodeAfter(node)) {
    if (isTextNode(node) && NON_SPACE.test(node.nodeValue ?? "")) {
      range.selectNodeContents(node);

      for (const rect of range.getClientRects()) {
        if (rect.width > 0 && rect.height > 0) {
          rects.push(rect);
        }
      }
    }
  }

  return rects;
};

const LETTER = once(() => /[\p{L}\p{N}]/u);

const MAX_LETTERS = 400;

const LETTER_PAD = 0.25;

const BARE_ROWS = 0.75;

const lettersOf = (el: Element): DOMRect[] | null => {
  const range = DOC.createRange(document);
  const rects: DOMRect[] = [];

  for (let node = el.firstChild; node; node = nodeAfter(node)) {
    const text = isTextNode(node) ? (node.nodeValue ?? "") : "";
    let at = 0;

    for (const char of text) {
      if (LETTER().test(char)) {
        range.setStart(node, at);
        range.setEnd(node, at + char.length);

        for (const rect of range.getClientRects()) {
          if (rect.width > 0 && rect.height > 0) {
            rects.push(rect);
          }
        }

        if (rects.length > MAX_LETTERS) {
          return null;
        }
      }

      at += char.length;
    }
  }

  return rects;
};

const paddedIn = (rect: DOMRect, pad: number, win: Box): Box => {
  const left = Math.max(rect.left - pad - win.left, 0);
  const top = Math.max(rect.top - pad - win.top, 0);

  return {
    height: Math.min(rect.bottom + pad - win.top, win.height) - top,
    left,
    top,
    width: Math.min(rect.right + pad - win.left, win.width) - left,
  };
};

const windowOf = (rects: readonly DOMRect[]): Box => {
  const left = Math.floor(Math.min(...rects.map((rect) => rect.left))) - 1;
  const top = Math.floor(Math.min(...rects.map((rect) => rect.top))) - 1;
  const right = Math.ceil(Math.max(...rects.map((rect) => rect.right))) + 1;
  const bottom = Math.ceil(Math.max(...rects.map((rect) => rect.bottom))) + 1;

  return { height: bottom - top, left, top, width: right - left };
};

const ADDRESS = /url\("[^"]*"\)/gu;

const unread = (value: string): boolean => {
  const painted = value.replace(ADDRESS, "");

  return (
    SYSTEM.test(painted) ||
    (painted.match(COLOR_TOKEN) ?? []).some(
      (token) => parseColor(token) === null
    )
  );
};

const vivid = (value: string): boolean =>
  (value.match(COLOR_TOKEN) ?? []).some(
    (token) => parseColor(token)?.outOfGamut === true
  );

const tinted = (value: string): boolean => unread(value) || vivid(value);

const paintsOf = (style: CSSStyleDeclaration): string[] => [
  style.backgroundColor,
  style.backgroundImage,
  style.boxShadow,
  ...SIDES.flatMap((side) =>
    widthOf(style, side) > 0
      ? [style.getPropertyValue(`border-${side}-color`)]
      : []
  ),
];

const offPalette = (style: CSSStyleDeclaration): boolean =>
  paintsOf(style).some(unread);

const mappedOf = (body: string): string =>
  body.replace(COLOR_TOKEN, (token) => {
    const mapped = parseColor(token)?.mapped;

    return mapped === undefined
      ? token
      : `rgb(${mapped.r * BYTE} ${mapped.g * BYTE} ${mapped.b * BYTE} / ${mapped.a})`;
  });

const outlined = (
  style: CSSStyleDeclaration,
  rect: DOMRect,
  reach: Box
): boolean => {
  const width = leadingNumber(style.outlineWidth) || 0;

  if (!outlines(style)) {
    return false;
  }

  const offset = leadingNumber(style.outlineOffset) || 0;
  const inside = offset < 0 ? width - offset : 0;
  const outside = Math.max(offset, 0) + width;
  const box = {
    height: rect.height,
    left: rect.left,
    top: rect.top,
    width: rect.width,
  };

  return (
    meets(grown(box, outside), reach) && !within(reach, grown(box, -inside))
  );
};

const LONE_BLUR = /^blur\((?<radius>[\d.e-]+)px\)$/u;

const BLUR_REACH = 3;

const hazeOf = (filter: string): number | null => {
  if (inertFilter(filter)) {
    return 0;
  }

  const radius = LONE_BLUR.exec(filter)?.groups?.radius;

  return radius === undefined ? null : Math.ceil(Number(radius) * BLUR_REACH);
};

const TILE_LENGTH = /^(?<at>-?[\d.]+)(?<unit>px|%)$/u;

const tileAt = (value: string, room: number): number | null => {
  const match = TILE_LENGTH.exec(value)?.groups;

  if (match === undefined) {
    return null;
  }

  const at = Number(match.at);

  return match.unit === "px" ? at : (room * at) / 100;
};

const tileOf = (
  box: DOMRect,
  [image = "", size = "", place = "", repeat = "", origin = ""]: string[]
): DOMRect | null => {
  const [width = null, height = null] = size
    .split(" ")
    .map((part) => (hasSuffix(part, "px") ? tileAt(part, 0) : null));
  const [x = "", y = ""] = place.split(" ");

  if (
    image === "none" ||
    origin !== "border-box" ||
    !NO_REPEAT.test(repeat) ||
    width === null ||
    height === null
  ) {
    return null;
  }

  const left = tileAt(x, box.width - width);
  const top = tileAt(y, box.height - height);

  return left === null || top === null
    ? null
    : new DOMRect(box.left + left, box.top + top, width, height);
};

const maskTiles = (
  style: CSSStyleDeclaration,
  box: DOMRect
): DOMRect[] | null => {
  if (
    !masked(style) ||
    !UNTURNED.every((name) => style.getPropertyValue(name) === "none")
  ) {
    return null;
  }

  const lists = MASK_LISTS.map((name) => split(maskOf(style, name)));
  const tiles = (lists[0] ?? []).map((_, at) =>
    tileOf(
      box,
      lists.map((list) => list[at % list.length] ?? "")
    )
  );

  return tiles.every((tile) => tile !== null) ? tiles : null;
};

const pulsed = (el: Element, style: CSSStyleDeclaration): boolean =>
  style.animationName !== "none" &&
  PSEUDOS.some((name) => pulsesIn(el, style, name).length > 0);

const drawsBox = (el: Element, style: CSSStyleDeclaration): boolean =>
  ((paintsBox(style) || grouped(style)) && !collapsed(style)) ||
  pulsed(el, style) ||
  blinks(el, style);

const apart = (
  el: Element,
  style: CSSStyleDeclaration,
  area: DOMRect | null
): boolean => {
  const haze = hazeOf(style.filter);

  if (style.position === "fixed") {
    return false;
  }

  const { box, by, turned } = areaOfPseudo(el, "absolute", style);
  const grows = Math.max(by.x, by.y);
  const tiles =
    turned || stretches(by)
      ? null
      : maskTiles(style, box)?.map((part) => grown(part, (haze ?? 0) * grows));
  const reach = areaOfPseudo(el, "absolute", style, haze ?? 0).box;

  return (
    area !== null &&
    haze !== null &&
    style.position === "absolute" &&
    !visibleShadow(style.boxShadow) &&
    !pulsed(el, style) &&
    !outlines(style) &&
    (tiles ?? [reach]).every((part) => !meets(part, grown(area, APART)))
  );
};

const stirsIn = (el: Element): Animation[] =>
  Element.prototype.getAnimations
    .call(el, { subtree: true })
    .filter(({ effect, playState }) => {
      const target = effect instanceof KeyframeEffect ? effect : null;

      return (
        playState !== "finished" &&
        playState !== "idle" &&
        target?.target === el &&
        target.pseudoElement !== null
      );
    });

const UNCLIPPING = ["clip", "clipPath", "position"] as const;

const staysHidden = (
  el: Element,
  style: CSSStyleDeclaration,
  names: readonly string[]
): boolean => !wakes(el, style, keysIn(stirsIn(el)), names);

const ghost = (el: Element, style: CSSStyleDeclaration): boolean =>
  (unseen(style) && staysHidden(el, style, wakers(style))) ||
  (clippedAway(style) && staysHidden(el, style, UNCLIPPING));

const newStirred = (): Map<Element, boolean> => new Map();

const stirred = (el: Element, ctx: RuleContext): boolean => {
  const known = ctx.pass("replay:stirred", newStirred);
  let moving = known.get(el);

  if (moving === undefined) {
    moving = stirsIn(el).length > 0;
    known.set(el, moving);
  }

  return moving;
};

const CARRIERS: ReadonlySet<string> = new Set([
  "backgroundPositionX",
  "backgroundPositionY",
  "bottom",
  "left",
  "right",
  "top",
  "transform",
  "translate",
]);

const glidesOver = (el: Element, ctx: RuleContext): boolean =>
  stirred(el, ctx) &&
  stirsIn(el).some(
    ({ effect }) =>
      effect instanceof KeyframeEffect &&
      effect
        .getKeyframes()
        .some((frame) => Object.keys(frame).some((name) => CARRIERS.has(name)))
  );

const boxedPseudo = (
  el: Element,
  ctx: RuleContext,
  inked: boolean,
  area: DOMRect | null = null
): boolean => {
  if (!mayHavePseudos(el, ctx)) {
    return false;
  }

  for (const name of ["::before", "::after"]) {
    const style = getComputedStyle(el, name);
    const { content } = style;

    if (
      content !== "none" &&
      content !== "normal" &&
      style.display !== "none" &&
      !ghost(el, style) &&
      !apart(el, style, area) &&
      (drawsBox(el, style) ||
        drawsContent(style) ||
        (!wordless(style) &&
          (inked ||
            (style.position !== "static" && style.position !== "relative"))))
    ) {
      return true;
    }
  }

  return false;
};

const filtersOf = (value: string): string[] =>
  value === "none"
    ? []
    : [...value.matchAll(FUNCTION)].map((match) => match.groups?.name ?? "");

const cornerOf = (
  style: CSSStyleDeclaration,
  corner: (typeof CORNERS)[number]
): string => style.getPropertyValue(`corner-${corner}-shape`);

const ROUND = /^(?:|round|superellipse\(1\))$/u;

const BULGE = /^superellipse\((?:infinity|(?<curve>[\d.]+))\)$/u;

const bulges = (shape: string): boolean => {
  const found = BULGE.exec(shape);

  return found !== null && Number(found.groups?.curve ?? 1) >= 1;
};

const cutIn = (style: CSSStyleDeclaration): boolean =>
  CORNERS.some((corner) => {
    const shape = cornerOf(style, corner);

    return !(
      ROUND.test(shape) ||
      ["squircle", "square"].includes(shape) ||
      bulges(shape) ||
      style.getPropertyValue(`border-${corner}-radius`) === "0px"
    );
  });

const shared = (style: CSSStyleDeclaration): boolean =>
  hasPrefix(style.display, "table") &&
  style.borderCollapse === "collapse" &&
  bordered(style);

const cutFill = (style: CSSStyleDeclaration): boolean =>
  cutIn(style) || style.backgroundClip.includes("text");

const oddBox = (style: CSSStyleDeclaration): boolean =>
  cutFill(style) || shared(style);

const linedOver = (
  style: CSSStyleDeclaration,
  rect: DOMRect,
  reach: Box
): boolean => {
  if (!shared(style)) {
    return false;
  }

  const { bottom, height, left, right, top, width } = rect;
  const edges = {
    bottom: { height: 0, left, top: bottom, width },
    left: { height, left, top, width: 0 },
    right: { height, left: right, top, width: 0 },
    top: { height: 0, left, top, width },
  };

  return SIDES.some((side) => {
    const line = widthOf(style, side);

    return line > 0 && meets(grown(edges[side], line + 1), reach);
  });
};

const oddMask = (style: CSSStyleDeclaration): boolean => {
  const composite = maskOf(style, "mask-composite");

  return (
    masked(style) &&
    ((composite !== "" && !COMPOSITES.test(composite)) ||
      split(maskOf(style, "mask-image")).some(
        (layer) => layer !== "none" && !GRADIENT_LAYER.test(layer)
      ) ||
      [maskOf(style, "mask-clip"), maskOf(style, "mask-origin")].some((value) =>
        split(value).some((box) => !BOXES.test(box))
      ))
  );
};

const blursOf = (filter: string): number[] =>
  [...filter.matchAll(BLUR)].map((match) => Number(match.groups?.radius ?? 0));

const oddShape = (
  style: CSSStyleDeclaration,
  {
    drops = false,
    gate = false,
    soft = false,
  }: { drops?: boolean; gate?: boolean; soft?: boolean }
): boolean =>
  !(style.clipPath === "none" || SHAPE.test(style.clipPath)) ||
  style.clipPath.includes("url(") ||
  (oddMask(style) && !gate) ||
  (!(drops || inertFilter(style.filter)) &&
    filtersOf(style.filter).some(
      (name) => !(TONAL.has(name) || (soft && name === "blur"))
    )) ||
  blursOf(style.filter).some((radius) => radius > MAX_BLUR);

const oddGlass = (
  el: Element,
  style: CSSStyleDeclaration,
  scene: Scene
): boolean => {
  const backdrop = filtersOf(backdropOf(style));

  if (backdrop.length === 0) {
    return false;
  }

  const odd =
    el === scene.glass
      ? backdrop.some((name) => name !== "blur" && !TONAL.has(name))
      : scene.inChain.has(el) || scene.above.has(el) || tilted(style);

  return (
    odd ||
    (el !== scene.glass && style.opacity !== "1") ||
    style.mixBlendMode !== "normal" ||
    masked(style) ||
    style.clipPath.includes("-box")
  );
};

type Linear = readonly [number, number, number, number];

const LEVEL: Linear = [1, 0, 0, 1];

const MATRIX = /^matrix\((?<list>[^()]+)\)$/u;

const TURN = /^(?<by>-?[\d.e+-]+)deg$/u;

const joined = (m: Linear, n: Linear): Linear => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
];

const turnOf = (rotate: string): Linear | null => {
  if (rotate === "none") {
    return LEVEL;
  }

  const by = TURN.exec(rotate)?.groups?.by;
  const angle = (Number(by) * Math.PI) / 180;

  return by === undefined || !Number.isFinite(angle)
    ? null
    : [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle)];
};

const growOf = (scale: string): Linear | null => {
  if (scale === "none") {
    return LEVEL;
  }

  const [x = Number.NaN, y = x, z = 1] = scale.split(" ").map(Number);

  return Number.isFinite(x) && Number.isFinite(y) && z === 1
    ? [x, 0, 0, y]
    : null;
};

const matrixOf = (transform: string): Linear | null => {
  if (transform === "none") {
    return LEVEL;
  }

  const list = (MATRIX.exec(planeOf(transform))?.groups?.list ?? "")
    .split(",")
    .map(Number);
  const [a = Number.NaN, b = Number.NaN, c = Number.NaN, d = Number.NaN] = list;

  return list.length === 6 && list.every(Number.isFinite) ? [a, b, c, d] : null;
};

const wholeOf = (style: CSSStyleDeclaration): Linear | null => {
  let whole: Linear = LEVEL;

  for (const part of [
    turnOf(style.rotate),
    growOf(style.scale),
    matrixOf(style.transform),
  ]) {
    if (part === null) {
      return null;
    }

    whole = joined(whole, part);
  }

  return whole;
};

const MIN_ZOOM = 0.5;

const MAX_ZOOM = 2;

const SNUG = 1e-6;

const MIN_GRIP = 0.1;

const zoomedBy = (style: CSSStyleDeclaration): number | null => {
  if (style.zoom === undefined || style.zoom === "" || style.zoom === "1") {
    return 1;
  }

  const zoom = Number(style.zoom);

  return Number.isFinite(zoom) && zoom > 0 ? zoom : null;
};

const poseOf = (
  style: CSSStyleDeclaration
): { turn: number; zoom: number } | null => {
  const whole = wholeOf(style);
  const zoomed = zoomedBy(style);

  if (whole === null || zoomed === null) {
    return null;
  }

  const [a, b, c, d] = whole;
  const zoom = Math.hypot(a, b) * zoomed;
  const turn = Math.atan2(b, a);

  return Math.abs(a - d) <= SNUG &&
    Math.abs(b + c) <= SNUG &&
    zoom >= MIN_ZOOM &&
    zoom <= MAX_ZOOM &&
    (turn === 0 || (zoomed === 1 && Math.abs(Math.cos(2 * turn)) >= MIN_GRIP))
    ? { turn, zoom: Math.abs(zoom - 1) <= SNUG ? 1 : zoom }
    : null;
};

const UNITY = 1e-4;

const evened = (style: CSSStyleDeclaration): boolean => {
  const pose = poseOf(style);

  return pose !== null && pose.turn === 0 && Math.abs(pose.zoom - 1) <= UNITY;
};

const bent = (style: CSSStyleDeclaration): boolean =>
  tilted(style) && !evened(style);

const frameOf = (chain: readonly Element[]): Frame | false | null => {
  let frame: Frame | null = null;

  for (const el of chain) {
    const style = getComputedStyle(el);

    if (bent(style)) {
      const pose = poseOf(style);

      if (frame !== null || pose === null) {
        return false;
      }

      const box = el.getBoundingClientRect();

      frame = {
        at: { x: box.left + box.width / 2, y: box.top + box.height / 2 },
        el,
        ...pose,
      };
    }
  }

  return frame;
};

const unscaled = ({ frame }: Pick<Scene, "frame">): boolean =>
  frame === null || frame.zoom === 1;

const leveled = (el: Element, frame: Frame | null): boolean => {
  let met = frame === null;

  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    if (at === frame?.el) {
      met = true;
    } else if (bent(getComputedStyle(at))) {
      return false;
    }
  }

  return met;
};

const GRID = 960;

const onGrid = (value: number): number => Math.round(value * GRID) / GRID;

const spare = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value)
    ? value - Math.floor(value)
    : 0;

const slipOf = (chain: readonly Element[]): Point => {
  const html = DOC.documentElement(document);
  const body: Element | null = DOC.body(document);
  const mirror =
    body !== null &&
    body.scrollTop === WIN.scrollY &&
    body.scrollLeft === WIN.scrollX;
  const slip = { x: 0, y: 0 };

  for (const el of chain.toReversed()) {
    if (el !== html && !(mirror && el === body)) {
      slip.x += spare(el.scrollLeft);
      slip.y += spare(el.scrollTop);

      if (pinsAt(styleAt(el))) {
        return slip;
      }
    }
  }

  return {
    x: slip.x + spare(WIN.scrollX),
    y: slip.y + spare(WIN.scrollY),
  };
};

const turnedRect = (rect: DOMRect, { at, turn, zoom }: Frame): DOMRect => {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const grip = (cos * cos - sin * sin) * zoom;
  const width = Math.max(
    0,
    (rect.width * Math.abs(cos) - rect.height * Math.abs(sin)) / grip
  );
  const height = Math.max(
    0,
    (rect.height * Math.abs(cos) - rect.width * Math.abs(sin)) / grip
  );
  const x = rect.left + rect.width / 2 - at.x;
  const y = rect.top + rect.height / 2 - at.y;

  return new DOMRect(
    onGrid((x * cos + y * sin) / zoom - width / 2),
    onGrid((y * cos - x * sin) / zoom - height / 2),
    onGrid(width),
    onGrid(height)
  );
};

const pageRect = (rect: Box, frame: Frame | null, slip: Point): DOMRect => {
  const zoom = frame?.zoom ?? 1;

  if (frame === null || frame.turn === 0) {
    return new DOMRect(
      rect.left * zoom - slip.x,
      rect.top * zoom - slip.y,
      rect.width * zoom,
      rect.height * zoom
    );
  }

  const cos = Math.cos(frame.turn);
  const sin = Math.sin(frame.turn);
  const x = (rect.left + rect.width / 2) * zoom;
  const y = (rect.top + rect.height / 2) * zoom;
  const width =
    (rect.width * Math.abs(cos) + rect.height * Math.abs(sin)) * zoom;
  const height =
    (rect.width * Math.abs(sin) + rect.height * Math.abs(cos)) * zoom;

  return new DOMRect(
    frame.at.x + x * cos - y * sin - width / 2,
    frame.at.y + x * sin + y * cos - height / 2,
    width,
    height
  );
};

const turner = (
  frame: Frame | null
): ((rect: DOMRect) => DOMRect) | undefined =>
  frame === null || frame.turn === 0
    ? undefined
    : (rect) => turnedRect(rect, frame);

const flatRect = (rect: DOMRect, frame: Frame | null, slip: Point): DOMRect => {
  if (frame !== null && frame.turn !== 0) {
    return turnedRect(rect, frame);
  }

  const zoom = frame?.zoom ?? 1;
  const left = onGrid((rect.left + slip.x) / zoom);
  const top = onGrid((rect.top + slip.y) / zoom);

  return new DOMRect(
    left,
    top,
    onGrid((rect.right + slip.x) / zoom) - left,
    onGrid((rect.bottom + slip.y) / zoom) - top
  );
};

const lifted = (scene: Pick<Scene, "pin">, el: Element): boolean => {
  if (scene.pin === null) {
    return false;
  }

  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    if (
      at === scene.pin ||
      (styleAt(at).position === "fixed" && viewFixed(at))
    ) {
      return false;
    }
  }

  return true;
};

const slipFor = (
  scene: Pick<Scene, "pin" | "rise" | "slip">,
  el: Element
): Point =>
  lifted(scene, el)
    ? { x: scene.slip.x + scene.rise.x, y: scene.slip.y + scene.rise.y }
    : scene.slip;

const seenFrom = (
  scene: Pick<Scene, "pin" | "rise">,
  el: Element,
  rect: DOMRect
): DOMRect =>
  lifted(scene, el)
    ? new DOMRect(
        rect.left - scene.rise.x,
        rect.top - scene.rise.y,
        rect.width,
        rect.height
      )
    : rect;

const FRAMED: ReadonlySet<string> = new Set([
  "clipPath",
  "composite",
  "computedOffset",
  "easing",
  "offset",
  "scale",
]);

const framing = (stir: Animation, frame: Frame | null): boolean => {
  const { effect, timeline } = stir;

  return (
    frame !== null &&
    effect instanceof KeyframeEffect &&
    effect.target === frame.el &&
    effect.pseudoElement === null &&
    timeline !== null &&
    timeline !== DOC.timeline(document) &&
    effect
      .getKeyframes()
      .every((keys) => Object.keys(keys).every((key) => FRAMED.has(key)))
  );
};

const HASH_A = 4_294_967_291;

const HASH_B = 4_294_967_279;

const hashOf = (text: string): string => {
  let a = 7;
  let b = 11;

  for (let at = 0; at < text.length; at += 1) {
    const code = text.codePointAt(at) ?? 0;

    a = (a * 31 + code) % HASH_A;
    b = (b * 131 + code) % HASH_B;
  }

  return `${a}:${b}:${text.length}`;
};

const NOISY = /-?\d+\.\d{7,}(?:e[+-]?\d+)?/gu;

const DECIMALS = 6;

const steadied = (text: string): string =>
  text.replace(NOISY, (value) =>
    String(Number(Number(value).toFixed(DECIMALS)))
  );

const MAX_SHAPES = 192;

const MAX_MARKUP = 98_304;

const SHAPES: ReadonlySet<string> = new Set([
  "circle",
  "ellipse",
  "g",
  "line",
  "path",
  "polygon",
  "polyline",
  "rect",
]);

const UNDRAWN: ReadonlySet<string> = new Set([
  "clipPath",
  "defs",
  "desc",
  "filter",
  "linearGradient",
  "marker",
  "mask",
  "metadata",
  "pattern",
  "radialGradient",
  "style",
  "symbol",
  "title",
]);

const TIMED: ReadonlySet<string> = new Set([
  "animate",
  "animateMotion",
  "animateTransform",
  "set",
]);

const LENGTHS = /^(?!.*ex)[\d\s,.+\-e%px]*$/isu;

const PATH = /^[\sMLHVCSQTAZ\d.,+\-e]*$/iu;

const TURNS =
  /^(?:[\s\d.,+\-e()]|matrix|translate|scale|rotate|skewX|skewY)*$/u;

const WORDS = /^[a-z\s]*$/iu;

const NAMES = /^[\w\s\-.]*$/u;

const AIMS = /^(?:auto|auto-start-reverse|-?[\d.]+(?:deg)?)$/u;

const GEOMETRY: readonly (readonly [string, RegExp])[] = [
  ["clipPathUnits", WORDS],
  ["cx", LENGTHS],
  ["cy", LENGTHS],
  ["d", PATH],
  ["filterUnits", WORDS],
  ["fr", LENGTHS],
  ["fx", LENGTHS],
  ["fy", LENGTHS],
  ["gradientTransform", TURNS],
  ["gradientUnits", WORDS],
  ["height", LENGTHS],
  ["maskContentUnits", WORDS],
  ["markerHeight", LENGTHS],
  ["markerUnits", WORDS],
  ["markerWidth", LENGTHS],
  ["maskUnits", WORDS],
  ["offset", LENGTHS],
  ["orient", AIMS],
  ["pathLength", LENGTHS],
  ["points", LENGTHS],
  ["preserveAspectRatio", WORDS],
  ["primitiveUnits", WORDS],
  ["r", LENGTHS],
  ["refX", LENGTHS],
  ["refY", LENGTHS],
  ["rx", LENGTHS],
  ["ry", LENGTHS],
  ["spreadMethod", WORDS],
  ["viewBox", LENGTHS],
  ["width", LENGTHS],
  ["x", LENGTHS],
  ["x1", LENGTHS],
  ["x2", LENGTHS],
  ["y", LENGTHS],
  ["y1", LENGTHS],
  ["y2", LENGTHS],
];

const EFFECTS: ReadonlySet<string> = new Set([
  "feBlend",
  "feColorMatrix",
  "feComponentTransfer",
  "feComposite",
  "feDropShadow",
  "feFlood",
  "feFuncA",
  "feFuncB",
  "feFuncG",
  "feFuncR",
  "feGaussianBlur",
  "feMerge",
  "feMergeNode",
  "feMorphology",
  "feOffset",
]);

const EFFECT_ATTRS: readonly (readonly [string, RegExp])[] = [
  ["amplitude", LENGTHS],
  ["dx", LENGTHS],
  ["dy", LENGTHS],
  ["edgeMode", WORDS],
  ["exponent", LENGTHS],
  ["height", LENGTHS],
  ["in", NAMES],
  ["in2", NAMES],
  ["intercept", LENGTHS],
  ["k1", LENGTHS],
  ["k2", LENGTHS],
  ["k3", LENGTHS],
  ["k4", LENGTHS],
  ["mode", NAMES],
  ["offset", LENGTHS],
  ["operator", WORDS],
  ["radius", LENGTHS],
  ["result", NAMES],
  ["slope", LENGTHS],
  ["stdDeviation", LENGTHS],
  ["tableValues", LENGTHS],
  ["type", WORDS],
  ["values", LENGTHS],
  ["width", LENGTHS],
  ["x", LENGTHS],
  ["y", LENGTHS],
];

const KITS: ReadonlySet<string> = new Set([
  "clipPath",
  "filter",
  "marker",
  "mask",
]);

const SWITCHED = [
  "href",
  "xlink:href",
  "systemLanguage",
  "requiredExtensions",
  "requiredFeatures",
] as const;

const INKED = ["fill", "stroke"] as const;

const DRAWN = [
  "color",
  "display",
  "visibility",
  "opacity",
  "fill-opacity",
  "fill-rule",
  "stroke-width",
  "stroke-opacity",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-miterlimit",
  "stroke-dasharray",
  "stroke-dashoffset",
  "vector-effect",
  "paint-order",
  "shape-rendering",
  "transform",
  "transform-origin",
  "transform-box",
  "cx",
  "cy",
  "d",
  "r",
  "rx",
  "ry",
  "x",
  "y",
  "width",
  "height",
] as const;

const USUAL: Readonly<Record<string, string>> = {
  cx: "0px",
  cy: "0px",
  display: "inline",
  height: "auto",
  opacity: "1",
  r: "0px",
  rx: "auto",
  ry: "auto",
  "vector-effect": "none",
  width: "auto",
  x: "0px",
  y: "0px",
};

const TIPS = ["marker-start", "marker-mid", "marker-end"] as const;

const TIPPED: ReadonlySet<string> = new Set([
  "line",
  "path",
  "polygon",
  "polyline",
]);

const VIEWED: readonly (readonly [string, RegExp])[] = [
  ["preserveAspectRatio", WORDS],
  ["viewBox", LENGTHS],
];

const SERVED = /^url\("#(?<id>[^"]+)"\)$/u;

type Vector = { attrs: string; body: string; blanks: number };

type Sketch = {
  root: Element;
  near: ReadonlySet<Element> | null;
  ctx: RuleContext;
  blanks: number;
  count: number;
  defs: string;
  servers: Map<Element, string | null>;
  tiled: boolean;
};

const attrsOf = (
  el: Element,
  table: readonly (readonly [string, RegExp])[] = GEOMETRY
): string | null => {
  let out = "";

  if (SWITCHED.some((name) => attrOf(el, name) !== null)) {
    return null;
  }

  for (const [name, safe] of table) {
    const value = attrOf(el, name);

    if (value !== null) {
      if (!safe.test(value)) {
        return null;
      }

      if (name === "d" && getComputedStyle(el).getPropertyValue("d") !== "") {
        continue;
      }

      out += ` ${name}="${escaped(value)}"`;
    }
  }

  return out;
};

const styled = (decl: readonly string[]): string =>
  ` style="${escaped(decl.join(";"))}"`;

const carried = (
  style: CSSStyleDeclaration,
  names: readonly string[]
): string[] =>
  names.flatMap((name) => {
    const value = style.getPropertyValue(name);

    return value === "" ? [] : [`${name}:${value}`];
  });

const drawnAs = (el: Element, style: CSSStyleDeclaration): string[] =>
  carried(
    style,
    DRAWN.filter((name) => {
      const usual = USUAL[name];

      return (
        !(style.transform === "none" && hasPrefix(name, "transform")) &&
        (usual === undefined ||
          usual !== style.getPropertyValue(name) ||
          attrOf(el, name) !== null)
      );
    })
  );

const flatTurn = (style: CSSStyleDeclaration): boolean =>
  (style.transform === "none" || hasPrefix(style.transform, "matrix(")) &&
  style.translate === "none" &&
  style.rotate === "none" &&
  style.scale === "none" &&
  (style.zoom === undefined || style.zoom === "" || style.zoom === "1");

const stopsOf = (el: Element, sketch: Sketch): string | null => {
  const base = baseOf();
  let out = "";

  for (let kid = el.firstElementChild; kid; kid = nextSiblingOf(kid)) {
    const tag = tagOf(kid);
    const style = getComputedStyle(kid);
    const attrs = tag === "stop" ? attrsOf(kid) : null;

    if (
      attrs === null ||
      kid.firstElementChild !== null ||
      style.animationName !== "none" ||
      tinted(style.getPropertyValue("stop-color")) ||
      offBase(style, base, "clip-rule")
    ) {
      return null;
    }

    sketch.count += 1;

    out += `<stop${attrs}${styled(
      carried(style, ["display", "stop-color", "stop-opacity"])
    )}/>`;
  }

  return out;
};

const TILED: readonly (readonly [string, RegExp])[] = [
  ...VIEWED,
  ["height", LENGTHS],
  ["patternContentUnits", WORDS],
  ["patternTransform", TURNS],
  ["patternUnits", WORDS],
  ["width", LENGTHS],
  ["x", LENGTHS],
  ["y", LENGTHS],
];

const tileIn = (el: Element, sketch: Sketch): string | null => {
  const { near, tiled } = sketch;

  if (["href", "xlink:href"].some((name) => attrOf(el, name) !== null)) {
    return null;
  }

  sketch.near = null;
  sketch.tiled = true;

  const body = shapesIn(el, sketch);

  sketch.near = near;
  sketch.tiled = tiled;

  return body;
};

const serverOf = (el: Element, sketch: Sketch): string | null => {
  const known = sketch.servers.get(el);

  if (known !== undefined) {
    return known;
  }

  const tag = tagOf(el);
  const style = getComputedStyle(el);
  const tiled = tag === "pattern";
  const attrs =
    (tiled || GRADIENTS.has(tag)) && flatTurn(style)
      ? attrsOf(el, tiled ? TILED : GEOMETRY)
      : null;

  sketch.servers.set(el, null);

  const inner = tiled ? tileIn(el, sketch) : stopsOf(el, sketch);
  let name: string | null = null;

  if (attrs !== null && inner !== null) {
    const body = `${attrs}${styled(
      carried(
        style,
        tiled ? ["overflow", "transform"] : ["color-interpolation", "transform"]
      )
    )}>${inner}</${tag}>`;

    name = `v${hashOf(body).replace(/:/gu, "-")}`;
    sketch.count += 1;
    sketch.defs += `<${tag} id="${name}"${body}`;
  }

  sketch.servers.set(el, name);

  return name;
};

const inkedBy = (el: Element, value: string, sketch: Sketch): string | null => {
  const id = SERVED.exec(value)?.groups?.id;

  if (id === undefined) {
    return value === "none" || (!tinted(value) && parseColor(value) !== null)
      ? value
      : null;
  }

  const server = sketch.ctx.byId(el, id);
  const home = server === null ? null : rootOf(server);
  const name =
    server === null ||
    home === null ||
    (home !== sketch.root && home.getClientRects().length === 0)
      ? null
      : serverOf(server, sketch);

  return name === null ? null : `url("#${name}")`;
};

const fancy = (style: CSSStyleDeclaration): boolean =>
  tinted(style.color) ||
  style.mixBlendMode !== "normal" ||
  !flatTurn(style) ||
  outlines(style) ||
  offBase(style, baseOf(), "clip-rule");

const effectsIn = (el: Element, sketch: Sketch): string | null => {
  const base = baseOf();
  let out = "";

  for (let kid = el.firstElementChild; kid; kid = nextSiblingOf(kid)) {
    const tag = tagOf(kid);
    const style = getComputedStyle(kid);
    const attrs = EFFECTS.has(tag) ? attrsOf(kid, EFFECT_ATTRS) : null;
    const inner = attrs === null ? null : effectsIn(kid, sketch);

    sketch.count += 1;

    if (
      attrs === null ||
      inner === null ||
      sketch.count > MAX_SHAPES ||
      tinted(style.getPropertyValue("flood-color")) ||
      offBase(style, base, "clip-rule")
    ) {
      return null;
    }

    out += `<${tag}${attrs}${styled(
      carried(style, [
        "color-interpolation-filters",
        "flood-color",
        "flood-opacity",
      ])
    )}>${inner}</${tag}>`;
  }

  return out;
};

const outlinesIn = (el: Element, sketch: Sketch): string | null => {
  const base = baseOf();
  let out = "";

  for (let kid = el.firstElementChild; kid; kid = nextSiblingOf(kid)) {
    const tag = tagOf(kid);
    const style = getComputedStyle(kid);
    const attrs = SHAPES.has(tag) && tag !== "g" ? attrsOf(kid) : null;

    sketch.count += 1;

    if (
      attrs === null ||
      sketch.count > MAX_SHAPES ||
      kid.firstElementChild !== null ||
      style.clipPath !== "none" ||
      !flatTurn(style) ||
      offBase(style, base, "clip-rule")
    ) {
      return null;
    }

    out += `<${tag}${attrs}${styled([
      ...drawnAs(kid, style),
      ...carried(style, ["clip-rule"]),
    ])}/>`;
  }

  return out;
};

const plainTip = (el: Element, style: CSSStyleDeclaration): boolean => {
  if (style.opacity !== "1" || style.mixBlendMode !== "normal") {
    return false;
  }

  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    if (getComputedStyle(at).display === "none") {
      return false;
    }
  }

  return [...el.querySelectorAll("*")].every((part) => {
    const { fill, stroke } = getComputedStyle(part);

    return (
      SHAPES.has(tagOf(part)) &&
      !hasPrefix(fill, "context-") &&
      !hasPrefix(stroke, "context-")
    );
  });
};

const kitBody = (el: Element, sketch: Sketch): string | null => {
  const tag = tagOf(el);

  if (tag === "filter") {
    return effectsIn(el, sketch);
  }

  if (tag === "clipPath") {
    return outlinesIn(el, sketch);
  }

  const { near } = sketch;

  sketch.near = null;

  const body = shapesIn(el, sketch);

  sketch.near = near;

  return body;
};

const kitOf = (el: Element, sketch: Sketch): string | null => {
  const known = sketch.servers.get(el);

  if (known !== undefined) {
    return known;
  }

  sketch.servers.set(el, null);

  const tag = tagOf(el);
  const style = getComputedStyle(el);
  const attrs =
    KITS.has(tag) &&
    flatTurn(style) &&
    style.filter === "none" &&
    style.clipPath === "none" &&
    !masked(style) &&
    !offBase(style, baseOf(), "clip-rule") &&
    (tag !== "marker" || plainTip(el, style))
      ? attrsOf(el)
      : null;
  const inner = attrs === null ? null : kitBody(el, sketch);

  if (attrs === null || inner === null) {
    return null;
  }

  const body = `${attrs}${styled(
    carried(style, [
      "color-interpolation-filters",
      ...(tag === "marker" ? ["overflow"] : []),
      "transform",
    ])
  )}>${inner}</${tag}>`;
  const name = `v${hashOf(body).replace(/:/gu, "-")}`;

  sketch.count += 1;
  sketch.defs += `<${tag} id="${name}"${body}`;
  sketch.servers.set(el, name);

  return name;
};

const fitted = (
  el: Element,
  name: string,
  value: string,
  sketch: Sketch
): string[] | null => {
  if (value === "none" || value === "") {
    return [];
  }

  const id = SERVED.exec(value)?.groups?.id;
  const kit = id === undefined ? null : sketch.ctx.byId(el, id);
  const made =
    kit === null || rootOf(kit) !== sketch.root ? null : kitOf(kit, sketch);

  return made === null ? null : [`${name}:url("#${made}")`];
};

const kitsOf = (
  el: Element,
  style: CSSStyleDeclaration,
  sketch: Sketch
): string[] | null => {
  const parts = [
    fitted(el, "filter", style.filter, sketch),
    fitted(el, "clip-path", style.clipPath, sketch),
    fitted(el, "mask", maskOf(style, "mask-image"), sketch),
    ...(TIPPED.has(tagOf(el))
      ? TIPS.map((name) =>
          fitted(el, name, style.getPropertyValue(name), sketch)
        )
      : []),
  ];

  return parts.includes(null) ? null : parts.flatMap((part) => part ?? []);
};

const BLANK_PAD = 2;

const BLANKED: ReadonlySet<string> = new Set(["image", "svg", "text", "use"]);

const FRAMES: ReadonlySet<string> = new Set(["svg", "symbol"]);

const OVERSHOOT = 0.2;

const PLACES = ["x", "y", "width", "height"] as const;

const PLAIN_SIZE = /^-?(?:\d+\.?\d*|\.\d+)(?:px|%)?$/u;

const boxOf = (el: Element): DOMRect | null => {
  try {
    return SVGGraphicsElement.prototype.getBBox.call(el);
  } catch {
    return null;
  }
};

const longest = ([a, b, c, d]: Linear): number => {
  const sum = a * a + b * b + c * c + d * d;
  const area = a * d - b * c;

  return Math.sqrt(
    (sum + Math.sqrt(Math.max(0, sum * sum - 4 * area * area))) / 2
  );
};

const flatPart = (part: Element, style: CSSStyleDeclaration): boolean =>
  !TIMED.has(tagOf(part)) &&
  tagOf(part) !== "foreignObject" &&
  style.filter === "none" &&
  style.mixBlendMode === "normal" &&
  style.animationName === "none" &&
  style.textShadow === "none" &&
  TIPS.every((name) => (style.getPropertyValue(name) || "none") === "none");

const sourceOf = (el: Element, sketch: Sketch): Element | null => {
  if (tagOf(el) !== "use") {
    return el;
  }

  const href = attrOf(el, "href") ?? attrOf(el, "xlink:href") ?? "";

  return hasPrefix(href, "#") ? sketch.ctx.byId(el, href.slice(1)) : null;
};

const LAYOUT_UNIT = 1 / 64;

const sameSize = (attr: string, used: string): boolean =>
  used === "" ||
  used === "auto" ||
  (hasSuffix(used, "%") === hasSuffix(attr, "%") &&
    Math.abs(leadingNumber(used) - leadingNumber(attr)) <= LAYOUT_UNIT);

const portOf = (
  el: Element,
  source: Element,
  style: CSSStyleDeclaration
): string | null => {
  const hosts = tagOf(el) === "use" ? [el, source] : [el];
  let out = "";

  if (
    !hasPrefix(getComputedStyle(source).overflow, "hidden") ||
    (source !== el &&
      (tagOf(source) === "svg" ||
        source.hasAttribute("x") ||
        source.hasAttribute("y") ||
        !flatTurn(getComputedStyle(source))))
  ) {
    return null;
  }

  for (const name of PLACES) {
    const [raw] = hosts.flatMap((host) => attrOf(host, name)?.trim() ?? []);
    const used = style.getPropertyValue(name);
    const value = raw ?? (name === "x" || name === "y" ? "0" : "100%");

    if (
      !PLAIN_SIZE.test(value) ||
      (!(raw === undefined && used === "0px") && !sameSize(value, used))
    ) {
      return null;
    }

    out += ` ${name}="${value}"`;
  }

  return out;
};

const strokeReach = (styles: readonly CSSStyleDeclaration[]): number => {
  if (styles.every((style) => style.stroke === "none")) {
    return 0;
  }

  if (
    styles.some(
      (style) =>
        !["", "none"].includes(style.getPropertyValue("vector-effect")) ||
        !/^[\d.e+-]+(?:px)?$/u.test(style.strokeWidth)
    )
  ) {
    return Number.NaN;
  }

  const width = Math.max(
    ...styles.map((style) => leadingNumber(style.strokeWidth))
  );
  const spike = styles.some((style) => hasPrefix(style.strokeLinejoin, "miter"))
    ? Math.max(
        ...styles.map((style) => leadingNumber(style.strokeMiterlimit) / 2)
      )
    : 1;

  return width * Math.max(1, spike);
};

const LINED = ["stroke", "stroke-width", "stroke-miterlimit", ...TIPS] as const;

const FIXED_LINE = /^(?!.*var\()/u;

const FIXED_SIZE = /^(?:[\d.]+(?:px)?)?$/u;

const bends = (name: (typeof LINED)[number], value: string): boolean =>
  !(
    name === "stroke-width" || name === "stroke-miterlimit"
      ? FIXED_SIZE
      : FIXED_LINE
  ).test(value.trim());

const elastic = (
  style: CSSStyleDeclaration,
  names: readonly string[]
): boolean =>
  LINED.some((name) => {
    const value = style.getPropertyValue(name);

    return names.includes(name) && (value === "" || bends(name, value));
  });

const BENT = new WeakMap<FlatSheet, readonly FlatItem[]>();

const bentIn = (sheet: CSSStyleSheet): readonly FlatItem[] | null => {
  const flat = flatSheet(sheet);

  return flat === null
    ? null
    : derived(BENT, flat, () =>
        flat.items.filter(({ names, style }) => elastic(style, names))
      );
};

const newBent = (): Map<Element, readonly FlatItem[] | null> => new Map();

const bentFor = (
  part: Element,
  ctx: RuleContext
): readonly FlatItem[] | null => {
  const root = part.getRootNode();
  const home =
    root instanceof ShadowRoot ? root.host : DOC.documentElement(document);
  const known = ctx.pass("replay:bent", newBent);
  let items = known.get(home);

  if (items === undefined) {
    const found = sheetsFor(part).map(bentIn);

    items = found.includes(null) ? null : found.flatMap((list) => list ?? []);
    known.set(home, items);
  }

  return items;
};

const stretchy = (part: Element, ctx: RuleContext): boolean =>
  (part instanceof SVGElement && elastic(part.style, [...part.style])) ||
  LINED.some((name) => bends(name, attrOf(part, name) ?? "")) ||
  (bentFor(part, ctx)?.some(({ selector }) => matchesOf(part, selector)) ??
    true);

const blankReach = (
  el: Element,
  source: Element,
  ctx: RuleContext
): number | null => {
  const styles = [getComputedStyle(el)];
  let zoom = 1;
  let glyphs = 0;

  for (const part of [source, ...source.querySelectorAll("*")]) {
    const style = getComputedStyle(part);
    const tag = tagOf(part);

    if (
      !flatPart(part, style) ||
      (part !== el && stretchy(part, ctx)) ||
      FRAMES.has(tag) ||
      (part !== el && tag === "use")
    ) {
      return null;
    }

    styles.push(style);

    if (part !== el) {
      const turn = ownLinear(style);

      zoom *= turn === null ? Number.NaN : Math.max(1, longest(turn));
    }

    if (tag === "text" || tag === "tspan") {
      glyphs = Math.max(glyphs, leadingNumber(style.fontSize) * OVERSHOOT);
    }
  }

  const reach = zoom * (strokeReach(styles) + glyphs);

  return Number.isFinite(reach) ? reach : null;
};

const blankPlace = (
  el: Element,
  source: Element,
  ctx: RuleContext
): string | null => {
  const box = boxOf(el);
  const reach = blankReach(el, source, ctx);

  if (box === null || reach === null) {
    return null;
  }

  if (box.width === 0 && box.height === 0 && reach === 0) {
    return "";
  }

  const pad = reach + BLANK_PAD;

  return ` x="${box.x - pad}" y="${box.y - pad}" width="${box.width + pad * 2}" height="${box.height + pad * 2}"`;
};

const blankOf = (
  el: Element,
  style: CSSStyleDeclaration,
  sketch: Sketch
): string | null => {
  const source = sourceOf(el, sketch);

  sketch.count += 1;

  if (
    sketch.tiled ||
    source === null ||
    holdsFlat(source, sketch.root) ||
    fancy(style) ||
    !flatPart(el, style) ||
    (style.transform !== "none" &&
      (style.transformOrigin !== "0px 0px" ||
        !["", "view-box"].includes(style.transformBox)))
  ) {
    return null;
  }

  const ported = FRAMES.has(tagOf(source));
  const place = ported
    ? portOf(el, source, style)
    : blankPlace(el, source, sketch.ctx);

  if (
    place === null ||
    place === "" ||
    (ported && source.querySelector([...TIMED].join(",")) !== null)
  ) {
    return place === "" ? "" : null;
  }

  sketch.blanks += 1;

  return `<rect${place}${styled([
    "fill:var(--u)",
    ...(ported ? ["stroke:var(--u)", `stroke-width:${BLANK_PAD}`] : []),
    ...carried(style, ["display", "visibility", "opacity", "transform"]),
  ])}/>`;
};

const HANDED = [
  "clip-rule",
  "color-interpolation",
  "fill",
  "fill-opacity",
  "fill-rule",
  "font-size",
  "paint-order",
  "shape-rendering",
  "stroke",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-miterlimit",
  "stroke-opacity",
  "stroke-width",
  "visibility",
] as const;

const VARIABLE = /var\(\s*(?<name>--[\w-]+)/gu;

const NESTED: readonly (readonly [string, RegExp])[] = [
  ...VIEWED,
  ["height", LENGTHS],
  ["width", LENGTHS],
];

const PLACED: readonly (readonly [string, RegExp])[] = [
  ...NESTED,
  ["x", LENGTHS],
  ["y", LENGTHS],
];

const COMPOUND = /^[\w*.#-]+$/u;

const PAINTING: ReadonlySet<string> = new Set([
  ...HANDED,
  ...DRAWN,
  "all",
  "clip-path",
  "filter",
  "mask",
  "mask-image",
  "overflow-x",
  "stop-color",
  "stop-opacity",
]);

type Reaching = {
  asks: readonly string[];
  local: boolean;
  names: readonly string[];
  placed: boolean;
  selector: string;
};

const REACHING = new WeakMap<FlatSheet, readonly Reaching[]>();

const DESCENDING = /^[\w\s>*.#-]+$/u;

const NAMED = /[.#][\w-]+/gu;

const namesHeld = (source: Element): Set<string> => {
  const held = new Set<string>();
  const parts = [...source.querySelectorAll("*")];

  for (let at: Element | null = source; at !== null; at = flatParentOf(at)) {
    parts.push(at);
  }

  for (const part of parts) {
    held.add(`#${attrOf(part, "id") ?? ""}`.toLowerCase());

    for (const name of part.classList) {
      held.add(`.${name}`.toLowerCase());
    }
  }

  return held;
};

const variablesIn = (text: string): string[] =>
  [...text.matchAll(VARIABLE)].flatMap(({ groups }) => groups?.name ?? []);

const everywhere = (scope: FlatItem["scope"]): boolean => {
  for (let at = scope; at !== null; at = at.outer) {
    const { rule } = at;

    if (!(
      rule instanceof CSSImportRule ||
      rule instanceof CSSLayerBlockRule ||
      rule instanceof CSSMediaRule ||
      rule instanceof CSSSupportsRule
    )) {
      return false;
    }
  }

  return true;
};

const CONTAINER_UNIT = /\dcq(?:[bhiw]|max|min)\b/u;

const reachingIn = (sheet: CSSStyleSheet): readonly Reaching[] | null => {
  const flat = flatSheet(sheet);

  return flat === null
    ? null
    : derived(REACHING, flat, () =>
        flat.items.flatMap(({ names, scope, selector, style }) => {
          if (
            !names.some((name) => PAINTING.has(name) || hasPrefix(name, "--"))
          ) {
            return [];
          }

          const text = style.cssText;
          const item = {
            asks: variablesIn(text),
            local: !COMPOUND.test(selector),
            names: DESCENDING.test(selector)
              ? (selector.toLowerCase().match(NAMED) ?? [])
              : [],
            placed: !everywhere(scope) || CONTAINER_UNIT.test(text),
            selector,
          };

          return item.local || item.placed || item.asks.length > 0
            ? [item]
            : [];
        })
      );
};

const chosen = (parts: readonly Element[], selector: string): string =>
  parts.map((part) => Number(matchesOf(part, selector))).join("");

const askedOf = (source: Element): readonly string[] | null => {
  const lists = sheetsFor(source).map(reachingIn);
  const shade = DOC.createDocumentFragment(document);
  const twin = source.cloneNode(true);
  const parts = [source, ...source.querySelectorAll("*")];
  const asked = new Set(variablesIn(source.outerHTML));
  const held = namesHeld(source);

  if (!(twin instanceof Element)) {
    return null;
  }

  shade.append(twin);

  const twins = [twin, ...twin.querySelectorAll("*")];

  for (const items of lists) {
    if (items === null) {
      return null;
    }

    for (const { asks, local, names, placed, selector } of items) {
      if (!names.every((name) => held.has(name))) {
        continue;
      }

      const here = chosen(parts, selector);

      if (
        (placed && here.includes("1")) ||
        (local && here !== chosen(twins, selector))
      ) {
        return null;
      }

      if (here.includes("1")) {
        for (const name of asks) {
          asked.add(name);
        }
      }
    }
  }

  return [...asked];
};

const newAsked = (): Map<Element, readonly string[] | null> => new Map();

const askedBy = (source: Element): readonly string[] | null => {
  const known = indexIn(
    "replay:asked",
    DOC.documentElement(document),
    newAsked
  );
  let asked = known.get(source);

  if (asked === undefined) {
    asked = askedOf(source);
    known.set(source, asked);
  }

  return asked;
};

const INK_OF: Readonly<Record<string, readonly string[]>> = {
  feDropShadow: ["flood-color"],
  feFlood: ["flood-color"],
  stop: ["stop-color"],
};

const inheritsAlike = (
  use: CSSStyleDeclaration,
  source: Element,
  host: CSSStyleDeclaration
): boolean => {
  const asked = askedBy(source);

  return (
    asked !== null &&
    HANDED.every(
      (name) => use.getPropertyValue(name) === host.getPropertyValue(name)
    ) &&
    asked.every(
      (name) => use.getPropertyValue(name) === host.getPropertyValue(name)
    ) &&
    (use.color === host.color ||
      [source, ...source.querySelectorAll("*")].every((part) => {
        const style = getComputedStyle(part);

        return (INK_OF[tagOf(part)] ?? ["fill", "stroke"]).every(
          (name) => style.getPropertyValue(name) !== host.color
        );
      }))
  );
};

const sizedByAttrs = (
  source: Element,
  host: Element,
  style: CSSStyleDeclaration
): boolean => {
  const [across = 0, down = 0] = (attrOf(source, "viewBox") ?? "")
    .split(/[\s,]+/u)
    .slice(2)
    .map(Number);
  const wide = leadingNumber(style.width);
  const own = {
    height: [0, host.clientHeight, (wide * down) / across],
    width: [0, host.clientWidth],
  };

  return (["width", "height"] as const).every((name) => {
    const written = attrOf(source, name);
    const used = style.getPropertyValue(name);

    return written === null
      ? used === "auto" ||
          own[name].some((size) => Math.abs(size - leadingNumber(used)) < 1)
      : sameSize(written, used);
  });
};

const untouched = (style: CSSStyleDeclaration): boolean =>
  !fancy(style) &&
  style.transform === "none" &&
  style.filter === "none" &&
  style.clipPath === "none" &&
  !masked(style) &&
  style.animationName === "none";

const framedIn = (
  source: Element,
  frame: CSSStyleDeclaration,
  attrs: string,
  sketch: Sketch,
  from: Element
): string | null => {
  const { near, root } = sketch;

  sketch.near = null;
  sketch.root = from;

  const body = shapesIn(source, sketch);

  sketch.near = near;
  sketch.root = root;
  sketch.count += 1;

  return body === null
    ? null
    : `<svg${attrs}${styled(
        carried(frame, ["opacity", "overflow", "visibility"])
      )}>${body}</svg>`;
};

const usedIn = (
  el: Element,
  style: CSSStyleDeclaration,
  sketch: Sketch
): string | null => {
  const source = tagOf(el) === "use" ? sourceOf(el, sketch) : null;
  const host = source === null ? null : parentOf(source);

  if (
    source === null ||
    host === null ||
    tagOf(source) !== "svg" ||
    holdsFlat(source, sketch.root) ||
    PLACES.some((name) => attrOf(el, name) !== null) ||
    ["x", "y"].some((name) => attrOf(source, name) !== null)
  ) {
    return null;
  }

  const frame = getComputedStyle(source);
  const attrs = attrsOf(source, NESTED);

  if (
    attrs === null ||
    frame.display === "none" ||
    !untouched(style) ||
    !untouched(frame) ||
    radiiOf(frame).length > 0 ||
    source.getAnimations({ subtree: true }).length > 0 ||
    source.querySelector([...TIMED].join(",")) !== null ||
    !sizedByAttrs(source, host, frame) ||
    !inheritsAlike(style, source, getComputedStyle(host))
  ) {
    return null;
  }

  const inner = framedIn(source, frame, attrs, sketch, source);

  return inner === null
    ? null
    : `<g${styled(carried(style, ["opacity", "visibility"]))}>${inner}</g>`;
};

const readsAttrs = (): boolean => "mozInnerScreenX" in window;

const nestedIn = (
  el: Element,
  style: CSSStyleDeclaration,
  sketch: Sketch
): string | null => {
  const host = tagOf(el) === "svg" ? parentOf(el) : null;
  const attrs = host === null ? null : attrsOf(el, PLACED);

  return host === null ||
    attrs === null ||
    !untouched(style) ||
    radiiOf(style).length > 0 ||
    !sizedByAttrs(el, host, style) ||
    !(
      readsAttrs() ||
      PLACES.slice(0, 2).every((name) =>
        sameSize(attrOf(el, name) ?? "0", style.getPropertyValue(name))
      )
    )
    ? null
    : framedIn(el, style, attrs, sketch, sketch.root);
};

const aimed = (el: Element): boolean =>
  [...el.querySelectorAll([...TIMED].join(","))].some((part) =>
    ["href", "xlink:href"].some((name) => attrOf(part, name) !== null)
  );

const shapeOf = (el: Element, sketch: Sketch): string | null => {
  const tag = tagOf(el);

  if (UNDRAWN.has(tag)) {
    return aimed(el) ? null : "";
  }

  if (sketch.near?.has(el) === false) {
    return "";
  }

  const style = getComputedStyle(el);

  if (style.display === "none") {
    return "";
  }

  if (BLANKED.has(tag)) {
    return (
      nestedIn(el, style, sketch) ??
      usedIn(el, style, sketch) ??
      blankOf(el, style, sketch)
    );
  }

  const attrs = SHAPES.has(tag) ? attrsOf(el) : null;
  const inks = INKED.map((name) =>
    inkedBy(el, style.getPropertyValue(name), sketch)
  );
  const kits = attrs === null ? null : kitsOf(el, style, sketch);

  sketch.count += 1;

  if (attrs === null || sketch.count > MAX_SHAPES || fancy(style)) {
    return null;
  }

  if (kits === null || inks.includes(null)) {
    return blankOf(el, style, sketch);
  }

  let inner = "";

  for (let kid = el.firstElementChild; kid; kid = nextSiblingOf(kid)) {
    const drawn =
      tag === "g" || UNDRAWN.has(tagOf(kid)) ? shapeOf(kid, sketch) : null;

    if (drawn === null) {
      return null;
    }

    inner += drawn;
  }

  return `<${tag}${attrs}${styled([
    ...INKED.map((name, at) => `${name}:${inks[at] ?? "none"}`),
    ...drawnAs(el, style),
    ...kits,
  ])}>${inner}</${tag}>`;
};

const shapesIn = (el: Element, sketch: Sketch): string | null => {
  let body = "";

  for (const kid of el.children) {
    const shape = shapeOf(kid, sketch);

    if (shape === null) {
      return null;
    }

    body += shape;
  }

  return body;
};

const sketched = (
  el: Element,
  ctx: RuleContext,
  near: ReadonlySet<Element> | null
): Vector | null => {
  const sketch: Sketch = {
    blanks: 0,
    count: 0,
    ctx,
    defs: "",
    near,
    root: el,
    servers: new Map(),
    tiled: false,
  };
  const attrs = attrsOf(el, VIEWED);
  const body = attrs === null ? null : shapesIn(el, sketch);

  return attrs === null ||
    body === null ||
    sketch.defs.length + body.length > MAX_MARKUP
    ? null
    : {
        attrs,
        blanks: sketch.blanks,
        body: `<defs>${sketch.defs}</defs>${body}`,
      };
};

const MAX_PARTS = 4000;

const LOOSE: ReadonlySet<string> = new Set([...SHAPES, "text"]);

const unitsOf = (
  el: Element,
  value: string,
  name: "clipPathUnits" | "maskUnits",
  ctx: RuleContext
): string | null => {
  const id = SERVED.exec(value)?.groups?.id;
  const kit = id === undefined ? null : ctx.byId(el, id);

  return kit === null ? null : attrOf(kit, name);
};

const sizedByParts = (
  el: Element,
  style: CSSStyleDeclaration,
  ctx: RuleContext
): boolean => {
  const mask = maskOf(style, "mask-image");

  return (
    !inertFilter(style.filter) ||
    (style.transform !== "none" &&
      !["", "view-box"].includes(style.transformBox)) ||
    (style.clipPath !== "none" &&
      unitsOf(el, style.clipPath, "clipPathUnits", ctx) ===
        "objectBoundingBox") ||
    (mask !== "none" &&
      mask !== "" &&
      unitsOf(el, mask, "maskUnits", ctx) !== "userSpaceOnUse")
  );
};

type Bit = {
  el: Element;
  kids: readonly Bit[] | null;
  reach: DOMRect | null;
};

const partsOf = (svg: Element, ctx: RuleContext): readonly Bit[] | null => {
  if (svg.querySelectorAll("*").length > MAX_PARTS) {
    return null;
  }

  const moved = new Set(
    stirsOf(svg, ctx).map(({ effect }) =>
      effect instanceof KeyframeEffect ? effect.target : null
    )
  );
  const { left, top } = svg.getBoundingClientRect();

  const reachIn = (
    part: Element,
    style: CSSStyleDeclaration
  ): DOMRect | null => {
    const box = LOOSE.has(tagOf(part)) ? partReach(part, style) : null;

    return (
      box && new DOMRect(box.left - left, box.top - top, box.width, box.height)
    );
  };

  const visit = (host: Element, held: boolean): Bit[] => {
    const parts: Bit[] = [];

    for (const el of host.children) {
      const tag = tagOf(el);
      const style = getComputedStyle(el);

      if (UNDRAWN.has(tag) || style.display === "none") {
        continue;
      }

      const whole = held || moved.has(el);

      parts.push(
        tag === "g"
          ? {
              el,
              kids: visit(el, whole || sizedByParts(el, style, ctx)),
              reach: null,
            }
          : { el, kids: null, reach: whole ? null : reachIn(el, style) }
      );
    }

    return parts;
  };

  return visit(svg, moved.has(svg) || moved.has(null));
};

type Dismantled = {
  era: object;
  height: number;
  parts: readonly Bit[] | null;
  width: number;
};

const nearParts = (
  svg: Element,
  region: DOMRect,
  ctx: RuleContext
): ReadonlySet<Element> | null => {
  const era = eraOf(ctx);
  const { height, width } = svg.getBoundingClientRect();
  const all = ctx.pass("replay:parts", () => new Map<Element, Dismantled>());
  let known = all.get(svg);

  if (known?.era !== era || known.width !== width || known.height !== height) {
    known = { era, height, parts: partsOf(svg, ctx), width };
    all.set(svg, known);
  }

  const { parts } = known;

  if (parts === null) {
    return null;
  }

  const near = new Set<Element>();

  const visit = (items: readonly Bit[]): boolean => {
    let kept = false;

    for (const { el, kids, reach } of items) {
      const stays =
        kids === null ? reach === null || meets(reach, region) : visit(kids);

      if (stays) {
        near.add(el);
        kept = true;
      }
    }

    return kept;
  };

  visit(parts);

  return near;
};

const staysPut = (el: Element): boolean => {
  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    const { filter } = getComputedStyle(at);

    if (
      !inertFilter(filter) &&
      !filtersOf(filter).every((name) => TONAL.has(name))
    ) {
      return false;
    }
  }

  return true;
};

const nearVector = (
  { el, pinned, rect }: Node,
  { ctx, frame, raw, reach }: Scene
): Vector | null => {
  if (frame !== null || raw || pinned) {
    return null;
  }

  const left = reach.left - rect.left;
  const top = reach.top - rect.top;
  const seen = ctx.pass(
    "replay:near",
    () => new Map<Element, Map<string, Vector | null>>()
  );
  const known = seen.get(el) ?? new Map<string, Vector | null>();
  const key = [left, top, reach.width, reach.height].join(" ");
  let vector = known.get(key);

  if (vector === undefined) {
    const region = new DOMRect(left, top, reach.width, reach.height);
    const near = staysPut(el) ? nearParts(el, region, ctx) : null;

    vector = near === null ? null : sketched(el, ctx, near);
    known.set(key, vector);
    seen.set(el, known);
  }

  return vector;
};

const vectorOf = (node: Node, scene: Scene): Vector | null => {
  const { el, style } = node;
  const { ctx } = scene;

  if (tagOf(el) !== "svg" || spills(el, style) || radiiOf(style).length > 0) {
    return null;
  }

  const seen = ctx.pass(
    "replay:vector",
    () => new Map<Element, Vector | null>()
  );
  let vector = seen.get(el);

  if (vector === undefined) {
    vector = sketched(el, ctx, null);
    seen.set(el, vector);
  }

  return vector ?? (tilted(style) ? null : nearVector(node, scene));
};

type Tilt = { box: DOMRect; css: string[]; stretch: number };

const TILT_SLACK = 0.5;

const MIN_AREA = 0.01;

const edgeOf = (
  style: CSSStyleDeclaration,
  axis: "height" | "width"
): number | null => {
  const own = style.getPropertyValue(axis);
  const sides =
    axis === "width"
      ? (["left", "right"] as const)
      : (["top", "bottom"] as const);

  if (!hasSuffix(own, "px")) {
    return null;
  }

  return style.boxSizing === "border-box"
    ? leadingNumber(own)
    : sides.reduce(
        (sum, side) =>
          sum +
          widthOf(style, side) +
          leadingNumber(style.getPropertyValue(`padding-${side}`)),
        leadingNumber(own)
      );
};

const tiltOf = (style: CSSStyleDeclaration, rect: DOMRect): Tilt | null => {
  const width = edgeOf(style, "width");
  const height = edgeOf(style, "height");
  const whole = wholeOf(style);

  if (width === null || height === null || whole === null) {
    return null;
  }

  const [a, b, c, d] = whole;

  if (
    Math.abs(Math.abs(a) * width + Math.abs(c) * height - rect.width) >
      TILT_SLACK ||
    Math.abs(Math.abs(b) * width + Math.abs(d) * height - rect.height) >
      TILT_SLACK ||
    Math.abs(a * d - b * c) < MIN_AREA
  ) {
    return null;
  }

  return {
    box: new DOMRect(
      rect.left + (rect.width - width) / 2,
      rect.top + (rect.height - height) / 2,
      width,
      height
    ),
    css: [
      `transform:matrix(${whole.join(",")},0,0)`,
      "transform-origin:50% 50%",
    ],
    stretch: Math.sqrt(Math.max(a * a + b * b, c * c + d * d)),
  };
};

const LIFTED = /^(?:none|-?[\d.e-]+(?:px|%)(?: -?[\d.e-]+(?:px|%))?)$/u;

const STILL_MATRIX = /^(?:none|matrix\([^()]+, 0, 0\))$/u;

const foreStep = (style: CSSStyleDeclaration, box: DOMRect): Point | null => {
  const list = MATRIX.exec(planeOf(style.transform))?.groups?.list ?? "";
  const [x = 0, y = 0] = list.split(",").map(Number).slice(4);

  if (
    !LIFTED.test(style.translate) ||
    (!STILL_MATRIX.test(style.transform) &&
      (style.rotate !== "none" || style.scale !== "none"))
  ) {
    return null;
  }

  const [left = 0, top = 0] = tokensOf(style, "translate").map((part, at) =>
    offsetIn(part, at === 0 ? box.width : box.height)
  );

  return { x: x + left, y: y + top };
};

const foreTilt = (style: CSSStyleDeclaration, rect: DOMRect): Tilt | null => {
  const whole = wholeOf(style);
  const [x = Number.NaN, y = Number.NaN] = style.transformOrigin
    .split(" ")
    .map((part) => (hasSuffix(part, "px") ? leadingNumber(part) : Number.NaN));

  if (
    whole === null ||
    foreStep(style, rect) === null ||
    !(Math.abs(x - rect.width / 2) <= TILT_SLACK) ||
    !(Math.abs(y - rect.height / 2) <= TILT_SLACK) ||
    Math.abs(whole[0] * whole[3] - whole[1] * whole[2]) < MIN_AREA
  ) {
    return null;
  }

  const [a, b, c, d] = whole;

  return {
    box: rect,
    css: [
      `transform:matrix(${whole.join(",")},0,0)`,
      "transform-origin:50% 50%",
    ],
    stretch: Math.sqrt(Math.max(a * a + b * b, c * c + d * d)),
  };
};

const steppedBox = (block: DOMRect, style: CSSStyleDeclaration): DOMRect => {
  const box = pseudoBox(block, style);
  const { x, y } = foreStep(style, box) ?? { x: 0, y: 0 };

  return new DOMRect(box.x + x, box.y + y, box.width, box.height);
};

const EMPTY: ReadonlySet<string> = new Set(["none", "normal"]);

const showsPicture = (el: Element): boolean =>
  isPicture(el) && el.complete && el.naturalWidth > 0;

const spun = ({ el, media, rect, style }: Node, scene: Scene): boolean => {
  const up = flatParentOf(el);

  return (
    scene.frame === null &&
    !scene.inChain.has(el) &&
    (!media || ["img", "svg"].includes(tagOf(el))) &&
    (el.namespaceURI !== SVG_NS || tagOf(el) === "svg") &&
    backdropOf(style) === "none" &&
    (style.zoom === undefined || style.zoom === "" || style.zoom === "1") &&
    (up === null || leveled(up, null)) &&
    (showsPicture(el) ||
      ["::before", "::after"].every((pseudo) =>
        EMPTY.has(getComputedStyle(el, pseudo).content)
      )) &&
    tiltOf(style, rect) !== null
  );
};

const torn = (el: Element, style: CSSStyleDeclaration): boolean =>
  el.getClientRects().length !== 1 &&
  !(TABLES.has(style.display) && inGecko()) &&
  (paintsBox(style) ||
    clips(style) ||
    masked(style) ||
    style.clipPath !== "none" ||
    backdropOf(style) !== "none");

const shredsOf = (
  el: Element,
  style: CSSStyleDeclaration,
  { ctx, frame }: Scene
): readonly DOMRect[] | null => {
  const parts =
    frame === null ? (tornOf(el, style, true)?.parts ?? null) : null;

  return parts !== null &&
    el instanceof HTMLElement &&
    !grouped(style) &&
    !visibleShadow(style.boxShadow) &&
    style.borderImageSource === "none" &&
    !boxedPseudo(el, ctx, false, null) &&
    split(style.backgroundImage).every(
      (layer) => noImage(layer) || GRADIENT_LAYER.test(layer)
    ) &&
    split(style.backgroundAttachment).every((part) => part === "scroll") &&
    parts.every(
      ({ top, width }, at) =>
        width > 0 && (at === 0 || top > (parts[at - 1]?.top ?? top))
    )
    ? parts
    : null;
};

const marked = (
  el: Element,
  style: CSSStyleDeclaration,
  scene: Scene
): boolean =>
  !scene.inChain.has(el) &&
  style.display.includes("list-item") &&
  (style.listStyleType !== "none" || style.listStyleImage !== "none");

const travelOf = (
  chain: readonly Element[],
  from: number
): { x: Travel; y: Travel } => {
  const x = { ahead: 0, behind: 0 };
  const y = { ahead: 0, behind: 0 };

  for (const el of chain.slice(from)) {
    const style = getComputedStyle(el);

    if (portal(el)) {
      continue;
    }

    if (SCROLLING.has(style.overflowX)) {
      x.ahead += Math.max(0, el.scrollWidth - el.clientWidth - el.scrollLeft);
      x.behind += el.scrollLeft;
    }

    if (SCROLLING.has(style.overflowY)) {
      y.ahead += Math.max(0, el.scrollHeight - el.clientHeight - el.scrollTop);
      y.behind += el.scrollTop;
    }
  }

  return { x, y };
};

const spanOn = (
  start: number,
  size: number,
  { ahead, behind }: Travel
): [number, number] | null =>
  ahead === 0 && behind === 0 ? null : [start - ahead, start + size + behind];

const inertFade = (
  chain: readonly Element[],
  from: number,
  lines: readonly DOMRect[]
): boolean => {
  const el = chain[from];

  if (el === undefined) {
    return false;
  }

  const style = getComputedStyle(el);

  if (
    !masked(style) ||
    style.opacity !== "1" ||
    !inertFilter(style.filter) ||
    style.mixBlendMode !== "normal" ||
    style.clipPath !== "none" ||
    backdropOf(style) !== "none"
  ) {
    return false;
  }

  const box = el.getBoundingClientRect();
  const { x, y } = travelOf(chain, from);

  return (
    lines.length > 0 &&
    lines.every((line) =>
      maskIsInert(style, box, line, {
        x: spanOn(line.left - box.left, line.width, x),
        y: spanOn(line.top - box.top, line.height, y),
      })
    )
  );
};

const idleMask = (
  el: Element,
  style: CSSStyleDeclaration,
  scene: Scene
): boolean =>
  scene.inChain.has(el) &&
  oddMask(style) &&
  inertFade(scene.chain, scene.chain.indexOf(el), linesOf(scene.el));

const gates = (
  el: Element,
  style: CSSStyleDeclaration,
  scene: Scene
): boolean =>
  !scene.inChain.has(el) &&
  scene.glass === null &&
  style.mixBlendMode === "normal" &&
  backdropOf(style) === "none";

const selfPainted = ({ el, rect, style }: Node, scene: Scene): boolean =>
  isGauge(el) ||
  scene.request.native(el, style) ||
  cutFill(style) ||
  linedOver(style, rect, scene.reach) ||
  (outlined(style, rect, scene.reach) && !focusRing(el)) ||
  marked(el, style, scene);

const dropsBelow = ({ el, rect, style }: Node, scene: Scene): boolean =>
  DROPS_ONLY.test(style.filter) &&
  alphaOf(style.backgroundColor) === 1 &&
  style.backgroundClip === "border-box" &&
  style.visibility === "visible" &&
  within(scene.reach, rect) &&
  roundHolds(style, rect, scene.reach) &&
  pinsWith(scene, el);

const dropsInk = ({ el, style }: Node, scene: Scene): boolean =>
  el === scene.el && casts(style) && !paintsBox(style);

const unfit = (node: Node, scene: Scene): boolean => {
  const { el, style } = node;

  return (
    (el.namespaceURI === SVG_NS && vectorOf(node, scene) === null) ||
    selfPainted(node, scene) ||
    !(leveled(el, scene.frame) || spun(node, scene)) ||
    style.translate.split(" ").length > 2 ||
    oddShape(style, {
      drops: dropsBelow(node, scene) || dropsInk(node, scene),
      gate: gates(el, style, scene) || idleMask(el, style, scene),
      soft: unscaled(scene) && !scene.inChain.has(el),
    }) ||
    oddGlass(el, style, scene) ||
    offPalette(style) ||
    (torn(el, style) && shredsOf(el, style, scene) === null)
  );
};

const OFFSET = /^-?[\d.]+px$/u;

const MARGINS = ["margin-top", "margin-right", "margin-bottom", "margin-left"];

const passedBy = (host: Element): Element[] | null => {
  const passed: Element[] = [];

  for (let at: Element | null = host; at; at = flatParentOf(at)) {
    if (holds("absolute", getComputedStyle(at))) {
      return passed;
    }

    if (at.parentElement !== flatParentOf(at)) {
      return null;
    }

    passed.push(at);
  }

  return passed;
};

const unclipped = (passed: readonly Element[]): boolean =>
  passed.every((at) => clipOf(at, getComputedStyle(at)).length === 0);

const NONE: readonly Element[] = [];

const listed = (passed: readonly Element[] | null): readonly Element[] =>
  passed ?? NONE;

const freed = (group: boolean, passed: readonly Element[] | null): boolean =>
  passed !== null && (!group || unclipped(passed));

const SLID = /^(?:none|matrix\(1, 0, 0, 1, [^,()]+, [^,()]+\))$/u;

const SHIFTED = /^(?:none|-?[\d.]+(?:px|%)(?: -?[\d.]+(?:px|%))?)$/u;

const slid = (style: CSSStyleDeclaration): boolean =>
  SLID.test(style.transform) &&
  SHIFTED.test(style.translate) &&
  ["rotate", "scale"].every((name) => style.getPropertyValue(name) === "none");

const inOneBox = (el: Element, host: CSSStyleDeclaration): boolean =>
  host.display !== "inline" ||
  (el.getClientRects().length === 1 &&
    SIDES.every((side) => widthOf(host, side) === 0));

const blockInOneBox = (el: Element, passed: readonly Element[]): boolean => {
  const last = passed.at(-1);
  const block = last === undefined ? el : flatParentOf(last);

  return block === null || inOneBox(block, getComputedStyle(block));
};

const FROSTS = /^(?:blur\([\d.e-]+px\) ?)+$/u;

const frostIn = (style: CSSStyleDeclaration): number | null => {
  const backdrop = backdropOf(style);

  if (backdrop === "none") {
    return 0;
  }

  return FROSTS.test(backdrop)
    ? Math.max(
        ...[...backdrop.matchAll(BLUR)].map((blur) =>
          Number(blur.groups?.radius ?? 0)
        )
      )
    : null;
};

const repeatable = (
  { el, style: host }: Node,
  style: CSSStyleDeclaration,
  scene: Scene
): boolean =>
  host.display !== "contents" &&
  scene.frame === null &&
  wordless(style) &&
  el.namespaceURI !== SVG_NS &&
  (style.getPropertyValue("zoom") || "1") === "1" &&
  MARGINS.every((name) => OFFSET.test(style.getPropertyValue(name))) &&
  !offBase(style, baseOf(), "") &&
  !oddBox(style) &&
  !oddShape(style, { soft: unscaled(scene) }) &&
  !offPalette(style) &&
  frostIn(style) !== null &&
  (frostIn(style) === 0 || underRoot(el) === null) &&
  !outlines(style) &&
  !CONTAINED.test(style.contain);

const copied = (
  node: Node,
  style: CSSStyleDeclaration,
  scene: Scene,
  passed: readonly Element[] | null
): boolean =>
  freed(node.group, passed) &&
  style.position === "absolute" &&
  blockInOneBox(node.el, listed(passed)) &&
  (slid(style) ||
    foreTilt(style, pseudoBox(blockOf(node.el, "absolute"), style)) !== null) &&
  repeatable(node, style, scene);

const rests = ({ pin }: Scene): boolean =>
  pin !== null && styleAt(pin).position === "fixed" && viewFixed(pin);

const papered = (
  node: Node,
  style: CSSStyleDeclaration,
  scene: Scene
): boolean =>
  style.position === "fixed" &&
  (scene.sweep !== null || rests(scene)) &&
  !node.pinned &&
  !(node.group && clipsKids(node, node.style)) &&
  !holds("fixed", node.style) &&
  viewFixed(node.el) &&
  slid(style) &&
  style.mixBlendMode === "normal" &&
  backdropOf(style) === "none" &&
  repeatable(node, style, scene);

const CORNER_INSET = 1 - Math.SQRT1_2;

const PIXELS = /^[\d.]+px$/u;

const cornerCut = (style: CSSStyleDeclaration, rect: DOMRect): number => {
  const round = Math.max(
    ...CORNERS.map((corner) => {
      const radius = style.getPropertyValue(`border-${corner}-radius`);

      return PIXELS.test(radius)
        ? leadingNumber(radius) || 0
        : Math.min(rect.width, rect.height) / 2;
    })
  );

  return Math.min(round, rect.width / 2, rect.height / 2) * CORNER_INSET;
};

const shrunk = (rect: DOMRect, by: number): DOMRect =>
  new DOMRect(
    rect.left + by,
    rect.top + by,
    rect.width - by * 2,
    rect.height - by * 2
  );

const zoomIn = (el: Element, rect: DOMRect): number => {
  const wide = el instanceof HTMLElement ? el.offsetWidth : 0;

  return wide === 0 ? 1 : rect.width / wide;
};

const opaqueOver = (
  el: Element,
  style: CSSStyleDeclaration,
  area: DOMRect
): boolean => {
  const rect = filledBox(el, style, el.getBoundingClientRect());

  return (
    style.visibility === "visible" &&
    style.display !== "contents" &&
    style.display !== "inline" &&
    alphaOf(style.backgroundColor) === 1 &&
    split(style.backgroundClip).every((box) => box.trim() === "border-box") &&
    !torn(el, style) &&
    !canvasOf(el) &&
    within(area, rect) &&
    insideCorners(rect, style, area, zoomIn(el, rect))
  );
};

const floorIn = (chain: readonly Element[], area: DOMRect): Element | null => {
  let floor: Element | null = null;

  for (const el of chain) {
    const style = styleAt(el);

    if (
      (grouped(style) && !casts(style)) ||
      (clips(style) && !within(area, el.getBoundingClientRect()))
    ) {
      return floor;
    }

    floor = pinsAt(style) || scrolls(el, style) ? null : floor;

    if (!scrolls(el, style) && opaqueOver(el, style, area)) {
      floor = el;
    }
  }

  return floor;
};

const buriedFore = (
  scene: Scene,
  el: Element,
  fore: { last: boolean; style: CSSStyleDeclaration }
): boolean =>
  scene.floor !== null &&
  beforeEither({ el, fore }, { el: scene.floor, fore: null });

const buried = (scene: Scene, el: Element): boolean =>
  scene.floor !== null &&
  !scene.inChain.has(el) &&
  buriedUnder(el, scene.floor) &&
  (!mayHavePseudos(el, scene.ctx) ||
    PSEUDOS.every((name) => {
      const style = getComputedStyle(el, name);

      return (
        EMPTY.has(style.content) ||
        buriedFore(scene, el, { last: name === "::after", style })
      );
    }));

const hollow = (
  style: CSSStyleDeclaration,
  rect: DOMRect,
  lines: readonly DOMRect[]
): boolean => {
  if (
    alphaOf(style.backgroundColor) > 0 ||
    style.backgroundImage !== "none" ||
    visibleShadow(style.boxShadow) ||
    grouped(style)
  ) {
    return false;
  }

  const inset = cornerCut(style, rect) + 1;
  const [top = 0, right = 0, bottom = 0, left = 0] = SIDES.map(
    (side) => widthOf(style, side) + inset
  );

  return lines.every((line) =>
    within(line, {
      height: rect.height - top - bottom,
      left: rect.left + left,
      top: rect.top + top,
      width: rect.width - left - right,
    })
  );
};

const ringed = (
  scene: Scene,
  style: CSSStyleDeclaration,
  box: DOMRect
): boolean =>
  scene.frame === null &&
  scene.ink.length > 0 &&
  style.filter === "none" &&
  backdropOf(style) === "none" &&
  scene.ink.every((line) => maskClears(style, box, line));

const flatlyUnder = (scene: Scene, el: Element): DOMRect | null => {
  for (
    let at: Element | null = el;
    at !== null && !scene.inChain.has(at);
    at = flatParentOf(at)
  ) {
    const style = styleAt(at);

    if (pinsAt(style) || tilted(style) || !inertFilter(style.filter)) {
      return null;
    }
  }

  return seenFrom(scene, el, scene.area);
};

const absent = (
  el: Element,
  style: CSSStyleDeclaration,
  scene: Scene
): boolean =>
  style.content === "none" ||
  style.content === "normal" ||
  style.display === "none" ||
  ghost(el, style) ||
  (apart(el, style, flatlyUnder(scene, el)) &&
    (scene.frame === null || inertFilter(style.filter)) &&
    !stirred(el, scene.ctx));

const pansSideways = (el: Element): boolean =>
  !portal(el) &&
  SCROLLABLE.has(getComputedStyle(el).overflowX) &&
  el.scrollWidth > el.clientWidth;

const railed = (
  el: Element,
  style: CSSStyleDeclaration,
  scene: Scene
): boolean => {
  if (
    style.position !== "fixed" ||
    scene.frame !== null ||
    !slid(style) ||
    alphaOf(style.backgroundColor) > 0 ||
    style.backgroundImage !== "none" ||
    outlines(style) ||
    visibleShadow(style.boxShadow) ||
    grouped(style) ||
    widthOf(style, "top") > 0 ||
    widthOf(style, "bottom") > 0 ||
    stirred(el, scene.ctx) ||
    scene.chain.some(pansSideways)
  ) {
    return false;
  }

  const { box, by, turned } = areaOfPseudo(el, "fixed", style);
  const { left, right } = box;
  const from = left + widthOf(style, "left") * by.x + APART;
  const to = right - widthOf(style, "right") * by.x - APART;

  const start = scene.area.left + WIN.scrollX;
  const end = scene.area.right + WIN.scrollX;

  return (
    (!turned && start >= from && end <= to) ||
    end <= left - APART ||
    start >= right + APART
  );
};

type Sink = "clear" | "hidden" | "lost";

const sinkOf = (scene: Scene, el: Element, fore: Fore | null = null): Sink => {
  if (!sinksUnder(el, scene.scope, fore)) {
    return "clear";
  }

  const chain = scene.chain.slice(0, scene.chain.indexOf(scene.scope) + 1);
  let bare = true;

  for (const owner of chain.toReversed()) {
    if (canvasOf(owner)) {
      break;
    }

    if (floorOf(owner) !== null) {
      if (sinksUnder(el, owner, fore)) {
        return "hidden";
      }

      break;
    }

    bare &&= !paintsBox(getComputedStyle(owner));
  }

  return bare ? "clear" : "lost";
};

const gone = (
  el: Element,
  style: CSSStyleDeclaration,
  scene: Scene,
  last: boolean
): boolean => {
  if (absent(el, style, scene) || railed(el, style, scene)) {
    return true;
  }

  const sink =
    scene.open && !isolates(scene.scope)
      ? sinkOf(scene, el, { last, style })
      : "clear";

  scene.ok &&= sink !== "lost";

  return sink !== "clear";
};

const REACH = 1;

const parkedClear = (
  scene: Scene,
  el: Element,
  style: CSSStyleDeclaration,
  last: boolean
): boolean => {
  const box =
    scene.frame === null &&
    scene.glass === null &&
    scene.pin === null &&
    !visibleShadow(style.boxShadow) &&
    style.filter === "none" &&
    !outlines(style) &&
    foreAbove(el, { last, style }, scene.el) &&
    !scene.chain
      .slice(scene.chain.indexOf(el) + 1)
      .some((at) => drifts(at, getComputedStyle(at)))
      ? parkedBox(el, style)
      : null;

  return (
    box !== null &&
    !meets(
      grown(box, REACH),
      new DOMRect(
        scene.area.left + WIN.scrollX,
        scene.area.top + WIN.scrollY,
        scene.area.width,
        scene.area.height
      )
    )
  );
};

const besideText = (
  scene: Scene,
  { el, style: host }: Node,
  style: CSSStyleDeclaration,
  name: (typeof PSEUDOS)[number]
): boolean =>
  scene.frame === null &&
  scene.glass === null &&
  !visibleShadow(style.boxShadow) &&
  style.filter === "none" &&
  !outlines(style) &&
  backdropOf(style) === "none" &&
  staysAside(el, host, style, name) &&
  (!scene.chain.slice(scene.chain.indexOf(el) + 1).some((below) => {
    const own = getComputedStyle(below);

    return outOfFlow(own, host) || pullsBack(own, host);
  }) ||
    staysInItem(
      scene.chain[scene.chain.indexOf(el) + 1],
      el,
      linesOf(scene.el)
    ));

const caps = (
  scene: Scene,
  style: CSSStyleDeclaration,
  box: DOMRect,
  rect: DOMRect
): boolean =>
  tilted(style) ||
  !(ringed(scene, style, box) || hollow(style, rect, scene.lines));

const inOtherTracks = (
  scene: Scene,
  { el }: Node,
  style: CSSStyleDeclaration,
  name: (typeof PSEUDOS)[number]
): boolean => {
  const box =
    scene.frame === null &&
    scene.glass === null &&
    !visibleShadow(style.boxShadow) &&
    style.filter === "none" &&
    !outlines(style) &&
    backdropOf(style) === "none"
      ? griddedBox(el, style, name)
      : null;

  return (
    box !== null &&
    linesOf(scene.el).every((line) => !meets(grown(box, REACH), line))
  );
};

const pastText = (
  scene: Scene,
  { el, style: host }: Node,
  style: CSSStyleDeclaration,
  name: (typeof PSEUDOS)[number]
): boolean =>
  scene.glass === null &&
  scene.pin === null &&
  style.filter === "none" &&
  backdropOf(style) === "none" &&
  !scene.chain.some(
    (node) => !portal(node) && scrolls(node, getComputedStyle(node))
  ) &&
  !scene.chain
    .slice(scene.chain.indexOf(el) + 1)
    .some((below) => drifts(below, getComputedStyle(below))) &&
  !outlines(style) &&
  [
    ...((staysAside(el, host, style, name)
      ? besideRects(el, name, style)
      : seatRects(el, name, style)) ?? [null]),
    ...(visibleShadow(style.boxShadow)
      ? pseudoHalos(el).flatMap(haloBounds)
      : []),
  ].every(
    (rect) =>
      rect !== null &&
      linesOf(scene.el).every((line) => !meets(grown(rect, REACH), line))
  );

const LINE_BOXES: ReadonlySet<string> = new Set([
  "block",
  "contents",
  "inline",
  "list-item",
]);

const OVERHANG = 0.25;

const wrapsPast = (
  scene: Scene,
  { el, style: host }: Node,
  style: CSSStyleDeclaration,
  name: (typeof PSEUDOS)[number]
): boolean => {
  const text = getComputedStyle(scene.el);
  const over = leadingNumber(text.fontSize) * OVERHANG;
  const lines = linesOf(scene.el);

  return (
    scene.frame === null &&
    scene.glass === null &&
    !visibleShadow(style.boxShadow) &&
    style.filter === "none" &&
    !outlines(style) &&
    backdropOf(style) === "none" &&
    text.direction === "ltr" &&
    !(leadingNumber(text.lineHeight) < leadingNumber(text.fontSize)) &&
    (style.float !== "right" || text.whiteSpace === host.whiteSpace) &&
    flowsBeside(el, host, style, name) &&
    scene.chain.slice(scene.chain.indexOf(el) + 1).every((below) => {
      const own = getComputedStyle(below);
      const { bottom, left, right } = below.getBoundingClientRect();

      return (
        !outOfFlow(own) &&
        !pullsBack(own, host) &&
        (name === "::before" ||
          lines.every((line) => line.bottom <= bottom + over)) &&
        (LINE_BOXES.has(own.display) ||
          lines.every(
            (line) => line.left >= left - 1 && line.right <= right + 1
          ))
      );
    })
  );
};

const clearOfText = (
  scene: Scene,
  node: Node,
  style: CSSStyleDeclaration,
  name: (typeof PSEUDOS)[number]
): boolean =>
  besideText(scene, node, style, name) ||
  wrapsPast(scene, node, style, name) ||
  pastText(scene, node, style, name) ||
  inOtherTracks(scene, node, style, name) ||
  parkedClear(scene, node.el, style, name === "::after");

const ridesFlat = (from: Element, top: Element | null): boolean => {
  for (let at: Element | null = from; at !== top; at = flatParentOf(at)) {
    if (at === null) {
      return false;
    }

    const style = getComputedStyle(at);

    if (drifts(at, style) || tilted(style) || !inertFilter(style.filter)) {
      return false;
    }
  }

  return true;
};

const asideFore = (
  scene: Scene,
  el: Element,
  style: CSSStyleDeclaration,
  name: (typeof PSEUDOS)[number]
): boolean => {
  if (
    scene.frame !== null ||
    scene.glass !== null ||
    visibleShadow(style.boxShadow) ||
    style.filter !== "none" ||
    outlines(style) ||
    backdropOf(style) !== "none"
  ) {
    return false;
  }

  const rects = loneRects(el, name, style);
  const top = rects === null ? null : commonOf(el, scene.el);

  return (
    rects !== null &&
    top !== null &&
    ridesFlat(el, top) &&
    ridesFlat(scene.el, top) &&
    linesOf(scene.el).every((line) =>
      rects.every((rect) => !meets(grown(rect, REACH), line))
    )
  );
};

const frostedOver = (
  scene: Scene,
  el: Element,
  style: CSSStyleDeclaration
): boolean =>
  (scene.glass !== null && !holdsFlat(scene.glass, el)) ||
  backdropOf(style) !== "none";

const bareFore = (style: CSSStyleDeclaration, inChain: boolean): boolean =>
  wordless(style) ||
  (inChain && (style.position === "static" || style.position === "relative"));

const ANY_TONE: Bound = [
  [0, 0, 0],
  [BYTE, BYTE, BYTE],
];

const peakOf = (tones: readonly Rgba[]): number =>
  Math.max(0, ...tones.map(({ a }) => a));

const drawnIn = (coat: readonly (readonly Rgba[])[]): readonly Rgba[] => {
  const tones = coat.flat();
  const drawn = tones.filter((tone) => tone.a > 0);

  return drawn.length > 0 ? drawn : tones;
};

const coverOf = (coat: readonly (readonly Rgba[])[]): number =>
  1 - coat.reduce((left, layer) => left * (1 - peakOf(layer)), 1);

const murkyFore = (
  { el, style: host }: Node,
  style: CSSStyleDeclaration
): boolean =>
  host.display !== "contents" &&
  el.namespaceURI !== SVG_NS &&
  (style.mixBlendMode === "normal" || Number(style.opacity) < 1);

const awaited = (scene: Scene, url: string): boolean => {
  const loading = drawingAt(url) === undefined && stillLoading(url);

  if (loading) {
    whenStill(url, scene.el, wakeOf(scene));
  }

  return loading;
};

const unprinted = (
  style: CSSStyleDeclaration,
  scene: Scene,
  facts: Facts
): boolean => {
  if (
    style.content !== '""' ||
    alphaOf(style.backgroundColor) > 0 ||
    backdropOf(style) !== "none" ||
    bordered(style) ||
    outlines(style) ||
    visibleShadow(style.boxShadow)
  ) {
    return false;
  }

  return split(style.backgroundImage)
    .map(soleUrl)
    .every((url) => {
      facts.loading ||= url !== undefined && awaited(scene, url);

      return url !== undefined && neverDrawn(url);
    });
};

const pseudoBlocks = (el: Element, scene: Scene, facts: Facts): boolean =>
  boxedPseudo(el, scene.ctx, true) &&
  !PSEUDOS.every((side) => {
    const style = getComputedStyle(el, side);

    return EMPTY.has(style.content) || unprinted(style, scene, facts);
  });

const grainOf = (scene: Scene, style: CSSStyleDeclaration): Haze | null => {
  const url = soleUrl(style.backgroundImage);

  if (
    url === undefined ||
    bordered(style) ||
    alphaOf(style.backgroundColor) > 0 ||
    style.display === "list-item"
  ) {
    return null;
  }

  const drawing = drawingAt(url);

  return {
    alpha: peakAt(url),
    loading: awaited(scene, url),
    tones:
      style.mixBlendMode === "normal" ? (drawing?.tones ?? ANY_TONE) : ANY_TONE,
  };
};

const frostedTones = (
  style: CSSStyleDeclaration,
  coat: readonly (readonly Rgba[])[]
): Bound => {
  const fill = rgbaIn(style.backgroundColor);
  const known = boundOf(coat.flat());

  if (
    fill === undefined ||
    known === null ||
    style.backgroundClip !== "border-box"
  ) {
    return ANY_TONE;
  }

  const base = [fill.r, fill.g, fill.b].map((level) => level * fill.a * BYTE);
  const rest = (1 - fill.a) * BYTE;

  return [
    base.map((level, at) => Math.min(Math.floor(level), known[0][at] ?? 0)),
    base.map((level, at) =>
      Math.max(Math.ceil(level + rest), known[1][at] ?? BYTE)
    ),
  ];
};

const MOVES: ReadonlySet<string> = new Set([
  "borderBottomLeftRadius",
  "borderBottomRightRadius",
  "borderRadius",
  "borderTopLeftRadius",
  "borderTopRightRadius",
  "composite",
  "computedOffset",
  "easing",
  "offset",
  "opacity",
  "rotate",
  "scale",
  "transform",
  "translate",
]);

const onlyMoves = (animations: readonly Animation[]): boolean =>
  animations.every(
    ({ effect }) =>
      effect instanceof KeyframeEffect &&
      effect
        .getKeyframes()
        .every((keys) => Object.keys(keys).every((key) => MOVES.has(key)))
  );

const topAlpha = (
  host: Element,
  style: CSSStyleDeclaration,
  animations: readonly Animation[]
): number =>
  wakes(host, style, keysIn(animations), ["opacity"])
    ? 1
    : Number(style.opacity);

const murkOf = (
  scene: Scene,
  el: Element,
  style: CSSStyleDeclaration,
  over: boolean
): Haze => {
  const frosted = backdropOf(style) !== "none";
  const stirs = stirsIn(el);

  if (
    !onlyMoves(stirs) ||
    !wordless(style) ||
    style.filter !== "none" ||
    (frosted && (over || underRoot(el) !== null)) ||
    outlines(style) ||
    visibleShadow(style.boxShadow)
  ) {
    return { alpha: 1, tones: ANY_TONE };
  }

  const alpha = topAlpha(el, style, stirs);
  const grain = frosted ? null : grainOf(scene, style);

  if (grain !== null) {
    return { ...grain, alpha: alpha * grain.alpha };
  }

  const coat =
    style.mixBlendMode === "normal" &&
    style.display !== "list-item" &&
    style.borderImageSource === "none"
      ? scene.request.coat(el, style, true)
      : null;

  if (frosted) {
    return {
      alpha,
      tones: coat === null ? ANY_TONE : frostedTones(style, coat),
    };
  }

  const tones = coat === null ? null : boundOf(drawnIn(coat));

  return coat === null || tones === null
    ? { alpha, tones: ANY_TONE }
    : { alpha: alpha * coverOf(coat), tones };
};

const SHEER = 0.25;

const linedWith = (
  { el, style: host }: Node,
  scene: Scene,
  style: CSSStyleDeclaration
): boolean => {
  if (
    !scene.inChain.has(el) ||
    style.position !== "absolute" ||
    style.clipPath !== "none" ||
    masked(style) ||
    !slid(style)
  ) {
    return false;
  }

  const { box: own, by, turned } = areaOfPseudo(el, "absolute", style);
  const box = el.getBoundingClientRect();
  const boxes = [
    shrunk(own, cornerCut(style, own) * Math.max(1, by.x, by.y)),
    ...(clipOf(el, host).length > 0 ? [shrunk(box, cornerCut(host, box))] : []),
  ];
  const slip = slipFor(scene, el);

  return (
    !turned &&
    boxes.every((area) =>
      within(scene.reach, flatRect(area, scene.frame, slip))
    )
  );
};

const hazedFore = (
  node: Node,
  scene: Scene,
  style: CSSStyleDeclaration,
  place: Pick<Veil, "last" | "over" | "passed">
): Veil | null => {
  const { el, rect } = node;
  const lidding =
    place.over && scene.glass !== null && !holdsFlat(scene.glass, el);

  if (lidding || !murkyFore(node, style)) {
    return null;
  }

  const murk = murkOf(scene, el, style, place.over);
  const haze = {
    ...murk,
    whole:
      !place.over &&
      backdropOf(style) !== "none" &&
      linedWith(node, scene, style),
  };

  scene.capped ||= place.over;
  scene.dense ||= place.over && haze.alpha > SHEER;

  return { ...place, fixed: false, haze, rect, backup: null, style };
};

const everyParent = (el: Element): Element[] => {
  const all: Element[] = [];

  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    all.push(at);
  }

  return all;
};

const paperOf = (
  node: Node,
  scene: Scene,
  style: CSSStyleDeclaration,
  place: Pick<Veil, "last" | "over">
): Veil | null => {
  const { el } = node;

  if (place.over || !papered(node, style, scene)) {
    return null;
  }

  const { box } = areaOfPseudo(el, "fixed", style);
  const fixed = scene.sweep !== null;

  scene.stirs.push(...stirsIn(el));

  return {
    ...place,
    backup: fixed ? murkOf(scene, el, style, place.over) : null,
    fixed,
    haze: null,
    passed: everyParent(el),
    rect: fixed ? box : flatRect(box, null, scene.slip),
    style,
  };
};

const copyable = (
  node: Node,
  scene: Scene,
  style: CSSStyleDeclaration,
  { name, passed }: { name: string; passed: Element[] | null }
): boolean => {
  const stirs = stirsIn(node.el).filter(
    (stir) =>
      everlasting(stir) &&
      stir.effect instanceof KeyframeEffect &&
      stir.effect.pseudoElement === name
  );

  return (
    (stirs.length === 0 || !onlyMoves(stirs)) &&
    copied(node, style, scene, passed)
  );
};

const shutFlat = (style: CSSStyleDeclaration): boolean =>
  style.overflowX !== "visible" &&
  style.overflowY !== "visible" &&
  hasSuffix(style.width, "px") &&
  hasSuffix(style.height, "px") &&
  sizeOfPseudo(style).includes(0) &&
  !outlines(style);

const LINE_MIN = 2;

const LINE_MAX = 4;

const LINE_SHARE = 1 / 8;

const RIGID = 0.001;

const keepsLengths = ({
  rotate,
  scale,
  transform,
}: CSSStyleDeclaration): boolean => {
  const { a, b, c, d, is2D } = new DOMMatrixReadOnly(
    transform === "none" ? "" : transform
  );

  return (
    is2D &&
    (rotate === "none" || hasSuffix(rotate, "deg")) &&
    (scale === "none" || scale === "1") &&
    Math.abs(Math.hypot(a, b) - 1) < RIGID &&
    Math.abs(Math.hypot(c, d) - 1) < RIGID
  );
};

const thinLine = (
  scene: Scene,
  el: Element,
  style: CSSStyleDeclaration,
  height: number
): boolean =>
  style.position === "absolute" &&
  wordless(style) &&
  hasSuffix(style.height, "px") &&
  height <=
    Math.min(
      LINE_MAX,
      Math.max(
        LINE_MIN,
        leadingNumber(getComputedStyle(scene.el).fontSize) * LINE_SHARE
      )
    ) &&
  style.filter === "none" &&
  backdropOf(style) === "none" &&
  !visibleShadow(style.boxShadow) &&
  !outlines(style) &&
  !pulsed(el, style) &&
  keepsLengths(style);

const middleOf = ({ height, left, top, width }: DOMRect): DOMRect =>
  new DOMRect(left, top + height / 4, width, height / 2);

const SIDE_WIDTHS = [
  "borderTopWidth",
  "borderRightWidth",
  "borderBottomWidth",
  "borderLeftWidth",
] as const;

const unframed = (style: CSSStyleDeclaration): boolean =>
  SIDE_WIDTHS.every((side) => leadingNumber(style[side]) === 0);

const strikesOut = (
  scene: Scene,
  { el, group }: Node,
  { last, style }: { last: boolean; style: CSSStyleDeclaration }
): boolean => {
  const whole = pseudoBox(blockOf(el, "absolute"), style);
  const stripe = unframed(style) ? stripeAcross(style, whole) : null;
  const box =
    stripe === null
      ? whole
      : new DOMRect(whole.x, whole.y + stripe.top, whole.width, stripe.height);

  if (
    !thinLine(scene, el, style, stripe?.thick ?? box.height) ||
    (group && !scene.inChain.has(el)) ||
    !foreAbove(el, { last, style }, scene.el)
  ) {
    return false;
  }

  if (!linesOf(scene.el).some((line) => meets(box, middleOf(line)))) {
    return false;
  }

  scene.struck ??= { el, last };

  return scene.struck.el === el && scene.struck.last === last;
};

const noVeil = (
  scene: Scene,
  node: Node,
  { last, style }: { last: boolean; style: CSSStyleDeclaration }
): boolean =>
  gone(node.el, style, scene, last) ||
  leavesHost(node.el, style, last ? "::after" : "::before") ||
  buriedFore(scene, node.el, { last, style }) ||
  strikesOut(scene, node, { last, style });

const boxlessFore = (
  node: Node,
  scene: Scene,
  style: CSSStyleDeclaration,
  name: (typeof PSEUDOS)[number]
): boolean => {
  const inChain = scene.inChain.has(node.el);

  if (shutFlat(style)) {
    return true;
  }

  return drawsContent(style)
    ? arriving(style) || (inChain && clearOfText(scene, node, style, name))
    : bareFore(style, inChain);
};

const standsAside = (
  node: Node,
  scene: Scene,
  style: CSSStyleDeclaration,
  name: (typeof PSEUDOS)[number]
): boolean =>
  scene.inChain.has(node.el)
    ? !pulsed(node.el, style) && clearOfText(scene, node, style, name)
    : asideFore(scene, node.el, style, name);

const veilIn = (
  node: Node,
  scene: Scene,
  name: (typeof PSEUDOS)[number],
  passed: Element[] | null
): Veil | "none" | null => {
  const { el } = node;
  const inChain = scene.inChain.has(el);
  const style = getComputedStyle(el, name);
  const last = name === "::after";

  if (noVeil(scene, node, { last, style })) {
    return "none";
  }

  if (!drawsBox(el, style)) {
    return boxlessFore(node, scene, style, name) ? "none" : null;
  }

  if (standsAside(node, scene, style, name)) {
    return "none";
  }

  const over =
    (inChain || !node.group) && foreAbove(el, { last, style }, scene.el);

  const paper = paperOf(node, scene, style, { last, over });

  if (paper !== null) {
    return paper;
  }

  if (!copyable(node, scene, style, { name, passed })) {
    return hazedFore(node, scene, style, {
      last,
      over,
      passed: listed(passed),
    });
  }

  const block = blockOf(el, "absolute");
  const box = slid(style)
    ? sweptPseudo(block, style, el)
    : steppedBox(block, style);
  const rect = flatRect(box, scene.frame, slipFor(scene, el));

  if (over && frostedOver(scene, el, style)) {
    return slid(style) && hollow(style, rect, scene.lines) ? "none" : null;
  }

  if (over && caps(scene, style, box, rect)) {
    scene.capped = true;
    scene.dense ||= murkOf(scene, el, style, over).alpha > SHEER;
  }

  scene.stirs.push(...stirsIn(el));

  return {
    fixed: false,
    haze: null,
    last,
    over,
    passed: listed(passed),
    rect,
    backup: null,
    style,
  };
};

const veilsOf = (node: Node, scene: Scene): Veil[] | null => {
  const { el } = node;
  const veils: Veil[] = [];

  if (!mayHavePseudos(el, scene.ctx)) {
    return veils;
  }

  const passed = passedBy(el);

  for (const name of PSEUDOS) {
    const veil = veilIn(node, scene, name, passed);

    if (veil === null) {
      return null;
    }

    if (veil !== "none") {
      veils.push(veil);
    }
  }

  return veils;
};

const anchored = (el: Element, style: CSSStyleDeclaration): boolean => {
  if (style.position !== "absolute") {
    return true;
  }

  for (let at = flatParentOf(el); at; at = flatParentOf(at)) {
    const s = getComputedStyle(at);

    if (
      s.position !== "static" ||
      s.transform !== "none" ||
      s.filter !== "none" ||
      s.perspective !== "none" ||
      s.contain.includes("paint") ||
      s.contain.includes("layout") ||
      lazy(s) ||
      s.willChange.includes("transform")
    ) {
      return true;
    }

    if (clipOf(at, s).length > 0 && scrolls(at, s)) {
      return false;
    }
  }

  return true;
};

const stirringIn = (el: Element): readonly Animation[] =>
  el.namespaceURI === SVG_NS
    ? Element.prototype.getAnimations.call(el, { subtree: true })
    : playingOn(el);

const stirsOf = (el: Element, ctx: RuleContext): Animation[] => {
  const seen = ctx.pass("replay:stirs", () => new Map<Element, Animation[]>());
  let stirs = seen.get(el);

  if (stirs === undefined) {
    stirs = stirringIn(el).filter(
      ({ playState }) => playState !== "finished" && playState !== "idle"
    );

    seen.set(el, stirs);
  }

  return stirs;
};

const layerVeils = (node: Node, list: Node[]): void => {
  const { el, style } = node;
  const outer = clipOf(el, style).length > 0 ? [...node.clips, el] : node.clips;

  for (const veil of node.veils) {
    const { fixed, haze, last, over, passed, rect, backup, style: skin } = veil;

    (node.group ? node.kids : list).push({
      adrift: false,
      bare: false,
      pinned: node.pinned || fixed,
      clips: node.group ? [] : outer.filter((at) => !passed.includes(at)),
      el,
      fore: { last, over },
      group: true,
      haze,
      kids: [],
      media: false,
      rect,
      backup,
      style: skin,
      veils: [],
    });
  }
};

const freeOf = (style: CSSStyleDeclaration): Free =>
  style.position === "fixed" || style.position === "absolute"
    ? style.position
    : "";

const clipsKids = (node: Node, style: CSSStyleDeclaration): boolean =>
  node.clips.length > 0 || clipOf(node.el, style).length > 0;

const clipsPast = (
  { clips: outer, el, rect }: Node,
  style: CSSStyleDeclaration,
  scene: Scene
): boolean => {
  const past = (own: CSSStyleDeclaration, box: DOMRect): boolean =>
    !fits(scene.reach, shrunk(box, cornerCut(own, box)), own);

  return (
    (clipOf(el, style).length > 0 && past(style, rect)) ||
    outer.some((at) =>
      past(
        getComputedStyle(at),
        flatRect(at.getBoundingClientRect(), scene.frame, slipFor(scene, at))
      )
    )
  );
};

const heldBy = (free: Free, style: CSSStyleDeclaration): boolean =>
  free === "" || (style.display !== "contents" && holds(free, style));

const leaksFrom = (free: Free, from: Element, scene: Scene): boolean => {
  for (
    let at: Element | null = from;
    at && !(scene.open && at === scene.scope);
    at = at === scene.scope ? null : flatParentOf(at)
  ) {
    const style = getComputedStyle(at);

    if (heldBy(free, style)) {
      return false;
    }

    const group = isolates(at) ? scene.nodes.get(at) : undefined;

    if (group !== undefined && clipsPast(group, style, scene)) {
      return true;
    }
  }

  return false;
};

const cutsKid = (
  { veils }: Node,
  free: Free,
  parent: Node,
  style: CSSStyleDeclaration,
  scene: Scene
): boolean =>
  leaksFrom(free, parent.el, scene) ||
  (veils.some(({ passed }) => passed.includes(parent.el)) &&
    clipsKids(parent, style));

const offColumn = ({ el, style }: Node, scene: Scene): boolean => {
  const column = columnFill(el, scene.ctx);

  return (
    column === null ||
    (column.a > 0 &&
      (!scene.inChain.has(el) ||
        style.backgroundClip !== "border-box" ||
        style.borderRadius !== "0px" ||
        parseColor(style.backgroundColor)?.outOfGamut !== false))
  );
};

const misfit = (node: Node, scene: Scene): boolean =>
  scene.nodes.size > MAX_NODES ||
  strange(node.el, scene.ctx) ||
  offColumn(node, scene) ||
  !anchored(node.el, node.style);

const hazeFor = (node: Node, scene: Scene): Haze | null => {
  const { el, style } = node;

  if (
    scene.inChain.has(el) ||
    scene.above.has(el) ||
    style.mixBlendMode !== "normal" ||
    el.childElementCount > 0 ||
    scene.ctx.shadowRootOf(el) !== null ||
    el.namespaceURI === SVG_NS ||
    SELF_DRAWN.has(tagOf(el)) ||
    selfPainted(node, scene) ||
    !movesOnly(el, false)
  ) {
    return null;
  }

  const coat = scene.request.coat(el, style);
  const tones = coat === null ? null : boundOf(drawnIn(coat));

  if (coat === null || tones === null) {
    return null;
  }

  return {
    alpha: topAlpha(el, style, stirsOf(el, scene.ctx)) * coverOf(coat),
    tones,
  };
};

const CASTERS: ReadonlySet<string> = new Set(["canvas", "img", "svg", "video"]);

const enfolds = (outer: Element, inner: Element): boolean => {
  let at: Element | null = inner;

  while (at !== null && at !== outer) {
    at = flatParentOf(at);
  }

  return at !== null;
};

const casterOf = (scene: Scene, node: Element): Element | null => {
  let found: Element | null = null;

  for (
    let at: Element | null = node;
    at !== null && !enfolds(at, scene.el);
    at = flatParentOf(at)
  ) {
    const { filter } = getComputedStyle(at);

    if (!inertFilter(filter)) {
      if (found !== null || !DROPS_ONLY.test(filter)) {
        return null;
      }

      found = at;
    }
  }

  return found;
};

const paintsMore = (scene: Scene, el: Element): boolean =>
  [...scene.direct].some((at) => enfolds(el, at)) ||
  [...scene.soft].some(
    (at) => at !== el && enfolds(el, at) && casterOf(scene, at) !== el
  );

const glowFor = (node: Node, scene: Scene): Haze | null => {
  const { el, style } = node;

  if (
    !(CASTERS.has(tagOf(el)) || DROPS_ONLY.test(style.filter)) ||
    inertFilter(style.filter) ||
    scene.frame !== null ||
    [scene.glass, scene.pin].some((at) => at !== null && !holdsFlat(at, el)) ||
    node.pinned ||
    scene.inChain.has(el) ||
    style.mixBlendMode !== "normal" ||
    (style.overflowX === "visible" && tagOf(el) === "svg") ||
    stirsOf(el, scene.ctx).length > 0 ||
    meets(node.rect, scene.area) ||
    paintsMore(scene, el)
  ) {
    return null;
  }

  const coat = scene.request.cast(el, style, scene.area);
  const tones = coat === null ? null : boundOf(drawnIn(coat));

  return coat === null || tones === null
    ? null
    : {
        alpha: Number(style.opacity) * coverOf(coat),
        near: true,
        tones: coat.length === 0 ? ANY_TONE : tones,
      };
};

const heldToView = (scene: Scene, el: Element): boolean => {
  for (
    let at: Element | null = el;
    at && !scene.inChain.has(at);
    at = flatParentOf(at)
  ) {
    const style = styleAt(at);

    if (style.position === "fixed") {
      return viewFixed(at) && !raised(at) && !scrolls(at, style);
    }

    if (drifts(at, style)) {
      return false;
    }
  }

  return false;
};

const cloakOf = (
  scene: Scene,
  el: Element,
  over: boolean
): { at: Element; haze: Haze } | null => {
  let found: { at: Element; haze: Haze } | null = null;

  for (
    let at: Element | null = el;
    at && !scene.inChain.has(at);
    at = flatParentOf(at)
  ) {
    if (!over && scene.above.has(at)) {
      return null;
    }

    const { display, mixBlendMode, opacity } = getComputedStyle(at);
    const alpha = Number(opacity);

    if (
      alpha < (found?.haze.alpha ?? 1) &&
      display !== "contents" &&
      mixBlendMode === "normal" &&
      stirsOf(at, scene.ctx).length === 0
    ) {
      found = { at, haze: { alpha, tones: ANY_TONE } };
    }

    if (raised(at)) {
      break;
    }
  }

  return found;
};

const admitted = (node: Node, scene: Scene): boolean => {
  const cloak = scene.cloaks.get(node.el);

  if (cloak !== undefined) {
    node.haze = cloak;

    return true;
  }

  if (misfit(node, scene)) {
    return false;
  }

  const stirs = scene.inChain.has(node.el)
    ? stirsOf(node.el, scene.ctx)
    : stirringIn(node.el).filter(stirring);
  const odd = unfit(node, scene);

  if (!odd && stirs.length === 0) {
    return true;
  }

  node.haze = hazeFor(node, scene) ?? glowFor(node, scene);

  (node.haze === null ? scene.stirs : scene.hushed).push(...stirs);

  return node.haze !== null || !odd;
};

const veilsFor = (node: Node, scene: Scene): Veil[] | null =>
  scene.cloaks.has(node.el) ? [] : veilsOf(node, scene);

const refuses = (node: Node, scene: Scene): boolean => {
  if (!admitted(node, scene)) {
    return true;
  }

  if (node.haze !== null || dozes(node.el, null, scene.ctx) !== true) {
    return false;
  }

  DOZE.by = node.el;

  return true;
};

const overhangs = (
  el: Element,
  style: CSSStyleDeclaration,
  { lines }: Scene
): boolean => {
  const glass = backdropOf(style);

  if (glass === "none") {
    return false;
  }

  const whole = el.getBoundingClientRect();
  const box = filledBox(el, style, whole);

  if (box === whole) {
    return false;
  }

  const reach = Math.max(0, ...blursOf(glass)) * BLUR_REACH;
  const near = {
    bottom: box.bottom < whole.bottom - EDGE,
    left: box.left > whole.left + EDGE,
    right: box.right < whole.right - EDGE,
    top: box.top > whole.top + EDGE,
  };

  return (
    lines.length === 0 ||
    lines.some(
      (line) =>
        (near.top && line.top - reach < box.top) ||
        (near.bottom && line.bottom + reach > box.bottom) ||
        (near.left && line.left - reach < box.left) ||
        (near.right && line.right + reach > box.right)
    )
  );
};

const notched = (
  el: Element,
  style: CSSStyleDeclaration,
  scene: Scene
): boolean => {
  const { inChain } = scene;

  if (overhangs(el, style, scene)) {
    return true;
  }

  if (
    tagOf(el) !== "fieldset" ||
    !inChain.has(el) ||
    widthOf(style, "top") === 0
  ) {
    return false;
  }

  const legend = legendOf(el);

  return legend !== undefined && inChain.has(legend);
};

const sprouted = (
  scene: Scene,
  el: Element,
  style: CSSStyleDeclaration
): Node | null => {
  const node: Node = {
    adrift: false,
    bare: false,
    clips: [],
    el,
    fore: null,
    group: isolates(el),
    haze: null,
    kids: [],
    media: framed(el),
    pinned: scene.sweep !== null && heldToView(scene, el),
    rect: flatRect(
      filledBox(el, style, el.getBoundingClientRect()),
      scene.frame,
      slipFor(scene, el)
    ),
    style,
    veils: [],
  };
  const veils = veilsFor(node, scene);

  scene.nodes.set(el, node);

  if (veils === null || notched(el, style, scene) || refuses(node, scene)) {
    return null;
  }

  node.veils = veils;

  return node;
};

const planted = (scene: Scene, el: Element): Node | null => {
  const known = scene.nodes.get(el);

  if (known !== undefined) {
    return scene.placed.has(el) ? known : null;
  }

  const style = getComputedStyle(el);
  const node = sprouted(scene, el, style);

  if (node === null) {
    scene.ok = false;

    return null;
  }

  let list = scene.top;
  let free = freeOf(style);

  for (
    let at = el === scene.scope ? null : flatParentOf(el);
    at && !(scene.open && at === scene.scope);
    at = at === scene.scope ? null : flatParentOf(at)
  ) {
    const s = getComputedStyle(at);
    const held = heldBy(free, s);

    if (s.display !== "contents" && isolates(at)) {
      const parent = planted(scene, at);

      if (
        parent === null ||
        (paintsBox(s) && sinksUnder(el, at)) ||
        cutsKid(node, free, parent, s, scene)
      ) {
        scene.ok = false;

        return null;
      }

      list = parent.kids;

      break;
    }

    if (strange(at, scene.ctx)) {
      scene.ok = false;

      return null;
    }

    scene.stirs.push(...stirsOf(at, scene.ctx));

    if (held) {
      if (clipOf(at, s).length > 0) {
        node.clips.unshift(at);
      }

      free = freeOf(s);
    }
  }

  list.push(node);
  layerVeils(node, list);
  scene.placed.add(el);

  return node;
};

const movesIn = (at: Element, { effect }: Animation): boolean => {
  for (
    let el = effect instanceof KeyframeEffect ? effect.target : null;
    el;
    el = flatParentOf(el)
  ) {
    if (el === at) {
      return true;
    }
  }

  return false;
};

const attach = (scene: Scene, el: Element): Node | null => {
  const { ok, stirs } = scene;
  const waits = stirs.length;
  const node = planted(scene, el);
  const exact = node !== null && stirs.length === waits;
  const cloak = exact ? null : cloakOf(scene, el, false);

  if (cloak === null || !ok) {
    return node;
  }

  const { at, haze } = cloak;
  const known = scene.placed.has(at) ? scene.nodes.get(at) : undefined;

  scene.ok = true;

  for (const stir of stirs.splice(waits)) {
    (movesIn(at, stir) ? scene.hushed : stirs).push(stir);
  }

  scene.cloaks.set(at, haze);

  if (known !== undefined) {
    known.haze = haze;

    return known;
  }

  scene.nodes.delete(at);

  return planted(scene, at);
};

const settledUnder = (
  scene: Scene,
  painter: Element,
  resting: boolean
): boolean => {
  for (let at: Element | null = painter; at; at = flatParentOf(at)) {
    if (scene.inChain.has(at)) {
      return true;
    }

    const style = getComputedStyle(at);

    if (resting ? drags(at, style) : drifts(at, style)) {
      return false;
    }
  }

  return false;
};

const strays = (
  scene: Scene,
  el: Element,
  { fixed, resting }: { fixed: boolean; resting: boolean }
): boolean =>
  !settledUnder(scene, el, resting) ||
  (!resting && fixed && el !== scene.scope);

const insideScope = (scene: Scene, painter: Element): boolean => {
  for (
    let at: Element | null = scene.open ? flatParentOf(painter) : painter;
    at;
    at = flatParentOf(at)
  ) {
    if (at === scene.scope) {
      return true;
    }
  }

  return false;
};

const rootOf = (painter: Element): Element => {
  let at = painter;

  for (
    let parent = flatParentOf(at);
    parent !== null && parent.namespaceURI === SVG_NS;
    parent = flatParentOf(at)
  ) {
    at = parent;
  }

  return at;
};

const layerOf = (painter: Element): Element =>
  painter.namespaceURI === SVG_NS ? rootOf(painter) : painter;

const crossed = (facts: Facts): boolean => facts.soft || facts.spin > 0;

const noteFilters = (facts: Facts, value: string): void => {
  let gray = false;

  for (const match of value.matchAll(FILTER)) {
    const { amount = "", name = "" } = match.groups ?? {};
    const scale = amount.includes("%") ? PERCENT : 1;
    const rich = name === "saturate" && !(leadingNumber(amount) * scale <= 1);

    if (gray && name === "saturate") {
      continue;
    }

    gray ||= name === "grayscale" && leadingNumber(amount) * scale >= 1;

    if (name === "blur") {
      facts.blur = Math.max(facts.blur, leadingNumber(amount) || 0);
    }

    facts.spin += rich ? 1 : 0;
    facts.soft ||= SOFT.has(name) || (name === "saturate" && !rich);
    facts.flip ||= name === "invert";
    facts.twist ||= name === "hue-rotate";
  }
};

const listOf = (style: CSSStyleDeclaration, name: string): string[] =>
  split(
    name === "background-attachment"
      ? attachedOf(style)
      : style.getPropertyValue(name)
  );

const layerAt = (
  lists: readonly (readonly string[])[],
  image: string,
  at: number
): Layer => {
  const [x, y, size, repeat, origin, clip, attachment] = lists.map(
    (list) => list[at % list.length] ?? ""
  );

  return {
    attachment: attachment ?? "",
    clip: clip ?? "",
    image,
    origin: origin ?? "",
    repeat: repeat ?? "",
    size: size ?? "",
    x: x ?? "",
    y: y ?? "",
  };
};

const LAYER_LISTS = [
  "background-position-x",
  "background-position-y",
  "background-size",
  "background-repeat",
  "background-origin",
  "background-clip",
  "background-attachment",
] as const;

const inlined = (layer: string): string | null => {
  const url = soleUrl(layer);

  return url !== undefined && hasPrefix(url, "data:") ? url : null;
};

const peakAt = (url: string): number => {
  const drawing = drawingAt(url);

  return (drawing?.blur ?? 0) > 0 ? 1 : (drawing?.strength ?? 1);
};

const strengthAt = (layer: string): number => {
  const url = inlined(layer);

  return url === null ? 1 : peakAt(url);
};

const MIX = "color-mix(in srgb,var(--u) 50%,transparent)";

const unknownAt = (strength: number): string => {
  const tone =
    strength < 1 && CSS.supports("color", MIX)
      ? MIX.replace("50", String(strength * 100))
      : "var(--u)";

  return `linear-gradient(${tone},${tone})`;
};

const RESTS_INSIDE = /^(?:[\d.]+px|-?[\d.]+%|calc\(100% - [\d.]+px\))$/u;

const FITTED = new Set(["auto", "contain", "cover"]);

const slipsOut = (repeat: string, place: string): boolean =>
  repeat === "space" || !RESTS_INSIDE.test(place);

const unmeasured = (layer: Layer, image: string): Layer => {
  if (layer.attachment !== "scroll") {
    return {
      ...layer,
      image,
      repeat: "repeat",
      size: "auto",
      x: "0%",
      y: "0%",
    };
  }

  const [wide = "auto", tall = "auto"] = layer.size.split(" ");
  const [across = "", down = across] = layer.repeat.split(" ");
  const both = wide === "cover" || wide === "contain";

  return {
    ...layer,
    image,
    x: FITTED.has(wide) && slipsOut(across, layer.x) ? "0%" : layer.x,
    y: (both || FITTED.has(tall)) && slipsOut(down, layer.y) ? "0%" : layer.y,
  };
};

const layersOf = (
  node: Pick<Node, "bare" | "style">,
  facts: Facts,
  color: boolean,
  lift: ((layer: Layer) => Layer | null) | null = null
): string[] => {
  const { style } = node;
  const image = style.backgroundImage;
  const decl: string[] = [];

  if (node.bare) {
    return decl;
  }

  if (color) {
    decl.push(`background-color:${style.backgroundColor}`);
  }

  if (image === "none") {
    if (style.backgroundClip !== "border-box") {
      decl.push(`background-clip:${style.backgroundClip}`);
    }

    return decl;
  }

  const lists = LAYER_LISTS.map((name) => listOf(style, name));
  let placed = false;
  const layers = split(image).map((value, at) => {
    const layer = layerAt(lists, value, at);

    if (noImage(value) || zeroSized(layer.size)) {
      return { ...layer, image: "none" };
    }

    if (
      value === "none" ||
      ((GRADIENT_LAYER.test(value) || PAINTED_GRADIENT.test(value)) &&
        layer.attachment === "scroll")
    ) {
      return layer;
    }

    const shown = lift === null ? null : lift(layer);

    if (shown !== null) {
      placed = true;

      return shown;
    }

    facts.unknown += 1;
    facts.foreign += 1;
    placed = true;

    return unmeasured(layer, unknownAt(strengthAt(value)));
  });

  for (const mode of split(style.backgroundBlendMode)) {
    facts.harsh ||= !MONOTONE.has(mode);
  }

  decl.push(`background-image:${layers.map((layer) => layer.image).join(",")}`);

  if (placed) {
    decl.push(
      `background-position-x:${layers.map((layer) => layer.x).join(",")}`,
      `background-position-y:${layers.map((layer) => layer.y).join(",")}`,
      `background-size:${layers.map((layer) => layer.size).join(",")}`,
      `background-repeat:${layers.map((layer) => layer.repeat).join(",")}`,
      `background-origin:${layers.map((layer) => layer.origin).join(",")}`,
      `background-clip:${layers.map((layer) => layer.clip).join(",")}`
    );
  } else {
    for (const name of ["position", "size", "repeat", "origin", "clip"]) {
      decl.push(
        `background-${name}:${style.getPropertyValue(`background-${name}`)}`
      );
    }
  }

  if (style.backgroundBlendMode !== "normal") {
    decl.push(`background-blend-mode:${style.backgroundBlendMode}`);
  }

  return decl;
};

const tagged = (decl: readonly string[], inner: string): string =>
  `<div style="${escaped(decl.join(";"))}">${inner}</div>`;

const radiiOf = (style: CSSStyleDeclaration): string[] =>
  CORNERS.flatMap((corner) => {
    const radius = style.getPropertyValue(`border-${corner}-radius`);

    if (radius === "0px") {
      return [];
    }

    const shape = cornerOf(style, corner);

    return [
      `border-${corner}-radius:${radius}`,
      ...(ROUND.test(shape) ? [] : [`corner-${corner}-shape:${shape}`]),
    ];
  });

const edgesOf = (style: CSSStyleDeclaration, clear: boolean): string[] => {
  const decl: string[] = [];

  for (const side of SIDES) {
    const width = widthOf(style, side);

    if (width > 0) {
      decl.push(
        `border-${side}-width:${width}px`,
        `border-${side}-style:${
          clear ? "solid" : style.getPropertyValue(`border-${side}-style`)
        }`,
        `border-${side}-color:${
          clear ? "transparent" : style.getPropertyValue(`border-${side}-color`)
        }`
      );
    }
  }

  return [...decl, ...radiiOf(style)];
};

const placedAt = (rect: DOMRect, origin: Point): string[] => [
  "position:absolute",
  "box-sizing:border-box",
  `left:${rect.left - origin.x}px`,
  `top:${rect.top - origin.y}px`,
  `width:${rect.width}px`,
  `height:${rect.height}px`,
];

const innerOf = (rect: DOMRect, style: CSSStyleDeclaration): Point => ({
  x: rect.left + widthOf(style, "left"),
  y: rect.top + widthOf(style, "top"),
});

const groupDecl = (
  style: CSSStyleDeclaration,
  facts: Facts,
  { idle, lit, open }: { idle: boolean; lit: boolean; open: boolean }
): string[] => {
  const decl = open ? [] : ["isolation:isolate"];
  const gate = !idle && oddMask(style);

  if (gate) {
    decl.push(`opacity:calc(var(--k) * ${lit ? "1" : style.opacity})`);
    facts.masks += 1;
  } else if (style.opacity !== "1" && !lit) {
    decl.push(`opacity:${style.opacity}`);
  }

  if (!inertFilter(style.filter)) {
    decl.push(`filter:${style.filter}`);
    noteFilters(facts, style.filter);
  }

  if (style.mixBlendMode !== "normal") {
    decl.push(`mix-blend-mode:${style.mixBlendMode}`);
    facts.harsh ||= !MONOTONE.has(style.mixBlendMode);
    facts.mixed = true;
  }

  if (style.clipPath !== "none") {
    decl.push(`clip-path:${style.clipPath}`);
  }

  if (masked(style) && !gate && !idle) {
    for (const name of MASKS) {
      const value = maskOf(style, name);

      decl.push(`${name}:${value}`, `-webkit-${name}:${value}`);
    }
  }

  return decl;
};

const frostOf = (
  style: CSSStyleDeclaration,
  facts: Facts,
  own: boolean
): string => {
  const kept = own ? backdropOf(style).replace(BLUR, "").trim() : "";

  if (kept !== "") {
    noteFilters(facts, kept);
  }

  if (kept !== "" || !own) {
    facts.unknown += 1;
  }

  facts.foreign += own ? 0 : 1;

  return tagged(
    [
      "position:absolute",
      "left:0",
      "top:0",
      "width:100%",
      "height:100%",
      "visibility:visible",
      "background:var(--u)",
      ...radiiOf(style),
      ...(kept === "" ? [] : [`filter:${kept}`]),
    ],
    ""
  );
};

const UNKNOWN = `<div style="position:absolute;left:-${FAR}px;top:-${FAR}px;width:${FAR * 3}px;height:${FAR * 3}px;visibility:visible;background:var(--u)"></div>`;

const ROOT_GROUP =
  "position:absolute;left:0;top:0;width:100%;height:100%;isolation:isolate";

const INK = `<div style="position:absolute;left:-${FAR}px;top:-${FAR}px;width:${FAR * 3}px;height:${FAR * 3}px;visibility:visible;background:var(--i)"></div>`;

const wakeOf = ({ ctx, el }: Scene): (() => void) => {
  const asked = new WeakRef(ctx);

  return () => {
    const live = asked.deref();

    if (live !== undefined) {
      nudged(el, live);
    }
  };
};

const spillFrom = (from: Element, scene: Scene): number => {
  let spill = 0;

  for (
    let at: Element | null = from;
    at !== null && !scene.inChain.has(at);
    at = flatParentOf(at)
  ) {
    for (const radius of blursOf(styleAt(at).filter)) {
      spill += radius * BLUR_REACH;
    }
  }

  return spill;
};

type Reading = { narrow: number; reach: Box };

const readingFor = (from: Element, box: Box, scene: Scene): Reading | null => {
  const spill = scene.raw || scene.frame !== null ? 0 : spillFrom(from, scene);

  if (spill === 0) {
    return { narrow: 1, reach: scene.reach };
  }

  const wide = grown(scene.reach, Math.ceil(spill));
  const width =
    Math.min(wide.left + wide.width, box.left + box.width) -
    Math.max(wide.left, box.left);
  const height =
    Math.min(wide.top + wide.height, box.top + box.height) -
    Math.max(wide.top, box.top);

  return width > 0 && height > 0 && width * height > MAX_WHOLE
    ? null
    : { narrow: 0, reach: wide };
};

const UNDERLAY =
  '<div style="position:absolute;left:0;top:0;right:0;bottom:0;visibility:visible;background:var(--w)"></div>';

const blurred = (style: CSSStyleDeclaration): boolean =>
  blursOf(style.filter).some((radius) => radius > 0);

const isDrawing = (el: Element): boolean =>
  isPicture(el) &&
  el.complete &&
  el.currentSrc !== "" &&
  stillAt(el.currentSrc) === false;

const wholeIn = (
  el: Element,
  style: CSSStyleDeclaration,
  rect: DOMRect,
  wake: () => void
): Whole | "blank" | "loading" | "sampling" | null => {
  const laid = tilted(style) ? tiltOf(style, rect)?.box : rect;

  if (
    laid === undefined ||
    (laid.width * laid.height > MAX_WHOLE && !isDrawing(el))
  ) {
    return null;
  }

  const box = {
    height: laid.height,
    left: laid.left,
    top: laid.top,
    width: laid.width,
  };

  const left = Math.floor(box.left);
  const top = Math.floor(box.top);
  const reach = {
    height: Math.ceil(box.top + box.height) - top,
    left,
    top,
    width: Math.ceil(box.left + box.width) - left,
  };
  const shown = pictureIn(el, box, style, reach, wake);

  return shown === null || typeof shown === "string"
    ? shown
    : { box, reach, whole: shown };
};

const edgesOfBox = (style: CSSStyleDeclaration): number[] =>
  SIDES.map(
    (side) =>
      widthOf(style, side) +
      (leadingNumber(style.getPropertyValue(`padding-${side}`)) || 0)
  );

const contentBox = (rect: DOMRect, style: CSSStyleDeclaration): Box => {
  const [top = 0, right = 0, bottom = 0, left = 0] = edgesOfBox(style);

  return {
    height: rect.height - top - bottom,
    left: rect.left + left,
    top: rect.top + top,
    width: rect.width - left - right,
  };
};

const SCALED_FITS: ReadonlySet<string> = new Set(["contain", "cover", "fill"]);

const BY_SHARE = /^-?[\d.]+% -?[\d.]+%$/u;

const growsFlat = ({ el, fore, style }: Node): boolean =>
  fore === null &&
  tagOf(el) === "img" &&
  tilted(style) &&
  !isDrawing(el) &&
  filtersOf(style.filter).every((name) => TONAL.has(name)) &&
  style.clipPath === "none" &&
  !masked(style) &&
  style.backgroundImage === "none" &&
  poseOf(style)?.turn === 0 &&
  SCALED_FITS.has(style.objectFit) &&
  BY_SHARE.test(style.objectPosition) &&
  !visibleShadow(style.boxShadow) &&
  !outlines(style) &&
  radiiOf(style).length === 0 &&
  edgesOfBox(style).every((edge) => edge === 0);

type Shown = Picture | Drawn | Whole | "blank" | "loading" | "sampling" | null;

const shownIn = (node: Node, scene: Scene, reach: Box): Shown => {
  const { el, rect, style } = node;
  const padded = SIDES.some(
    (side) => style.getPropertyValue(`padding-${side}`) !== "0px"
  );
  const box = contentBox(rect, style);

  if (padded && radiiOf(style).length > 0) {
    return null;
  }

  if (
    tagOf(el) === "img" &&
    (blurred(style) || (tilted(style) && !growsFlat(node)))
  ) {
    return (blurred(style) || isDrawing(el)) &&
      edgesOfBox(style).every((edge) => edge === 0)
      ? wholeIn(el, style, rect, wakeOf(scene))
      : null;
  }

  if (el instanceof HTMLCanvasElement) {
    return framesIn(el, { box, reach, style }, scene.el, wakeOf(scene));
  }

  if (el instanceof HTMLVideoElement) {
    return reelIn(el, { box, reach, style }, scene.el, wakeOf(scene));
  }

  return tagOf(el) === "img"
    ? pictureIn(el, box, style, reach, wakeOf(scene))
    : null;
};

const drawing = (
  vector: Vector,
  rect: DOMRect,
  style: CSSStyleDeclaration
): string => {
  const [top, right, bottom, left] = SIDES.map(
    (side) =>
      widthOf(style, side) +
      (leadingNumber(style.getPropertyValue(`padding-${side}`)) || 0)
  );
  const pad = SIDES.map(
    (side) => leadingNumber(style.getPropertyValue(`padding-${side}`)) || 0
  );

  return `<svg xmlns="${SVG_NS}"${vector.attrs}${styled([
    "position:absolute",
    "display:block",
    `overflow:${wideOpen(style) ? "visible" : "hidden"}`,
    `left:${pad[3] ?? 0}px`,
    `top:${pad[0] ?? 0}px`,
    `width:${rect.width - (left ?? 0) - (right ?? 0)}px`,
    `height:${rect.height - (top ?? 0) - (bottom ?? 0)}px`,
  ])}>${vector.body}</svg>`;
};

const contentOf = (
  node: Node,
  scene: Scene,
  facts: Facts,
  picture: Picture | null,
  { narrow, reach }: Reading
): string => {
  const { el, rect, style } = node;
  const vector = el.namespaceURI === SVG_NS ? vectorOf(node, scene) : null;

  if (vector !== null) {
    facts.unknown += vector.blanks;
    facts.foreign += vector.blanks;

    return drawing(vector, tiltIn(node, scene)?.box ?? rect, style);
  }

  facts.unknown += 1;

  if (picture === null) {
    facts.foreign += 1;

    return '<div style="position:absolute;left:0;top:0;right:0;bottom:0;visibility:visible;background:var(--u)"></div>';
  }

  const inside = innerOf(rect, style);

  facts.sheer ||= picture.open === true;
  facts.narrow += narrow;
  facts.pictures.push(picture);

  return `${picture.sheer ? "" : UNDERLAY}<div style="position:absolute;left:${picture.box.left + reach.left - inside.x}px;top:${picture.box.top + reach.top - inside.y}px;width:${picture.box.width}px;height:${picture.box.height}px;overflow:hidden"><div style="position:absolute;left:${picture.left - picture.box.left}px;top:${picture.top - picture.box.top}px;width:${picture.width}px;height:${picture.height}px;visibility:visible;background:var(--p${facts.pictures.length - 1}) 0 0/100% 100% no-repeat"></div></div>`;
};

const smear = (
  { el, style }: Pick<Node, "el" | "style">,
  scene: Scene,
  facts: Facts,
  { blur, strength, stretch }: Pick<Drawn, "blur" | "strength" | "stretch">
): void => {
  if (blur > 0) {
    facts.mist = Math.max(
      facts.mist,
      blur * stretch * (scene.frame?.zoom ?? 1)
    );

    facts.smear = Math.max(
      facts.smear,
      strength * Number(style.opacity) * shownThrough(scene, el)
    );
  }
};

const drawnOf = (
  { el, rect, style }: Node,
  scene: Scene,
  facts: Facts,
  { blur, box, data, position, size, strength, stretch }: Drawn
): string => {
  const inside = innerOf(rect, style);

  smear({ el, style }, scene, facts, { blur, strength, stretch });

  return `<div style="${escaped(
    [
      "position:absolute",
      `left:${box.left - inside.x}px`,
      `top:${box.top - inside.y}px`,
      `width:${box.width}px`,
      `height:${box.height}px`,
      "visibility:visible",
      `background:url('${data}') ${position}/${size} no-repeat`,
    ].join(";")
  )}"></div>`;
};

const evenOf = (
  node: Node,
  scene: Scene,
  facts: Facts,
  { box, reach, whole }: Whole
): string => {
  const inside = innerOf(node.rect, node.style);

  if ("data" in whole) {
    return drawnOf(node, scene, facts, {
      ...whole,
      box: { ...box, left: inside.x, top: inside.y },
      stretch: whole.stretch * (tiltIn(node, scene)?.stretch ?? 1),
    });
  }

  facts.unknown += 1;
  facts.even += 1;
  facts.sheer ||= whole.open === true;
  facts.pictures.push(whole);

  return `<div style="position:absolute;left:${reach.left + whole.left - box.left}px;top:${reach.top + whole.top - box.top}px;width:${whole.width}px;height:${whole.height}px;visibility:visible;background:var(--p${facts.pictures.length - 1}) 0 0/100% 100% no-repeat"></div>`;
};

const mediaOf = (
  node: Node,
  scene: Scene,
  facts: Facts,
  decl: string[]
): string => {
  const own = { narrow: 1, reach: scene.reach };
  const reading =
    tagOf(node.el) === "img" ? readingFor(node.el, node.rect, scene) : own;
  const shown = reading && shownIn(node, scene, reading.reach);

  rove(facts, roversOver(node.el, scene.el));

  if (shown === "loading" || shown === "blank") {
    facts.loading = true;
    scene.loads.push(node.el);
  }

  if (shown === "blank") {
    facts.blank = true;

    return "";
  }

  facts.sampling ||= shown === "sampling";

  if (shown !== null && typeof shown !== "string" && "whole" in shown) {
    decl.push("overflow:hidden");

    return evenOf(node, scene, facts, shown);
  }

  if (shown !== null && typeof shown !== "string" && "data" in shown) {
    decl.push("overflow:hidden");

    return drawnOf(node, scene, facts, shown);
  }

  const picture = typeof shown === "string" ? null : shown;

  if (picture !== null) {
    decl.push("overflow:hidden");
  }

  return contentOf(node, scene, facts, picture, reading ?? own);
};

const POLL_MS = 250;

const POLLING = new WeakSet<Element>();

const pollFor = (scene: Scene): void => {
  const { el } = scene;

  if (POLLING.has(el)) {
    return;
  }

  const wake = wakeOf(scene);

  POLLING.add(el);

  setTimeout(() => {
    POLLING.delete(el);
    wake();
  }, POLL_MS);
};

const liftable = (node: Node, scene: Scene): boolean =>
  scene.frame === null &&
  !tilted(node.style) &&
  (node.style.display !== "inline" || node.el.getClientRects().length === 1);

const lifterOf =
  (node: Node, scene: Scene, facts: Facts, drawn: DOMRect) =>
  (layer: Layer): Layer | null => {
    const { el, rect, style } = node;
    const reading = scene.raw
      ? { narrow: 1, reach: viewOf() }
      : readingFor(el, drawn, scene);
    const { narrow, reach } = reading ?? { narrow: 1, reach: scene.reach };
    const url = soleUrl(layer.image);
    const read = layer.attachment === "scroll" ? url : undefined;

    if (url !== null && url !== undefined) {
      rove(facts, roversOver(el, scene.el));
    }

    const vector = read === undefined ? null : vectorAt(read);

    if (vector !== null) {
      smear(node, scene, facts, {
        blur: vector.blur,
        strength: vector.strength,
        stretch: stretchOf(vector, layer.size, rect),
      });

      return { ...layer, image: `url("${vector.data}")` };
    }

    const shown =
      reading &&
      backdropIn(
        el,
        layer,
        { reach, rect, spread: drawn !== rect, style },
        wakeOf(scene)
      );

    if (shown === "absent") {
      return { ...layer, image: "none" };
    }

    if (shown === null || typeof shown === "string" || !("token" in shown)) {
      const data = inlined(layer.image);

      facts.loading ||= data !== null && awaited(scene, data);

      if (shown !== null) {
        waitsFor(scene, facts, shown);

        return null;
      }

      const grain = read === undefined ? null : grainAt(scene, el, read, facts);

      if (grain === null) {
        return null;
      }

      facts.unknown += 1;
      facts.foreign += 1;

      return unmeasured(layer, unknownAt(grain.alpha));
    }

    facts.unknown += 1;
    facts.narrow += narrow;
    facts.sheer ||= shown.open === true;
    facts.pictures.push(shown);

    return {
      ...layer,
      image: `var(--p${facts.pictures.length - 1})`,
      origin: "border-box",
      repeat: "no-repeat",
      size: `${shown.width}px ${shown.height}px`,
      x: `${shown.left + reach.left - drawn.left}px`,
      y: `${shown.top + reach.top - drawn.top}px`,
    };
  };

const columnUnder = ({ el, style }: Node, scene: Scene): string[] => {
  const column = columnFill(el, scene.ctx);
  const own = parseColor(style.backgroundColor);

  if (column === null || column.a === 0 || own === null) {
    return [];
  }

  const { a, b, g, r } = blend(own.rgba, column);

  return [`background-color:color(srgb ${r} ${g} ${b} / ${a})`];
};

const skinOf = (node: Node, facts: Facts, scene: Scene): string[] => {
  const { style } = node;

  if (!node.bare && scalesPaint(style)) {
    wakeOnSwell(node.el, scene.el, scene.ctx);
  }

  const decl = [
    ...layersOf(
      node,
      facts,
      true,
      liftable(node, scene) ? lifterOf(node, scene, facts, node.rect) : null
    ),
    ...edgesOf(style, false),
    ...columnUnder(node, scene),
    `color:${style.color}`,
    `visibility:${style.visibility === "visible" ? "visible" : "hidden"}`,
  ];

  facts.wide ||= paintsOf(style).some(vivid);

  if (visibleShadow(style.boxShadow)) {
    facts.haze = Math.min(facts.haze + hazy(style.boxShadow), 1);
    decl.push(`box-shadow:${style.boxShadow}`);
  }

  for (const side of SIDES) {
    const padding = style.getPropertyValue(`padding-${side}`);

    if (padding !== "0px") {
      decl.push(`padding-${side}:${padding}`);
    }
  }

  return decl;
};

const painterOf = ({ el, fore, style }: Node): Painter => ({
  el,
  fore: fore === null ? null : { last: fore.last, style },
});

const ordered = (kids: Node[]): Node[] =>
  kids.toSorted((a, b) => {
    if (a === b) {
      return 0;
    }

    return beforeEither(painterOf(a), painterOf(b)) ? -1 : 1;
  });

const topped = (scene: Scene, node: Node): boolean =>
  (node.fore === null ? scene.above.has(node.el) : node.fore.over) ||
  node.kids.some((kid) => topped(scene, kid));

const layered = (
  scene: Scene,
  kids: Node[],
  inked: boolean
): { under: Node[]; upper: Node[] } => {
  const sorted = ordered(kids);
  const upper = inked ? sorted.filter((kid) => topped(scene, kid)) : [];

  return { under: sorted.filter((kid) => !upper.includes(kid)), upper };
};

const strengthOf = ({ kids, media, style, veils }: Node): number => {
  const plain =
    kids.length === 0 &&
    veils.length === 0 &&
    !media &&
    !bordered(style) &&
    !visibleShadow(style.boxShadow);
  const tones = [
    style.backgroundColor,
    ...(style.backgroundImage.match(COLOR_TOKEN) ?? []),
  ];

  return Number(style.opacity) * (plain ? Math.max(...tones.map(alphaOf)) : 1);
};

const tiltIn = (node: Node, scene: Scene): Tilt | null => {
  const { fore, rect, style } = node;

  if (scene.frame !== null || !tilted(style) || growsFlat(node)) {
    return null;
  }

  return fore === null ? tiltOf(style, rect) : foreTilt(style, rect);
};

const RADII = /^(?<x>[\d.]+)(?<xu>px|%)(?: (?<y>[\d.]+)(?<yu>px|%))?$/u;

const radiusOf = (value: string, box: Box): Point | null => {
  const found = RADII.exec(value)?.groups;

  if (found === undefined) {
    return null;
  }

  const x = Number(found.x);
  const y = Number(found.y ?? found.x);

  return {
    x: found.xu === "%" ? (x * box.width) / 100 : x,
    y: (found.yu ?? found.xu) === "%" ? (y * box.height) / 100 : y,
  };
};

const roundHolds = (
  style: CSSStyleDeclaration,
  rect: DOMRect,
  inner: Box
): boolean =>
  CORNERS.every((corner) => {
    const radius = radiusOf(
      style.getPropertyValue(`border-${corner}-radius`),
      rect
    );

    if (radius === null) {
      return false;
    }

    if (radius.x === 0 || radius.y === 0) {
      return true;
    }

    const right = hasSuffix(corner, "right");
    const bottom = hasPrefix(corner, "bottom");
    const x = right ? inner.left + inner.width : inner.left;
    const y = bottom ? inner.top + inner.height : inner.top;
    const cx = right ? rect.right - radius.x : rect.left + radius.x;
    const cy = bottom ? rect.bottom - radius.y : rect.top + radius.y;
    const dx = right ? Math.max(0, x - cx) : Math.max(0, cx - x);
    const dy = bottom ? Math.max(0, y - cy) : Math.max(0, cy - y);

    return (dx / radius.x) ** 2 + (dy / radius.y) ** 2 <= 1;
  });

const sheetOver = (scene: Scene, el: Element, under: Element): number => {
  const style = getComputedStyle(el);

  if (
    holdsFlat(el, under) ||
    style.backgroundClip !== "border-box" ||
    style.mixBlendMode !== "normal" ||
    backdropOf(style) !== "none" ||
    !inertFilter(style.filter) ||
    !paintsBefore(under, el)
  ) {
    return 0;
  }

  const rect = flatRect(
    el.getBoundingClientRect(),
    scene.frame,
    slipFor(scene, el)
  );

  if (!within(scene.reach, rect) || !roundHolds(style, rect, scene.reach)) {
    return 0;
  }

  let shown = alphaOf(style.backgroundColor);

  for (
    let at: Element | null = el;
    at !== null && !holdsFlat(at, under);
    at = flatParentOf(at)
  ) {
    shown *= Number(getComputedStyle(at).opacity);
  }

  return shown;
};

const shownThrough = (scene: Scene, el: Element): number =>
  scene.chain.reduce((left, at) => left * (1 - sheetOver(scene, at, el)), 1);

const smudge = (
  node: Node,
  facts: Facts,
  scene: Scene,
  { known, stretch }: { known: number; stretch: number }
): void => {
  const blurs = blursOf(node.style.filter).filter((radius) => radius > 0);

  if (blurs.length > 0) {
    facts.smear = Math.max(
      facts.smear,
      strengthOf(node) * shownThrough(scene, node.el)
    );

    facts.blur =
      facts.narrow > known
        ? Number.POSITIVE_INFINITY
        : Math.max(facts.blur, ...blurs.map((radius) => radius * stretch));
  }
};

type Burst = { pool: Tiles | null; turn: number };

type Sweep = {
  key: string;
  last: string;
  still: number;
  since: number;
  tries: number;
  state: "sampling" | "done" | "failed";
  burst: Burst;
  merged: boolean;
  tiles: Tiles | null;
  slack: number;
  wakes: Map<Element, () => void>;
  shown: WeakMap<Element, { at: string; picture: Picture | null }>;
};

type Tone = readonly [number, number, number];

const GATES: readonly string[] = [";--k:0", ";--k:1"];

type Look = "high" | "low";

type Turn = { gate: string; look: Look };

type Plate = {
  body: string;
  pictures: readonly Picture[];
  floor: Tone | null;
  passes: readonly Turn[];
};

const passesFor = ({ masks, pictures }: Facts): Turn[] => {
  const looks: readonly Look[] = pictures.some(({ high, low }) => high !== low)
    ? ["low", "high"]
    : ["low"];

  return (masks > 0 ? GATES : [""]).flatMap((gate) =>
    looks.map((look) => ({ gate, look }))
  );
};

const SWEEPS = new WeakMap<Element, Map<string, Sweep>>();

const SWEEPING = { count: 0 };

const SWEPT_IDLE: (() => void)[] = [];

const viewOf = (): Box => {
  const { clientHeight, clientWidth } = DOC.view(document);

  return {
    height: clientHeight,
    left: 0,
    top: 0,
    width: clientWidth,
  };
};

const sweepShot = async (
  plate: Plate,
  view: Box,
  snap: Snap,
  pass: Turn,
  top = 0
): Promise<Snap | "skewed" | null> => {
  const { body, pictures } = plate;
  const rows =
    Math.floor(
      Math.min(
        MAX_TALL,
        MAX_ATLAS /
          Math.max(view.width, STRIP * (PROBES.length + CHECKS.length))
      ) / 2
    ) - STRIP;

  if (rows < 1) {
    return null;
  }

  const win = {
    height: Math.min(rows, view.height - top),
    left: 0,
    top: 0,
    width: view.width,
  };
  const cells = ["#000", "#fff"].map((fill) => ({
    body: `<div style="position:absolute;left:0;top:${-top}px;width:${view.width}px;height:${view.height}px">${body}</div>`,
    mapped: false,
    vars: `--u:${fill};--w:${fill}${pictures.map((picture, n) => `;--p${n}:url('${picture[pass.look]}')`).join("")}${pass.gate}`,
    win,
    y: 0,
  }));
  const shot = await raster(cells);

  if (shot === null || shot === "skewed") {
    return shot;
  }

  for (const [at, cell] of indexed(cells)) {
    const into = at === 0 ? snap.black : snap.white;

    for (let row = 0; row < win.height; row += 1) {
      const from = (cell.y + row) * shot.width * 4;

      into.set(
        shot.data.subarray(from, from + view.width * 4),
        (top + row) * view.width * 4
      );
    }
  }

  return top + rows < view.height
    ? await sweepShot(plate, view, snap, pass, top + rows)
    : snap;
};

const sweepDone = (sweep: Sweep, tiles: Tiles | null): void => {
  const { burst } = sweep;

  sweep.tiles = tiles;

  if (tiles !== null) {
    burst.pool =
      burst.pool === null ? tiles : (pooled(burst.pool, tiles) ?? tiles);

    burst.turn += 1;
  }

  sweep.state = tiles === null ? "failed" : "done";
  SWEEPING.count -= 1;

  for (const [text, wake] of sweep.wakes) {
    if (text.isConnected) {
      wake();
    }
  }

  sweep.wakes.clear();

  if (SWEEPING.count === 0) {
    for (const idle of SWEPT_IDLE.splice(0)) {
      idle();
    }
  }
};

const floored = (tiles: Tiles, tone: Tone | null): Tiles => {
  if (tone === null) {
    return tiles;
  }

  const at = (index: number): number => tone[index % 3] ?? 0;

  return {
    ...tiles,
    high: tiles.high.map((value, index) => Math.max(value, at(index))),
    low: tiles.low.map((value, index) => Math.min(value, at(index))),
    over: tiles.over.map((value, index) => Math.max(value, at(index))),
    under: tiles.under.map((value, index) => Math.min(value, at(index))),
  };
};

const passTiles = async (
  plate: Plate,
  view: Box,
  pass: Turn
): Promise<Tiles | null> => {
  const size = view.width * view.height * 4;
  const snap = await sweepShot(
    plate,
    view,
    {
      black: new Uint8ClampedArray(size),
      span: { x0: 0, x1: view.width, y0: 0, y1: view.height },
      white: new Uint8ClampedArray(size),
    },
    pass
  );

  STATE.broken ||= snap === "skewed";

  return snap === null || snap === "skewed"
    ? null
    : floored(tilesOf(snap), plate.floor);
};

const plateTiles = async (
  plate: Plate,
  view: Box,
  pending: readonly Turn[],
  pool: Tiles | null
): Promise<Tiles | null> => {
  const [pass, ...rest] = pending;

  if (pass === undefined) {
    return pool;
  }

  const tiles = await passTiles(plate, view, pass);

  if (tiles === null) {
    return null;
  }

  const next = pool === null ? tiles : pooled(pool, tiles);

  return next === null ? null : await plateTiles(plate, view, rest, next);
};

const sweepRun = async (
  sweep: Sweep,
  plate: Plate,
  facts: Facts,
  view: Box
): Promise<void> => {
  const release = holdRechecks();
  let tiles: Tiles | null = null;

  SWEEPING.count += 1;

  try {
    const limit = facts.blur > 0 ? await softLimit() : 0;

    tiles = crisp(facts, 1, limit)
      ? await plateTiles(plate, view, plate.passes, null)
      : null;
  } catch {
    tiles = null;
  }

  release();
  sweepDone(sweep, tiles);
};

const HALF = 0.5;

const mediaIn = (node: Node): boolean =>
  node.media || node.kids.some((kid) => mediaIn(kid));

const clipsHold = (node: Node): boolean => {
  const box = node.el.getBoundingClientRect();

  return node.clips.every((clipper) => {
    const style = getComputedStyle(clipper);
    const rect = clipper.getBoundingClientRect();
    const left = rect.left + clipper.clientLeft;
    const top = rect.top + clipper.clientTop;

    return (
      radiiOf(style).length === 0 &&
      box.left >= left - HALF &&
      box.top >= top - HALF &&
      box.right <= left + clipper.clientWidth + HALF &&
      box.bottom <= top + clipper.clientHeight + HALF
    );
  });
};

const viewBox = (el: Element): Box => {
  const { height, left, top, width } = el.getBoundingClientRect();

  return { height, left, top, width };
};

const sweepKey = (node: Node): string => {
  if (node.fore === null) {
    return "";
  }

  return node.fore.last ? "after" : "before";
};

const overAll = (run: Sweep): Sweep => {
  run.merged ||= run.state !== "sampling";

  return run;
};

const runFor = (
  node: Node,
  scene: Scene,
  plate: Plate,
  facts: Facts
): Sweep | null => {
  const view = viewOf();
  const key = hashOf(
    `${plate.body}|${plate.pictures.map((picture) => picture.token).join(",")}|${plate.floor?.join(",") ?? ""}|${view.width},${view.height}`
  );
  const all = SWEEPS.get(node.el) ?? new Map<string, Sweep>();
  const slot = sweepKey(node);
  const last = all.get(slot);

  if (last?.key === key && !last.merged) {
    return last;
  }

  const now = performance.now();
  const spent = last !== undefined && last.tries > RESTLESS_TRIES;

  if (spent && last.last !== key) {
    last.last = key;
    last.still = now;
  }

  if (spent && now - last.still < RESTLESS_MS) {
    nudge(scene.el, scene.ctx);

    return now - last.since > RESTLESS_HOLD ? null : overAll(last);
  }

  const fresh = last === undefined || spent || now - last.since > RESTLESS_MS;
  const run: Sweep = {
    key,
    burst: fresh ? { pool: null, turn: 0 } : last.burst,
    last: key,
    merged: false,
    shown: new WeakMap(),
    since: fresh ? now : last.since,
    slack: slackOf(facts),
    state: "sampling",
    still: now,
    tiles: null,
    tries: fresh ? 1 : last.tries + 1,
    wakes: new Map(),
  };

  all.set(slot, run);
  SWEEPS.set(node.el, all);

  void sweepRun(run, { ...plate, body: UNKNOWN + plate.body }, facts, view);

  return run;
};

const sweptShades = (run: Sweep, text: Element, sweep: Box): Picture | null => {
  const tiles = run.merged ? run.burst.pool : run.tiles;
  const at = `${sweep.left},${sweep.top},${sweep.width},${sweep.height}|${run.merged ? run.burst.turn : ""}`;
  const known = run.shown.get(text);

  if (known?.at === at) {
    return known.picture;
  }

  const shades = tiles === null ? null : shadesIn(tiles, sweep, run.slack);
  const picture =
    shades === null
      ? null
      : {
          ...sweep,
          bounds: null,
          box: sweep,
          high: shades[1],
          low: shades[0],
          sheer: true,
          token: `${run.key}|${run.since}|${run.tries}|${at}`,
        };

  run.shown.set(text, { at, picture });

  return picture;
};

const fading = (el: Element, style: CSSStyleDeclaration): boolean =>
  (el instanceof HTMLElement &&
    el.style.opacity !== "" &&
    style.opacity !== "1") ||
  style.willChange.split(",").some((name) => name.trim() === "opacity");

const toneOf = (owner: Element): Tone | null => {
  const style = getComputedStyle(owner);
  const color = parseColor(style.backgroundColor);

  if (
    color === null ||
    color.outOfGamut ||
    color.rgba.a !== 1 ||
    style.backgroundImage !== "none" ||
    bordered(style) ||
    visibleShadow(style.boxShadow)
  ) {
    return null;
  }

  const { b, g, r } = color.rgba;

  return [Math.round(r * BYTE), Math.round(g * BYTE), Math.round(b * BYTE)];
};

const floorUnder = (scene: Scene, node: Node): Tone | null => {
  const html = DOC.documentElement(document);
  const body: Element | null = DOC.body(document);
  const own = alphaOf(getComputedStyle(html).backgroundColor) > 0;
  const owner = own || body === null ? html : body;

  if (
    !inertFilter(node.style.filter) ||
    node.style.clipPath !== "none" ||
    masked(node.style) ||
    [...scene.nodes.values()].some(
      (other) =>
        other.el !== owner &&
        !holdsFlat(node.el, other.el) &&
        paintsBefore(other.el, node.el)
    )
  ) {
    return null;
  }

  return toneOf(owner);
};

const sweptBox = (
  node: Node,
  scene: Scene,
  sweep: Box,
  around: Facts
): Picture | "sampling" | null => {
  if (
    node.style.mixBlendMode !== "normal" ||
    mediaIn(node) ||
    !clipsHold(node)
  ) {
    return null;
  }

  const fades = fading(node.el, node.style);
  const floor = fades ? floorUnder(scene, node) : null;

  if (fades && floor === null) {
    return null;
  }

  const facts = newFacts();

  scene.raw = true;
  scene.lit = floor === null ? null : node.el;

  const slip = node.backup ? { x: 0, y: 0 } : slipFor(scene, node.el);
  const body = emit(
    node,
    { x: onGrid(slip.x), y: onGrid(slip.y) },
    scene,
    facts,
    null
  );

  scene.raw = false;
  scene.lit = null;

  if (
    !usable(facts) ||
    facts.foreign > 0 ||
    facts.hazes.length > 0 ||
    facts.unknown !== facts.pictures.length ||
    facts.loading ||
    facts.sampling ||
    facts.wide
  ) {
    return null;
  }

  around.blank ||= facts.blank;
  around.roves = [...around.roves, ...facts.roves];

  const run = runFor(
    node,
    scene,
    {
      body,
      floor,
      passes: passesFor(facts),
      pictures: facts.pictures,
    },
    facts
  );

  if (run === null) {
    return null;
  }

  if (run.state === "sampling") {
    run.wakes.set(scene.el, wakeOf(scene));

    return "sampling";
  }

  return sweptShades(run, scene.el, sweep);
};

const seeThrough = (node: Node): boolean =>
  node.group &&
  !node.media &&
  node.fore === null &&
  node.veils.length === 0 &&
  node.clips.length === 0 &&
  !paintsBox(node.style) &&
  !grouped(node.style) &&
  clipOf(node.el, node.style).length === 0;

const loneCanvas = (node: Node): boolean =>
  node.media &&
  node.el instanceof HTMLCanvasElement &&
  node.fore === null &&
  node.veils.length === 0 &&
  node.kids.length === 0 &&
  !paintsBox(node.style) &&
  !grouped(node.style) &&
  !tilted(node.style) &&
  radiiOf(node.style).length === 0 &&
  SIDES.every(
    (side) =>
      node.style.getPropertyValue(`padding-${side}`) === "0px" &&
      node.style.getPropertyValue(`border-${side}-width`) === "0px"
  ) &&
  clipsHold(node);

const bareLayer = (style: CSSStyleDeclaration): boolean =>
  style.visibility === "visible" &&
  !paintsBox(style) &&
  !grouped(style) &&
  !tilted(style) &&
  !outlines(style) &&
  style.display !== "contents" &&
  style.display !== "inline" &&
  radiiOf(style).length === 0;

const plainLayer = (el: Element): boolean => {
  const style = getComputedStyle(el);

  return (
    bareLayer(style) &&
    clipOf(el, style).length === 0 &&
    PSEUDOS.every((pseudo) => EMPTY.has(getComputedStyle(el, pseudo).content))
  );
};

const bareCanvas = (style: CSSStyleDeclaration): boolean =>
  bareLayer(style) &&
  SIDES.every(
    (side) =>
      style.getPropertyValue(`padding-${side}`) === "0px" &&
      style.getPropertyValue(`border-${side}-width`) === "0px"
  );

const canvasTurn = (
  el: Element,
  held: (at: Element) => boolean
): Turned | null => {
  if (!(el instanceof HTMLCanvasElement) || !bareCanvas(getComputedStyle(el))) {
    return null;
  }

  const up = flatParentOf(el);
  const flat = up === null || !tilted(getComputedStyle(up));
  const host = flat && up !== null ? flatParentOf(up) : up;
  const plain = flat ? up : null;

  return host !== null &&
    tilted(getComputedStyle(host)) &&
    (plain === null || plainLayer(plain)) &&
    [el, plain, host].every((at) => at === null || !held(at))
    ? { canvas: el, host, plain }
    : null;
};

const turnedOf = (scene: Scene, el: Element): Turned | null =>
  scene.frame === null ? canvasTurn(el, (at) => scene.inChain.has(at)) : null;

const noteTurned = (scene: Scene, turned: Turned): boolean => {
  const known = scene.turned.get(turned.host);

  if (known !== undefined) {
    return known.canvas === turned.canvas;
  }

  for (const at of [turned.canvas, turned.plain]) {
    if (at !== null) {
      if (strange(at, scene.ctx)) {
        return false;
      }

      scene.stirs.push(...stirsOf(at, scene.ctx));
    }
  }

  scene.turned.set(turned.host, turned);

  return true;
};

type Local = { box: Box; reach: Box; host: Box };

const PATCH = 128;

const placeIn =
  (scene: Scene) =>
  (el: Element): DOMRect =>
    flatRect(el.getBoundingClientRect(), null, slipFor(scene, el));

const localOf = (
  { canvas, host }: Turned,
  reach: Box,
  place: (el: Element) => DOMRect
): Local | null => {
  const style = getComputedStyle(host);
  const own = getComputedStyle(canvas);
  const width = edgeOf(own, "width");
  const height = edgeOf(own, "height");
  const whole = wholeOf(style);
  const tilt = tiltOf(style, place(host));

  if (width === null || height === null || whole === null || tilt === null) {
    return null;
  }

  const [a, b, c, d] = whole;
  const det = a * d - b * c;
  const rect = place(canvas);

  if (
    Math.abs(Math.abs(a) * width + Math.abs(c) * height - rect.width) >
      TILT_SLACK ||
    Math.abs(Math.abs(b) * width + Math.abs(d) * height - rect.height) >
      TILT_SLACK
  ) {
    return null;
  }

  const hub = {
    x: tilt.box.left + tilt.box.width / 2,
    y: tilt.box.top + tilt.box.height / 2,
  };
  const back = (x: number, y: number): Point => ({
    x: (d * (x - hub.x) - c * (y - hub.y)) / det + tilt.box.width / 2,
    y: (a * (y - hub.y) - b * (x - hub.x)) / det + tilt.box.height / 2,
  });
  const mid = back(rect.left + rect.width / 2, rect.top + rect.height / 2);
  const box = {
    height,
    left: mid.x - width / 2,
    top: mid.y - height / 2,
    width,
  };
  const corners = [
    back(reach.left, reach.top),
    back(reach.left + reach.width, reach.top),
    back(reach.left, reach.top + reach.height),
    back(reach.left + reach.width, reach.top + reach.height),
  ];
  const xs = corners.map((corner) => corner.x - box.left);
  const ys = corners.map((corner) => corner.y - box.top);
  const left = PATCH * Math.floor((Math.min(...xs) - 1) / PATCH);
  const top = PATCH * Math.floor((Math.min(...ys) - 1) / PATCH);

  return {
    box,
    host: tilt.box,
    reach: {
      height: PATCH * Math.ceil((Math.max(...ys) + 1) / PATCH) - top,
      left,
      top,
      width: PATCH * Math.ceil((Math.max(...xs) + 1) / PATCH) - left,
    },
  };
};

const framesOf = (
  turned: Turned,
  local: Local,
  { kept, text, wake }: { kept: boolean; text: Element; wake: () => void }
): Picture | "sampling" | null =>
  framesIn(
    turned.canvas,
    {
      box: {
        height: local.box.height,
        left: 0,
        top: 0,
        width: local.box.width,
      },
      even: true,
      kept,
      reach: local.reach,
      style: getComputedStyle(turned.canvas),
    },
    text,
    wake
  );

const turnedPaint = (
  node: Node,
  turned: Turned,
  scene: Scene,
  facts: Facts
): string => {
  const local =
    scene.raw ||
    tiltIn(node, scene) === null ||
    !(node.group || clipOf(node.el, node.style).length === 0)
      ? null
      : localOf(turned, scene.reach, placeIn(scene));
  const shown =
    local === null
      ? null
      : framesOf(turned, local, {
          kept: false,
          text: scene.el,
          wake: wakeOf(scene),
        });

  if (shown === "sampling") {
    facts.sampling = true;

    return "";
  }

  facts.unknown += 1;

  if (shown === null || local === null) {
    facts.foreign += 1;

    return UNKNOWN;
  }

  facts.narrow += 1;
  facts.pictures.push(shown);

  return `<div style="position:absolute;left:${local.box.left - widthOf(node.style, "left")}px;top:${local.box.top - widthOf(node.style, "top")}px;width:${local.box.width}px;height:${local.box.height}px;visibility:visible;background:var(--p${facts.pictures.length - 1}) 0 0/100% 100% no-repeat"></div>`;
};

const plainUp = (host: Element): boolean => {
  for (let at: Element | null = host; at; at = flatParentOf(at)) {
    const style = getComputedStyle(at);

    if (grouped(style) || style.visibility !== "visible") {
      return false;
    }
  }

  return true;
};

const turnedRange = (
  canvas: Element,
  text: DOMRect,
  el: Element,
  ctx: RuleContext
): Levels | "sampling" | null => {
  const turned = canvasTurn(canvas, (at) => holdsFlat(at, el));
  const local =
    turned === null || !plainUp(turned.host)
      ? null
      : localOf(turned, text, (at) => at.getBoundingClientRect());

  if (turned === null || local === null) {
    return null;
  }

  const asked = new WeakRef(ctx);
  const shown = framesOf(turned, local, {
    kept: true,
    text: el,
    wake: () => {
      const live = asked.deref();

      if (live !== undefined) {
        nudged(el, live);
      }
    },
  });

  return typeof shown === "string" ? shown : (shown?.levels ?? null);
};

const pictured = (shown: Picture, facts: Facts): string => {
  facts.unknown += 1;
  facts.narrow += 1;
  facts.pictures.push(shown);

  return `<div style="position:absolute;left:-${FAR}px;top:-${FAR}px;width:${FAR * 3}px;height:${FAR * 3}px;visibility:visible;background:var(--p${facts.pictures.length - 1}) 0 0/100% 100% no-repeat"></div>`;
};

const sweptIn = (
  node: Node,
  scene: Scene,
  facts: Facts,
  holder: Node | null
): string | null => {
  const { sweep } = scene;

  if (sweep === null) {
    return null;
  }

  if (seeThrough(node)) {
    return ordered(node.kids)
      .map((kid) => emit(kid, { x: 0, y: 0 }, scene, facts, holder))
      .join("");
  }

  if (node.media) {
    rove(facts, roversOver(node.el, scene.el));
  }

  const shown =
    loneCanvas(node) && node.el instanceof HTMLCanvasElement
      ? framesIn(
          node.el,
          {
            box: viewBox(node.el),
            reach: sweep,
            style: node.style,
            swept: true,
          },
          scene.el,
          wakeOf(scene)
        )
      : sweptBox(node, scene, sweep, facts);

  if (shown === null) {
    return null;
  }

  if (shown === "sampling") {
    facts.sampling = true;

    return "";
  }

  return pictured(shown, facts);
};

const plainAround = ({ el, fore }: Node, scene: Scene): boolean => {
  for (
    let at = fore === null ? flatParentOf(el) : el;
    at;
    at = flatParentOf(at)
  ) {
    const node = scene.nodes.get(at);

    if (
      node !== undefined &&
      node.group &&
      (at === scene.glass || grouped(node.style) || tilted(node.style))
    ) {
      return false;
    }
  }

  return true;
};

const blendFree = (scene: Scene): boolean =>
  [...scene.nodes.values()].every(
    ({ style, veils }) =>
      RISING.has(style.mixBlendMode) &&
      veils.every(
        ({ haze, style: skin }) =>
          haze !== null || RISING.has(skin.mixBlendMode)
      )
  );

const hazed = (
  node: Node,
  { alpha, loading = false, tones, whole = false }: Haze,
  scene: Scene,
  facts: Facts
): string => {
  facts.loading ||= loading;

  const place = `position:absolute;left:-${FAR}px;top:-${FAR}px;width:${FAR * 3}px;height:${FAR * 3}px;visibility:visible;opacity:${alpha}`;

  facts.unknown += 1;

  const blends = !whole && plainAround(node, scene) && blendFree(scene);
  const tone = blends || whole ? `var(--h${facts.hazes.length})` : "var(--w)";
  const drawn = `background:${tone}${blends ? ";mix-blend-mode:var(--b)" : ""}`;

  facts.blended ||= blends;
  facts.hazes.push(tones);

  return `<div style="${place};${drawn}"></div>`;
};

const isShell = (
  { el, fore, media, style, veils }: Node,
  { ctx }: Scene
): boolean =>
  !(
    fore !== null ||
    media ||
    veils.length > 0 ||
    alphaOf(style.backgroundColor) > 0 ||
    style.mixBlendMode !== "normal" ||
    !inertFilter(style.filter) ||
    backdropOf(style) !== "none" ||
    bordered(style) ||
    outlines(style) ||
    visibleShadow(style.boxShadow) ||
    ownWords(el) ||
    stirsOf(el, ctx).length > 0
  );

const thinned = (node: Node, scene: Scene, facts: Facts): string | null => {
  const { el, kids, style } = node;
  const hazes = ordered(kids).flatMap(({ haze }) =>
    haze === null || haze.near === true ? [] : [haze]
  );

  return style.opacity !== "1" &&
    style.backgroundImage === "none" &&
    hazes.length > 0 &&
    hazes.length === kids.length &&
    !masked(style) &&
    style.clipPath === "none" &&
    !scene.inChain.has(el) &&
    isShell(node, scene)
    ? hazes
        .map((haze) =>
          hazed(
            node,
            { ...haze, alpha: haze.alpha * Number(style.opacity) },
            scene,
            facts
          )
        )
        .join("")
    : null;
};

const dimmed = (node: Node, scene: Scene, facts: Facts): string | null => {
  const tones = dimBound(node.el, node.style, scene.ctx);

  return tones && hazed(node, { alpha: 1, tones }, scene, facts);
};

const murked = (
  node: Node,
  over: boolean,
  scene: Scene,
  facts: Facts
): string | null => {
  const haze = murkOf(scene, node.el, node.style, over);

  return haze.tones === ANY_TONE ? null : hazed(node, haze, scene, facts);
};

const printed = (node: Node, scene: Scene, facts: Facts): string | null => {
  const { el, kids, style } = node;

  if (node.fore !== null) {
    return murked(node, node.fore.over, scene, facts);
  }

  if (!isShell(node.group ? { ...node, veils: [] } : node, scene)) {
    return dimmed(node, scene, facts);
  }

  const grains =
    style.backgroundImage === "none" ? [] : printsIn(scene, el, style, facts);
  const prints = ordered(kids).map((kid) => printed(kid, scene, facts));

  return grains === null || prints.includes(null)
    ? null
    : [
        ...grains.map((grain) =>
          hazed(
            node,
            { ...grain, alpha: grain.alpha * Number(style.opacity) },
            scene,
            facts
          )
        ),
        ...prints,
      ].join("");
};

const lostFore = (node: Node, scene: Scene, facts: Facts): boolean =>
  node.fore !== null &&
  node.kids.length === 0 &&
  node.veils.length === 0 &&
  unprinted(node.style, scene, facts);

const apartFrom = (
  node: Node,
  scene: Scene,
  facts: Facts,
  holder: Node | null
): string | null => {
  if (node.fore === null && node.el === scene.skip) {
    return "";
  }

  if (node.haze !== null && !(node.haze.near === true && node.adrift)) {
    return hazed(node, node.haze, scene, facts);
  }

  const loose = node.pinned && !scene.raw;
  const swept = loose ? sweptIn(node, scene, facts, holder) : null;

  if (swept !== null) {
    return swept;
  }

  if (loose || (node.adrift && !node.pinned)) {
    const cloak = node.fore === null ? cloakOf(scene, node.el, true) : null;

    if (cloak !== null && cloak.at === node.el) {
      return hazed(node, cloak.haze, scene, facts);
    }

    if (loose && node.backup) {
      return hazed(node, node.backup, scene, facts);
    }

    const print = printed(node, scene, facts);

    if (print !== null) {
      return print;
    }

    if (lostFore(node, scene, facts)) {
      return "";
    }

    facts.unknown += 1;
    facts.foreign += 1;

    return UNKNOWN;
  }

  return thinned(node, scene, facts);
};

const groupOfNode = (
  node: Node,
  scene: Scene,
  facts: Facts,
  hazes: number
): string[] =>
  node.group
    ? groupDecl(node.style, facts, {
        idle: node.fore === null && idleMask(node.el, node.style, scene),
        lit: node.el === scene.lit,
        open:
          facts.blended && !grouped(node.style) && facts.hazes.length > hazes,
      })
    : [];

const underFrost = ({ fore, style }: Node, facts: Facts): string => {
  if (fore === null || backdropOf(style) === "none") {
    return "";
  }

  facts.unknown += 1;

  return UNKNOWN;
};

const LEVELS: Readonly<
  Record<string, (level: number, amount: number) => number>
> = {
  brightness: (level, amount) => level * amount,
  contrast: (level, amount) => (level - 0.5) * amount + 0.5,
  invert: (level, amount) => level + Math.min(amount, 1) * (1 - 2 * level),
};

const KEEPS_RANGE: ReadonlySet<string> = new Set([
  "blur",
  "grayscale",
  "opacity",
]);

const isWhole = ([low = 0, high = 1]: readonly number[]): boolean =>
  low <= 0 && high >= 1;

const squeezedBy = (filter: string): Bound | null => {
  let ends = [0, 1];
  let loose = false;

  for (const match of filter.matchAll(FILTER)) {
    const { amount = "", name = "" } = match.groups ?? {};
    const parsed = leadingNumber(amount);
    const size = Number.isFinite(parsed)
      ? parsed * (amount.includes("%") ? PERCENT : 1)
      : 1;
    const level = LEVELS[name];

    if (level !== undefined) {
      ends = ends
        .map((end) => Math.min(1, Math.max(0, level(end, size))))
        .toSorted((one, other) => one - other);
    } else if (!KEEPS_RANGE.has(name) && (name === "sepia" || !isWhole(ends))) {
      loose = true;
      ends = [0, 1];
    }
  }

  const [low = 0, high = BYTE] = ends.map((end) => Math.round(end * BYTE));

  return isWhole(ends) && !loose
    ? null
    : [
        [low, low, low],
        [high, high, high],
      ];
};

const filterSteps = (
  el: Element,
  { filter: now }: CSSStyleDeclaration,
  ctx: RuleContext
): readonly string[] => [
  now,
  ...stirsOf(el, ctx).flatMap(({ effect }) =>
    effect instanceof KeyframeEffect
      ? effect
          .getKeyframes()
          .flatMap(({ composite, filter }) =>
            filter === undefined
              ? []
              : [composite === "add" ? "none" : String(filter)]
          )
      : ["none"]
  ),
];

const reachBy = (
  pick: (...levels: number[]) => number,
  tones: readonly (readonly number[])[]
): readonly number[] =>
  CHANNELS.map((at) => pick(...tones.map((tone) => tone[at] ?? 0)));

const dimBound = (
  el: Element,
  style: CSSStyleDeclaration,
  ctx: RuleContext
): Bound | null => {
  if (
    inertFilter(style.filter) ||
    style.mixBlendMode !== "normal" ||
    backdropOf(style) !== "none"
  ) {
    return null;
  }

  const found = filterSteps(el, style, ctx).map(squeezedBy);
  const bounds = found.filter((bound) => bound !== null);

  return bounds.length < found.length
    ? null
    : [
        reachBy(
          Math.min,
          bounds.map(([low]) => low)
        ),
        reachBy(
          Math.max,
          bounds.map(([, high]) => high)
        ),
      ];
};

const blindIn = ({ pictures, unknown }: Facts): number =>
  unknown - pictures.length;

const rove = (facts: Facts, rovers: readonly Element[]): void => {
  facts.roves = [...new Set([...facts.roves, ...rovers])];
};

const noted = (facts: Facts): (() => void) => {
  const before = { ...facts };
  const hazes = facts.hazes.length;
  const pictures = facts.pictures.length;

  return () => {
    const { blank, loading, roves, sampling } = facts;

    facts.hazes.length = hazes;
    facts.pictures.length = pictures;

    Object.assign(facts, before, { blank, loading, roves, sampling });
  };
};

const SPREADS = /(?:blur|shadow)\(/u;

const staysInside = (el: Element, style: CSSStyleDeclaration): boolean =>
  el.namespaceURI !== SVG_NS &&
  !tilted(style) &&
  !SPREADS.test(style.filter) &&
  !visibleShadow(style.boxShadow) &&
  !outlines(style) &&
  style.borderImageSource === "none";

const PARTLY_FILLED = /^table-(?!ca|ce)/u;

const cutsOff = (
  el: Element,
  style: CSSStyleDeclaration,
  area: DOMRect
): boolean => {
  if (!clips(style)) {
    return false;
  }

  const rect = el.getBoundingClientRect();
  const edge = Math.max(...SIDES.map((side) => widthOf(style, side)));

  const zoom = zoomIn(el, rect);

  return !(
    within(area, shrunk(rect, edge * zoom)) &&
    insideCorners(rect, style, area, zoom)
  );
};

const flooredIn = (el: Element, { area, chain, frame }: Scene): boolean => {
  if (frame !== null && frame.turn !== 0) {
    return false;
  }

  let held = false;

  for (const at of chain.slice(chain.indexOf(el)).toReversed()) {
    const style = getComputedStyle(at);

    held =
      ((held && !cutsOff(at, style, area)) ||
        (!PARTLY_FILLED.test(style.display) && opaqueOver(at, style, area))) &&
      (at === el || !toned(style));
  }

  return held;
};

const veiledWhole = (
  node: Node,
  origin: Point,
  tones: Bound,
  scene: Scene,
  facts: Facts
): string => {
  const { el, fore, kids, rect, style } = node;
  const haze = hazed(
    node,
    { alpha: Number(style.opacity), tones },
    scene,
    facts
  );

  return fore === null && kids.length === 0 && staysInside(el, style)
    ? tagged([...placedAt(rect, origin), "overflow:hidden"], haze)
    : haze;
};

const SHEET_PAD = MAX_BLUR * BLUR_REACH;

const plainSheet = ({ fore, group, kids, media, style }: Node): boolean =>
  fore === null &&
  !group &&
  !media &&
  kids.length === 0 &&
  style.backgroundImage === "none" &&
  style.backgroundClip === "border-box" &&
  !bordered(style) &&
  !visibleShadow(style.boxShadow) &&
  radiiOf(style).length === 0;

const sheetNear = (node: Node, { raw, reach }: Scene): DOMRect => {
  const { rect } = node;

  if (raw || !plainSheet(node)) {
    return rect;
  }

  const left = Math.max(rect.left, reach.left - SHEET_PAD);
  const top = Math.max(rect.top, reach.top - SHEET_PAD);
  const right = Math.min(rect.right, reach.left + reach.width + SHEET_PAD);
  const bottom = Math.min(rect.bottom, reach.top + reach.height + SHEET_PAD);

  return right > left && bottom > top
    ? new DOMRect(left, top, right - left, bottom - top)
    : rect;
};

const shredded = (
  { el, fore, group, style }: Node,
  at: Point,
  decl: readonly string[],
  scene: Scene
): string | null => {
  const parts =
    fore === null && !group && torn(el, style)
      ? shredsOf(el, style, scene)
      : null;

  if (parts === null) {
    return null;
  }

  const slip = slipFor(scene, el);
  let wide = 0;
  let html = "";
  let past = 0;

  for (const { width } of parts) {
    wide += width;
  }

  for (const part of parts) {
    const whole = new DOMRect(-past, 0, wide, part.height);

    html += tagged(
      [...placedAt(flatRect(part, null, slip), at), "overflow:hidden"],
      tagged([...placedAt(whole, ORIGIN), ...decl], "")
    );

    past += part.width;
  }

  return html;
};

const drawnWhole = (
  node: Node,
  origin: Point,
  scene: Scene,
  facts: Facts,
  holder: Node | null
): string => {
  const { el, rect, style } = node;
  const known = facts.narrow;
  const hazes = facts.hazes.length;
  let at = origin;
  let open = "";
  let close = "";

  for (const clipper of node.clips) {
    const s = getComputedStyle(clipper);
    const box = flatRect(
      clipper.getBoundingClientRect(),
      scene.frame,
      slipFor(scene, clipper)
    );
    const edges = edgesOf(s, true);
    const inner = innerOf(box, s);
    const padding = {
      height: clipper.clientHeight,
      left: inner.x,
      top: inner.y,
      width: clipper.clientWidth,
    };

    if (
      scene.raw ||
      edges.some((line) => line.includes("radius")) ||
      !fits(scene.reach, padding, s)
    ) {
      open += `<div style="${escaped(
        [...placedAt(box, at), ...edges, ...clipOf(clipper, s)].join(";")
      )}">`;

      close = `</div>${close}`;
      at = inner;
    }
  }

  const decl = skinOf(node, facts, scene);
  let inner = "";

  if (node.media) {
    inner += mediaOf(node, scene, facts, decl);
  }

  const turned = node.fore === null ? scene.turned.get(el) : undefined;

  if (turned !== undefined) {
    inner += turnedPaint(node, turned, scene, facts);
  }

  if (node.group) {
    const inside = innerOf(rect, style);

    const { under, upper } = layered(scene, node.kids, node === holder);

    for (const kid of under) {
      inner += emit(kid, inside, scene, facts, holder);
    }

    if (node === holder) {
      inner += INK;
    }

    for (const kid of upper) {
      inner += emit(kid, inside, scene, facts, holder);
    }

    decl.push(...clipOf(el, style));
  }

  const shreds = shredded(node, at, decl, scene);

  if (shreds !== null) {
    return `${open}${shreds}${close}`;
  }

  const tilt = tiltIn(node, scene);
  const place =
    tilt === null
      ? placedAt(turned === undefined ? sheetNear(node, scene) : rect, at)
      : [...placedAt(tilt.box, at), ...tilt.css];
  const group = groupOfNode(node, scene, facts, hazes);

  smudge(node, facts, scene, { known, stretch: tilt?.stretch ?? 1 });

  if (node.fore !== null || backdropOf(style) === "none") {
    return `${open}${underFrost(node, facts)}${tagged([...place, ...decl, ...group], inner)}${close}`;
  }

  const paint = tagged(
    [
      ...placedAt(rect, { x: rect.left, y: rect.top }),
      ...decl,
      "isolation:isolate",
    ],
    inner
  );

  return `${open}${tagged([...place, ...group], frostOf(style, facts, el === scene.glass) + paint)}${close}`;
};

const emit = (
  node: Node,
  origin: Point,
  scene: Scene,
  facts: Facts,
  holder: Node | null
): string => {
  const { el, fore, style } = node;
  const early = apartFrom(node, scene, facts, holder);

  if (early !== null) {
    return early;
  }

  if (style.filter === "none") {
    return drawnWhole(node, origin, scene, facts, holder);
  }

  const blind = blindIn(facts);
  const forget = noted(facts);
  const drawn = drawnWhole(node, origin, scene, facts, holder);
  const tones = blindIn(facts) > blind ? squeezedBy(style.filter) : null;

  if (tones === null) {
    return drawn;
  }

  if (fore === null && scene.inChain.has(el)) {
    facts.harsh ||= !flooredIn(el, scene);

    return drawn;
  }

  forget();

  return veiledWhole(node, origin, tones, scene, facts);
};

const sheetOf = (color: string): string =>
  `<div style="${escaped(
    `position:absolute;left:-${FAR}px;top:-${FAR}px;width:${FAR * 3}px;height:${FAR * 3}px;background:${color}`
  )}"></div>`;

const solidFloor = (style: CSSStyleDeclaration): boolean =>
  alphaOf(style.backgroundColor) === 1 &&
  style.display !== "contents" &&
  style.visibility === "visible" &&
  style.backgroundClip !== "content-box" &&
  !style.boxShadow.includes("inset") &&
  !tinted(style.backgroundColor);

const floorOf = (scope: Element): string | null => {
  const style = getComputedStyle(scope);

  return solidFloor(style) && style.backgroundImage === "none"
    ? sheetOf(style.backgroundColor)
    : null;
};

type Travel = { ahead: number; behind: number };

const paddingOf = (el: Element, style: CSSStyleDeclaration): Box => {
  const box = el.getBoundingClientRect();
  const left = widthOf(style, "left");
  const top = widthOf(style, "top");

  return {
    height: box.height - top - widthOf(style, "bottom"),
    left: box.left + left,
    top: box.top + top,
    width: box.width - left - widthOf(style, "right"),
  };
};

const holdsAll = (style: CSSStyleDeclaration, free: boolean): boolean =>
  !free &&
  style.overflowX !== "visible" &&
  style.overflowY !== "visible" &&
  ["", "0px"].includes(style.getPropertyValue("overflow-clip-margin"));

type Round = { box: Box; radii: readonly Point[] };

const EDGE = 1 / 64;

const ORIGIN: Point = { x: 0, y: 0 };

const fitOf = (size: number, sum: number): number => (sum > 0 ? size / sum : 1);

const roundOf = (el: Element, style: CSSStyleDeclaration): Round | null => {
  const outer = el.getBoundingClientRect();
  const radii: Point[] = [];

  for (const corner of CORNERS) {
    const radius = radiusOf(
      style.getPropertyValue(`border-${corner}-radius`),
      outer
    );

    if (radius === null || !ROUND.test(cornerOf(style, corner))) {
      return null;
    }

    radii.push(radius);
  }

  const [nw = ORIGIN, ne = ORIGIN, se = ORIGIN, sw = ORIGIN] = radii;
  const scale = Math.min(
    1,
    fitOf(outer.width, nw.x + ne.x),
    fitOf(outer.width, sw.x + se.x),
    fitOf(outer.height, nw.y + sw.y),
    fitOf(outer.height, ne.y + se.y)
  );
  const [top, right, bottom, left] = SIDES.map((side) => widthOf(style, side));
  const insets = [
    { x: left, y: top },
    { x: right, y: top },
    { x: right, y: bottom },
    { x: left, y: bottom },
  ];

  return {
    box: paddingOf(el, style),
    radii: radii.map((radius, at) => ({
      x: Math.max(0, radius.x * scale - (insets[at]?.x ?? 0)),
      y: Math.max(0, radius.y * scale - (insets[at]?.y ?? 0)),
    })),
  };
};

const squareOf = (box: Box, at: number, size: Point): Box => ({
  height: size.y,
  left: at === 1 || at === 2 ? box.left + box.width - size.x : box.left,
  top: at >= 2 ? box.top + box.height - size.y : box.top,
  width: size.x,
});

const roundIn = (inner: Round, outer: Round): boolean =>
  within(grown(inner.box, -EDGE), outer.box) &&
  outer.radii.every((radius, at) => {
    if (radius.x <= 0 || radius.y <= 0) {
      return true;
    }

    const own = inner.radii[at] ?? ORIGIN;
    const a = squareOf(inner.box, at, ORIGIN);
    const b = squareOf(outer.box, at, ORIGIN);

    return (
      !meets(grown(inner.box, -EDGE), squareOf(outer.box, at, radius)) ||
      (Math.abs(a.left - b.left) <= EDGE &&
        Math.abs(a.top - b.top) <= EDGE &&
        own.x >= radius.x - EDGE &&
        own.y >= radius.y - EDGE)
    );
  });

const upright = (chain: readonly Element[]): boolean =>
  chain.every((el) => {
    const style = getComputedStyle(el);

    return slid(style) && ["", "1"].includes(style.zoom);
  });

const portsIn = (scene: Scene): Round[] => {
  const { chain, scope } = scene;
  const from = chain.indexOf(scope);
  const ports: Round[] = [];

  if (
    !upright(chain) ||
    chain.slice(from + 1).some((el) => freeOf(getComputedStyle(el)) !== "")
  ) {
    return ports;
  }

  let free = false;

  for (let at = from; at >= 0; at -= 1) {
    const el = chain[at];

    if (el === undefined || portal(el)) {
      break;
    }

    const style = getComputedStyle(el);
    const port = holdsAll(style, free) ? roundOf(el, style) : null;

    if (port !== null) {
      ports.push(port);
    }

    free ||= freeOf(style) !== "";
  }

  return ports;
};

const portsOf = (scene: Scene): Round[] => {
  const all = scene.ctx.pass(
    "replay:ports",
    () => new WeakMap<Scene, Round[]>()
  );
  const ports = all.get(scene) ?? portsIn(scene);

  all.set(scene, ports);

  return ports;
};

const flatFill = (style: CSSStyleDeclaration, grainy: boolean): boolean =>
  (style.backgroundImage === "none" || grainy) &&
  ["border-box", "padding-box"].includes(style.backgroundClip) &&
  !style.boxShadow.includes("inset") &&
  !outlines(style) &&
  !tinted(style.backgroundColor) &&
  !shaped(style);

const RISING: ReadonlySet<string> = new Set([
  "darken",
  "lighten",
  "multiply",
  "normal",
  "screen",
]);

type Ground = { body: string; bound: Bound | null };

const plainPaint = (paint: string): boolean =>
  paint === "none" || (parseColor(paint) !== null && !tinted(paint));

const movesOnly = (el: Element, subtree: boolean): boolean =>
  onlyMoves(subtree ? el.getAnimations({ subtree }) : playingOn(el));

const vectorTones = (svg: Element): string[] | null => {
  const tones: string[] = [];

  if (!movesOnly(svg, true)) {
    return null;
  }

  for (const node of [svg, ...svg.querySelectorAll("*")]) {
    const style = getComputedStyle(node);

    if (
      (node !== svg && !SHAPES.has(node.localName)) ||
      style.filter !== "none" ||
      masked(style) ||
      style.mixBlendMode !== "normal" ||
      TIPS.some((tip) => !["", "none"].includes(style.getPropertyValue(tip))) ||
      !plainPaint(style.fill) ||
      !plainPaint(style.stroke)
    ) {
      return null;
    }

    tones.push(
      ...[style.fill, style.stroke].filter((paint) => paint !== "none")
    );
  }

  return tones;
};

const ownWords = (node: Element): boolean =>
  [...node.childNodes].some(
    (kid) => isTextNode(kid) && NON_SPACE.test(kid.nodeValue ?? "")
  );

const boxTones = (
  node: Element,
  style: CSSStyleDeclaration,
  { drawn = false, papered: paper = false } = {}
): (string | Rgba)[] | null => {
  const shadows = visibleShadow(style.boxShadow)
    ? shadowTones(style.boxShadow)
    : [];

  if (
    shadows === null ||
    style.boxShadow.includes("inset") ||
    (!paper && style.backgroundImage !== "none") ||
    outlines(style) ||
    style.filter !== "none" ||
    masked(style) ||
    backdropOf(style) !== "none" ||
    (!drawn && (framed(node) || SELF_DRAWN.has(tagOf(node)))) ||
    ownWords(node) ||
    !movesOnly(node, false)
  ) {
    return null;
  }

  return [
    ...[
      style.backgroundColor,
      ...SIDES.filter((side) => widthOf(style, side) > 0).map((side) =>
        style.getPropertyValue(`border-${side}-color`)
      ),
    ].filter((tone) => alphaOf(tone) > 0),
    ...shadows,
  ];
};

const tonesIn = (node: Element, ctx: RuleContext): (string | Rgba)[] | null => {
  const style = getComputedStyle(node);

  if (style.mixBlendMode !== "normal" || boxedPseudo(node, ctx, true)) {
    return null;
  }

  if (node.namespaceURI === SVG_NS) {
    return tagOf(node) === "svg" && !paintsBox(style)
      ? vectorTones(node)
      : null;
  }

  return boxTones(node, style);
};

const rgbaIn = (tone: string): Rgba | undefined =>
  tinted(tone) ? undefined : parseColor(tone)?.rgba;

const boundOf = (tones: readonly (string | Rgba)[]): Bound | null => {
  const low = [BYTE, BYTE, BYTE];
  const high = [0, 0, 0];

  for (const tone of tones) {
    const rgba = typeof tone === "string" ? rgbaIn(tone) : tone;

    if (rgba === undefined) {
      return null;
    }

    for (const [channel, level] of indexed([rgba.r, rgba.g, rgba.b])) {
      low[channel] = Math.min(low[channel] ?? BYTE, Math.floor(level * BYTE));
      high[channel] = Math.max(high[channel] ?? 0, Math.ceil(level * BYTE));
    }
  }

  return [low, high];
};

type Sheet = {
  color: string;
  el: Element;
  grains: readonly Haze[];
  outer: boolean;
};

type Mist = { el: Element; haze: Haze };

type Heap = { hazes: Mist[]; tones: (string | Rgba)[] };

type Dig = Heap & {
  bed: Heap;
  box: Box;
  facts: Facts;
  free: boolean;
  glass: Element | null;
  ports: readonly Round[];
  reach: Box | null;
  sheets: Sheet[];
};

const heapFor = (dig: Dig, el: Element, node: Element): Heap => {
  const lowest = dig.sheets.find((sheet) => sheet.el !== el);

  return dig.glass === null &&
    lowest !== undefined &&
    paintsBefore(node, lowest.el)
    ? dig.bed
    : dig;
};

const plainHost = (el: Element): boolean => {
  const style = getComputedStyle(el);

  return (
    slid(style) &&
    ["", "1"].includes(style.zoom) &&
    style.filter === "none" &&
    style.mixBlendMode === "normal" &&
    !masked(style)
  );
};

const strayHosts = (node: Element, scope: Element): Element[] => {
  const hosts: Element[] = [];

  for (
    let at: Element | null = node;
    at !== null && !holdsFlat(at, scope);
    at = flatParentOf(at)
  ) {
    hosts.push(at);
  }

  return hosts;
};

const pictureBeside = (
  { box, facts, glass }: Dig,
  scene: Scene,
  node: Element,
  style: CSSStyleDeclaration
): Haze | null => {
  if (
    !isPicture(node) ||
    glass !== null ||
    !strayHosts(node, scene.scope).every(plainHost)
  ) {
    return null;
  }

  const inner = contentBox(node.getBoundingClientRect(), style);
  const left = Math.floor(Math.max(inner.left, box.left));
  const top = Math.floor(inner.top);
  const reach = {
    height: Math.ceil(inner.top + inner.height) - top,
    left,
    top,
    width:
      Math.ceil(Math.min(inner.left + inner.width, box.left + box.width)) -
      left,
  };

  if (reach.width <= 0) {
    return { alpha: 0, tones: ANY_TONE };
  }

  const shown =
    reach.width * reach.height > MAX_BESIDE
      ? null
      : pictureIn(node, inner, style, reach, wakeOf(scene));

  if (shown === null || typeof shown === "string") {
    facts.sampling ||= shown === "sampling";

    if (shown === "blank" || shown === "loading") {
      facts.loading = true;
      scene.loads.push(node);
    }

    return null;
  }

  return "data" in shown
    ? {
        alpha: peakAt(node.currentSrc),
        tones: drawingAt(node.currentSrc)?.tones ?? ANY_TONE,
      }
    : (shown.range ?? null);
};

const picturedIn = (
  dig: Dig,
  heap: Heap,
  scene: Scene,
  node: Element
): boolean => {
  const style = getComputedStyle(node);
  const own =
    style.mixBlendMode === "normal" && movesOnly(node, false)
      ? boxTones(node, style, { drawn: true })
      : null;
  const haze = own === null ? null : pictureBeside(dig, scene, node, style);

  if (own === null || haze === null) {
    return false;
  }

  heap.tones.push(...own);
  heap.hazes.push({ el: node, haze });

  return true;
};

const groupedOver = (from: Element | null): boolean => {
  for (let at = from; at !== null; at = flatParentOf(at)) {
    if (solidFloor(getComputedStyle(at))) {
      return false;
    }

    if (isolates(at)) {
      return parentOf(at) !== null;
    }
  }

  return false;
};

const wallpaperIn = (
  dig: Dig,
  heap: Heap,
  scene: Scene,
  node: Element
): boolean => {
  const style = getComputedStyle(node);
  const hosts = strayHosts(node, scene.scope).slice(1);
  const mode = style.mixBlendMode;

  if (
    dig.glass !== null ||
    node.namespaceURI === SVG_NS ||
    !RISING.has(mode) ||
    (mode !== "normal" &&
      !hosts.some(raised) &&
      groupedOver(flatParentOf(node))) ||
    boxedPseudo(node, scene.ctx, true) ||
    !hosts.every(plainHost)
  ) {
    return false;
  }

  const own = boxTones(node, style, { papered: true });
  const grains = own && printsIn(scene, node, style, dig.facts);

  if (
    own === null ||
    grains === null ||
    (mode !== "normal" && own.length > 0)
  ) {
    return false;
  }

  const strength = Number(style.opacity);

  heap.tones.push(...own);

  heap.hazes.push(
    ...grains.map(({ alpha, tones }) => ({
      el: node,
      haze: {
        alpha: alpha * strength,
        mode: hosts.some(raised) ? "normal" : mode,
        tones,
      },
    }))
  );

  return true;
};

const dimHost = (
  { ctx, scope }: Scene,
  node: Element
): { el: Element; tones: Bound } | null => {
  const hosts = strayHosts(node, scope);
  let found: { el: Element; tones: Bound } | null = null;

  for (const el of hosts) {
    const style = getComputedStyle(el);
    const tones = dimBound(el, style, ctx);

    if (tones !== null) {
      found = { el, tones };
    } else if (style.mixBlendMode !== "normal" || !inertFilter(style.filter)) {
      found = null;
    }
  }

  return found;
};

const dimmedIn = (heap: Heap, scene: Scene, node: Element): boolean => {
  const dim = dimHost(scene, node);

  if (dim === null) {
    return false;
  }

  heap.hazes.push({ el: dim.el, haze: { alpha: 1, tones: dim.tones } });

  return true;
};

const foredIn = (heap: Heap, scene: Scene, node: Element): boolean => {
  const style = getComputedStyle(node);
  const own =
    node.namespaceURI === SVG_NS ||
    !strayHosts(node, scene.scope).every(plainHost)
      ? null
      : boxTones(node, style);
  const hazes = PSEUDOS.map((pseudo) => getComputedStyle(node, pseudo))
    .filter(({ content }) => !EMPTY.has(content))
    .map((skin) => murkOf(scene, node, skin, false));

  if (own === null || hazes.some(({ tones }) => tones === ANY_TONE)) {
    return false;
  }

  heap.tones.push(...own);
  heap.hazes.push(...hazes.map((haze) => ({ el: node, haze })));

  return true;
};

const harmlessIn =
  (dig: Dig, scene: Scene, el: Element, inner: boolean) =>
  (node: Element): boolean => {
    const { ctx, scope } = scene;

    if (
      holdsFlat(scope, node) ||
      paintsAbove(node, scope) ||
      (!holdsFlat(el, node) && paintsBefore(node, el))
    ) {
      return true;
    }

    if (dig.glass !== null && holdsFlat(dig.glass, node) !== inner) {
      return true;
    }

    if (dig.glass !== null && inner) {
      return false;
    }

    const heap = heapFor(dig, el, node);

    if (dimmedIn(heap, scene, node)) {
      return true;
    }

    if (tagOf(node) === "img") {
      return picturedIn(dig, heap, scene, node);
    }

    if (getComputedStyle(node).backgroundImage !== "none") {
      return wallpaperIn(dig, heap, scene, node);
    }

    const own = tonesIn(node, ctx);

    if (own === null) {
      return foredIn(heap, scene, node);
    }

    heap.tones.push(...own);

    return true;
  };

const underIn = (
  dig: Dig,
  scene: Scene,
  el: Element,
  inner: boolean
): boolean => {
  const rect = inner ? dig.box : (dig.reach ?? dig.box);

  return underOthers(
    scene.scope,
    new DOMRect(rect.left, rect.top, rect.width, rect.height),
    scene.ctx,
    harmlessIn(dig, scene, el, inner),
    true,
    true
  );
};

const tonesUnder = (dig: Dig, scene: Scene, el: Element): boolean =>
  underIn(dig, scene, el, true) ||
  (dig.glass !== null && underIn(dig, scene, el, false));

const SMIL = "animate, animateMotion, animateTransform, set";

const animatedIn = (): Set<Element> => {
  const found = new Set<Element>();

  for (const { effect, playState } of DOC.getAnimations(document)) {
    if (
      effect instanceof KeyframeEffect &&
      effect.target !== null &&
      playState !== "finished" &&
      playState !== "idle"
    ) {
      found.add(effect.target);
    }
  }

  return found;
};

const smilIn = (el: Element): Set<Element> => {
  const found = new Set<Element>();

  for (const tick of el.querySelectorAll(SMIL)) {
    let root: Element = tick;

    for (
      let at = tick.parentElement;
      at?.namespaceURI === SVG_NS;
      at = at.parentElement
    ) {
      root = at;
    }

    found.add(root);
  }

  return found;
};

const paintsAny = (
  node: Element,
  style: CSSStyleDeclaration,
  ctx: RuleContext
): boolean =>
  paintsBox(style) ||
  ownWords(node) ||
  node.namespaceURI === SVG_NS ||
  framed(node) ||
  SELF_DRAWN.has(tagOf(node)) ||
  boxedPseudo(node, ctx, true);

const driftersIn = (el: Element, ctx: RuleContext): Set<Element> => {
  const animated = ctx.pass("replay:animated", animatedIn);
  const smil = ctx.pass("replay:smil", () => new Map<Element, Set<Element>>());
  const own = smil.get(el) ?? smilIn(el);

  smil.set(el, own);

  return new Set([...animated, ...own]);
};

const driftTones = (dig: Dig, scene: Scene, el: Element): boolean => {
  const { ctx, scope } = scene;

  for (const mover of driftersIn(el, ctx)) {
    if (
      holdsFlat(scope, mover) ||
      holdsFlat(mover, scope) ||
      paintsAbove(mover, scope) ||
      (!holdsFlat(el, mover) && paintsBefore(mover, el))
    ) {
      continue;
    }

    if (dig.glass !== null && holdsFlat(dig.glass, mover)) {
      return false;
    }

    for (const node of [mover, ...mover.querySelectorAll("*")]) {
      if (node.namespaceURI === SVG_NS && tagOf(node) !== "svg") {
        continue;
      }

      const style = getComputedStyle(node);

      if (dimmedIn(dig, scene, node)) {
        continue;
      }

      const own = paintsAny(node, style, ctx) ? tonesIn(node, ctx) : [];

      if (own === null) {
        return false;
      }

      dig.tones.push(...own);
    }
  }

  return true;
};

const waitsFor = (
  scene: Scene,
  facts: Facts,
  shown: HTMLImageElement | "polling" | "sampling"
): void => {
  facts.sampling ||= shown === "sampling";
  facts.loading ||= shown !== "sampling";

  if (typeof shown !== "string" && isPicture(shown)) {
    scene.loads.push(shown);
  } else if (shown === "polling") {
    pollFor(scene);
  }
};

const blendsLayers = (style: CSSStyleDeclaration): boolean =>
  argsOfList(style.backgroundBlendMode).some((mode) => mode !== "normal");

const grainAt = (
  scene: Scene,
  el: Element,
  url: string,
  facts: Facts
): Haze | null => {
  facts.loading ||= awaited(scene, url);

  const alpha = peakAt(url);

  if (alpha < 1) {
    return { alpha, tones: drawingAt(url)?.tones ?? ANY_TONE };
  }

  const shades = rangeIn(el, url, wakeOf(scene));

  if (shades === null) {
    return null;
  }

  if (typeof shades === "string" || shades instanceof HTMLImageElement) {
    waitsFor(scene, facts, shades);

    return null;
  }

  return shades;
};

const COLUMN_STEP = 64;

const COLUMN_PAD = 4;

const columnOf = (
  scene: Scene,
  el: Element
): { left: number; right: number } | null => {
  const across =
    scene.ink.length === 0 || scene.frame !== null || slidesAcross(el)
      ? null
      : acrossOf(scene);

  return (
    across && {
      left: Math.floor((across.left - COLUMN_PAD) / COLUMN_STEP) * COLUMN_STEP,
      right: Math.ceil((across.right + COLUMN_PAD) / COLUMN_STEP) * COLUMN_STEP,
    }
  );
};

const scrollsDown = (el: Element, style: CSSStyleDeclaration): boolean =>
  el.scrollHeight > el.clientHeight && SCROLLING.has(style.overflowY);

const settledIn = (el: Element): boolean => {
  for (
    let at: Element | null = el;
    at && at !== DOC.documentElement(document);
    at = flatParentOf(at)
  ) {
    const style = styleAt(at);

    if (
      style.position === "fixed" ||
      style.position === "sticky" ||
      scrollsDown(at, style)
    ) {
      return false;
    }
  }

  return true;
};

const downOf = (scene: Scene): { bottom: number; top: number } | null => {
  let bottom = Math.max(...scene.ink.map((line) => line.bottom));
  let top = Math.min(...scene.ink.map((line) => line.top));
  let free: Free = "";

  for (
    let at: Element | null = scene.el;
    at && at !== DOC.documentElement(document);
    at = flatParentOf(at)
  ) {
    const style = styleAt(at);

    if (style.position === "fixed" || style.position === "sticky") {
      return null;
    }

    if (at !== scene.el && heldBy(free, style)) {
      free = "";
    }

    if (scrollsDown(at, style) && free === "") {
      ({ bottom, top } = at.getBoundingClientRect());
    }

    free ||= freeOf(style);
  }

  return { bottom, top };
};

const rowsOf = (
  scene: Scene,
  el: Element,
  rect: DOMRect
): { height: number; top: number } => {
  const down = settledIn(el) ? downOf(scene) : null;

  if (down === null) {
    return { height: Math.ceil(rect.height), top: rect.top };
  }

  const from = Math.round(down.top - rect.top) - COLUMN_PAD;
  const to = Math.round(down.bottom - rect.top) + COLUMN_PAD;
  const start = Math.floor(from / COLUMN_STEP) * COLUMN_STEP;

  return {
    height: Math.ceil(to / COLUMN_STEP) * COLUMN_STEP - start,
    top: rect.top + start,
  };
};

const stripAt = (
  scene: Scene,
  el: Element,
  layer: Layer,
  style: CSSStyleDeclaration
): ReturnType<typeof stripIn> => {
  const column = columnOf(scene, el);

  if (
    column === null ||
    !slid(style) ||
    !strayHosts(el, scene.el).slice(1).every(plainHost)
  ) {
    return null;
  }

  const rect = el.getBoundingClientRect();

  return stripIn(
    el,
    layer,
    {
      rect,
      reach: {
        ...rowsOf(scene, el, rect),
        left: column.left,
        width: column.right - column.left,
      },
      style,
    },
    wakeOf(scene)
  );
};

const printsIn = (
  scene: Scene,
  el: Element,
  style: CSSStyleDeclaration,
  facts: Facts
): Haze[] | null => {
  if (blendsLayers(style)) {
    return null;
  }

  const lists = LAYER_LISTS.map((name) => listOf(style, name));
  const prints: Haze[] = [];

  for (const [at, value] of indexed(split(style.backgroundImage))) {
    const url = soleUrl(value);
    const strip = stripAt(scene, el, layerAt(lists, value, at), style);

    if (strip !== null && (typeof strip === "string" || "complete" in strip)) {
      waitsFor(scene, facts, strip);

      return null;
    }

    const print =
      strip ?? (url === undefined ? null : grainAt(scene, el, url, facts));

    if (print === null) {
      return null;
    }

    prints.push(print);
  }

  return prints.toReversed();
};

const grainsIn = (
  scene: Scene,
  el: Element,
  style: CSSStyleDeclaration,
  facts: Facts
): Haze[] | null => {
  if (blendsLayers(style)) {
    return null;
  }

  const grains: Haze[] = [];

  for (const layer of argsOfList(style.backgroundImage)) {
    const url = soleUrl(layer);
    const grain = url === undefined ? null : grainAt(scene, el, url, facts);

    if (grain === null) {
      return null;
    }

    grains.push(grain);
  }

  return grains.toReversed();
};

const MIXES: Readonly<Record<string, (under: number, over: number) => number>> =
  {
    darken: Math.min,
    lighten: Math.max,
    multiply: (under, over) => (under * over) / BYTE,
    screen: (under, over) => under + over - (under * over) / BYTE,
  };

const mixed = (mode: string, under: number, over: number): number =>
  MIXES[mode]?.(under, over) ?? over;

const grained = ([low, high]: Bound, grains: readonly Haze[]): Bound => {
  const least = [...low];
  const most = [...high];

  for (const { alpha, mode = "normal", tones } of grains) {
    for (const [channel, level] of indexed(least)) {
      const tone = mixed(mode, level, tones[0][channel] ?? 0);

      least[channel] = Math.floor(level + Math.min(0, tone - level) * alpha);
    }

    for (const [channel, level] of indexed(most)) {
      const tone = mixed(mode, level, tones[1][channel] ?? BYTE);

      most[channel] = Math.ceil(level + Math.max(0, tone - level) * alpha);
    }
  }

  return [least, most];
};

const stackOn = (
  base: Bound | null,
  sheets: readonly Sheet[]
): Bound | null => {
  let bound = base;

  for (const sheet of sheets) {
    const rgba = rgbaIn(sheet.color);

    if (bound === null || rgba === undefined) {
      return null;
    }

    const { a, b, g, r } = rgba;
    const [low, high] = bound;

    bound = grained(
      [
        [r, g, b].map((level, at) =>
          Math.floor((low[at] ?? 0) * (1 - a) + level * BYTE * a)
        ),
        [r, g, b].map((level, at) =>
          Math.ceil((high[at] ?? BYTE) * (1 - a) + level * BYTE * a)
        ),
      ],
      sheet.grains
    );
  }

  return bound;
};

const laneOf = ({ area, scope }: Scene, box: Box): Box => {
  const left = Math.max(box.left, area.left);
  const right = Math.min(box.left + box.width, area.left + area.width);

  return (SCROLLING.has(getComputedStyle(scope).overflowX) &&
    scope.scrollWidth > scope.clientWidth) ||
    right <= left
    ? box
    : { height: box.height, left, top: box.top, width: right - left };
};

const reachesFloor = (dig: Dig, scene: Scene, el: Element): boolean => {
  const { box, free, reach } = dig;
  const style = getComputedStyle(el);

  if (reach === null && holdsAll(style, free)) {
    return true;
  }

  const shape = radiiOf(style).length === 0 ? null : roundOf(el, style);

  return shape === null || !upright(scene.chain)
    ? within(reach ?? box, paddingOf(el, style)) && radiiOf(style).length === 0
    : roundIn({ box: reach ?? laneOf(scene, box), radii: [] }, shape);
};

const inOrder = (mists: readonly Mist[]): Haze[] =>
  mists
    .toSorted((one, other) => {
      if (one.el === other.el) {
        return 0;
      }

      return paintsBefore(one.el, other.el) ? -1 : 1;
    })
    .map(({ haze }) => haze);

const spannedBy = (
  [low, high]: Bound,
  tones: readonly (string | Rgba)[]
): Bound | null => {
  const more = boundOf(tones);

  return (
    more && [
      low.map((level, at) => Math.min(level, more[0][at] ?? level)),
      high.map((level, at) => Math.max(level, more[1][at] ?? level)),
    ]
  );
};

const groundOnBed = (
  { bed, hazes, sheets, tones }: Dig,
  color: string,
  el: Element
): Ground | null => {
  const own = sheets[0]?.el === el ? 1 : 0;
  const over = sheets.slice(own);
  const base = stackOn(boundOf([color]), sheets.slice(0, own));
  const wide = base && spannedBy(base, bed.tones);
  const bound = wide && stackOn(grained(wide, inOrder(bed.hazes)), over);

  if (bound === null || (tones.length === 0 && hazes.length === 0)) {
    return bound && { body: UNKNOWN, bound };
  }

  const all = spannedBy(bound, [...tones, ...over.map((sheet) => sheet.color)]);

  return (
    all && {
      body: UNKNOWN,
      bound: grained(all, [
        ...over.flatMap((sheet) => sheet.grains),
        ...inOrder(hazes),
      ]),
    }
  );
};

const groundOn = (dig: Dig, color: string, el: Element): Ground | null => {
  const { bed, glass, sheets, tones } = dig;
  const hazes = inOrder(dig.hazes);
  const grains = [...sheets.flatMap((sheet) => sheet.grains), ...hazes];

  if (bed.tones.length > 0 || bed.hazes.length > 0) {
    return groundOnBed(dig, color, el);
  }

  if (tones.length === 0 && grains.length === 0) {
    return {
      body: [color, ...sheets.map((sheet) => sheet.color)]
        .map(sheetOf)
        .join(""),
      bound: null,
    };
  }

  const glazed = glass !== null;

  if (glazed && grains.length > 0) {
    return null;
  }

  if (tones.length === 0 && hazes.length === 0) {
    const bound = stackOn(boundOf([color]), sheets);

    return bound && { body: UNKNOWN, bound };
  }

  const bound = boundOf([
    color,
    ...tones,
    ...sheets
      .filter((sheet) => sheet.outer || !glazed)
      .map((sheet) => sheet.color),
  ]);

  return (
    bound && {
      body:
        UNKNOWN +
        sheets
          .filter((sheet) => !sheet.outer && glazed)
          .map((sheet) => sheetOf(sheet.color))
          .join(""),
      bound: grained(bound, grains),
    }
  );
};

const settleOn = (
  dig: Dig,
  scene: Scene,
  el: Element,
  color: string
): Ground | null =>
  tonesUnder(dig, scene, el) || !driftTones(dig, scene, el)
    ? null
    : groundOn(dig, color, el);

const frostReach = (box: Box, frost: number, el: Element): Box => {
  const near = grown(box, Math.ceil(frost * 3) + RIM);
  const rim = grown(el.getBoundingClientRect(), RIM);
  const left = Math.max(near.left, rim.left);
  const top = Math.max(near.top, rim.top);

  return {
    height: Math.min(near.top + near.height, rim.top + rim.height) - top,
    left,
    top,
    width: Math.min(near.left + near.width, rim.left + rim.width) - left,
  };
};

const layOn = (dig: Dig, scene: Scene, el: Element, frost: number): boolean => {
  const style = getComputedStyle(el);
  const shape = roundOf(el, style);
  const { reach } = dig;
  const grains =
    style.backgroundImage === "none" || frost > 0
      ? []
      : grainsIn(scene, el, style, dig.facts);

  if (
    (frost > 0 && dig.glass !== null) ||
    shape === null ||
    grains === null ||
    !flatFill(style, grains.length > 0) ||
    !upright(scene.chain) ||
    !(reach === null
      ? dig.ports.some((port) => roundIn(port, shape))
      : roundIn({ box: reach, radii: [] }, shape))
  ) {
    return false;
  }

  if (alphaOf(style.backgroundColor) > 0 || grains.length > 0) {
    dig.sheets.unshift({
      color: style.backgroundColor,
      el,
      grains,
      outer: dig.glass !== null,
    });
  }

  if (frost > 0) {
    dig.reach = frostReach(dig.box, frost, el);
    dig.glass = el;
  }

  return true;
};

const rimmedOnly = (style: CSSStyleDeclaration): boolean =>
  alphaOf(style.backgroundColor) === 0 &&
  style.backgroundImage === "none" &&
  !style.boxShadow.includes("inset");

const bareRoot = (el: Element, scene: Scene, facts: Facts): boolean => {
  const style = getComputedStyle(el);

  return (
    !grouped(style) &&
    !bordered(style) &&
    !offPalette(style) &&
    !visibleShadow(style.boxShadow) &&
    style.contain === "none" &&
    style.backgroundImage === "none" &&
    !pseudoBlocks(el, scene, facts)
  );
};

const canvasFloor = (scene: Scene, facts: Facts): string | null => {
  const html = DOC.documentElement(document);
  const body: Element | null = DOC.body(document);
  const { canvas } = scene.request;

  if (
    canvas === null ||
    canvas.a < 1 ||
    body === null ||
    [html, body].every(
      (el) => alphaOf(getComputedStyle(el).backgroundColor) > 0
    ) ||
    !bareRoot(html, scene, facts) ||
    !bareRoot(body, scene, facts)
  ) {
    return null;
  }

  const [r, g, b] = [canvas.r, canvas.g, canvas.b].map((level) =>
    Math.round(level * BYTE)
  );

  return `rgb(${r}, ${g}, ${b})`;
};

const groundOnCanvas = (dig: Dig, scene: Scene): Ground | null => {
  const canvas = canvasFloor(scene, dig.facts);

  return canvas === null
    ? null
    : settleOn(dig, scene, DOC.documentElement(document), canvas);
};

const floorAt = (dig: Dig, scene: Scene, el: Element): Ground | null => {
  const style = getComputedStyle(el);
  const grains =
    style.backgroundImage === "none"
      ? []
      : grainsIn(scene, el, style, dig.facts);

  if (
    grains === null ||
    (el !== scene.scope && !reachesFloor(dig, scene, el))
  ) {
    return null;
  }

  if (grains.length > 0) {
    dig.sheets.unshift({
      color: "transparent",
      el,
      grains,
      outer: dig.glass !== null,
    });
  }

  return settleOn(dig, scene, el, style.backgroundColor);
};

const mixesGround = (
  scene: Scene,
  { glass }: Dig,
  at: number,
  el: Element
): boolean => {
  const style = getComputedStyle(el);

  return (
    (glass === null
      ? grouped(style) && !casts(style)
      : rootsBackdrop(style, el)) &&
    frostIn(style) === 0 &&
    !inertFade(scene.chain, at, linesOf(scene.el))
  );
};

const groundOf = (scene: Scene, facts: Facts): Ground | null => {
  const { scope } = scene;
  const dig: Dig = {
    bed: { hazes: [], tones: [] },
    box: scope.getBoundingClientRect(),
    facts,
    free: false,
    glass: null,
    hazes: [],
    ports: portsOf(scene),
    reach: null,
    sheets: [],
    tones: [],
  };

  for (let at = scene.chain.indexOf(scope); at >= 0; at -= 1) {
    const el = scene.chain[at];

    if (el === undefined) {
      return null;
    }

    if (portal(el)) {
      return groundOnCanvas(dig, scene);
    }

    const style = getComputedStyle(el);
    const frost = frostIn(style);
    const glassy = frost !== null && frost > 0;

    if (
      frost === null ||
      mixesGround(scene, dig, at, el) ||
      (el !== scope && pseudoBlocks(el, scene, facts))
    ) {
      return null;
    }

    if (solidFloor(style)) {
      return floorAt(dig, scene, el);
    }

    if (
      (paintsBox(style) || glassy) &&
      !(el === scope && rimmedOnly(style)) &&
      !layOn(dig, scene, el, frost)
    ) {
      return null;
    }

    dig.free ||= freeOf(style) !== "";
  }

  return null;
};

const groundIn = (scene: Scene, facts: Facts): Ground | null => {
  const floor = floorOf(scene.scope);

  return floor === null ? groundOf(scene, facts) : { body: floor, bound: null };
};

const cut = (
  el: Element,
  rects: readonly DOMRect[],
  { frame, slip }: { frame: Frame | null; slip: Point }
): boolean => {
  if (portal(el)) {
    return false;
  }

  const style = getComputedStyle(el);
  const wide =
    SCROLLABLE.has(style.overflowX) && el.scrollWidth > el.clientWidth + 1;
  const tall =
    SCROLLABLE.has(style.overflowY) && el.scrollHeight > el.clientHeight + 1;

  if (!(wide || tall)) {
    return false;
  }

  const box = flatRect(el.getBoundingClientRect(), frame, slip);
  const left = box.left + widthOf(style, "left");
  const top = box.top + widthOf(style, "top");

  return rects.some(
    (rect) =>
      rect.left < left - 1 ||
      rect.top < top - 1 ||
      rect.right > left + el.clientWidth + 1 ||
      rect.bottom > top + el.clientHeight + 1
  );
};

const newFacts = (): Facts => ({
  blank: false,
  blur: 0,
  blended: false,
  even: 0,
  flip: false,
  foreign: 0,
  ground: null,
  harsh: false,
  haze: 0,
  hazes: [],
  loading: false,
  masks: 0,
  mixed: false,
  narrow: 0,
  pictures: [],
  roves: [],
  sampling: false,
  sheer: false,
  mist: 0,
  smear: 0,
  soft: false,
  spin: 0,
  twist: false,
  unknown: 0,
  wide: false,
});

const usable = (facts: Facts): boolean =>
  (facts.hazes.length === 0 || !crossed(facts)) &&
  (facts.masks === 0 || (facts.masks === 1 && !facts.mixed && !facts.harsh)) &&
  (facts.unknown === 0 ||
    !(
      facts.harsh ||
      facts.twist ||
      (facts.flip && facts.unknown > 1) ||
      facts.spin > 1 ||
      (facts.spin === 1 && (facts.soft || facts.flip))
    ));

const sheerCanvas = (style: CSSStyleDeclaration): boolean => {
  const alpha = alphaOf(style.backgroundColor);

  return (
    alpha < 1 &&
    (alpha > 0 || style.backgroundImage !== "none") &&
    !opaqueGradient(style)
  );
};

const PURE_GRADIENT = /^(?:repeating-)?(?:linear|radial|conic)-gradient\(/u;

const MAX_TILES = 64;

const eachIs = (value: string, want: string): boolean =>
  argsOfList(value).every((part) => part === want);

const evenly = (
  style: CSSStyleDeclaration,
  root: CSSStyleDeclaration,
  { height, width }: Box
): boolean =>
  argsOfList(style.backgroundImage).every((image) =>
    PURE_GRADIENT.test(image)
  ) &&
  eachIs(style.backgroundAttachment, "scroll") &&
  eachIs(style.backgroundSize, "auto") &&
  eachIs(style.backgroundOrigin, "padding-box") &&
  eachIs(style.backgroundRepeat, "repeat") &&
  SIDES.every((side) => widthOf(root, side) === 0) &&
  height >= 1 &&
  width >= 1 &&
  Number.isInteger(height) &&
  Number.isInteger(width);

const canvasTiles = (
  reach: Box,
  rect: DOMRect,
  style: CSSStyleDeclaration,
  root: CSSStyleDeclaration
): DOMRect[] | null => {
  if (style.backgroundImage === "none" || within(reach, rect)) {
    return [rect];
  }

  if (!evenly(style, root, rect)) {
    return null;
  }

  const { height, left, top, width } = rect;
  const col = Math.floor((reach.left - left) / width);
  const row = Math.floor((reach.top - top) / height);
  const cols = Math.ceil((reach.left + reach.width - left) / width) - col;
  const rows = Math.ceil((reach.top + reach.height - top) / height) - row;

  return cols * rows > MAX_TILES
    ? null
    : times(
        cols * rows,
        (at) =>
          new DOMRect(
            left + (col + (at % cols)) * width,
            top + (row + Math.floor(at / cols)) * height,
            width,
            height
          )
      );
};

const PINNED_LOOK = [
  "background-color",
  "background-image",
  "background-position",
  "background-repeat",
  "background-size",
];

const pinnedRange = (style: CSSStyleDeclaration): Bound | null => {
  const base = parseColor(style.backgroundColor);
  const attached = argsOfList(style.backgroundAttachment);

  if (
    base === null ||
    base.outOfGamut ||
    !attached.includes("fixed") ||
    (base.rgba.a < 1 && attached.includes("scroll")) ||
    attached.includes("local") ||
    vivid(style.backgroundImage) ||
    !argsOfList(style.backgroundImage).every(
      (image) => image === "none" || PURE_GRADIENT.test(image)
    )
  ) {
    return null;
  }

  const hull = gradientHull(style, null, new DOMRect());

  return hull === null || (base.rgba.a < 1 && hull.some(({ a }) => a < 1))
    ? null
    : boundOf(hull.map((tone) => blend(tone, base.rgba)));
};

const flatCanvas = (tones: Bound, facts: Facts): string => {
  facts.unknown += 1;
  facts.hazes.push(tones);

  return `<div style="position:absolute;left:-${FAR}px;top:-${FAR}px;width:${FAR * 3}px;height:${FAR * 3}px;background:var(--h${facts.hazes.length - 1})"></div>`;
};

const SEATS = new WeakMap<
  Element,
  { at: string; moved: boolean; view: string }
>();

const roamed = ({ el, style }: Node): boolean => {
  const at = style.backgroundPosition;
  const { height, width } = viewOf();
  const view = `${width} ${height}`;
  const seen = SEATS.get(el) ?? { at, moved: false, view };

  if (seen.view !== view) {
    seen.at = at;
    seen.view = view;
  }

  seen.moved ||= seen.at !== at;
  SEATS.set(el, seen);

  return seen.moved;
};

const pinnedBands = (node: Node, scene: Scene): Picture | "sampling" | null => {
  const { style } = node;

  if (
    roamed(node) ||
    scene.sweep === null ||
    !eachIs(style.backgroundAttachment, "fixed")
  ) {
    return null;
  }

  const { height, width } = viewOf();
  const look = [
    "position:absolute;left:0;top:0",
    `width:${width}px;height:${height}px`,
    ...PINNED_LOOK.map((name) => `${name}:${style.getPropertyValue(name)}`),
  ].join(";");
  const run = runFor(
    node,
    scene,
    {
      body: `<div style="${escaped(look)}"></div>`,
      floor: null,
      passes: [{ gate: "", look: "low" }],
      pictures: [],
    },
    newFacts()
  );

  if (run?.state === "sampling") {
    run.wakes.set(scene.el, wakeOf(scene));

    return "sampling";
  }

  return run === null || run.merged
    ? null
    : sweptShades(run, scene.el, scene.sweep);
};

const pinnedCanvas = (
  node: Node,
  range: Bound,
  scene: Scene,
  facts: Facts
): string => {
  const shown = pinnedBands(node, scene);

  if (shown === null || shown === "sampling") {
    facts.sampling ||= shown !== null;

    return flatCanvas(range, facts);
  }

  return pictured(shown, facts);
};

const oddCanvas = (
  root: CSSStyleDeclaration,
  style: CSSStyleDeclaration
): boolean =>
  grouped(root) ||
  visibleShadow(root.boxShadow) ||
  root.contain !== "none" ||
  style.contain !== "none" ||
  lazy(root) ||
  lazy(style) ||
  offPalette(style) ||
  style.backgroundClip.includes("text");

const offRim = (
  scene: Scene,
  rect: DOMRect,
  root: CSSStyleDeclaration
): boolean => {
  const [top = 0, right = 0, bottom = 0, left = 0] = SIDES.map((side) =>
    widthOf(root, side)
  );

  return (
    scene.frame === null &&
    within(
      scene.reach,
      new DOMRect(
        rect.left + left,
        rect.top + top,
        rect.width - left - right,
        rect.height - top - bottom
      )
    )
  );
};

const canvasLifts = (
  { rect, style }: Node,
  scene: Scene,
  root: CSSStyleDeclaration
): boolean =>
  scene.frame === null &&
  within(scene.reach, rect) &&
  !bordered(root) &&
  !bordered(style) &&
  eachIs(style.backgroundClip, "border-box") &&
  !style.backgroundOrigin.includes("content-box");

const canvasFill = ({ backgroundColor }: CSSStyleDeclaration): string =>
  `<div style="${escaped(
    `position:absolute;left:-${FAR}px;top:-${FAR}px;width:${FAR * 3}px;height:${FAR * 3}px;background:${backgroundColor}`
  )}"></div>`;

const rasterOnly = (image: string): boolean => {
  const url = soleUrl(image);

  return (
    image === "none" || (typeof url === "string" && vectorAt(url) === null)
  );
};

const canvasSpreads = (
  { style }: Node,
  scene: Scene,
  root: CSSStyleDeclaration
): boolean =>
  scene.frame === null &&
  !scene.raw &&
  !bordered(root) &&
  !bordered(style) &&
  !blendsLayers(style) &&
  !style.backgroundOrigin.includes("content-box") &&
  argsOfList(style.backgroundImage).every(rasterOnly);

const spreadCanvas = (
  node: Node,
  scene: Scene,
  facts: Facts,
  { origin, root }: { origin: Point; root: CSSStyleDeclaration }
): string => {
  const { height, left, top, width } = scene.reach;
  const drawn = new DOMRect(left, top, width, height);
  const lift = lifterOf(node, scene, facts, drawn);
  let read = canvasSpreads(node, scene, root);
  const look = read
    ? layersOf(node, facts, false, (layer) => {
        const shown = lift(layer);

        read &&= shown !== null;

        return shown;
      })
    : [];

  if (!read) {
    facts.unknown += 1;

    return UNKNOWN;
  }

  return (
    canvasFill(node.style) + tagged([...placedAt(drawn, origin), ...look], "")
  );
};

const canvasNode = (
  scene: Scene,
  facts: Facts,
  origin: Point
): string | null => {
  const html = DOC.documentElement(document);
  const body: Element | null = DOC.body(document);
  const root = getComputedStyle(html);
  const own =
    alphaOf(root.backgroundColor) > 0 || root.backgroundImage !== "none";
  const owner = own || body === null ? html : body;
  const style = owner === html ? root : getComputedStyle(owner);
  const rect = flatRect(
    html.getBoundingClientRect(),
    null,
    slipFor(scene, html)
  );
  const node: Node = {
    adrift: false,
    bare: false,
    clips: [],
    el: owner,
    fore: null,
    group: false,
    haze: null,
    kids: [],
    media: false,
    pinned: false,
    rect,
    style,
    veils: [],
  };
  const tiles = canvasTiles(scene.reach, rect, style, root);
  const range = pinnedRange(style);

  if (
    oddCanvas(root, style) ||
    (bordered(root) && !offRim(scene, rect, root))
  ) {
    return null;
  }

  const bare = scene.nodes.get(owner);

  if (bare !== undefined) {
    bare.bare = true;
  }

  facts.wide ||= vivid(style.backgroundColor) || vivid(style.backgroundImage);
  facts.sheer = sheerCanvas(style);

  if (range !== null) {
    return pinnedCanvas(node, range, scene, facts);
  }

  if (tiles === null) {
    return spreadCanvas(node, scene, facts, { origin, root });
  }

  const fill = canvasFill(style);

  if (style.backgroundImage === "none") {
    return fill;
  }

  const lift = canvasLifts(node, scene, root)
    ? lifterOf(node, scene, facts, rect)
    : null;
  const blended = blendsLayers(style);

  const look = [
    ...layersOf(node, facts, blended, (layer) => {
      if (lift !== null) {
        return lift(layer);
      }

      const url = inlined(layer.image);

      facts.loading ||= url !== null && awaited(scene, url);

      return null;
    }),
    ...SIDES.flatMap((side) => {
      const padding = root.getPropertyValue(`padding-${side}`);
      const width = widthOf(root, side);

      return [
        `padding-${side}:${padding}`,
        `border-${side}:${width}px solid transparent`,
      ];
    }),
  ];

  return (
    (blended && alphaOf(style.backgroundColor) < 1 ? "" : fill) +
    tiles
      .map((tile) => tagged([...placedAt(tile, origin), ...look], ""))
      .join("")
  );
};

const rootGroup = (base: string, body: string): string =>
  `${base}<div style="${ROOT_GROUP}">${body}</div>`;

const staged = (body: string, facts: Facts, win: Box): Stage | null =>
  usable(facts) && !(facts.mixed && facts.sheer)
    ? { body, facts, mapped: facts.wide ? mappedOf(body) : null, win }
    : null;

const mixesInside = ({ nodes }: Scene): boolean =>
  [...nodes.values()].some(({ style, veils }) =>
    [style, ...veils.map((veil) => veil.style)].some(
      (skin) => skin.mixBlendMode !== "normal"
    )
  );

const groundBody = (scene: Scene, facts: Facts): string => {
  const parted = mixesInside(scene) && groupedOver(scene.scope);
  const ground = scene.open && !parted ? groundIn(scene, facts) : null;

  facts.unknown += ground === null || ground.bound !== null ? 1 : 0;
  facts.ground = ground?.bound ?? null;

  return ground?.body ?? UNKNOWN;
};

const stageOf = (
  scene: Scene,
  win: Box,
  part: "all" | "below" | "top",
  holder: Node | null
): Stage | null => {
  const facts = newFacts();
  const origin = { x: win.left, y: win.top };
  const html = DOC.documentElement(document);
  const rooted = part !== "top" && scene.scope === html;
  let base = "";
  let body = "";

  if (part === "top") {
    facts.unknown += 1;
    body += UNKNOWN;
  } else if (rooted) {
    const canvas = canvasNode(scene, facts, origin);

    if (canvas === null) {
      return null;
    }

    if (scene.request.canvas === null) {
      facts.unknown += 1;
      base = UNKNOWN;
    }

    body += canvas;
  } else {
    body += groundBody(scene, facts);
  }

  const glass =
    scene.glass === null ? null : (scene.nodes.get(scene.glass) ?? null);

  if (part === "top" && glass !== null) {
    const kept = glass.clips;

    glass.clips = [];
    body += emit(glass, origin, scene, facts, holder);
    glass.clips = kept;
  } else {
    const inked = holder === null && part === "all";
    const { under, upper } = layered(scene, scene.top, inked);

    scene.skip = part === "below" ? scene.glass : null;

    for (const kid of under) {
      body += emit(kid, origin, scene, facts, holder);
    }

    scene.skip = null;

    if (inked) {
      body += INK;
    }

    for (const kid of upper) {
      body += emit(kid, origin, scene, facts, holder);
    }
  }

  const under = base === "" ? sheetOf("#fff") : base;

  return staged(
    rooted ? rootGroup(base, (facts.blended ? under : "") + body) : body,
    facts,
    win
  );
};

const scopeOf = (chain: readonly Element[]): number => {
  for (let at = chain.length - 1; at > 0; at -= 1) {
    const el = chain[at];

    if (el !== undefined && drifts(el, styleAt(el))) {
      return at;
    }
  }

  return 0;
};

const leavesPort = (chain: readonly Element[], port: number): boolean => {
  let free: Free = "";

  for (const [at, el] of [...indexed(chain)].toReversed()) {
    if (at < port) {
      break;
    }

    const style = getComputedStyle(el);

    if (heldBy(free, style)) {
      free = "";
    }

    if (at > port) {
      free ||= freeOf(style);
    }
  }

  return free !== "";
};

const glassIn = (
  chain: readonly Element[],
  from: number
): { el: Element | null; sigma: number } | null => {
  let found: Element | null = null;
  let sigma = 0;
  let rooted = false;

  for (const [at, el] of indexed(chain.slice(from))) {
    const style = getComputedStyle(el);
    const backdrop = backdropOf(style);

    if (backdrop !== "none") {
      const blurs = [...backdrop.matchAll(BLUR)];

      if (found !== null || rooted || blurs.length > 1) {
        return null;
      }

      found = el;
      sigma = Number(blurs[0]?.groups?.radius ?? 0);
    }

    rooted ||=
      found === null &&
      (at === 0
        ? toned(style) ||
          (rootsBackdrop(style, el) && alphaOf(style.backgroundColor) !== 1)
        : rootsBackdrop(style, el));
  }

  return { el: found, sigma };
};

const beside = (
  scene: Scene,
  node: Element,
  style: CSSStyleDeclaration
): boolean => {
  if (
    scene.lines.length === 0 ||
    !(scene.glass !== null && holdsFlat(scene.glass, node)) ||
    SPREADING.test(style.filter) ||
    (tagOf(node) === "svg" && style.overflowX === "visible") ||
    node.getAnimations().length > 0 ||
    boxedPseudo(node, scene.ctx, true)
  ) {
    return false;
  }

  const box = grown(node.getBoundingClientRect(), haloOf(style) + 1);

  return !scene.lines.some((line) => meets(line, box));
};

const REFLECT = "-webkit-box-reflect";

const flowsUp = (from: Element, top: Element): boolean => {
  for (
    let at: Element | null = from;
    at !== null && at !== top;
    at = flatParentOf(at)
  ) {
    const style = getComputedStyle(at);

    if (
      !["static", "relative"].includes(style.position) ||
      drifts(at, style) ||
      playingOn(at).length > 0
    ) {
      return false;
    }
  }

  return true;
};

const MAX_CHIP = 50;

const keepsIn = (el: Element): boolean => {
  const style = getComputedStyle(el);

  return (
    style.display !== "list-item" &&
    style.borderImageSource === "none" &&
    !visibleShadow(style.textShadow) &&
    !((leadingNumber(style.webkitTextStrokeWidth) || 0) > 0) &&
    ["", "none"].includes(style.getPropertyValue(REFLECT)) &&
    !(tagOf(el) === "svg" && style.overflowX === "visible") &&
    !(style.objectFit !== "fill" && style.overflowX === "visible") &&
    !["::first-line", "::first-letter"].some((part) =>
      visibleShadow(getComputedStyle(el, part).textShadow)
    ) &&
    playingOn(el).length === 0
  );
};

const compact = (chip: Element, ctx: RuleContext): boolean => {
  const inside = chip.querySelectorAll("*");

  return (
    inside.length <= MAX_CHIP &&
    [chip, ...inside].every((el) => keepsIn(el) && !boxedPseudo(el, ctx, true))
  );
};

const passesGlass = (
  scene: Scene,
  node: Element,
  style: CSSStyleDeclaration
): boolean => {
  const top = commonOf(node, scene.el);

  if (
    scene.glass === null ||
    scene.lines.length === 0 ||
    top === null ||
    top === node ||
    holdsFlat(scene.glass, node) ||
    SPREADING.test(style.filter) ||
    SELF_DRAWN.has(tagOf(node)) ||
    node.namespaceURI === SVG_NS ||
    !compact(node, scene.ctx) ||
    !flowsUp(node, top) ||
    !flowsUp(scene.el, top)
  ) {
    return false;
  }

  const box = node.getBoundingClientRect();

  return [box, ...haloBands(node, style, box, []), ...inkRects(node)].every(
    (part) => !scene.lines.some((line) => meets(line, grown(part, 1)))
  );
};

const steadyBy = (
  scene: Scene,
  node: Element,
  style: CSSStyleDeclaration
): boolean => {
  const { chain, scope } = scene;
  const { position } = style;
  const parent = flatParentOf(node);
  const holder =
    position === "absolute" && node instanceof HTMLElement
      ? node.offsetParent
      : parent;
  const from = holder === null ? -1 : chain.indexOf(holder);
  const to = chain.indexOf(scope);
  const scoped = styleAt(scope);

  return (
    parent !== null &&
    chain.indexOf(parent) >= from &&
    from >= 0 &&
    from < to &&
    !pinsAt(style) &&
    !pinsAt(scoped) &&
    !raised(scope) &&
    chain.slice(from, to).every((el) => !drifts(el, getComputedStyle(el)))
  );
};

const bareRim = (style: CSSStyleDeclaration): boolean =>
  alphaOf(style.backgroundColor) === 0 &&
  style.backgroundImage === "none" &&
  !visibleShadow(style.boxShadow) &&
  !outlines(style) &&
  bordered(style) &&
  !grouped(style) &&
  slid(style);

const rimOutside = (
  scene: Scene,
  node: Element,
  style: CSSStyleDeclaration
): boolean => {
  if (
    !scene.open ||
    scene.frame !== null ||
    insideScope(scene, node) ||
    !bareRim(style) ||
    framed(node) ||
    SELF_DRAWN.has(tagOf(node)) ||
    node.namespaceURI === SVG_NS ||
    NON_SPACE.test(node.textContent ?? "") ||
    scene.ctx.shadowRootOf(node) !== null ||
    boxedPseudo(node, scene.ctx, true) ||
    node.getAnimations().length > 0 ||
    !steadyBy(scene, node, style)
  ) {
    return false;
  }

  const shape = roundOf(node, style);

  return shape !== null && portsOf(scene).some((port) => roundIn(port, shape));
};

const smeared = (scene: Scene, node: Element): boolean =>
  unscaled(scene) && !NON_SPACE.test(node.textContent ?? "");

const pastGlass = (
  scene: Scene,
  node: Element,
  above: boolean,
  band: boolean
): boolean =>
  scene.glass !== null && above && (band || !holdsFlat(scene.glass, node));

const STACKED = /^(?:block|flow-root|flex)$/u;

const endsBefore = (el: Element, style: CSSStyleDeclaration): boolean =>
  ["static", "relative"].includes(style.position) &&
  style.float === "none" &&
  !tilted(style) &&
  style.transform === "none" &&
  style.translate === "none" &&
  [style.top, style.bottom].every((at) => at === "auto" || at === "0px") &&
  leadingNumber(style.marginBottom) >= 0 &&
  leadingNumber(style.marginTop) >= 0 &&
  el.namespaceURI !== SVG_NS;

const precedes = (bar: Element, first: Element): boolean => {
  const parent = bar.parentElement;
  const held = parent === null ? null : getComputedStyle(parent);

  if (
    held === null ||
    held.writingMode !== "horizontal-tb" ||
    !STACKED.test(held.display) ||
    (held.display === "flex" && held.flexDirection !== "column") ||
    leadingNumber(getComputedStyle(bar).marginTop) < 0
  ) {
    return false;
  }

  for (
    let at = previousSiblingOf(bar);
    at !== null;
    at = previousSiblingOf(at)
  ) {
    const style = getComputedStyle(at);

    if (at === first) {
      return endsBefore(at, style);
    }

    if (
      style.display !== "none" &&
      (leadingNumber(style.marginTop) < 0 ||
        leadingNumber(style.marginBottom) < 0)
    ) {
      return false;
    }
  }

  return false;
};

const restsLast = (scene: Scene, bar: Element): boolean => {
  const style = getComputedStyle(bar);

  return (
    style.position === "sticky" &&
    style.top === "auto" &&
    style.bottom === "0px" &&
    !tilted(style) &&
    style.transform === "none" &&
    style.translate === "none" &&
    leadingNumber(style.marginBottom) === 0 &&
    scene.pin === null &&
    scene.frame === null &&
    scene.lines.every((line) => {
      const box = bar.getBoundingClientRect();

      return line.top >= box.top - 1 && line.bottom <= box.bottom + 1;
    })
  );
};

const besideFlow = (el: Element): boolean => {
  const { display, position } = getComputedStyle(el);

  return display === "none" || ["absolute", "fixed"].includes(position);
};

const neighborOf = (el: Element, back: boolean): Element | null => {
  const step = (at: Element): Element | null =>
    back ? previousSiblingOf(at) : nextSiblingOf(at);
  let at = step(el);

  while (at !== null && besideFlow(at)) {
    at = step(at);
  }

  return at;
};

const barTop = (bar: Element): number | null => {
  const shell = bar.parentElement;
  const before = neighborOf(bar, true);

  if (shell === null || before === null || neighborOf(bar, false) !== null) {
    return null;
  }

  const style = getComputedStyle(shell);
  const end =
    shell.getBoundingClientRect().bottom -
    leadingNumber(style.paddingBottom) -
    widthOf(style, "bottom");
  const above = before.getBoundingClientRect().bottom;

  return above <= end - bar.getBoundingClientRect().height + 1 ? above : null;
};

const SHRUNK =
  /^(?:none|matrix\((?:0|1|0?\.\d+), 0, 0, (?:0|1|0?\.\d+), 0, 0\))$/u;

const inwardShadow = (style: CSSStyleDeclaration): boolean =>
  !visibleShadow(style.boxShadow) ||
  style.boxShadow
    .split(SHADOW_SPLIT)
    .every((shadow) => shadow.includes("inset"));

const spillBelow = (style: CSSStyleDeclaration): number | null => {
  const haze = hazeOf(style.filter);

  return haze === null ||
    !inwardShadow(style) ||
    outlines(style) ||
    style.borderImageSource !== "none" ||
    !["", "none"].includes(style.getPropertyValue(REFLECT))
    ? null
    : haze;
};

const drawsPast = (el: Element, style: CSSStyleDeclaration): boolean =>
  tagOf(el) === "svg" && style.overflowY === "visible";

const NO_WORDS: ReadonlySet<string> = new Set(['""', "none", "normal"]);

const holdsPseudo = (el: Element, style: CSSStyleDeclaration): boolean =>
  getComputedStyle(el).display === "inline"
    ? style.display === "inline" && !paintsBox(style)
    : el.scrollHeight <= el.clientHeight + 1;

const wordsEnd = (el: Element, style: CSSStyleDeclaration): number | null => {
  const bottoms = textRects(el).map(({ bottom }) => bottom);

  return bottoms.length > 0 && visibleShadow(style.textShadow)
    ? null
    : Math.max(...bottoms, el.getBoundingClientRect().bottom);
};

const pseudoEnd = (el: Element, style: CSSStyleDeclaration): number | null => {
  if (style.position === "absolute") {
    return areaOfPseudo(el, "absolute", style).box.bottom;
  }

  return style.position === "static" &&
    SHRUNK.test(style.transform) &&
    ["translate", "rotate", "scale"].every(
      (name) => style.getPropertyValue(name) === "none"
    ) &&
    leadingNumber(style.marginBottom) >= 0 &&
    holdsPseudo(el, style)
    ? el.getBoundingClientRect().bottom
    : null;
};

const paintEnd = (el: Element, ctx: RuleContext): number | null => {
  const look = getComputedStyle(el);
  const own = spillBelow(look);
  let end = wordsEnd(el, look);

  if (own === null || end === null || drawsPast(el, look)) {
    return null;
  }

  if (!mayHavePseudos(el, ctx)) {
    return end + own;
  }

  for (const name of PSEUDOS) {
    const style = getComputedStyle(el, name);

    if (
      EMPTY.has(style.content) ||
      style.display === "none" ||
      (NO_WORDS.has(style.content) && !(paintsBox(style) || grouped(style)))
    ) {
      continue;
    }

    const spill = spillBelow(style);
    const bottom = pseudoEnd(el, style);

    if (bottom === null || spill === null) {
      return null;
    }

    end = Math.max(end, bottom + spill);
  }

  return end + own;
};

type Climb = { at: Element; bottom: number };

const climbed = (
  node: Element,
  shell: Element | null,
  ctx: RuleContext
): Climb | null => {
  let bottom = paintEnd(node, ctx);
  let at = node;
  let free = false;

  while (
    bottom !== null &&
    at.parentElement !== null &&
    at.parentElement !== shell
  ) {
    const { position } = styleAt(at);

    if (position === "fixed") {
      return null;
    }

    free = position === "absolute" || (free && position === "static");
    at = at.parentElement;

    const style = getComputedStyle(at);
    const haze = hazeOf(style.filter);

    if (haze === null || drawsPast(at, style)) {
      return null;
    }

    if (
      style.overflowY !== "visible" &&
      !(free && style.position === "static")
    ) {
      bottom = Math.min(bottom, at.getBoundingClientRect().bottom);
    }

    bottom += haze;
  }

  return bottom === null || at.parentElement === null ? null : { at, bottom };
};

const lastBar = (scene: Scene): Element | null => {
  const bar = scene.chain.find((el) => pinsAt(styleAt(el)));

  return bar !== undefined && restsLast(scene, bar) ? bar : null;
};

const scrollsOff = (scene: Scene, bar: Element, node: Element): boolean => {
  const rest = barTop(bar);
  const top =
    rest === null ? null : climbed(node, bar.parentElement, scene.ctx);

  return (
    rest !== null &&
    top !== null &&
    precedes(bar, top.at) &&
    top.bottom <= rest + 1
  );
};

const sparesText = (
  scene: Scene,
  node: Element,
  style: CSSStyleDeclaration
): boolean | null => {
  const still = idle(scene, node, style);
  const bar = lastBar(scene);

  if (bar === null || holdsFlat(bar, node) || barTop(bar) === null) {
    if (still && !inkUnder(scene, node)) {
      scene.clear.add(node);

      return true;
    }

    return beside(scene, node, style);
  }

  return scrollsOff(scene, bar, node) || (still ? null : false);
};

const COLUMN = 1e6;

const slidesAcross = (el: Element): boolean => {
  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    if (
      playingOn(at).some(scrubbed) ||
      (at.scrollWidth > at.clientWidth &&
        (at === DOC.documentElement(document) ||
          SCROLLING.has(getComputedStyle(at).overflowX)))
    ) {
      return true;
    }
  }

  return false;
};

const acrossOf = (scene: Scene): { left: number; right: number } | null => {
  let left = Math.min(...scene.ink.map((line) => line.left));
  let right = Math.max(...scene.ink.map((line) => line.right));
  let free: Free = "";

  for (let at: Element | null = scene.el; at; at = flatParentOf(at)) {
    const style = getComputedStyle(at);

    if (playingOn(at).some(scrubbed)) {
      return null;
    }

    if (at !== scene.el && heldBy(free, style)) {
      free = "";
    }

    if (at.scrollWidth > at.clientWidth) {
      if (at === DOC.documentElement(document)) {
        return null;
      }

      if (SCROLLING.has(style.overflowX) && free === "") {
        ({ left, right } = at.getBoundingClientRect());
      }
    }

    free ||= freeOf(style);
  }

  return { left, right };
};

const sideRims = (
  scene: Scene,
  node: Element,
  style: CSSStyleDeclaration,
  { left, right }: { left: number; right: number }
): boolean => {
  if (
    !bareRim(style) ||
    widthOf(style, "top") > 0 ||
    widthOf(style, "bottom") > 0 ||
    style.borderImageSource !== "none" ||
    framed(node) ||
    SELF_DRAWN.has(tagOf(node)) ||
    node.namespaceURI === SVG_NS ||
    scene.ctx.shadowRootOf(node) !== null
  ) {
    return false;
  }

  const box = node.getBoundingClientRect();
  const inset = cornerCut(style, box) + APART;

  return (
    left >= box.left + widthOf(style, "left") + inset &&
    right <= box.right - widthOf(style, "right") - inset
  );
};

const railsBeside = (
  scene: Scene,
  node: Element,
  style: CSSStyleDeclaration
): boolean => {
  const across =
    scene.ink.length > 0 && scene.frame === null ? acrossOf(scene) : null;

  return (
    across !== null &&
    (inert(scene, node, style) || sideRims(scene, node, style, across)) &&
    !NON_SPACE.test(node.textContent ?? "") &&
    node.getAnimations({ subtree: true }).length === 0 &&
    !boxedPseudo(
      node,
      scene.ctx,
      true,
      new DOMRect(across.left, -COLUMN, across.right - across.left, COLUMN * 2)
    ) &&
    !slidesAcross(node)
  );
};

const sparedIn = (
  scene: Scene,
  node: Element,
  style: CSSStyleDeclaration,
  above: boolean
): boolean | null => {
  if (!above) {
    return beside(scene, node, style);
  }

  const spared = sparesText(scene, node, style);

  if (
    spared === false &&
    (passesGlass(scene, node, style) ||
      rimOutside(scene, node, style) ||
      railsBeside(scene, node, style))
  ) {
    scene.clear.add(node);

    return true;
  }

  return spared;
};

const wordyCaster = (scene: Scene, node: Element): Element | null => {
  const caster = scene.glass === null ? casterOf(scene, node) : null;

  if (caster === null || smeared(scene, caster)) {
    return null;
  }

  if (paintsAbove(caster, scene.el)) {
    scene.above.add(layerOf(caster));
  }

  return caster;
};

const crowded = (
  casters: ReadonlySet<Element>,
  found: ReadonlyMap<Element, boolean>
): boolean =>
  [...casters].some((caster) =>
    [...found.keys()].some((node) => node !== caster && enfolds(caster, node))
  );

const softCaster = (scene: Scene, node: Element): Element | null => {
  scene.soft.add(node);

  return wordyCaster(scene, node);
};

const gather = (scene: Scene, rect: DOMRect): Map<Element, boolean> | null => {
  const found = new Map<Element, boolean>();
  const casters = new Set<Element>();
  const { spread } = scene;
  let blocked = false;

  const note = (
    node: Element,
    style: CSSStyleDeclaration,
    _shadow: boolean,
    away: boolean,
    spill?: unknown
  ): boolean => {
    const band = spill !== undefined;

    if (
      buried(scene, layerOf(node)) ||
      (band && spill !== null && !castsOver(node, scene.el))
    ) {
      return true;
    }

    const caster = band ? softCaster(scene, node) : null;

    if (caster !== null) {
      casters.add(caster);
      found.set(caster, (found.get(caster) ?? true) && away);

      return true;
    }

    const soft = band && smeared(scene, node);
    const above = band === soft && paintsAbove(node, scene.el);

    const spared = !band && sparedIn(scene, node, style, above);

    if (spared === true) {
      return true;
    }

    if (spared === null) {
      blocked = true;

      return false;
    }

    if (!band) {
      scene.direct.add(node);
    }

    if (band !== soft || pastGlass(scene, node, above, band)) {
      blocked = true;

      return false;
    }

    if (above) {
      scene.above.add(layerOf(node));
    }

    found.set(node, (found.get(node) ?? true) && away);

    return true;
  };

  if (
    underOthers(scene.el, rect, scene.ctx, note, false, true, spread, true) ||
    underOthers(scene.el, rect, scene.ctx, note, true, true, spread, true) ||
    blocked
  ) {
    return null;
  }

  return crowded(casters, found) ? null : found;
};

const twinned = (scene: Scene, ink: Rgba): boolean =>
  ink.a < 1 ||
  scene.above.size > 0 ||
  scene.capped ||
  sunkBelow(scene.el, (owner) => paintsBox(getComputedStyle(owner))) ||
  scene.chain.some((el) => {
    const node = scene.nodes.get(el);

    return node !== undefined && node.group && shaped(node.style);
  });

const holderOf = (scene: Scene): Node | null => {
  for (let at = scene.chain.length - 1; at >= 0; at -= 1) {
    const el = scene.chain[at];
    const node = el === undefined ? undefined : scene.nodes.get(el);

    if (node !== undefined && node.group) {
      return node;
    }
  }

  return null;
};

const ringsRound = (
  scene: Scene,
  el: Element,
  style: CSSStyleDeclaration
): boolean => {
  const seen = flatlyUnder(scene, el);

  return seen !== null && clearerOf(el, style)?.(seen) === true;
};

const cappedOutside = (scene: Scene, el: Element): boolean => {
  if (!mayHavePseudos(el, scene.ctx)) {
    return false;
  }

  for (const name of PSEUDOS) {
    const style = getComputedStyle(el, name);

    if (
      !absent(el, style, scene) &&
      drawsBox(el, style) &&
      !ringsRound(scene, el, style) &&
      foreAbove(el, { last: name === "::after", style }, scene.el)
    ) {
      return true;
    }
  }

  return false;
};

const veiledScope = (scene: Scene): boolean => {
  const { ctx, scope } = scene;

  if (!boxedPseudo(scope, ctx, false)) {
    return true;
  }

  const style = getComputedStyle(scope);
  const node: Node = {
    adrift: false,
    bare: false,
    clips: [],
    el: scope,
    fore: null,
    group: false,
    haze: null,
    kids: [],
    media: false,
    pinned: false,
    rect: flatRect(
      scope.getBoundingClientRect(),
      scene.frame,
      slipFor(scene, scope)
    ),
    style,
    veils: [],
  };
  const veils = holds("absolute", style) ? veilsOf(node, scene) : null;

  if (veils === null) {
    return false;
  }

  node.veils = veils.map((veil) => ({
    ...veil,
    passed: [...veil.passed, scope],
  }));

  layerVeils(node, scene.top);

  return true;
};

const stands = (
  el: Element,
  style: CSSStyleDeclaration,
  scene: Scene
): boolean =>
  style.display !== "contents" &&
  (paintsBox(style) || isolates(el) || columnFill(el, scene.ctx)?.a !== 0);

const linked = (scene: Scene): boolean => {
  const html = DOC.documentElement(document);
  const from = scene.chain.indexOf(scene.scope) + (scene.open ? 1 : 0);

  const outer = scene.chain.slice(0, scene.chain.indexOf(scene.scope));

  if (
    outer.some((el) => cappedOutside(scene, el)) ||
    (scene.open && !veiledScope(scene))
  ) {
    return false;
  }

  for (const [at, el] of indexed(scene.chain)) {
    scene.stirs.push(...stirsOf(el, scene.ctx));

    if (strange(el, scene.ctx)) {
      return false;
    }

    const nap = dozes(el, scene.chain[at + 1] ?? null, scene.ctx);

    if (nap !== false) {
      DOZE.by = nap ? el : DOZE.by;

      return false;
    }
  }

  for (const el of scene.chain.slice(from)) {
    const style = getComputedStyle(el);

    const kept = el !== html && stands(el, style, scene);

    if (el.namespaceURI === SVG_NS) {
      return false;
    }

    const rimmed =
      !kept &&
      boxedPseudo(el, scene.ctx, false, seenFrom(scene, el, scene.area));

    if ((kept || rimmed) && attach(scene, el) === null) {
      return false;
    }
  }

  return true;
};

type Part = "draw" | "skip" | "stop";

const inkUnder = (scene: Scene, el: Element): boolean => {
  const { textShadow } = getComputedStyle(el);

  if (
    scene.spread &&
    !(scene.glass !== null && holdsFlat(scene.glass, el)) &&
    !(paintsAbove(el, scene.el) && !visibleShadow(textShadow))
  ) {
    return inkOver(el, seenFrom(scene, el, scene.area));
  }

  const flat = turner(scene.frame);

  return flat === undefined
    ? inksMeet(
        inkRects(el),
        scene.ink.map((rect) => seenFrom(scene, el, rect))
      ) && lettersMeet(el, scene.el, (rect) => seenFrom(scene, el, rect))
    : !leveled(el, scene.frame) || inksMeet(inkRects(el, flat), scene.ink);
};

const SELF_DRAWN: ReadonlySet<string> = new Set([
  "details",
  "input",
  "meter",
  "progress",
  "select",
  "summary",
  "textarea",
]);

const barred = (el: Element, style: CSSStyleDeclaration): boolean => {
  const modes = [style.overflowX, style.overflowY];

  return (
    modes.includes("scroll") ||
    (modes.some((mode) => SCROLLING.has(mode)) &&
      (el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight))
  );
};

const pulsing = (
  el: Element,
  style: CSSStyleDeclaration,
  ctx: RuleContext
): boolean =>
  ctx.pass("replay:animated", animatedIn).has(el) &&
  pulsesOf(style, keysIn(playingOn(el).filter(everlasting))).length > 0;

const lettersOnly = (el: Element, style: CSSStyleDeclaration): boolean =>
  el.childElementCount === 0 &&
  split(style.backgroundClip).every((clip) => clip.trim() === "text") &&
  !frameFills(style) &&
  !visibleShadow(style.boxShadow) &&
  !bordered(style);

const inert = (
  scene: Scene,
  el: Element,
  style: CSSStyleDeclaration
): boolean =>
  !(framed(el) || SELF_DRAWN.has(tagOf(el))) &&
  el.namespaceURI !== SVG_NS &&
  (!paintsBox(style) || lettersOnly(el, style)) &&
  !conjures(el, style) &&
  !outlines(style) &&
  style.display !== "list-item" &&
  backdropOf(style) === "none" &&
  !barred(el, style) &&
  !pulsing(el, style, scene.ctx) &&
  scene.ctx.shadowRootOf(el) === null;

const idle = (scene: Scene, el: Element, style: CSSStyleDeclaration): boolean =>
  inert(scene, el, style) && !boxedPseudo(el, scene.ctx, true);

const SUNK_PART: Readonly<Record<Sink, Part>> = {
  clear: "draw",
  hidden: "skip",
  lost: "stop",
};

const partOf = (scene: Scene, el: Element, loose: boolean): Part => {
  if (scene.inChain.has(el)) {
    return el !== scene.el && inkUnder(scene, el) ? "stop" : "skip";
  }

  if (!insideScope(scene, el)) {
    return scene.above.has(el) || (loose && !paintsBefore(el, scene.scope))
      ? "stop"
      : "skip";
  }

  return loose ? SUNK_PART[sinkOf(scene, el)] : "draw";
};

const vacant = (el: Element, { filter }: CSSStyleDeclaration): boolean =>
  !filter.includes("url(") &&
  el.childElementCount === 0 &&
  !ownWords(el) &&
  movesOnly(el, false);

const drawsIn = (node: Node, style: CSSStyleDeclaration): boolean =>
  node.haze !== null || node.media || paintsBox(style) || node.veils.length > 0;

const pinsWith = (scene: Scene, layer: Element): boolean => {
  const held =
    scene.pin !== null && getComputedStyle(scene.pin).position === "fixed";

  for (let at: Element | null = layer; at; at = flatParentOf(at)) {
    if (scene.inChain.has(at)) {
      return true;
    }

    const style = styleAt(at);

    if (pinsAt(style) && !(held && style.position === "fixed")) {
      return false;
    }
  }

  return true;
};

const restsIn = (scene: Scene, layer: Element): boolean =>
  scene.pin !== null && !scene.above.has(layer) && pinsWith(scene, layer);

const OPEN_MODES: ReadonlySet<string> = new Set(["clip", "visible"]);

const roomAbove = (scene: Scene, layer: Element): number | null => {
  const box = layer.getBoundingClientRect();
  let top = boxedPseudo(layer, scene.ctx, true)
    ? Number.NEGATIVE_INFINITY
    : box.top - haloOf(getComputedStyle(layer));
  let bar: number | null = null;

  for (
    let at: Element | null = layer;
    at && !portal(at);
    at = flatParentOf(at)
  ) {
    const style = styleAt(at);
    const { overflowX, overflowY, position } = style;

    if (
      raised(at) ||
      !slid(style) ||
      !inertFilter(style.filter) ||
      position === "fixed"
    ) {
      return null;
    }

    if (bar !== null) {
      if (
        position === "sticky" ||
        [overflowX, overflowY].some((mode) => !OPEN_MODES.has(mode))
      ) {
        return null;
      }

      continue;
    }

    const own = at.getBoundingClientRect().top;

    if (overflowY !== "visible" && overflowX !== "visible") {
      top = Math.max(top, own - haloOf(style));
    } else if (at !== layer && scrolls(at, style)) {
      return null;
    }

    if (position === "sticky") {
      const held = hasSuffix(style.top, "px") ? leadingNumber(style.top) : null;

      if (held === null || style.bottom !== "auto") {
        return null;
      }

      bar = held + top - own;
    }
  }

  return bar;
};

const staysBelow = (scene: Scene, layer: Element, away: boolean): boolean => {
  const { pin, reach, rim } = scene;
  const end = reach.top + reach.height;
  const strip = rim?.edges[3] ?? 0;

  if (pin === null || scene.frame !== null || !(away || strip > 0)) {
    return false;
  }

  const top = roomAbove(scene, layer);

  if (top === null || top < end - strip) {
    return false;
  }

  if (rim !== null && top < end) {
    scene.rim = { ...rim, murky: true };
  }

  return true;
};

const setAdrift = (scene: Scene, el: Element): void => {
  const path: Element[] = [];
  let loosest = -1;

  for (
    let at: Element | null = el;
    at && !scene.inChain.has(at);
    at = flatParentOf(at)
  ) {
    if (drifts(at, getComputedStyle(at))) {
      loosest = path.length;
    }

    path.push(at);
  }

  for (const at of loosest < 0 ? path : path.slice(0, loosest + 1)) {
    const node = scene.nodes.get(at);

    if (node !== undefined) {
      node.adrift = true;
    }
  }
};

const passesBy = (scene: Scene, el: Element): boolean => {
  const node = attach(scene, el);

  if (node === null || node.pinned) {
    return false;
  }

  setAdrift(scene, el);

  return true;
};

const passedUnder = (
  scene: Scene,
  layer: Element,
  { away, resting }: { away: boolean; resting: boolean }
): boolean => (away && resting) || staysBelow(scene, layer, away);

const placed = (
  scene: Scene,
  painter: Element,
  away: boolean,
  loose: boolean
): boolean => {
  const turned = turnedOf(scene, layerOf(painter));
  const el = turned?.host ?? layerOf(painter);
  const resting = restsIn(scene, layerOf(painter));
  const part = passedUnder(scene, layerOf(painter), { away, resting })
    ? "skip"
    : partOf(scene, el, loose);

  if (part !== "draw") {
    return part === "skip";
  }

  if (turned !== null && !noteTurned(scene, turned)) {
    return false;
  }

  const style = getComputedStyle(el);
  const stray =
    away || strays(scene, el, { fixed: style.position === "fixed", resting });

  if (inkUnder(scene, el)) {
    return stray && turned === null && passesBy(scene, el);
  }

  if (
    turned === null &&
    (inertFilter(style.filter) || vacant(el, style)) &&
    idle(scene, el, style)
  ) {
    return true;
  }

  const node = attach(scene, el);

  if (node === null) {
    return false;
  }

  if (turned === null && !drawsIn(node, style)) {
    return inert(scene, el, style);
  }

  if (stray) {
    setAdrift(scene, el);
  }

  return true;
};

const build = (scene: Scene, painters: Map<Element, boolean>): boolean => {
  if (!linked(scene)) {
    return false;
  }

  const loose = scene.open && !isolates(scene.scope);

  for (const [painter, away] of painters) {
    if (!placed(scene, painter, away, loose)) {
      return false;
    }
  }

  return scene.ok;
};

const WAKING = new WeakSet<Element>();

const STIR_MS = 3000;

const STIR_HOLD = 5000;

const STIR_SLACK = 100;

const STIRRED = new WeakMap<Element, number>();

const STIR_HOLDS = new WeakSet<Element>();

const wakeAfter = (
  el: Element,
  stirs: readonly Animation[],
  ctx: RuleContext
): void => {
  const ending = stirs.filter((stir) => !scrubbed(stir));

  if (WAKING.has(el) || ending.length === 0) {
    return;
  }

  let left = ending.length;

  const wake = (): void => {
    left -= 1;

    if (left === 0) {
      WAKING.delete(el);
      nudged(el, ctx);
    }
  };

  WAKING.add(el);

  for (const stir of ending) {
    void stir.finished.then(wake).catch(wake);
  }
};

const leftOf = (stir: Animation): number => {
  const { currentTime, effect, playbackRate, playState, timeline } = stir;
  const end = effect?.getComputedTiming().endTime;

  return playState === "running" &&
    timeline === DOC.timeline(document) &&
    typeof currentTime === "number" &&
    typeof end === "number" &&
    playbackRate > 0
    ? (end - currentTime) / playbackRate
    : Number.POSITIVE_INFINITY;
};

const brief = (el: Element, stirs: readonly Animation[]): boolean => {
  const left = Math.max(...stirs.map(leftOf));
  const now = performance.now();
  const since = STIRRED.get(el) ?? now;

  if (left > STIR_MS || now - since > STIR_HOLD) {
    return false;
  }

  STIRRED.set(el, since);

  if (!STIR_HOLDS.has(el)) {
    const release = holdRechecks();

    STIR_HOLDS.add(el);

    window.setTimeout(() => {
      STIR_HOLDS.delete(el);
      release();
    }, left + STIR_SLACK);
  }

  return true;
};

const drawable = (el: Element): boolean => {
  const own = getComputedStyle(el);

  return (
    !matchMedia("(forced-colors: active)").matches &&
    !((leadingNumber(own.webkitTextStrokeWidth) || 0) > 0)
  );
};

const chainOf = (el: Element): Element[] => {
  const chain: Element[] = [];

  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    chain.unshift(at);
  }

  return chain;
};

const seesThrough = (
  chain: readonly Element[],
  { bottom, top }: CSSStyleDeclaration
): boolean =>
  chain.some((at) => backdropOf(getComputedStyle(at)) !== "none") ||
  (top !== "auto" &&
    bottom === "auto" &&
    chain.every((at) => floorOf(at) === null));

const cutsPin = (
  at: Element,
  s: CSSStyleDeclaration,
  pin: Element,
  { position }: CSSStyleDeclaration
): boolean =>
  isolates(at) &&
  clipOf(at, s).length > 0 &&
  !(
    position === "sticky" &&
    radiiOf(s).length === 0 &&
    within(pin.getBoundingClientRect(), paddingOf(at, s))
  );

const pinOf = (
  chain: readonly Element[],
  frame: Frame | null
): Element | "unrested" | null => {
  const from = scopeOf(chain);
  const el = chain[from];

  if (frame !== null || from === 0 || el === undefined) {
    return null;
  }

  const style = styleAt(el);

  if (
    !(
      (style.position === "fixed" && viewFixed(el)) ||
      (style.position === "sticky" && seesThrough(chain.slice(from), style))
    ) ||
    raised(el) ||
    scrolls(el, style) ||
    !chain.slice(1, from).every((at) => {
      const s = getComputedStyle(at);

      return !drifts(at, s) && !cutsPin(at, s, el, style);
    })
  ) {
    return null;
  }

  return style.position === "sticky" && !atRest() ? "unrested" : el;
};

const flooredPin = (chain: readonly Element[], area: DOMRect): boolean => {
  const from = scopeOf(chain);

  return (
    floorIn(chain.slice(from + 1), area) !== null &&
    glassIn(chain, from)?.el === null
  );
};

const drifting = (el: Element, ctx: RuleContext): boolean => {
  const drift = driftOf(el, ctx);

  return drift === "lost" || roams(drift);
};

const slidesAtAll = (path: readonly Element[], ctx: RuleContext): boolean => {
  const { x, y } = slides(path, ctx);

  return x !== "still" || y !== "still";
};

const slidUnderMask = (
  chain: readonly Element[],
  ctx: RuleContext
): boolean => {
  const at = chain.findIndex((el) => masked(getComputedStyle(el)));

  return (
    at !== -1 &&
    (slidesAtAll(chain.slice(at).toReversed(), ctx) ||
      chain.slice(at + 1).some((el) => drifting(el, ctx)))
  );
};

const hemOf = (
  glass: { el: Element | null; sigma: number },
  win: Box,
  { frame, slip }: { frame: Frame | null; slip: Point }
): { reach: Box; rim: Rim | null } =>
  glass.sigma === 0 || glass.el === null
    ? { reach: win, rim: null }
    : hemmed(
        win,
        glass.sigma > MAX_GLASS_BLUR ? Number.POSITIVE_INFINITY : glass.sigma,
        flatRect(glass.el.getBoundingClientRect(), frame, slip)
      );

type Draft = {
  chain: Element[];
  frame: Frame | null;
  pin: Element | null;
  slip: Point;
};

const UPRIGHT = "horizontal-tb";

const originOf = (
  scene: Pick<Scene, "pin" | "rise" | "slip">
): Point | null => {
  const html = DOC.documentElement(document);
  const style = getComputedStyle(html);
  const box = html.getBoundingClientRect();
  const lift = slipFor(scene, html);

  return style.writingMode === UPRIGHT && style.direction === "ltr"
    ? {
        x: box.left - (leadingNumber(style.marginLeft) || 0) + lift.x,
        y: box.top - (leadingNumber(style.marginTop) || 0) + lift.y,
      }
    : null;
};

const docked = (
  { reach, rim }: { reach: Box; rim: Rim | null },
  origin: Point | null
): { reach: Box; rim: Rim | null } => {
  const left = Math.max(0, (origin?.x ?? reach.left) - reach.left);
  const top = Math.max(0, (origin?.y ?? reach.top) - reach.top);
  const cuts = [left, top, 0, 0];

  if (left >= reach.width || top >= reach.height) {
    return { reach, rim };
  }

  return {
    reach: {
      height: reach.height - top,
      left: reach.left + left,
      top: reach.top + top,
      width: reach.width - left,
    },
    rim:
      rim === null
        ? null
        : {
            ...rim,
            edges: rim.edges.map((edge, at) =>
              Math.max(0, edge - (cuts[at] ?? 0))
            ),
          },
  };
};

const sidelong = (html: Element): boolean =>
  html.scrollWidth > html.clientWidth &&
  (WIN.scrollX < 0 ||
    [html, DOC.body(document)].some((el) => {
      const style = el === null ? null : getComputedStyle(el);

      return (
        style !== null &&
        (style.direction === "rtl" || style.writingMode !== UPRIGHT)
      );
    }));

const sweepOf = (reach: Box, slip: Point, free: boolean): Box | null => {
  const html = DOC.documentElement(document);

  if (!free || DOC.compatMode(document) !== "CSS1Compat" || sidelong(html)) {
    return null;
  }

  const x = reach.left - slip.x + WIN.scrollX;
  const y = reach.top - slip.y + WIN.scrollY;
  const left = Math.max(
    0,
    Math.floor(onGrid(x - Math.max(0, html.scrollWidth - html.clientWidth)))
  );
  const top = Math.max(
    0,
    Math.floor(onGrid(y - Math.max(0, html.scrollHeight - html.clientHeight)))
  );
  const right = Math.min(html.clientWidth, Math.ceil(onGrid(x + reach.width)));
  const bottom = Math.min(
    html.clientHeight,
    Math.ceil(onGrid(y + reach.height))
  );

  return right > left && bottom > top
    ? { height: bottom - top, left, top, width: right - left }
    : null;
};

const lostAbove = (
  el: Element,
  chain: readonly Element[],
  from: number,
  start: number,
  ctx: RuleContext
): boolean =>
  chain
    .slice(0, from)
    .some(
      (at, index) =>
        shaped(getComputedStyle(at)) && !inertFade(chain, index, linesOf(el))
    ) ||
  slidUnderMask(chain, ctx) ||
  sunkBelow(
    el,
    (owner) =>
      chain.indexOf(owner) < start && paintsBox(getComputedStyle(owner))
  );

const fades = (chain: readonly Element[], at: number, el: Element): boolean => {
  const node = chain[at];

  return (
    node !== undefined &&
    grouped(getComputedStyle(node)) &&
    !inertFade(chain, at, linesOf(el))
  );
};

const ridesScroll = (
  { frame, pin }: Pick<Draft, "frame" | "pin">,
  from: number
): boolean => {
  if (frame !== null) {
    return false;
  }

  return pin === null
    ? from === 0
    : getComputedStyle(pin).position === "sticky";
};

const sceneOf = (
  request: Request,
  ctx: RuleContext,
  { chain, frame, pin, slip }: Draft,
  { rects, win }: { rects: readonly DOMRect[]; win: Box }
): Scene | null => {
  const from = Math.max(
    scopeOf(chain),
    frame === null ? 0 : chain.indexOf(frame.el)
  );
  const scope = pin === null ? chain[from] : chain[0];

  if (chain[0] !== DOC.documentElement(document) || scope === undefined) {
    return null;
  }

  const held = getComputedStyle(scope);
  const open = pin === null && from > 0 && scrolls(scope, held);
  const start = open ? from + 1 : from;
  const glass = glassIn(chain, start);

  if (
    glass === null ||
    (open && (fades(chain, from, request.el) || leavesPort(chain, from))) ||
    chain.slice(start).some((at) => cut(at, rects, { frame, slip })) ||
    lostAbove(request.el, chain, from, pin === null ? start : 0, ctx) ||
    sheeted(request.el, chain.slice(from), rects, ctx)
  ) {
    return null;
  }

  const rise = { x: WIN.scrollX, y: WIN.scrollY };
  const { reach, rim } = docked(
    hemOf(glass, win, { frame, slip }),
    frame === null ? originOf({ pin, rise, slip }) : null
  );
  const frosted = glass.sigma > 0;
  const loose = ridesScroll({ frame, pin }, from);
  const area = pageRect(reach, frame, slip);

  return reach.width * reach.height > MAX_AREA
    ? null
    : {
        area,
        chain,
        ctx,
        el: request.el,
        floor: floorIn(chain.slice(from + 1), area),
        frame,
        above: new Set(),
        clear: new Set(),
        capped: false,
        struck: null,
        dense: false,
        glass: glass.el,
        inChain: new Set(chain),
        ink: inkRects(request.el, turner(frame)),
        lines: frosted && frame === null ? linesOf(request.el) : [],
        loads: [],
        nodes: new Map(),
        ok: true,
        open,
        pin,
        raw: false,
        lit: null,
        reach,
        request,
        rim,
        rise,
        scope,
        skip: null,
        slip,
        spread: frosted,
        stirs: [],
        hushed: [],
        cloaks: new Map(),
        direct: new Set(),
        soft: new Set(),
        placed: new Set(),
        sweep: sweepOf(reach, slip, loose),
        top: [],
        turned: new Map(),
      };
};

const stagesOf = (
  scene: Scene,
  win: Box
): { below: Stage | null; top: Stage } | null => {
  const glazed = scene.glass !== null;
  const below = glazed ? stageOf(scene, scene.reach, "below", null) : null;
  const top = stageOf(scene, win, glazed ? "top" : "all", holderOf(scene));

  if (top === null || (glazed && below === null)) {
    return null;
  }

  for (const img of scene.loads) {
    if (isPicture(img)) {
      if (!img.complete) {
        wakeOnLoad(img, scene.el, scene.ctx);
      } else if (stillLoading(img.currentSrc)) {
        whenStill(img.currentSrc, scene.el, wakeOf(scene));
      }
    }
  }

  return { below, top };
};

const rovesIn = ({
  below,
  top,
}: {
  below: Stage | null;
  top: Stage;
}): readonly Element[] =>
  below === null ? top.facts.roves : [...below.facts.roves, ...top.facts.roves];

const either = (
  { below, top }: { below: Stage | null; top: Stage },
  fact: "blank" | "loading" | "sampling" | "wide"
): boolean => top.facts[fact] || below?.facts[fact] === true;

const veils = (style: CSSStyleDeclaration): boolean =>
  style.clipPath !== "none" ||
  style.filter !== "none" ||
  [style.maskImage, style.getPropertyValue("-webkit-mask-image")].some(
    (value) => !(value === "none" || value === "")
  );

const letterClip = (
  el: Element,
  style: CSSStyleDeclaration,
  { frame, slip }: { frame: Frame | null; slip: Point }
): Box | null => {
  if (style.overflowX === "visible" && style.overflowY === "visible") {
    return null;
  }

  const box = flatRect(el.getBoundingClientRect(), frame, slip);

  return {
    height: el.clientHeight,
    left: box.left + widthOf(style, "left"),
    top: box.top + widthOf(style, "top"),
    width: el.clientWidth,
  };
};

const inClip = (rect: DOMRect, clip: Box): DOMRect | null => {
  const left = Math.max(rect.left, clip.left);
  const top = Math.max(rect.top, clip.top);
  const right = Math.min(rect.right, clip.left + clip.width);
  const bottom = Math.min(rect.bottom, clip.top + clip.height);

  return right > left && bottom > top
    ? new DOMRect(left, top, right - left, bottom - top)
    : null;
};

const LETTER_SHOWN = 0.5;

const mostlyShown = (shown: DOMRect | null, letter: DOMRect): boolean =>
  shown !== null &&
  shown.width >= letter.width * LETTER_SHOWN &&
  shown.height >= letter.height * LETTER_SHOWN;

const lettersIn = (
  scene: Scene,
  letters: () => readonly DOMRect[],
  { twin, win }: { twin: boolean; win: Box }
): Box[] => {
  const veiled = scene.above.size > 0 || scene.dense;

  if (
    (twin && !veiled) ||
    scene.open ||
    scene.pin !== null ||
    scene.frame !== null
  ) {
    return [];
  }

  const root = DOC.documentElement(document);
  const bounds: Box[] = [];

  for (const el of scene.chain) {
    const style = getComputedStyle(el);

    if (veils(style)) {
      return [];
    }

    const clip =
      el === root || el === DOC.body(document)
        ? null
        : letterClip(el, style, { frame: scene.frame, slip: scene.slip });

    if (clip !== null) {
      bounds.push(clip);
    }
  }

  const pad = veiled
    ? 0
    : Math.max(
        1,
        (leadingNumber(getComputedStyle(scene.el).fontSize) || 0) * LETTER_PAD
      );
  const out: Box[] = [];

  for (const letter of letters()) {
    let rect: DOMRect | null = letter;

    for (const clip of bounds) {
      rect = rect === null ? null : inClip(rect, clip);
    }

    if (
      rect !== null &&
      mostlyShown(rect, letter) &&
      mostlyShown(inClip(rect, win), letter)
    ) {
      out.push(paddedIn(rect, pad, win));
    }
  }

  return out;
};

const inWindow = (rect: DOMRect, win: Box): Box => ({
  height: rect.height,
  left: rect.left - win.left,
  top: rect.top - win.top,
  width: rect.width,
});

const innerClip = (clip: Box, ink: DOMRect): Box => {
  const left = Math.min(clip.left + 1, Math.max(clip.left, ink.left));
  const top = Math.min(clip.top + 1, Math.max(clip.top, ink.top));
  const right = clip.left + clip.width;
  const bottom = clip.top + clip.height;

  return {
    height: Math.max(bottom - 1, Math.min(bottom, ink.bottom)) - top,
    left,
    top,
    width: Math.max(right - 1, Math.min(right, ink.right)) - left,
  };
};

const heldIn = (
  chain: readonly Element[],
  { rect, stroke }: { rect: DOMRect; stroke: DOMRect },
  { frame, slip }: { frame: Frame | null; slip: Point }
): DOMRect => {
  let held = rect;

  for (const at of chain) {
    if (
      cut(at, [held], { frame, slip }) &&
      !cut(at, [stroke], { frame, slip })
    ) {
      const clip = letterClip(at, getComputedStyle(at), { frame, slip });

      held =
        (clip === null ? null : inClip(held, innerClip(clip, stroke))) ?? held;
    }
  }

  return held;
};

type Line = { rect: DOMRect; stroke: DOMRect };

const SEEN = 0.6;

const trimsAt = (chain: readonly Element[], at: number): boolean => {
  const el = chain[at];

  if (el === undefined || el.scrollLeft !== 0 || el.scrollTop !== 0) {
    return false;
  }

  const style = getComputedStyle(el);
  const wide = el.scrollWidth > el.clientWidth + 1;
  const tall = el.scrollHeight > el.clientHeight + 1;

  return (
    style.overflowX === "hidden" &&
    style.overflowY === "hidden" &&
    (!wide || style.textOverflow !== "clip") &&
    (!tall || !["", "none"].includes(style.webkitLineClamp)) &&
    chain.slice(at + 1).every((node) => {
      const own = getComputedStyle(node);

      return (
        own.transform === "none" &&
        own.translate === "none" &&
        own.position !== "sticky"
      );
    })
  );
};

const seenPart = ({ rect, stroke }: Line, clip: Box): Line | null => {
  const shown = inClip(stroke, clip);
  const held = inClip(rect, clip);

  return shown !== null &&
    held !== null &&
    shown.height >= stroke.height * SEEN &&
    shown.width >= Math.min(stroke.width, stroke.height)
    ? { rect: held, stroke: shown }
    : null;
};

const ENDLESS = 1e6;

const ends = (flow: string, ranges: boolean): boolean =>
  flow !== "visible" && !(ranges && SCROLLABLE.has(flow));

const insideOf = (
  size: number,
  whole: number,
  inner: number,
  edge: number
): { from: number; size: number } => {
  const scale = whole === 0 ? 1 : size / whole;

  return { from: edge * scale, size: size - (whole - inner) * scale };
};

const limitsOf = (
  el: Element,
  place: { frame: Frame | null; slip: Point }
): Box | null => {
  const style = getComputedStyle(el);

  if (portal(el) || !clips(style) || el.getClientRects().length > 1) {
    return null;
  }

  const shut = penned(style);
  const across =
    shut || ends(style.overflowX, el.scrollWidth > el.clientWidth + 1);
  const down =
    shut || ends(style.overflowY, el.scrollHeight > el.clientHeight + 1);
  const box = flatRect(el.getBoundingClientRect(), place.frame, place.slip);
  const [wide, tall] =
    el instanceof HTMLElement
      ? [el.offsetWidth, el.offsetHeight]
      : [box.width, box.height];
  const x = insideOf(box.width, wide, el.clientWidth, el.clientLeft);
  const y = insideOf(box.height, tall, el.clientHeight, el.clientTop);

  return {
    height: down ? y.size : ENDLESS * 2,
    left: across ? box.left + x.from : -ENDLESS,
    top: down ? box.top + y.from : -ENDLESS,
    width: across ? x.size : ENDLESS * 2,
  };
};

const beyond = (inner: Box, outer: Box): boolean =>
  !within(inner, {
    height: outer.height + 2,
    left: outer.left - 1,
    top: outer.top - 1,
    width: outer.width + 2,
  });

const limited = (line: Line, limits: Box): Line | null => {
  if (beyond(line.stroke, limits)) {
    return seenPart(line, limits);
  }

  return beyond(line.rect, limits)
    ? {
        ...line,
        rect: inClip(line.rect, innerClip(limits, line.stroke)) ?? line.rect,
      }
    : line;
};

const cropped = (
  chain: readonly Element[],
  lines: readonly Line[],
  place: { frame: Frame | null; slip: Point }
): readonly Line[] => {
  const { frame } = place;
  const turned =
    frame === null || frame.turn === 0 ? 0 : chain.indexOf(frame.el);
  let free: Free = "";
  let seen = lines;

  for (const el of chain.slice(turned).toReversed()) {
    const style = getComputedStyle(el);

    if (drags(el, style)) {
      break;
    }

    if (heldBy(free, style)) {
      const limits = limitsOf(el, place);

      free = freeOf(style);

      if (limits !== null && seen.some(({ rect }) => beyond(rect, limits))) {
        seen = seen.flatMap((line) => limited(line, limits) ?? []);
      }
    }
  }

  return seen;
};

const trimmed = (
  chain: readonly Element[],
  lines: readonly Line[],
  place: { frame: Frame | null; slip: Point }
): readonly Line[] => {
  let seen = lines;

  for (const [at, el] of indexed(chain)) {
    const cuts = seen.some(({ rect }) => cut(el, [rect], place));
    const clip =
      cuts && trimsAt(chain, at)
        ? letterClip(el, getComputedStyle(el), place)
        : null;

    if (clip !== null) {
      seen = seen.flatMap((line) => seenPart(line, clip) ?? []);
    }
  }

  return seen.length === 0 ? lines : seen;
};

const seenLines = (
  chain: readonly Element[],
  lines: readonly Line[],
  place: { frame: Frame | null; slip: Point }
): readonly Line[] => trimmed(chain, cropped(chain, lines, place), place);

const restOf = (
  { el, hushed, stirs }: Scene,
  frame: Draft["frame"],
  ctx: RuleContext
): "moving" | "soon" | "still" => {
  const loose = stirs.filter((stir) => !framing(stir, frame));
  const running = [...loose, ...hushed];

  if (running.length === 0) {
    STIRRED.delete(el);

    return "still";
  }

  wakeAfter(el, running, ctx);

  if (brief(el, running)) {
    return "soon";
  }

  return loose.length > 0 ? "moving" : "still";
};

const hazesIn = (
  { below, top }: { below: Stage | null; top: Stage },
  { rim }: Scene
): string =>
  JSON.stringify([
    below?.facts.hazes ?? [],
    top.facts.hazes,
    rim?.murky === true,
  ]);

const drafted = (
  request: Request,
  ctx: RuleContext,
  draft: Draft,
  { letters, rects, strokes, type, win }: Placed
): Plan | "soon" | null => {
  const { ink, need } = request;
  const { frame } = draft;
  const scene = sceneOf(request, ctx, draft, { rects, win });

  if (scene === null) {
    return null;
  }

  const painters = gather(scene, scene.area);
  const built = painters !== null && build(scene, painters);
  const rest = restOf(scene, frame, ctx);

  if (rest !== "still" || !built) {
    return rest === "soon" ? rest : null;
  }

  const stages = stagesOf(scene, win);

  if (stages === null) {
    return null;
  }

  const { below, top } = stages;
  const twin = twinned(scene, ink);
  const { vivid: strong } = request;

  if (twin && strong !== null) {
    return null;
  }

  const shown = lettersIn(scene, letters, { twin, win });
  const waits = either(stages, "loading");
  const roves = rovesIn(stages);
  const blank = roves.length > 0 || either(stages, "blank");
  const sampling = either(stages, "sampling");
  const lines = rects.map((rect) => inWindow(rect, win));
  const glyphs = strokes.map((rect) => inWindow(rect, win));
  const marks = [...lines, ...glyphs].map(
    (line) => `${line.left},${line.top},${line.width},${line.height}`
  );

  return {
    below,
    blank,
    ink,
    key: hashOf(
      steadied(
        `${below?.body ?? ""}|${top.body}|${win.width},${win.height}|${marks.join(";")}|${shown.map((box) => `${box.left},${box.top},${box.width},${box.height}`).join(";")}|${ink.r},${ink.g},${ink.b},${ink.a}|${JSON.stringify(strong)}|${twin}|${waits}|${blank}|${need}|${JSON.stringify(type)}|${JSON.stringify(below?.facts.ground ?? null)}|${JSON.stringify(top.facts.ground)}|${[
          ...(below?.facts.pictures ?? []),
          ...top.facts.pictures,
        ]
          .map((picture) => picture.token)
          .join(";")}|${hazesIn(stages, scene)}`
      )
    ),
    glyphs,
    letters: shown,
    lines,
    need,
    rested: scene.pin === null || atRest(),
    roves,
    rim: scene.rim,
    sampling,
    top,
    twin,
    type,
    veiled: scene.above.size > 0 || scene.dense,
    vivid: strong,
    clear: [...scene.clear],
    waits,
    win,
  };
};

const OWN_LETTERS = [
  "font-family",
  "font-size",
  "font-variant-caps",
  "text-transform",
];

const setsLetters = (el: Element): boolean => {
  const style = getComputedStyle(el);

  return ["::first-letter", "::first-line"].some((part) => {
    const first = getComputedStyle(el, part);

    return (
      !["baseline", style.verticalAlign].includes(first.verticalAlign) ||
      OWN_LETTERS.some(
        (name) => first.getPropertyValue(name) !== style.getPropertyValue(name)
      )
    );
  });
};

const startsOwn = (el: Element): boolean =>
  indexIn("replay:own-letters", el, () => {
    const above = flatParentOf(el);

    return setsLetters(el) || (above !== null && startsOwn(above));
  });

const typedIn = (el: Element, slip: Point, win: Box): Type | null => {
  const type = typeOf(el);

  return type === null
    ? null
    : {
        ...type,
        runs: type.runs.map(({ base, left, text }) => {
          const at = flatRect(new DOMRect(left, base, 0, 0), null, slip);

          return { base: at.top - win.top, left: at.left - win.left, text };
        }),
      };
};

type Unready = "soon" | "asleep" | "unrested";

const planned = (request: Request, ctx: RuleContext): Plan | Unready | null => {
  const { el } = request;
  const chain = chainOf(el);
  const frame = frameOf(chain);

  if (frame === false || !drawable(el)) {
    return null;
  }

  const slip = slipOf(chain);
  const full = linesOf(el).map((rect) => flatRect(rect, frame, slip));
  const inks =
    frame === null && !startsOwn(el)
      ? inkRects(el).map((rect) => flatRect(rect, frame, slip))
      : full;
  const drawn = inks.length === full.length ? inks : full;
  const whole = full.map((rect, index) => {
    const stroke = drawn[index] ?? rect;

    return {
      rect: heldIn(chain, { rect, stroke }, { frame, slip }),
      stroke,
    };
  });
  const seen = seenLines(chain, whole, { frame, slip });
  const rects = seen.map(({ rect }) => rect);
  const strokes = seen.map(({ stroke }) => stroke);
  const win = windowOf(rects);

  if (rects.length === 0 || win.width > MAX_SIDE || win.height > MAX_SIDE) {
    return null;
  }

  const type =
    frame === null && inks !== full && seen === whole
      ? typedIn(el, slip, win)
      : null;

  const read: { letters: readonly DOMRect[] | null } = { letters: null };

  const letters = (): readonly DOMRect[] => {
    read.letters ??= (lettersOf(el) ?? []).map((rect) =>
      flatRect(rect, frame, slip)
    );

    return read.letters;
  };

  const pin = flooredPin(chain, pageRect(win, frame, slip))
    ? null
    : pinOf(chain, frame);

  if (pin === "unrested") {
    const anywhere = drafted(
      request,
      ctx,
      { chain, frame, pin: null, slip },
      { letters, rects, strokes, type, win }
    );

    wakeAtRest(el, ctx);

    return anywhere === null || anywhere === "soon"
      ? "unrested"
      : { ...anywhere, rested: false };
  }

  const rested =
    pin === null
      ? null
      : drafted(
          request,
          ctx,
          { chain, frame, pin, slip },
          { letters, rects, strokes, type, win }
        );

  return (
    rested ??
    drafted(
      request,
      ctx,
      { chain, frame, pin: null, slip },
      { letters, rects, strokes, type, win }
    )
  );
};

const planOf = (request: Request, ctx: RuleContext): Plan | Unready | null => {
  DOZE.by = null;

  const plan = planned(request, ctx);
  const { by } = DOZE;

  if ((plan !== null && plan !== "unrested") || by === null) {
    return plan;
  }

  wakeOnShown(by, request.el, ctx);

  return "asleep";
};

const cornersOf = (
  facts: Facts,
  range: readonly [readonly number[], readonly number[]]
): string[] => {
  const [low, high] = range;
  const same = low.every((value, at) => value === high[at]);

  if (
    facts.unknown === 0 ||
    (same && facts.pictures.length === 0 && facts.hazes.length === 0)
  ) {
    return [`rgb(${low.join(",")})`];
  }

  if (!crossed(facts)) {
    return [`rgb(${low.join(",")})`, `rgb(${high.join(",")})`];
  }

  const corners: string[] = [];

  for (let mask = 0; mask < 8; mask += 1) {
    corners.push(
      `rgb(${[0, 1, 2]
        .map((channel) =>
          Math.floor(mask / 2 ** channel) % 2 === 1
            ? high[channel]
            : low[channel]
        )
        .join(",")})`
    );
  }

  return corners;
};

const FULL: readonly [readonly number[], readonly number[]] = [
  [0, 0, 0],
  [BYTE, BYTE, BYTE],
];

const inkCss = (ink: Rgba): string =>
  `rgba(${Math.round(ink.r * BYTE)},${Math.round(ink.g * BYTE)},${Math.round(ink.b * BYTE)},${ink.a})`;

const shownAs = (
  pictures: readonly Picture[],
  blind: string | null,
  at: number
): string => {
  if (blind !== null) {
    return `--w:${blind}${pictures
      .map((picture, n) => {
        const mix = mixOf(picture, at);

        return `;--p${n}:${mix === null ? "linear-gradient(var(--u),var(--u))" : `url('${mix}')`}`;
      })
      .join("")}`;
  }

  return `--w:${at === 0 ? "#000" : "#fff"}${pictures.map((picture, n) => `;--p${n}:url('${at === 0 ? picture.low : picture.high}')`).join("")}`;
};

const tintedAs = (hazes: readonly Bound[], at: number): string =>
  hazes.length === 0
    ? ""
    : `;--b:${at === 0 ? "darken" : "lighten"}${hazes
        .map(
          ([low, high], n) =>
            `;--h${n}:rgb(${(at === 0 ? low : high).join(",")})`
        )
        .join("")}`;

const cellsFor = (stage: Stage, range: Job["range"], ink: string): Cell[] => {
  const { hazes, pictures } = stage.facts;
  const blind = crossed(stage.facts) && pictures.length > 0;
  const bound =
    range ??
    (stage.facts.unknown - hazes.length === 1 && pictures.length === 0
      ? stage.facts.ground
      : null);
  const corners = cornersOf(
    stage.facts,
    bound === null ||
      stage.facts.foreign > 0 ||
      (blind && pictures.length > stage.facts.even)
      ? FULL
      : bound
  );

  const bodies =
    stage.mapped === null ? [stage.body] : [stage.body, stage.mapped];

  const swaps = stage.facts.masks > 0 ? GATES : [""];

  return bodies.flatMap((body, twin) =>
    swaps.flatMap((gate) =>
      corners.map((corner, at) => ({
        body,
        mapped: twin > 0,
        vars: `--u:${corner};--i:${ink};${shownAs(pictures, blind ? corner : null, at)}${tintedAs(hazes, at)}${gate}`,
        win: stage.win,
        y: 0,
      }))
    )
  );
};

type Pair = { back: Cell[]; fore: Cell[] };

const stageNow = (job: Job): Stage =>
  job.plan.below !== null && job.range === null ? job.plan.below : job.plan.top;

const cellsOf = (job: Job): Pair => {
  const { plan, range } = job;
  const stage = stageNow(job);
  const final = stage === plan.top;

  return {
    back: cellsFor(stage, range, "transparent"),
    fore: final && plan.twin ? cellsFor(stage, range, inkCss(plan.ink)) : [],
  };
};

const paintOf = (
  width: number,
  height: number,
  close: boolean
): CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null => {
  if (typeof OffscreenCanvas === "function") {
    return new OffscreenCanvas(width, height).getContext("2d", {
      willReadFrequently: !close,
    });
  }

  const canvas = DOC.createTag(document, "canvas");

  canvas.width = width;
  canvas.height = height;

  return canvas.getContext("2d", { willReadFrequently: !close });
};

const tuned = (shot: Shot): boolean =>
  PROBES.every((probe, at) => {
    const from = (shot.width * (STRIP / 2) + at * STRIP + STRIP / 2) * 4;

    return (
      probe.every(
        (value, channel) =>
          Math.abs((shot.data[from + channel] ?? -9) - value) <= 1
      ) && shot.data[from + 3] === BYTE
    );
  });

const faithful = (shot: Shot): boolean =>
  CHECKS.every((check, at) =>
    check.marks.every(([x, y, lit]) => {
      const from = (shot.width * y + (PROBES.length + at) * STRIP + x) * 4;

      return [0, 1, 2].every((channel) => {
        const level = shot.data[from + channel] ?? -1;

        return lit ? level >= LIT : level >= 0 && level <= DIM;
      });
    })
  );

const calibrated = (shot: Shot): boolean => tuned(shot) && faithful(shot);

const decoded = async (image: HTMLImageElement): Promise<boolean> =>
  await NATIVE_PROMISE.race([
    image.decode().then(() => true),
    new NATIVE_PROMISE<boolean>((resolve) => {
      window.setTimeout(() => {
        resolve(false);
      }, JOB_MS);
    }),
  ]);

const drawn = async (
  body: string,
  width: number,
  height: number,
  close = false
): Promise<Shot | null> => {
  const svg = `<svg xmlns="${SVG_NS}" width="${width}" height="${height}"><foreignObject x="0" y="0" width="${width}" height="${height}"><div xmlns="${HTML_NS}" style="position:relative;width:${width}px;height:${height}px;margin:0">${body}</div></foreignObject></svg>`;
  const image = DOC.createTag(document, "img");

  loadFrom(
    image,
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  );

  if (!(await decoded(image))) {
    return null;
  }

  const paint = paintOf(width, height, close);

  if (paint === null) {
    return null;
  }

  paint.drawImage(image, 0, 0);

  return {
    data: paint.getImageData(0, 0, width, height).data,
    width,
  };
};

const raster = async (
  cells: readonly Cell[],
  close = false
): Promise<Shot | "skewed" | null> => {
  const width = Math.max(
    STRIP * (PROBES.length + CHECKS.length),
    ...cells.map((cell) => cell.win.width)
  );
  const mark = pictureMark();
  let height = STRIP;
  let body = [
    ...PROBES.map((probe) => ({
      css: `background:rgb(${probe.join(",")})`,
      inner: "",
    })),
    ...CHECKS,
  ]
    .map(
      ({ css, inner }, at) =>
        `<div style="position:absolute;left:${at * STRIP}px;top:0;width:${STRIP}px;height:${STRIP}px;overflow:hidden;isolation:isolate;${css}">${inner.replace("PICTURE", mark === null ? DRAWN_MARK : `url('${mark}')`)}</div>`
    )
    .join("");

  for (const cell of cells) {
    cell.y = height;
    height += cell.win.height;
    body += `<div style="position:absolute;left:0;top:${cell.y}px;width:${cell.win.width}px;height:${cell.win.height}px;overflow:hidden;isolation:isolate;background:#fff;${cell.vars}">${cell.body}</div>`;
  }

  const shot = await drawn(body, width, height, close);

  if (shot === null) {
    return null;
  }

  return calibrated(shot) ? shot : "skewed";
};

const takeIn = (
  low: Uint8ClampedArray,
  high: Uint8ClampedArray,
  at: number,
  data: Uint8ClampedArray,
  from: number
): void => {
  for (let channel = 0; channel < 3; channel += 1) {
    const level = data[from + channel] ?? 0;

    low[at + channel] = Math.min(low[at + channel] ?? 0, level);
    high[at + channel] = Math.max(high[at + channel] ?? 0, level);
  }
};

const boundsOf = (shot: Shot, cells: readonly Cell[]): Bounds | null => {
  const [first] = cells;

  if (first === undefined) {
    return null;
  }

  const { data } = shot;
  const pixels = new Uint32Array(data.buffer, data.byteOffset, data.length / 4);
  const { height, width } = first.win;
  const low = new Uint8ClampedArray(width * height * 3);

  for (let y = 0; y < height; y += 1) {
    let from = (first.y + y) * shot.width * 4;
    let to = y * width * 3;

    for (let x = 0; x < width; x += 1) {
      low[to] = data[from] ?? 0;
      low[to + 1] = data[from + 1] ?? 0;
      low[to + 2] = data[from + 2] ?? 0;
      to += 3;
      from += 4;
    }
  }

  const high = new Uint8ClampedArray(low);

  for (const cell of cells.slice(1)) {
    for (let y = 0; y < height; y += 1) {
      const row = (cell.y + y) * shot.width;
      const known = (first.y + y) * shot.width;

      for (let x = 0; x < width; x += 1) {
        if (pixels[row + x] !== pixels[known + x]) {
          takeIn(low, high, (y * width + x) * 3, data, (row + x) * 4);
        }
      }
    }
  }

  return { high, low };
};

const smearOf = (facts: Facts): number => Math.ceil(facts.smear * SMEAR * BYTE);

const rasterScale = (): number =>
  window.devicePixelRatio * (window.visualViewport?.scale ?? 1);

const slackOf = (facts: Facts): number =>
  TOLERANCE +
  Math.max(Math.ceil(facts.haze * (HAZE - TOLERANCE)), smearOf(facts));

const widen = (
  bounds: Bounds,
  at: number,
  { high, low }: { high: number[]; low: number[] }
): void => {
  for (let channel = 0; channel < 3; channel += 1) {
    low[channel] = Math.min(low[channel] ?? 0, bounds.low[at + channel] ?? 0);

    high[channel] = Math.max(
      high[channel] ?? 0,
      bounds.high[at + channel] ?? 0
    );
  }
};

const rangeOf = (
  bounds: Bounds,
  slack: number,
  { height, width }: Box,
  rim: Rim | null
): readonly [readonly number[], readonly number[]] => {
  const [left = 0, top = 0, right = 0, bottom = 0] = rim?.edges ?? [];
  const weight = rim?.weight ?? 0;
  const low = [BYTE, BYTE, BYTE];
  const high = [0, 0, 0];
  const murky = rim?.murky === true;
  const dim = murky ? [0, 0, 0] : [BYTE, BYTE, BYTE];
  const lit = murky ? [BYTE, BYTE, BYTE] : [0, 0, 0];

  for (let y = 0; y < height; y += 1) {
    const level = y >= top && y < height - bottom;

    for (let x = 0; x < width; x += 1) {
      const inside = level && x >= left && x < width - right;

      widen(bounds, (y * width + x) * 3, {
        high: inside ? high : lit,
        low: inside ? low : dim,
      });
    }
  }

  return [
    low.map((level, channel) =>
      Math.max(
        level - weight * Math.max(level - (dim[channel] ?? 0), 0) - slack,
        0
      )
    ),
    high.map((level, channel) =>
      Math.min(
        level + weight * Math.max((lit[channel] ?? 0) - level, 0) + slack,
        BYTE
      )
    ),
  ];
};

type Span = { x0: number; x1: number; y0: number; y1: number };

type Near = { low: Float64Array; high: Float64Array; row: Float64Array };

const nearOf = (): Near => ({
  high: new Float64Array(0),
  low: new Float64Array(0),
  row: new Float64Array(0),
});

const BACK_NEAR = nearOf();

const FORE_NEAR = nearOf();

const sized = (near: Near, length: number): void => {
  if (near.low.length < length) {
    near.low = new Float64Array(length);
    near.high = new Float64Array(length);
    near.row = new Float64Array(length);
  }
};

const across = (
  levels: Uint8ClampedArray,
  { span, win }: { span: Span; win: Box },
  row: Float64Array,
  sign: number
): void => {
  const stride = (span.x1 - span.x0) * 3;
  let to = 0;

  for (let y = span.y0; y < span.y1; y += 1) {
    const from = (y * win.width + span.x0) * 3;

    for (let at = 0; at < stride; at += 1) {
      const own = (levels[from + at] ?? 0) * sign;
      const left = at < 3 ? own : (levels[from + at - 3] ?? 0) * sign;
      const right = at + 3 < stride ? (levels[from + at + 3] ?? 0) * sign : own;

      row[to] = Math.max(own, left, right);
      to += 1;
    }
  }
};

const down = (
  { row }: Near,
  span: Span,
  out: Float64Array,
  { sign, slack }: { sign: number; slack: number }
): void => {
  const stride = (span.x1 - span.x0) * 3;
  const length = stride * (span.y1 - span.y0);

  for (let at = 0; at < length; at += 1) {
    const own = row[at] ?? 0;
    const above = at < stride ? own : (row[at - stride] ?? 0);
    const below = at + stride < length ? (row[at + stride] ?? 0) : own;
    const most = Math.max(own, above, below) + slack;

    out[at] = Math.max(0, Math.min(most * sign, BYTE));
  }
};

const spanEven = (
  levels: Uint8ClampedArray,
  { x0, x1, y0, y1 }: Span,
  { width }: Box
): boolean => {
  const start = (y0 * width + x0) * 3;

  for (let y = y0; y < y1; y += 1) {
    const from = (y * width + x0) * 3;
    const to = from + (x1 - x0) * 3;

    for (let at = from; at < to; at += 3) {
      if (
        levels[at] !== levels[start] ||
        levels[at + 1] !== levels[start + 1] ||
        levels[at + 2] !== levels[start + 2]
      ) {
        return false;
      }
    }
  }

  return x1 > x0 && y1 > y0;
};

const spread = (
  { high, low }: Bounds,
  frame: { span: Span; win: Box },
  slack: number,
  near: Near
): void => {
  const { span } = frame;

  sized(near, (span.x1 - span.x0) * (span.y1 - span.y0) * 3);
  across(low, frame, near.row, -1);
  down(near, span, near.low, { sign: -1, slack });
  across(high, frame, near.row, 1);
  down(near, span, near.high, { sign: 1, slack });
};

const lumaAt = (levels: ArrayLike<number>, at: number): number =>
  lumaOf(levels[at] ?? 0, levels[at + 1] ?? 0, levels[at + 2] ?? 0);

const ratioOf = (light: number, dark: number): number =>
  (light + FLARE) / (dark + FLARE);

const colorAt = (levels: ArrayLike<number>, at: number): Rgba => ({
  a: 1,
  b: (levels[at + 2] ?? 0) / BYTE,
  g: (levels[at + 1] ?? 0) / BYTE,
  r: (levels[at] ?? 0) / BYTE,
});

const spanOf = (line: Box, win: Box): Span => ({
  x0: Math.max(Math.floor(line.left), 0),
  x1: Math.min(Math.ceil(line.left + line.width), win.width),
  y0: Math.max(Math.floor(line.top), 0),
  y1: Math.min(Math.ceil(line.top + line.height), win.height),
});

type Read = { back: Bounds; fore: Bounds | null };

const traceless = (best: number, seen: number, twin: boolean): boolean =>
  best === 0 || (twin && seen === 1);

type Tally = {
  bare: number;
  worst: number;
  best: number;
  seen: number;
  spot: number;
  lighter: boolean;
};

type Pass = {
  read: Read;
  win: Box;
  slack: number;
  solid: number;
};

const toneAt = (levels: Uint8ClampedArray, at: number): Tone => [
  levels[at] ?? 0,
  levels[at + 1] ?? 0,
  levels[at + 2] ?? 0,
];

const evenTally = (
  { read, slack, solid, win }: Pass,
  span: Span,
  rows: Span
): Tally | null => {
  const { back, fore } = read;

  if (
    fore !== null ||
    !spanEven(back.low, span, win) ||
    !spanEven(back.high, span, win)
  ) {
    return null;
  }

  const at = (span.y0 * win.width + span.x0) * 3;
  const backLow = eased(toneAt(back.low, at), -slack);
  const backHigh = eased(toneAt(back.high, at), slack);
  const over = ratioOf(solid, lumaAt(back.low, at));
  const under = ratioOf(lumaAt(back.high, at), solid);
  const seen = Math.max(over, under);
  let near = 1;

  if (solid > backHigh) {
    near = ratioOf(solid, backHigh);
  } else if (backLow > solid) {
    near = ratioOf(backLow, solid);
  }

  return {
    bare: near > 1 ? span.y1 - span.y0 : 0,
    best: Math.max(0, ratioOf(solid, backLow), ratioOf(backHigh, solid)),
    lighter: over >= under,
    seen,
    spot: at,
    worst:
      Math.min(span.y1, rows.y1) > Math.max(span.y0, rows.y0)
        ? near
        : Number.POSITIVE_INFINITY,
  };
};

const repeats = ({ high, low }: Bounds | Near, at: number): boolean =>
  low[at] === low[at - 3] &&
  low[at + 1] === low[at - 2] &&
  low[at + 2] === low[at - 1] &&
  high[at] === high[at - 3] &&
  high[at + 1] === high[at - 2] &&
  high[at + 2] === high[at - 1];

const sameBeside = ({ back, fore }: Read, cell: number, at: number): boolean =>
  repeats(BACK_NEAR, cell) &&
  repeats(back, at) &&
  (fore === null || (repeats(FORE_NEAR, cell) && repeats(fore, at)));

const tallyOf = (pass: Pass, span: Span, inked: Span = span): Tally => {
  const { read, slack, solid, win } = pass;
  const { back, fore } = read;
  const tally: Tally = {
    bare: 0,
    best: 0,
    lighter: true,
    seen: 0,
    spot: 0,
    worst: Number.POSITIVE_INFINITY,
  };

  const rows = inked.y1 > inked.y0 ? inked : span;
  const even = evenTally(pass, span, rows);

  if (even !== null) {
    return even;
  }

  spread(back, { span, win }, slack, BACK_NEAR);

  if (fore !== null) {
    spread(fore, { span, win }, slack, FORE_NEAR);
  }

  for (let y = span.y0; y < span.y1; y += 1) {
    let least = Number.POSITIVE_INFINITY;

    for (let x = span.x0; x < span.x1; x += 1) {
      const cell = ((y - span.y0) * (span.x1 - span.x0) + x - span.x0) * 3;
      const at = (y * win.width + x) * 3;

      if (x > span.x0 && sameBeside(read, cell, at)) {
        continue;
      }

      const backLow = lumaAt(BACK_NEAR.low, cell);
      const backHigh = lumaAt(BACK_NEAR.high, cell);
      const inkLow = fore === null ? solid : lumaAt(FORE_NEAR.low, cell);
      const inkHigh = fore === null ? solid : lumaAt(FORE_NEAR.high, cell);
      let near = 1;

      if (inkLow > backHigh) {
        near = ratioOf(inkLow, backHigh);
      } else if (backLow > inkHigh) {
        near = ratioOf(backLow, inkHigh);
      }

      least = Math.min(least, near);

      const over = ratioOf(
        fore === null ? solid : lumaAt(fore.high, at),
        lumaAt(back.low, at)
      );
      const under = ratioOf(
        lumaAt(back.high, at),
        fore === null ? solid : lumaAt(fore.low, at)
      );

      if (y >= rows.y0 && y < rows.y1) {
        tally.worst = Math.min(tally.worst, near);
      }

      tally.best = Math.max(
        tally.best,
        ratioOf(inkHigh, backLow),
        ratioOf(backHigh, inkLow)
      );

      if (Math.max(over, under) > tally.seen) {
        tally.seen = Math.max(over, under);
        tally.spot = at;
        tally.lighter = over >= under;
      }
    }

    tally.bare += least > 1 ? 1 : 0;
  }

  return tally;
};

const witnessOf = (
  { read }: Pass,
  ink: Rgba,
  tally: Tally,
  rows = 0
): Witness => {
  const { back, fore } = read;
  const strokes = tally.lighter ? fore?.high : fore?.low;

  return {
    back: colorAt(tally.lighter ? back.low : back.high, tally.spot),
    bare: rows > 0 && tally.bare >= rows * BARE_ROWS,
    best: tally.best,
    ink:
      strokes === undefined ? { ...ink, a: 1 } : colorAt(strokes, tally.spot),
    seen: tally.seen,
  };
};

const GUESS_SPREAD = 32;

const evenUnder = (plan: Plan, { back, fore }: Read): boolean => {
  const { lines, win } = plan;
  const first = lines[0] === undefined ? null : spanOf(lines[0], win);

  if (first === null || fore !== null || plan.blank) {
    return false;
  }

  const start = (first.y0 * win.width + first.x0) * 3;

  return lines.every((line) => {
    const { x0, x1, y0, y1 } = spanOf(line, win);

    for (let y = y0; y < y1; y += 1) {
      for (let x = x0; x < x1; x += 1) {
        const at = (y * win.width + x) * 3;

        for (const channel of CHANNELS) {
          const tone = back.low[start + channel];

          if (
            back.low[at + channel] !== tone ||
            back.high[at + channel] !== tone
          ) {
            return false;
          }
        }
      }
    }

    return true;
  });
};

const guessedAt = ({ top }: Plan, { back }: Read, at: number): boolean =>
  top.facts.unknown > top.facts.pictures.length &&
  CHANNELS.some(
    (channel) =>
      (back.high[at + channel] ?? 0) - (back.low[at + channel] ?? 0) >
      GUESS_SPREAD
  );

const judge = (plan: Plan, read: Read): Outcome | null => {
  const { ink, win } = plan;
  const pass: Pass = {
    read,
    slack: slackOf(plan.top.facts),
    solid: lumaOf(
      Math.round(ink.r * BYTE),
      Math.round(ink.g * BYTE),
      Math.round(ink.b * BYTE)
    ),
    win,
  };
  const whole: Tally = {
    bare: 0,
    best: 0,
    lighter: true,
    seen: 0,
    spot: 0,
    worst: Number.POSITIVE_INFINITY,
  };

  for (const [at, line] of indexed(plan.lines)) {
    const tally = tallyOf(
      pass,
      spanOf(line, win),
      spanOf(plan.glyphs[at] ?? line, win)
    );

    whole.worst = Math.min(whole.worst, tally.worst);
    whole.best = Math.max(whole.best, tally.best);

    if (tally.seen > whole.seen) {
      whole.seen = tally.seen;
      whole.spot = tally.spot;
      whole.lighter = tally.lighter;
    }
  }

  if (traceless(whole.best, whole.seen, read.fore !== null)) {
    return null;
  }

  const shown = witnessOf(pass, ink, whole);

  return {
    ...shown,
    best: plan.blank ? Number.POSITIVE_INFINITY : whole.best,
    even:
      pass.slack === TOLERANCE &&
      whole.worst < plan.need &&
      evenUnder(plan, read),
    guessed: guessedAt(plan, read, whole.spot),
    letters: plan.blank
      ? []
      : plan.letters.map((letter) => {
          const span = spanOf(letter, win);

          return witnessOf(pass, ink, tallyOf(pass, span), span.y1 - span.y0);
        }),
    loose: false,
    spot: null,
    veiled: plan.veiled,
    clear: plan.clear,
    waits: plan.waits,
    worst: whole.worst,
  };
};

const UNSEEN = {
  best: Number.NEGATIVE_INFINITY,
  worst: Number.POSITIVE_INFINITY,
};

const spanned = (
  before: Done["span"] | undefined,
  outcome: Outcome | null
): Done["span"] => {
  if (before === null || outcome === null) {
    return null;
  }

  const seen = before ?? UNSEEN;

  return outcome.waits
    ? seen
    : {
        best: Math.max(seen.best, outcome.best),
        worst: Math.min(seen.worst, outcome.worst),
      };
};

const finish = (job: Job, found: Outcome | null): void => {
  const { astray, el, plan } = job;
  const book = astray ? ASTRAY : DONE;
  const outcome = found ?? job.rough;
  const before = book.get(el);
  const now = performance.now();
  const fresh =
    before === undefined ||
    before.tries === 0 ||
    now - before.still > RESTLESS_MS ||
    (before.met && now - before.since > RESTLESS_MS);
  const waiting = WAITING.get(el);
  const asked = waiting?.key === plan.key ? waiting.asked : new Set([job.ctx]);

  book.set(el, {
    key: plan.key,
    last: plan.key,
    met: false,
    outcome,
    rested: plan.rested,
    since: fresh ? now : before.since,
    span: spanned(fresh ? undefined : before.span, outcome),
    still: now,
    tries: (fresh ? 0 : before.tries) + (outcome?.waits === true ? 0 : 1),
  });

  if (waiting?.key === plan.key) {
    WAITING.delete(el);
  }

  for (const ctx of asked) {
    nudged(el, ctx);
  }

  job.release();
};

const dropped = (jobs: readonly Job[]): void => {
  for (const job of jobs) {
    if (WAITING.get(job.el)?.key === job.plan.key) {
      finish(job, null);
    }
  }
};

const readOf = (shot: Shot, cells: Pair, mapped: boolean): Read | null => {
  const back = boundsOf(
    shot,
    cells.back.filter((cell) => cell.mapped === mapped)
  );

  return back === null
    ? null
    : {
        back,
        fore: boundsOf(
          shot,
          cells.fore.filter((cell) => cell.mapped === mapped)
        ),
      };
};

const mappedRead = (
  plan: Plan,
  shown: Read | null,
  shot: Shot,
  cells: Pair
): { plan: Plan; read: Read | null } => {
  const wide = readOf(shot, cells, true);

  return plan.vivid === null
    ? { plan, read: wide }
    : { plan: { ...plan, ink: plan.vivid }, read: wide ?? shown };
};

const verdictOf = (plan: Plan, shot: Shot, cells: Pair): Outcome | null => {
  const shown = readOf(shot, cells, false);
  const { plan: mapped, read: wide } = mappedRead(plan, shown, shot, cells);
  const seen = shown === null ? null : judge(plan, shown);
  const other = wide === null ? seen : judge(mapped, wide);

  return seen === null || other === null
    ? null
    : {
        ...seen,
        best: Math.max(seen.best, other.best),
        even: seen.even && other.even,
        letters: seen.letters.map((letter, at) => ({
          ...letter,
          bare: letter.bare && other.letters[at]?.bare === true,
          best: Math.max(
            letter.best,
            other.letters[at]?.best ?? Number.POSITIVE_INFINITY
          ),
        })),
        worst: Math.min(seen.worst, other.worst),
      };
};

const twice = ({ height, left, top, width }: Box): Box => ({
  height: height * FINE,
  left: left * FINE,
  top: top * FINE,
  width: width * FINE,
});

const enlarged = (body: string): string =>
  `<div style="position:absolute;left:0;top:0;width:${100 / FINE}%;height:${100 / FINE}%;transform:scale(${FINE});transform-origin:0 0;image-rendering:pixelated">${body}</div>`;

const finer = (plan: Plan, { height, width }: Box = plan.win): Plan | null =>
  plan.type === null ||
  width * FINE > MAX_SIDE ||
  width * height * FINE * FINE > MAX_FINE
    ? null
    : {
        ...plan,
        glyphs: plan.glyphs.map(twice),
        letters: [],
        lines: plan.lines.map(twice),
        top: {
          body: enlarged(plan.top.body),
          facts: { ...plan.top.facts, blur: plan.top.facts.blur * FINE },
          mapped: plan.top.mapped === null ? null : enlarged(plan.top.mapped),
          win: twice(plan.top.win),
        },
        win: twice(plan.win),
      };

const closer = (job: Job, outcome: Outcome | null): Job | null => {
  const { need } = job.plan;
  const plan =
    outcome === null ||
    outcome.waits ||
    outcome.worst >= need ||
    outcome.best < need
      ? null
      : finer(job.plan);

  return plan === null ? null : { ...job, plan, rough: outcome };
};

const LEAST: [number, number, number] = [BYTE, BYTE, BYTE];

const MOST: [number, number, number] = [0, 0, 0];

const reachOver = (
  { high, low }: Bounds,
  at: number,
  steps: Int32Array,
  allowed: Uint8Array | null
): void => {
  let r = BYTE;
  let g = BYTE;
  let b = BYTE;
  let red = 0;
  let green = 0;
  let blue = 0;

  for (const step of steps) {
    const cell = at + step;

    if (allowed === null || (allowed[cell] ?? 0) > 0) {
      const from = cell * 3;

      r = Math.min(r, low[from] ?? r);
      g = Math.min(g, low[from + 1] ?? g);
      b = Math.min(b, low[from + 2] ?? b);
      red = Math.max(red, high[from] ?? red);
      green = Math.max(green, high[from + 1] ?? green);
      blue = Math.max(blue, high[from + 2] ?? blue);
    }
  }

  LEAST[0] = r;
  LEAST[1] = g;
  LEAST[2] = b;
  MOST[0] = red;
  MOST[1] = green;
  MOST[2] = blue;
};

const eased = ([r, g, b]: Tone, by: number): number =>
  lumaOf(
    Math.min(Math.max(r + by, 0), BYTE),
    Math.min(Math.max(g + by, 0), BYTE),
    Math.min(Math.max(b + by, 0), BYTE)
  );

const COARSE_RING = [-3, -2, -1, 0, 1, 2, 3].flatMap((y) =>
  [-3, -2, -1, 0, 1, 2, 3]
    .filter((x) => x * x + y * y <= (FINE + 1) ** 2)
    .map((x) => ({ x, y }))
);

const RING = COARSE_RING.filter(({ x, y }) => x * x + y * y <= FINE * FINE);

const BESIDE = RING.filter(({ x, y }) => Math.max(x * x, y * y) <= 1);

const ringOf = (depth: number): readonly Point[] => {
  if (depth !== SOLID) {
    return BESIDE;
  }

  return rasterScale() < FINE ? COARSE_RING : RING;
};

type Close = { at: number; seen: number; worst: number };

const ownTone = ({ b, g, r }: Rgba): Tone => [
  Math.round(r * BYTE),
  Math.round(g * BYTE),
  Math.round(b * BYTE),
];

const stepsOf = (points: readonly Point[], width: number): Int32Array =>
  Int32Array.from(points, ({ x, y }) => y * width + x);

const nearSlack = (facts: Facts): number =>
  Number.isInteger(rasterScale()) && rasterScale() <= FINE
    ? TOLERANCE + smearOf(facts)
    : slackOf(facts);

const closest = (
  { ink, top, win: { width } }: Plan,
  { back, fore }: Read,
  cells: Uint8Array
): Close => {
  const slack = nearSlack(top.facts);
  const ring = stepsOf(ringOf(SOLID), width);
  const around = stepsOf(BESIDE, width);
  const own = ownTone(ink);
  const found: Close = { at: 0, seen: 0, worst: Number.POSITIVE_INFINITY };
  const [r, g, b] = own;
  const ownLuma = eased(own, 0);

  for (let at = 0; at < cells.length; at += 1) {
    const depth = cells[at] ?? 0;

    if (depth === 0) {
      continue;
    }

    let inkFrom = ownLuma;
    let inkTo = ownLuma;
    let inkLow = ownLuma;
    let inkHigh = ownLuma;

    if (fore !== null) {
      reachOver(fore, at, around, cells);

      const known =
        LEAST[0] === r &&
        LEAST[1] === g &&
        LEAST[2] === b &&
        MOST[0] === r &&
        MOST[1] === g &&
        MOST[2] === b;

      if (!known) {
        inkFrom = eased(LEAST, 0);
        inkTo = eased(MOST, 0);
        inkLow = eased(LEAST, -slack);
        inkHigh = eased(MOST, slack);
      }
    }

    reachOver(back, at, depth === SOLID ? ring : around, null);

    const backLow = eased(LEAST, -slack);
    const backHigh = eased(MOST, slack);
    let ratio = 1;

    found.seen = Math.max(
      found.seen,
      ratioOf(inkTo, eased(LEAST, 0)),
      ratioOf(eased(MOST, 0), inkFrom)
    );

    if (inkLow > backHigh) {
      ratio = ratioOf(inkLow, backHigh);
    } else if (backLow > inkHigh) {
      ratio = ratioOf(backLow, inkHigh);
    }

    if (ratio < found.worst) {
      found.at = at;
      found.worst = ratio;
    }
  }

  return found;
};

const exactAt = ({ high, low }: Bounds, at: number): Tone | null => {
  const [r = 0, g = 0, b = 0] = low.subarray(at * 3, at * 3 + 3);

  return high[at * 3] === r && high[at * 3 + 1] === g && high[at * 3 + 2] === b
    ? [r, g, b]
    : null;
};

const contrastOf = (one: Tone, other: Tone): number => {
  const [low = 0, high = 0] = [lumaOf(...one), lumaOf(...other)].toSorted(
    (a, b) => a - b
  );

  return ratioOf(high, low);
};

const spotAt = (
  { ink, win: { width } }: Plan,
  { back, fore }: Read,
  at: number,
  depth: number
): Spot | null => {
  const own = fore === null ? ownTone(ink) : exactAt(fore, at);
  let spot: Spot | null = null;

  if (own === null) {
    return null;
  }

  for (const step of stepsOf(ringOf(depth), width)) {
    const tone = exactAt(back, at + step);

    if (tone === null) {
      return null;
    }

    const seen = contrastOf(own, tone);

    if (spot === null || seen < spot.seen) {
      spot = { back: colorAt(tone, 0), ink: colorAt(own, 0), seen };
    }
  }

  return spot;
};

const nearer = (job: Job, rough: Outcome, shot: Shot, pair: Pair): Outcome => {
  const { plan } = job;
  const cells = plan.type === null ? null : inkCells(plan.type, plan.win, FINE);
  const shown = readOf(shot, pair, false);
  const { plan: other, read: wide } = mappedRead(plan, shown, shot, pair);

  if (cells === null || shown === null) {
    return rough;
  }

  if (plan.type !== null) {
    withoutUnderlines(
      plan.type,
      {
        bounds: wide === null ? [shown.back] : [shown.back, wide.back],
        cells,
        height: plan.win.height,
        width: plan.win.width,
      },
      FINE
    );
  }

  const near = closest(plan, shown, cells);
  const mapped =
    wide === null
      ? Number.POSITIVE_INFINITY
      : closest(other, wide, cells).worst;
  const worst = Math.min(near.worst, mapped);

  if (worst > rough.best) {
    return rough;
  }

  return {
    ...rough,
    spot:
      near.seen < plan.need
        ? null
        : spotAt(plan, shown, near.at, cells[near.at] ?? 0),
    worst: Math.max(rough.worst, worst),
  };
};

const settle = (job: Job, shot: Shot, cells: Pair): Job | null => {
  const { below, rim } = job.plan;

  if (job.rough !== null) {
    finish(job, nearer(job, job.rough, shot, cells));

    return null;
  }

  if (below === null || job.range !== null) {
    const outcome = verdictOf(job.plan, shot, cells);
    const next = closer(job, outcome);

    if (next === null) {
      finish(job, outcome);
    }

    return next;
  }

  const back = boundsOf(shot, cells.back);

  if (back === null) {
    finish(job, null);

    return null;
  }

  return {
    ...job,
    range: rangeOf(back, slackOf(below.facts), below.win, rim),
  };
};

const taken = (): { jobs: Job[]; pairs: Pair[] } => {
  const jobs: Job[] = [];
  const pairs: Pair[] = [];
  let width = STRIP * (PROBES.length + CHECKS.length);
  let height = STRIP;
  const [first] = QUEUE;
  const close = first !== undefined && first.rough !== null;
  const room = close ? MAX_FINE : MAX_ATLAS;

  for (let [job] = QUEUE; job !== undefined; [job] = QUEUE) {
    const pair = cellsOf(job);
    const { win } = stageNow(job);
    const tall = win.height * (pair.back.length + pair.fore.length);
    const wide = Math.max(width, win.width);

    if (STRIP + tall > MAX_TALL) {
      QUEUE.shift();
      finish(job, null);
    } else if (
      jobs.length > 0 &&
      (job.solo ||
        (job.rough !== null) !== close ||
        height + tall > MAX_TALL ||
        wide * (height + tall) > room)
    ) {
      break;
    } else {
      QUEUE.shift();
      jobs.push(job);
      pairs.push(pair);
      width = wide;
      height += tall;

      if (job.solo) {
        break;
      }
    }
  }

  return { jobs, pairs };
};

const failedBatch = (jobs: readonly Job[]): void => {
  if (jobs.length > 1) {
    QUEUE.push(...jobs.map((job) => ({ ...job, solo: true })));

    return;
  }

  STATE.failed += 1;
  STATE.broken ||= STATE.passed === 0 && STATE.failed >= RESTLESS_TRIES;

  for (const job of jobs) {
    finish(job, null);
  }
};

const settleAll = async (
  jobs: readonly Job[],
  pairs: readonly Pair[],
  shot: Shot,
  from = 0
): Promise<void> => {
  const since = performance.now();
  let at = from;

  for (; at < jobs.length && performance.now() - since <= SLICE_MS; at += 1) {
    const job = jobs[at];
    const pair = pairs[at];
    let next: Job | null = null;

    if (job !== undefined && pair !== undefined) {
      try {
        next = settle(job, shot, pair);
      } catch {
        finish(job, null);
      }
    }

    if (next !== null) {
      QUEUE.push(next);
    }
  }

  if (at < jobs.length) {
    await pause();
    await settleAll(jobs, pairs, shot, at);
  }
};

const SOFT_PROBE = 200;

const SOFT_CLAMP = 100;

const SOFT_CELL = `<div style="position:absolute;left:0;top:0;width:${STRIP}px;height:${STRIP}px;overflow:hidden;isolation:isolate;background:#000"><div style="position:absolute;left:158px;top:-600px;width:700px;height:1216px;background:#fff;filter:blur(${SOFT_PROBE}px)"></div></div>`;

const SOFT_FREE = [48, 66] as const;

const SOFT_CAPPED = [11, 21] as const;

const softLimit = async (): Promise<number> => {
  if (STATE.soft !== null) {
    return STATE.soft;
  }

  STATE.soft = 0;

  const shot = await drawn(SOFT_CELL, STRIP, STRIP).catch(() => null);
  const level = shot?.data[(STRIP * (STRIP / 2) + STRIP / 2) * 4] ?? 0;

  if (level >= SOFT_FREE[0] && level <= SOFT_FREE[1]) {
    STATE.soft = SOFT_PROBE;
  } else if (level >= SOFT_CAPPED[0] && level <= SOFT_CAPPED[1]) {
    STATE.soft = SOFT_CLAMP;
  }

  return STATE.soft;
};

const MIST_LIMIT = 500;

const crisp = (
  { blur, mist }: Pick<Facts, "blur" | "mist">,
  by: number,
  limit: number
): boolean =>
  mist * Math.max(rasterScale(), by) <= MIST_LIMIT &&
  (blur === 0 || blur * rasterScale() <= limit);

const sharp = async (jobs: readonly Job[]): Promise<boolean[]> => {
  const all = jobs.map((job) => stageNow(job).facts);
  const limit = all.some(({ blur }) => blur > 0) ? await softLimit() : 0;

  return jobs.map((job, at) =>
    crisp(all[at] ?? newFacts(), job.rough === null ? 1 : FINE, limit)
  );
};

const batch = async (): Promise<void> => {
  const all = taken();
  const kept = await sharp(all.jobs).catch(() => all.jobs.map(() => false));
  const jobs = all.jobs.filter((_, at) => kept[at] === true);
  const pairs = all.pairs.filter((_, at) => kept[at] === true);
  let shot: Shot | "skewed" | null = null;

  for (const [at, job] of indexed(all.jobs)) {
    if (kept[at] !== true) {
      finish(job, null);
    }
  }

  if (jobs.length === 0) {
    return;
  }

  STATE.beat = performance.now();

  try {
    shot = await raster(
      pairs.flatMap((pair) => [...pair.back, ...pair.fore]),
      jobs[0]?.rough !== null
    );
  } catch {
    shot = null;
  }

  STATE.beat = performance.now();

  if (shot === "skewed") {
    STATE.broken = true;

    for (const job of jobs) {
      finish(job, null);
    }
  } else if (shot === null) {
    failedBatch(jobs);
  } else {
    STATE.passed += 1;

    try {
      await settleAll(jobs, pairs, shot);
    } catch {
      dropped(jobs);
    }
  }

  if (STATE.broken) {
    for (const job of QUEUE.splice(0)) {
      finish(job, null);
    }
  }
};

const flush = async (): Promise<void> => {
  if (QUEUE.length > 0) {
    await batch();
    await flush();
  }
};

const schedule = (): void => {
  if (STATE.timer !== 0 || STATE.running) {
    return;
  }

  STATE.timer = window.setTimeout(() => {
    STATE.timer = 0;
    STATE.running = true;

    void flush()
      .catch(() => {
        dropped(QUEUE.splice(0));
      })
      .finally(() => {
        STATE.running = false;

        if (QUEUE.length > 0) {
          schedule();
        } else {
          for (const wake of IDLE.splice(0)) {
            wake();
          }
        }
      });
  }, BATCH_MS);
};

const held = (): (() => void) => {
  const release = holdRechecks();
  let timer = 0;

  const watch = (): void => {
    timer = window.setTimeout(() => {
      if (STATE.running && performance.now() - STATE.beat < JOB_MS) {
        watch();
      } else {
        release();
      }
    }, JOB_MS);
  };

  watch();

  return () => {
    window.clearTimeout(timer);
    release();
  };
};

const enqueue = (
  el: Element,
  plan: Plan,
  astray: boolean,
  ctx: RuleContext
): void => {
  for (const stale of QUEUE.filter((job) => job.el === el)) {
    QUEUE.splice(QUEUE.indexOf(stale), 1);
    stale.release();
  }

  WAITING.set(el, { asked: new Set([ctx]), key: plan.key });

  QUEUE.push({
    astray,
    ctx,
    el,
    plan,
    range: null,
    release: held(),
    rough: null,
    solo: false,
  });

  schedule();
};

const nudgeAfter = (
  el: Element,
  ctx: RuleContext,
  wait: number,
  queued: WeakSet<Element>
): void => {
  if (!queued.has(el)) {
    queued.add(el);

    window.setTimeout(() => {
      queued.delete(el);
      nudged(el, ctx);
    }, wait);
  }
};

const nudge = (el: Element, ctx: RuleContext): void => {
  nudgeAfter(el, ctx, RESTLESS_MS, NUDGED);
};

const restless = (
  el: Element,
  done: Done | undefined,
  key: string,
  ctx: RuleContext
): boolean => {
  if (done === undefined || done.tries <= RESTLESS_TRIES) {
    return false;
  }

  const now = performance.now();
  const changed = done.last !== key;
  const quiet = now - done.still;

  if (changed) {
    done.last = key;
    done.still = now;
  }

  if (quiet >= RESTLESS_MS + (changed ? HELD_MS : 0)) {
    done.tries = 0;

    return false;
  }

  nudge(el, ctx);
  nudgeAfter(el, ctx, HELD_MS, HELD);

  return changed || quiet < HELD_MS;
};

const swung = (done: Done | undefined): Outcome | null =>
  done === undefined ||
  done.outcome === null ||
  done.span === null ||
  performance.now() - done.since > RESTLESS_HOLD
    ? null
    : {
        ...done.outcome,
        ...done.span,
        letters: [],
        loose: !done.rested,
        spot: null,
        waits: false,
      };

const outrun = (done: Done | undefined): boolean =>
  done !== undefined &&
  !done.met &&
  done.tries > 1 &&
  performance.now() - done.since > RESTLESS_MS &&
  performance.now() - done.still < RESTLESS_MS;

const unsteady = (done: Done): boolean =>
  done.tries > RESTLESS_TRIES + Number(done.last === done.key) &&
  performance.now() - done.still < RESTLESS_MS;

const SCENE: {
  clear: readonly Element[];
  key: string;
  pending: boolean;
  roves: readonly Element[];
} = {
  clear: [],
  key: "",
  pending: false,
  roves: [],
};

const clearScene = (): void => {
  SCENE.clear = [];
  SCENE.key = "";
  SCENE.pending = false;
  SCENE.roves = [];
};

const outcomeOf = (
  request: Request,
  ctx: RuleContext
): Outcome | "pending" | "asleep" | "unrested" | null => {
  if (STATE.broken) {
    return null;
  }

  const { el } = request;
  const plan = planOf(request, ctx);

  if (plan === null || plan === "asleep" || plan === "unrested") {
    return plan;
  }

  if (plan === "soon") {
    return "pending";
  }

  SCENE.clear = plan.clear;
  SCENE.key = plan.key;
  SCENE.roves = plan.roves;

  if (plan.sampling) {
    return "pending";
  }

  const match = [DONE.get(el), ASTRAY.get(el)].find(
    (done) => done?.key === plan.key
  );

  if (match !== undefined) {
    match.met = true;
    match.rested ||= plan.rested;

    if (unsteady(match)) {
      nudgeAfter(
        el,
        ctx,
        RESTLESS_MS - (performance.now() - match.still),
        NUDGED
      );

      return swung(match);
    }

    if (match.outcome === null || match.rested) {
      return match.outcome;
    }

    wakeAtRest(el, ctx);

    return { ...match.outcome, loose: true };
  }

  const astray = outOfPlace(el, ctx);
  const done = (astray ? ASTRAY : DONE).get(el);

  if (restless(el, done, plan.key, ctx)) {
    return swung(done);
  }

  const waiting = WAITING.get(el);

  if (waiting?.key === plan.key) {
    waiting.asked.add(ctx);
  } else {
    enqueue(el, plan, astray, ctx);
  }

  return outrun(done) || (done !== undefined && done.tries > RESTLESS_TRIES)
    ? swung(done)
    : "pending";
};

const replayOf = (
  request: Request,
  ctx: RuleContext
): ReturnType<typeof outcomeOf> => {
  const outcome = outcomeOf(request, ctx);

  SCENE.pending = outcome === "pending";

  return outcome === null || typeof outcome === "string"
    ? outcome
    : { ...outcome, clear: SCENE.clear };
};

const replayKept = (el: Element): Outcome | null =>
  DONE.get(el)?.outcome ?? null;

const rendering = (): boolean =>
  STATE.running || STATE.timer !== 0 || QUEUE.length > 0;

const replayBusy = (): boolean =>
  rendering() || framesBusy() || picturesBusy() || SWEEPING.count > 0;

const replayIdle = async (): Promise<void> => {
  await picturesIdle();
  await framesIdle();

  if (SWEEPING.count > 0) {
    await new NATIVE_PROMISE<void>((resolve) => {
      SWEPT_IDLE.push(resolve);
    });
  }

  if (rendering()) {
    await new NATIVE_PROMISE<void>((resolve) => {
      IDLE.push(resolve);
    });
  }
};

export type { Outcome, Spot, Witness };
export {
  groupedOver,
  clearScene,
  SCENE,
  RESTLESS_HOLD,
  RESTLESS_MS,
  RESTLESS_TRIES,
  TOLERANCE,
  raised,
  replayBusy,
  replayIdle,
  replayKept,
  replayOf,
  startsOwn,
  glidesOver,
  turnedRange,
};
