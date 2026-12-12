import type { RuleContext } from "../types";
import { parseColor, toLinear } from "./color";
import type { Rgba } from "./color";
import { inkOver, tilted, underOthers } from "./cover";
import { DOC } from "./doc";
import { probeControl, tagOf } from "./dom";
import { attrOf, flatParentOf, isTextNode, matchesOf } from "./el";
import { COLOR_TOKEN, blockOf, sweptPseudo } from "./fills";
import { holdRechecks } from "./later";
import { NATIVE_PROMISE } from "./native";
import { leadingNumber } from "./number";
import {
  GAUGES,
  MEDIA,
  isolates,
  paintsAbove,
  paintsBefore,
  sinksUnder,
} from "./order";
import { pictureIn, pictureMark } from "./picture";
import type { Picture } from "./picture";
import { mayHavePseudos } from "./pseudo";

type Box = { left: number; top: number; width: number; height: number };

type Point = { x: number; y: number };

type Node = {
  el: Element;
  style: CSSStyleDeclaration;
  rect: DOMRect;
  group: boolean;
  kids: Node[];
  clips: Element[];
  media: boolean;
  adrift: boolean;
  bare: boolean;
};

type Facts = {
  unknown: number;
  foreign: number;
  cross: boolean;
  spin: number;
  soft: boolean;
  flip: boolean;
  twist: boolean;
  harsh: boolean;
  haze: boolean;
  loading: boolean;
  blank: boolean;
  pictures: Picture[];
};

type Request = {
  el: Element;
  ink: Rgba;
  canvas: Rgba | null;
  native: (el: Element, style: CSSStyleDeclaration) => boolean;
};

type Outcome = {
  worst: number;
  best: number;
  seen: number;
  back: Rgba;
  ink: Rgba;
  waits: boolean;
};

type Stage = { body: string; facts: Facts; win: Box };

type Plan = {
  key: string;
  win: Box;
  lines: readonly Box[];
  ink: Rgba;
  twin: boolean;
  waits: boolean;
  blank: boolean;
  below: Stage | null;
  top: Stage;
};

type Frame = { el: Element; zoom: number };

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
  reach: Box;
  nodes: Map<Element, Node>;
  top: Node[];
  glass: Element | null;
  skip: Element | null;
  stirs: Animation[];
  ok: boolean;
};

type Cell = { body: string; win: Box; vars: string; y: number };

type Bounds = { low: Uint8ClampedArray; high: Uint8ClampedArray };

type Job = {
  el: Element;
  ctx: RuleContext;
  plan: Plan;
  release: () => void;
  range: readonly [readonly number[], readonly number[]] | null;
  solo: boolean;
};

type Done = {
  key: string;
  outcome: Outcome | null;
  span: { best: number; worst: number } | null;
  tries: number;
  since: number;
  last: string;
  still: number;
};

type Waiting = { key: string; asked: Set<RuleContext> };

type Shot = { data: Uint8ClampedArray; width: number };

const XHTML = "http://www.w3.org/1999/xhtml";

const SVG = "http://www.w3.org/2000/svg";

const NON_SPACE = /\S/u;

const MAX_AREA = 262_144;

const MAX_SIDE = 4096;

const MAX_ATLAS = 4_194_304;

const MAX_NODES = 256;

const MAX_BLUR = 64;

const FAR = 9999;

const TOLERANCE = 2;

const APART = 2;

const HAZE = 6;

const BYTE = 255;

const FLARE = 0.05;

const BATCH_MS = 16;

const JOB_MS = 4000;

const RESTLESS_TRIES = 3;

const RESTLESS_MS = 5000;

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
    inner: `<svg xmlns="${SVG}" viewBox="0 0 8 8" preserveAspectRatio="none" style="position:absolute;display:block;left:0;top:0;width:16px;height:16px"><defs><linearGradient id="check" x1="0" y1="1" x2="0" y2="0"><stop offset="0.25" style="stop-color:#000"/><stop offset="0.5" style="stop-color:#000;stop-opacity:0"/></linearGradient></defs><rect width="8" height="8" style="fill:url(&quot;#check&quot;)"/></svg>`,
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

const GRADIENT = /^(?:repeating-)?(?:linear|radial|conic)-gradient\(/u;

const FUNCTION = /(?<name>[a-z-]+)\(/gu;

const BLUR = /blur\((?<radius>[\d.]+)px\)/gu;

const SYSTEM =
  /\b(?:canvas|canvastext|linktext|visitedtext|activetext|buttonface|buttontext|buttonborder|field|fieldtext|highlight|highlighttext|selecteditem|selecteditemtext|mark|marktext|graytext|accentcolor|accentcolortext)\b|light-dark\(/iu;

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

const CLIPPABLE =
  /^(?:block|flow-root|inline-block|list-item|(?:inline-)?(?:flex|grid)|table-cell|table-caption|-webkit-(?:inline-)?box)$/u;

const SETTLED =
  /^(?:-webkit-|-moz-)?(?:accent|align|anchor|animation|app-region|appearance|aspect|baseline|block-size|border-(?:horizontal-|vertical-)?spacing|bottom|box-(?:align|decoration|direction|flex|lines|ordinal|orient|pack|sizing)|break|caption|caret|clear|color|column-(?:count|fill|gap|span|width)|(?:column|row)-rule-(?:color|width)|contain-intrinsic|container|counter|cursor|direction|display|dominant|field|fill|flex|float|flood|font|forced|glyph|grid|hanging|height|hyphen|image|ime|initial-letter|inline-size|inset|interactivity|interest|interpolate|justify|left|letter|lighting|line|list|locale|margin|marker|math|max-|min-|nbsp|object|order|orphans|osx|overflow-(?:anchor|wrap)|overlay|overscroll|padding|page|paint-order|(?:perspective|transform)-(?:box|origin|style)|perspective$|backface|pointer|position$|print|quotes|reading|resize|right|row-gap|rtl|ruby|scroll|shape|speak|stop|stroke|tab|table|tap|text|timeline|top|touch|transition|trigger|unicode|user|vector|vertical|view-timeline|white|widows|width|window-drag|word|wrap|writing|z-index)|^(?:cx|cy|d|r|rx|ry|x|y)$|-(?:block|inline)(?:-|$)|^border-(?:start|end)-(?:start|end)-radius$|^(?:-webkit-)?(?:border-image|mask-border|mask-box-image)(?:-(?:outset|repeat|slice|width))?$|^--|^(?:background-(?:attachment|blend-mode|clip|color|image|origin|position|position-x|position-y|repeat|size)|border-(?:top|right|bottom|left)-(?:color|style|width)|border-(?:top|bottom)-(?:left|right)-radius|border-collapse|box-shadow|opacity|filter|(?:-webkit-)?backdrop-filter|mix-blend-mode|isolation|clip-path|(?:-webkit-)?mask-(?:image|size|position|position-x|position-y|repeat|origin|clip|composite)|overflow-[xy]|overflow-clip-margin|contain|visibility|will-change|transform|translate|rotate|scale|zoom|outline-(?:color|offset|style|width)|view-transition-name)$/u;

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

const PINNED: ReadonlySet<string> = new Set(["fixed", "sticky"]);

const SCROLLING: ReadonlySet<string> = new Set(["auto", "scroll"]);

const SIDES = ["top", "right", "bottom", "left"] as const;

const CORNERS = [
  "top-left",
  "top-right",
  "bottom-right",
  "bottom-left",
] as const;

const MASKS = [
  "mask-image",
  "mask-size",
  "mask-position",
  "mask-repeat",
  "mask-origin",
  "mask-clip",
] as const;

const RAISED = ":modal, :popover-open, :fullscreen";

const LUMA = new Float64Array(BYTE + 1);

const STATE = {
  beat: 0,
  broken: false,
  failed: 0,
  passed: 0,
  running: false,
  timer: 0,
};

const IDLE: (() => void)[] = [];

const DONE = new WeakMap<Element, Done>();

const WAITING = new WeakMap<Element, Waiting>();

const NUDGED = new WeakSet<Element>();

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

const hazy = (shadow: string): boolean =>
  split(shadow).some(
    (layer) => Number([...layer.matchAll(LENGTH)][2]?.groups?.size ?? 0) > 0
  );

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
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const within = (inner: Box, outer: Box): boolean =>
  inner.left >= outer.left &&
  inner.top >= outer.top &&
  inner.left + inner.width <= outer.left + outer.width &&
  inner.top + inner.height <= outer.top + outer.height;

const fits = (inner: Box, outer: Box, style: CSSStyleDeclaration): boolean => {
  const all = CONTAINED.test(style.contain);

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

const grown = (box: Box, by: number): Box => ({
  height: box.height + by * 2,
  left: box.left - by,
  top: box.top - by,
  width: box.width + by * 2,
});

const alphaOf = (color: string): number => parseColor(color)?.rgba.a ?? 1;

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
    style.backgroundImage !== "none" ||
    style.boxShadow !== "none" ||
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

const toned = (style: CSSStyleDeclaration): boolean =>
  style.opacity !== "1" ||
  style.filter !== "none" ||
  style.mixBlendMode !== "normal" ||
  masked(style);

const shaped = (style: CSSStyleDeclaration): boolean =>
  toned(style) || style.clipPath !== "none";

const grouped = (style: CSSStyleDeclaration): boolean =>
  shaped(style) || backdropOf(style) !== "none";

const clips = (style: CSSStyleDeclaration): boolean =>
  style.display !== "contents" &&
  style.display !== "inline" &&
  (style.overflowX !== "visible" ||
    style.overflowY !== "visible" ||
    CONTAINED.test(style.contain));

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

  if (CONTAINED.test(style.contain)) {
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

type Base = { names: string[]; values: string[]; media: string };

const oddClip = (
  el: Element,
  style: CSSStyleDeclaration,
  base: Base
): boolean => {
  const margin = style.getPropertyValue("overflow-clip-margin");
  const spare = margin !== "" && margin !== "0px";

  if (MEDIA.has(tagOf(el))) {
    return (
      base.media !== "visible" &&
      (style.overflowX === "visible" || style.overflowY === "visible")
    );
  }

  return (
    clips(style) && !portal(el) && (spare || !CLIPPABLE.test(style.display))
  );
};

const BASES = new WeakMap<Document, Base>();

const baseOf = (): Base => {
  let base = BASES.get(document);

  if (base === undefined) {
    base = probeControl(
      document,
      "div",
      (probe) => {
        probe.style.setProperty("all", "initial");
      },
      (probe) => {
        const style = getComputedStyle(probe);
        const names: string[] = [];

        for (let at = 0; at < style.length; at += 1) {
          const name = style.item(at);

          if (!SETTLED.test(name)) {
            names.push(name);
          }
        }

        return {
          media: probeControl(
            document,
            "img",
            (media) => {
              media.setAttribute("alt", "");
            },
            (media) => getComputedStyle(media).overflowX
          ),
          names,
          values: names.map((name) => style.getPropertyValue(name)),
        };
      }
    );

    BASES.set(document, base);
  }

  return base;
};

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
      (name !== "content" || value.includes("("))
    );
  });

const strange = (el: Element, ctx: RuleContext): boolean => {
  const seen = ctx.pass("replay:strange", () => new Map<Element, boolean>());
  let odd = seen.get(el);

  if (odd === undefined) {
    const style = getComputedStyle(el);
    const base = baseOf();

    odd = oddClip(el, style, base) || offBase(style, base, "");

    seen.set(el, odd);
  }

  return odd;
};

const raised = (el: Element): boolean => {
  try {
    return matchesOf(el, RAISED);
  } catch {
    return false;
  }
};

const scrolls = (el: Element, style: CSSStyleDeclaration): boolean => {
  const range =
    el.scrollHeight > el.clientHeight + 1 ||
    el.scrollWidth > el.clientWidth + 1;
  const free = SCROLLING.has(style.overflowX) || SCROLLING.has(style.overflowY);

  return (range && free) || el.scrollTop !== 0 || el.scrollLeft !== 0;
};

const drifts = (el: Element, style: CSSStyleDeclaration): boolean =>
  PINNED.has(style.position) ||
  raised(el) ||
  (!portal(el) && scrolls(el, style));

const linesOf = (el: Element): DOMRect[] => {
  const range = DOC.createRange(document);
  const rects: DOMRect[] = [];

  for (let node = el.firstChild; node; node = node.nextSibling) {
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

const windowOf = (rects: readonly DOMRect[]): Box => {
  const left = Math.floor(Math.min(...rects.map((rect) => rect.left))) - 1;
  const top = Math.floor(Math.min(...rects.map((rect) => rect.top))) - 1;
  const right = Math.ceil(Math.max(...rects.map((rect) => rect.right))) + 1;
  const bottom = Math.ceil(Math.max(...rects.map((rect) => rect.bottom))) + 1;

  return { height: bottom - top, left, top, width: right - left };
};

const tinted = (value: string): boolean => {
  if (SYSTEM.test(value)) {
    return true;
  }

  for (const token of value.match(COLOR_TOKEN) ?? []) {
    const parsed = parseColor(token);

    if (parsed === null || parsed.outOfGamut) {
      return true;
    }
  }

  return false;
};

const offPalette = (style: CSSStyleDeclaration): boolean =>
  tinted(style.backgroundColor) ||
  tinted(style.backgroundImage) ||
  tinted(style.boxShadow) ||
  SIDES.some(
    (side) =>
      widthOf(style, side) > 0 &&
      tinted(style.getPropertyValue(`border-${side}-color`))
  );

const outlined = (
  style: CSSStyleDeclaration,
  rect: DOMRect,
  reach: Box
): boolean => {
  const width = leadingNumber(style.outlineWidth) || 0;

  if (style.outlineStyle === "none" || width === 0) {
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

const apart = (
  el: Element,
  style: CSSStyleDeclaration,
  area: DOMRect | null
): boolean =>
  area !== null &&
  style.position === "absolute" &&
  style.boxShadow === "none" &&
  style.filter === "none" &&
  style.outlineStyle === "none" &&
  !meets(sweptPseudo(blockOf(el, "absolute"), style), grown(area, APART));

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
      !apart(el, style, area) &&
      (paintsBox(style) ||
        grouped(style) ||
        (content !== '""' &&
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

const oddBox = (style: CSSStyleDeclaration): boolean =>
  style.backgroundClip.includes("text") ||
  (style.display.startsWith("table") &&
    style.borderCollapse === "collapse" &&
    bordered(style));

const oddMask = (style: CSSStyleDeclaration): boolean => {
  const composite = maskOf(style, "mask-composite");

  return (
    masked(style) &&
    ((composite !== "" && composite !== "add") ||
      split(maskOf(style, "mask-image")).some(
        (layer) => layer !== "none" && !GRADIENT.test(layer)
      ) ||
      [maskOf(style, "mask-clip"), maskOf(style, "mask-origin")].some((value) =>
        split(value).some((box) => !BOXES.test(box))
      ))
  );
};

const oddShape = (style: CSSStyleDeclaration): boolean =>
  !(style.clipPath === "none" || SHAPE.test(style.clipPath)) ||
  style.clipPath.includes("url(") ||
  oddMask(style) ||
  filtersOf(style.filter).some((name) => !TONAL.has(name));

const oddGlass = (
  el: Element,
  style: CSSStyleDeclaration,
  scene: Scene
): boolean => {
  const backdrop = filtersOf(backdropOf(style));

  return (
    backdrop.length > 0 &&
    (el !== scene.glass ||
      backdrop.some((name) => name !== "blur" && !TONAL.has(name)) ||
      style.mixBlendMode !== "normal" ||
      masked(style) ||
      style.clipPath.includes("-box"))
  );
};

const UNIFORM = /^matrix\((?<a>[\d.]+), 0, 0, (?<d>[\d.]+), [^,]+, [^,]+\)$/u;

const MIN_ZOOM = 0.5;

const MAX_ZOOM = 2;

const zoomOf = (style: CSSStyleDeclaration): number | null => {
  if (
    style.rotate !== "none" ||
    !(style.zoom === undefined || style.zoom === "" || style.zoom === "1")
  ) {
    return null;
  }

  const [x = Number.NaN, y = x, z = 1] =
    style.scale === "none" ? [1] : style.scale.split(" ").map(Number);
  const { a = "1", d = "1" } =
    style.transform === "none"
      ? {}
      : (UNIFORM.exec(style.transform)?.groups ?? { a: "x" });
  const zoom = x * Number(a);

  return x === y && z === 1 && a === d && zoom >= MIN_ZOOM && zoom <= MAX_ZOOM
    ? zoom
    : null;
};

const frameOf = (chain: readonly Element[]): Frame | false | null => {
  let frame: Frame | null = null;

  for (const el of chain) {
    const style = getComputedStyle(el);

    if (tilted(style)) {
      const zoom = zoomOf(style);

      if (frame !== null || zoom === null) {
        return false;
      }

      frame = { el, zoom };
    }
  }

  return frame;
};

const leveled = (el: Element, frame: Frame | null): boolean => {
  let met = frame === null;

  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    if (at === frame?.el) {
      met = true;
    } else if (tilted(getComputedStyle(at))) {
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
    body.scrollTop === window.scrollY &&
    body.scrollLeft === window.scrollX;
  const slip = { x: 0, y: 0 };

  for (const el of chain.toReversed()) {
    if (el !== html && !(mirror && el === body)) {
      slip.x += spare(el.scrollLeft);
      slip.y += spare(el.scrollTop);

      if (PINNED.has(getComputedStyle(el).position)) {
        return slip;
      }
    }
  }

  return {
    x: slip.x + spare(window.scrollX),
    y: slip.y + spare(window.scrollY),
  };
};

const flatRect = (rect: DOMRect, frame: Frame | null, slip: Point): DOMRect => {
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

const MAX_SHAPES = 64;

const MAX_MARKUP = 32_768;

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

const SERVERS: ReadonlySet<string> = new Set([
  "linearGradient",
  "radialGradient",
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

const GEOMETRY: readonly (readonly [string, RegExp])[] = [
  ["cx", LENGTHS],
  ["cy", LENGTHS],
  ["d", PATH],
  ["fr", LENGTHS],
  ["fx", LENGTHS],
  ["fy", LENGTHS],
  ["gradientTransform", TURNS],
  ["gradientUnits", WORDS],
  ["height", LENGTHS],
  ["offset", LENGTHS],
  ["pathLength", LENGTHS],
  ["points", LENGTHS],
  ["preserveAspectRatio", WORDS],
  ["r", LENGTHS],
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

const TIPS = ["marker-start", "marker-mid", "marker-end"] as const;

const SERVED = /^url\("#(?<id>[^"]+)"\)$/u;

type Vector = { attrs: string; body: string };

type Sketch = {
  root: Element;
  ctx: RuleContext;
  count: number;
  defs: string;
  servers: Map<Element, string | null>;
};

const attrsOf = (el: Element): string | null => {
  let out = "";

  if (SWITCHED.some((name) => attrOf(el, name) !== null)) {
    return null;
  }

  for (const [name, safe] of GEOMETRY) {
    const value = attrOf(el, name);

    if (value !== null) {
      if (!safe.test(value)) {
        return null;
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

const flatTurn = (style: CSSStyleDeclaration): boolean =>
  (style.transform === "none" || style.transform.startsWith("matrix(")) &&
  style.translate === "none" &&
  style.rotate === "none" &&
  style.scale === "none" &&
  (style.zoom === undefined || style.zoom === "" || style.zoom === "1");

const stopsOf = (el: Element, sketch: Sketch): string | null => {
  const base = baseOf();
  let out = "";

  for (let kid = el.firstElementChild; kid; kid = kid.nextElementSibling) {
    const tag = tagOf(kid);
    const style = getComputedStyle(kid);
    const attrs = tag === "stop" ? attrsOf(kid) : null;

    if (
      attrs === null ||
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

const serverOf = (el: Element, sketch: Sketch): string | null => {
  const known = sketch.servers.get(el);

  if (known !== undefined) {
    return known;
  }

  const tag = tagOf(el);
  const style = getComputedStyle(el);
  const attrs = SERVERS.has(tag) && flatTurn(style) ? attrsOf(el) : null;
  const stops = attrs === null ? null : stopsOf(el, sketch);
  let name: string | null = null;

  if (attrs !== null && stops !== null) {
    const body = `${attrs}${styled(
      carried(style, ["color-interpolation", "transform"])
    )}>${stops}</${tag}>`;

    name = `v${hashOf(body).replaceAll(":", "-")}`;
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
  style.filter !== "none" ||
  style.clipPath !== "none" ||
  masked(style) ||
  style.mixBlendMode !== "normal" ||
  !flatTurn(style) ||
  !(style.outlineStyle === "none" || style.outlineWidth === "0px") ||
  [...TIPS, "vector-effect"].some(
    (name) => (style.getPropertyValue(name) || "none") !== "none"
  ) ||
  offBase(style, baseOf(), "clip-rule");

const shapeOf = (el: Element, sketch: Sketch): string | null => {
  const tag = tagOf(el);

  if (UNDRAWN.has(tag)) {
    return el.querySelector([...TIMED].join(",")) === null ? "" : null;
  }

  const style = getComputedStyle(el);
  const attrs = SHAPES.has(tag) ? attrsOf(el) : null;
  const inks = INKED.map((name) =>
    inkedBy(el, style.getPropertyValue(name), sketch)
  );

  sketch.count += 1;

  if (
    attrs === null ||
    inks.includes(null) ||
    sketch.count > MAX_SHAPES ||
    fancy(style)
  ) {
    return null;
  }

  let inner = "";

  for (let kid = el.firstElementChild; kid; kid = kid.nextElementSibling) {
    const drawn =
      tag === "g" || UNDRAWN.has(tagOf(kid)) ? shapeOf(kid, sketch) : null;

    if (drawn === null) {
      return null;
    }

    inner += drawn;
  }

  return `<${tag}${attrs}${styled([
    ...INKED.map((name, at) => `${name}:${inks[at] ?? "none"}`),
    ...carried(style, DRAWN),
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

const vectorOf = (
  el: Element,
  style: CSSStyleDeclaration,
  ctx: RuleContext
): Vector | null => {
  const seen = ctx.pass(
    "replay:vector",
    () => new Map<Element, Vector | null>()
  );
  let vector = seen.get(el);

  if (vector === undefined) {
    const sketch: Sketch = {
      count: 0,
      ctx,
      defs: "",
      root: el,
      servers: new Map(),
    };
    const attrs =
      tagOf(el) === "svg" &&
      style.overflowX !== "visible" &&
      style.overflowY !== "visible" &&
      radiiOf(style).length === 0
        ? attrsOf(el)
        : null;
    const body = attrs === null ? null : shapesIn(el, sketch);

    vector =
      attrs === null ||
      body === null ||
      sketch.defs.length + body.length > MAX_MARKUP
        ? null
        : { attrs, body: `<defs>${sketch.defs}</defs>${body}` };

    seen.set(el, vector);
  }

  return vector;
};

const torn = (el: Element, style: CSSStyleDeclaration): boolean =>
  el.getClientRects().length !== 1 &&
  (paintsBox(style) ||
    clips(style) ||
    masked(style) ||
    style.clipPath !== "none" ||
    backdropOf(style) !== "none");

const marked = (
  el: Element,
  style: CSSStyleDeclaration,
  scene: Scene
): boolean =>
  !scene.inChain.has(el) &&
  style.display.includes("list-item") &&
  (style.listStyleType !== "none" || style.listStyleImage !== "none");

const unfit = ({ el, rect, style }: Node, scene: Scene): boolean =>
  (el.namespaceURI === SVG && vectorOf(el, style, scene.ctx) === null) ||
  GAUGES.has(tagOf(el)) ||
  !leveled(el, scene.frame) ||
  style.translate.split(" ").length > 2 ||
  scene.request.native(el, style) ||
  boxedPseudo(
    el,
    scene.ctx,
    !scene.inChain.has(el),
    scene.inChain.has(el) ? scene.area : null
  ) ||
  oddBox(style) ||
  oddShape(style) ||
  oddGlass(el, style, scene) ||
  offPalette(style) ||
  outlined(style, rect, scene.reach) ||
  marked(el, style, scene) ||
  torn(el, style);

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
      s.willChange.includes("transform")
    ) {
      return true;
    }

    if (clipOf(at, s).length > 0) {
      return false;
    }
  }

  return true;
};

const stirsOf = (el: Element, ctx: RuleContext): Animation[] => {
  const seen = ctx.pass("replay:stirs", () => new Map<Element, Animation[]>());
  let stirs = seen.get(el);

  if (stirs === undefined) {
    stirs = Element.prototype.getAnimations
      .call(el, { subtree: el.namespaceURI === SVG })
      .filter(
        ({ playState }) => playState !== "finished" && playState !== "idle"
      );

    seen.set(el, stirs);
  }

  return stirs;
};

const attach = (scene: Scene, el: Element): Node | null => {
  const known = scene.nodes.get(el);

  if (known !== undefined) {
    return known;
  }

  scene.stirs.push(...stirsOf(el, scene.ctx));

  const style = getComputedStyle(el);
  const node: Node = {
    adrift: false,
    bare: false,
    clips: [],
    el,
    group: isolates(el),
    kids: [],
    media: MEDIA.has(tagOf(el)),
    rect: flatRect(el.getBoundingClientRect(), scene.frame, scene.slip),
    style,
  };

  scene.nodes.set(el, node);

  if (
    scene.nodes.size > MAX_NODES ||
    strange(el, scene.ctx) ||
    unfit(node, scene) ||
    !anchored(el, style)
  ) {
    scene.ok = false;

    return null;
  }

  let list = scene.top;

  for (
    let at = el === scene.scope ? null : flatParentOf(el);
    at && !(scene.open && at === scene.scope);
    at = at === scene.scope ? null : flatParentOf(at)
  ) {
    const s = getComputedStyle(at);

    if (s.display !== "contents" && isolates(at)) {
      const parent = attach(scene, at);

      if (parent === null) {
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

    if (clipOf(at, s).length > 0) {
      node.clips.unshift(at);
    }
  }

  list.push(node);

  return node;
};

const settledUnder = (scene: Scene, painter: Element): boolean => {
  for (let at: Element | null = painter; at; at = flatParentOf(at)) {
    if (scene.inChain.has(at)) {
      return true;
    }

    if (drifts(at, getComputedStyle(at))) {
      return false;
    }
  }

  return false;
};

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
    parent !== null && parent.namespaceURI === SVG;
    parent = flatParentOf(at)
  ) {
    at = parent;
  }

  return at;
};

const noteFilters = (facts: Facts, value: string): void => {
  for (const match of value.matchAll(FILTER)) {
    const { amount = "", name = "" } = match.groups ?? {};
    const scale = amount.includes("%") ? PERCENT : 1;
    const rich = name === "saturate" && !(leadingNumber(amount) * scale <= 1);

    facts.spin += rich ? 1 : 0;
    facts.soft ||= SOFT.has(name) || (name === "saturate" && !rich);
    facts.flip ||= name === "invert";
    facts.twist ||= name === "hue-rotate";
  }

  facts.cross = facts.soft || facts.spin > 0;
};

const layersOf = (node: Node, facts: Facts, color: boolean): string[] => {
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

  const attachments = split(style.backgroundAttachment);
  const layers = split(image).map((layer, at) => {
    const attachment = attachments[at % attachments.length] ?? "scroll";

    if (layer === "none" || (GRADIENT.test(layer) && attachment === "scroll")) {
      return layer;
    }

    facts.unknown += 1;
    facts.foreign += 1;

    return "linear-gradient(var(--u),var(--u))";
  });

  for (const mode of split(style.backgroundBlendMode)) {
    facts.harsh ||= !MONOTONE.has(mode);
  }

  decl.push(`background-image:${layers.join(",")}`);

  for (const name of ["position", "size", "repeat", "origin", "clip"]) {
    decl.push(
      `background-${name}:${style.getPropertyValue(`background-${name}`)}`
    );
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

    return radius === "0px" ? [] : [`border-${corner}-radius:${radius}`];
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

const groupDecl = (style: CSSStyleDeclaration, facts: Facts): string[] => {
  const decl = ["isolation:isolate"];

  if (style.opacity !== "1") {
    decl.push(`opacity:${style.opacity}`);
  }

  if (style.filter !== "none") {
    decl.push(`filter:${style.filter}`);
    noteFilters(facts, style.filter);
  }

  if (style.mixBlendMode !== "normal") {
    decl.push(`mix-blend-mode:${style.mixBlendMode}`);
    facts.harsh ||= !MONOTONE.has(style.mixBlendMode);
  }

  if (style.clipPath !== "none") {
    decl.push(`clip-path:${style.clipPath}`);
  }

  if (masked(style)) {
    for (const name of MASKS) {
      const value = maskOf(style, name);

      decl.push(`${name}:${value}`, `-webkit-${name}:${value}`);
    }
  }

  return decl;
};

const frostOf = (style: CSSStyleDeclaration, facts: Facts): string => {
  const kept = backdropOf(style).replaceAll(BLUR, "").trim();

  if (kept !== "") {
    noteFilters(facts, kept);
    facts.unknown += 1;
  }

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

const INK = `<div style="position:absolute;left:-${FAR}px;top:-${FAR}px;width:${FAR * 3}px;height:${FAR * 3}px;visibility:visible;background:var(--i)"></div>`;

const shownIn = (
  { el, rect, style }: Node,
  scene: Scene
): Picture | "blank" | "loading" | null => {
  const edges = SIDES.map(
    (side) =>
      widthOf(style, side) +
      (leadingNumber(style.getPropertyValue(`padding-${side}`)) || 0)
  );
  const [top = 0, right = 0, bottom = 0, left = 0] = edges;
  const padded = SIDES.some(
    (side) => style.getPropertyValue(`padding-${side}`) !== "0px"
  );

  return tagOf(el) !== "img" || (padded && radiiOf(style).length > 0)
    ? null
    : pictureIn(
        el,
        {
          height: rect.height - top - bottom,
          left: rect.left + left,
          top: rect.top + top,
          width: rect.width - left - right,
        },
        style,
        scene.reach
      );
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

  return `<svg xmlns="${SVG}"${vector.attrs}${styled([
    "position:absolute",
    "display:block",
    "overflow:hidden",
    `left:${pad[3] ?? 0}px`,
    `top:${pad[0] ?? 0}px`,
    `width:${rect.width - (left ?? 0) - (right ?? 0)}px`,
    `height:${rect.height - (top ?? 0) - (bottom ?? 0)}px`,
  ])}>${vector.body}</svg>`;
};

const contentOf = (
  { el, rect, style }: Node,
  scene: Scene,
  facts: Facts,
  picture: Picture | null
): string => {
  const vector =
    el.namespaceURI === SVG ? vectorOf(el, style, scene.ctx) : null;

  if (vector !== null) {
    return drawing(vector, rect, style);
  }

  facts.unknown += 1;

  if (picture === null) {
    facts.foreign += 1;

    return '<div style="position:absolute;left:0;top:0;right:0;bottom:0;visibility:visible;background:var(--u)"></div>';
  }

  const inside = innerOf(rect, style);

  facts.pictures.push(picture);

  return `<div style="position:absolute;left:0;top:0;right:0;bottom:0;visibility:visible;background:var(--w)"></div><div style="position:absolute;left:${picture.box.left + scene.reach.left - inside.x}px;top:${picture.box.top + scene.reach.top - inside.y}px;width:${picture.box.width}px;height:${picture.box.height}px;overflow:hidden"><div style="position:absolute;left:${picture.left - picture.box.left}px;top:${picture.top - picture.box.top}px;width:${picture.width}px;height:${picture.height}px;visibility:visible;background:var(--p${facts.pictures.length - 1}) 0 0/100% 100% no-repeat"></div></div>`;
};

const mediaOf = (
  node: Node,
  scene: Scene,
  facts: Facts,
  decl: string[]
): string => {
  const shown = shownIn(node, scene);

  if (shown === "loading" || shown === "blank") {
    facts.loading = true;
    scene.loads.push(node.el);
  }

  if (shown === "blank") {
    facts.blank = true;

    return "";
  }

  const picture = shown === "loading" ? null : shown;

  if (picture !== null) {
    decl.push("overflow:hidden");
  }

  return contentOf(node, scene, facts, picture);
};

const ordered = (kids: Node[]): Node[] =>
  kids.toSorted((a, b) => {
    if (a === b) {
      return 0;
    }

    return paintsBefore(a.el, b.el) ? -1 : 1;
  });

const emit = (
  node: Node,
  origin: Point,
  scene: Scene,
  facts: Facts,
  holder: Node | null
): string => {
  const { el, rect, style } = node;

  if (el === scene.skip) {
    return "";
  }

  if (node.adrift) {
    facts.unknown += 1;
    facts.foreign += 1;

    return UNKNOWN;
  }

  let at = origin;
  let open = "";
  let close = "";

  for (const clipper of node.clips) {
    const s = getComputedStyle(clipper);
    const box = flatRect(
      clipper.getBoundingClientRect(),
      scene.frame,
      scene.slip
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

  const decl = [
    ...layersOf(node, facts, true),
    ...edgesOf(style, false),
    `color:${style.color}`,
    `visibility:${style.visibility === "visible" ? "visible" : "hidden"}`,
  ];

  if (style.boxShadow !== "none") {
    facts.haze ||= hazy(style.boxShadow);
    decl.push(`box-shadow:${style.boxShadow}`);
  }

  for (const side of SIDES) {
    const padding = style.getPropertyValue(`padding-${side}`);

    if (padding !== "0px") {
      decl.push(`padding-${side}:${padding}`);
    }
  }

  let inner = "";

  if (node.media) {
    inner += mediaOf(node, scene, facts, decl);
  }

  if (node.group) {
    const inside = innerOf(rect, style);

    for (const kid of ordered(node.kids)) {
      inner += emit(kid, inside, scene, facts, holder);
    }

    if (node === holder) {
      inner += INK;
    }

    decl.push(...clipOf(el, style));
  }

  const place = placedAt(rect, at);
  const group = node.group ? groupDecl(style, facts) : [];

  if (el !== scene.glass) {
    return `${open}${tagged([...place, ...decl, ...group], inner)}${close}`;
  }

  const paint = tagged(
    [...placedAt(rect, { x: rect.left, y: rect.top }), ...decl],
    inner
  );

  return `${open}${tagged([...place, ...group], frostOf(style, facts) + paint)}${close}`;
};

const floorOf = (scope: Element): string | null => {
  const style = getComputedStyle(scope);

  return alphaOf(style.backgroundColor) === 1 &&
    style.backgroundImage === "none" &&
    style.backgroundClip !== "content-box" &&
    !style.boxShadow.includes("inset") &&
    !tinted(style.backgroundColor)
    ? `<div style="${escaped(
        `position:absolute;left:-${FAR}px;top:-${FAR}px;width:${FAR * 3}px;height:${FAR * 3}px;background:${style.backgroundColor}`
      )}"></div>`
    : null;
};

const SCROLLABLE: ReadonlySet<string> = new Set(["auto", "scroll", "hidden"]);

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
  cross: false,
  flip: false,
  foreign: 0,
  harsh: false,
  haze: false,
  loading: false,
  pictures: [],
  soft: false,
  spin: 0,
  twist: false,
  unknown: 0,
});

const usable = (facts: Facts): boolean =>
  facts.unknown === 0 ||
  !(
    facts.harsh ||
    facts.twist ||
    (facts.flip && facts.unknown > 1) ||
    facts.spin > 1 ||
    (facts.spin === 1 && (facts.soft || facts.flip))
  );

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
  const rect = flatRect(html.getBoundingClientRect(), null, scene.slip);
  const node: Node = {
    adrift: false,
    bare: false,
    clips: [],
    el: owner,
    group: false,
    kids: [],
    media: false,
    rect,
    style,
  };

  if (
    grouped(root) ||
    bordered(root) ||
    root.boxShadow !== "none" ||
    root.contain !== "none" ||
    style.contain !== "none" ||
    offPalette(style) ||
    style.backgroundClip.includes("text") ||
    (style.backgroundImage !== "none" &&
      !within(scene.reach, {
        height: rect.height,
        left: rect.left,
        top: rect.top,
        width: rect.width,
      }))
  ) {
    return null;
  }

  const bare = scene.nodes.get(owner);

  if (bare !== undefined) {
    bare.bare = true;
  }

  const fill = `<div style="${escaped(
    `position:absolute;left:-${FAR}px;top:-${FAR}px;width:${FAR * 3}px;height:${FAR * 3}px;background:${style.backgroundColor}`
  )}"></div>`;

  if (style.backgroundImage === "none") {
    return fill;
  }

  return (
    fill +
    tagged(
      [
        ...placedAt(rect, origin),
        ...layersOf(node, facts, false),
        ...SIDES.flatMap((side) => {
          const padding = root.getPropertyValue(`padding-${side}`);
          const width = widthOf(root, side);

          return [
            `padding-${side}:${padding}`,
            `border-${side}:${width}px solid transparent`,
          ];
        }),
      ],
      ""
    )
  );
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
  let body = "";

  if (part === "top") {
    facts.unknown += 1;
    body += UNKNOWN;
  } else if (scene.scope === html) {
    const canvas = canvasNode(scene, facts, origin);

    if (canvas === null) {
      return null;
    }

    if (scene.request.canvas === null) {
      facts.unknown += 1;
      body += UNKNOWN;
    }

    body += canvas;
  } else {
    const floor = scene.open ? floorOf(scene.scope) : null;

    facts.unknown += floor === null ? 1 : 0;
    body += floor ?? UNKNOWN;
  }

  const glass =
    scene.glass === null ? null : (scene.nodes.get(scene.glass) ?? null);

  if (part === "top" && glass !== null) {
    const kept = glass.clips;

    glass.clips = [];
    body += emit(glass, origin, scene, facts, holder);
    glass.clips = kept;
  } else {
    scene.skip = part === "below" ? scene.glass : null;

    for (const kid of ordered(scene.top)) {
      body += emit(kid, origin, scene, facts, holder);
    }

    scene.skip = null;

    if (holder === null && part === "all") {
      body += INK;
    }
  }

  return usable(facts) ? { body, facts, win } : null;
};

const scopeOf = (chain: readonly Element[]): number => {
  for (let at = chain.length - 1; at > 0; at -= 1) {
    const el = chain[at];

    if (el !== undefined && drifts(el, getComputedStyle(el))) {
      return at;
    }
  }

  return 0;
};

const glassIn = (
  chain: readonly Element[],
  from: number
): { el: Element | null; sigma: number } | null => {
  let found: Element | null = null;
  let sigma = 0;
  let rooted = false;

  for (const [at, el] of chain.slice(from).entries()) {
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

    rooted ||= found === null && (at === 0 ? toned(style) : grouped(style));
  }

  return sigma > MAX_BLUR ? null : { el: found, sigma };
};

const gather = (scene: Scene, rect: DOMRect): Map<Element, boolean> | null => {
  const found = new Map<Element, boolean>();
  let blocked = false;

  const note = (
    node: Element,
    _style: CSSStyleDeclaration,
    _shadow: boolean,
    away: boolean,
    spill?: unknown
  ): boolean => {
    if (spill !== undefined || paintsAbove(node, scene.el)) {
      blocked = true;

      return false;
    }

    found.set(node, (found.get(node) ?? true) && away);

    return true;
  };

  if (
    underOthers(scene.el, rect, scene.ctx, note, false, true) ||
    underOthers(scene.el, rect, scene.ctx, note, true, true) ||
    blocked
  ) {
    return null;
  }

  return found;
};

const twinned = (scene: Scene, ink: Rgba): boolean =>
  ink.a < 1 ||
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

const linked = (scene: Scene): boolean => {
  const html = DOC.documentElement(document);
  const from = scene.chain.indexOf(scene.scope) + (scene.open ? 1 : 0);

  for (const el of scene.chain) {
    scene.stirs.push(...stirsOf(el, scene.ctx));

    if (strange(el, scene.ctx)) {
      return false;
    }
  }

  for (const el of scene.chain.slice(from)) {
    const style = getComputedStyle(el);

    if (
      el.namespaceURI === SVG ||
      boxedPseudo(el, scene.ctx, false, scene.area)
    ) {
      return false;
    }

    if (
      el !== html &&
      style.display !== "contents" &&
      (paintsBox(style) || isolates(el)) &&
      attach(scene, el) === null
    ) {
      return false;
    }
  }

  return true;
};

type Part = "draw" | "skip" | "stop";

const partOf = (
  scene: Scene,
  el: Element,
  area: DOMRect,
  loose: boolean
): Part => {
  if (scene.inChain.has(el)) {
    return el !== scene.el && inkOver(el, area) ? "stop" : "skip";
  }

  if (!insideScope(scene, el)) {
    return loose && !paintsBefore(el, scene.scope) ? "stop" : "skip";
  }

  return loose && sinksUnder(el, scene.scope) ? "skip" : "draw";
};

const build = (scene: Scene, painters: Map<Element, boolean>): boolean => {
  if (!linked(scene)) {
    return false;
  }

  const { area } = scene;
  const loose = scene.open && !isolates(scene.scope);

  for (const [painter, away] of painters) {
    const el = painter.namespaceURI === SVG ? rootOf(painter) : painter;
    const part = partOf(scene, el, area, loose);

    if (part === "stop") {
      return false;
    }

    if (part === "skip") {
      continue;
    }

    const style = getComputedStyle(el);

    if ((!MEDIA.has(tagOf(el)) && !paintsBox(style)) || inkOver(el, area)) {
      return false;
    }

    const node = attach(scene, el);

    if (node === null) {
      return false;
    }

    node.adrift ||=
      away ||
      !settledUnder(scene, el) ||
      (style.position === "fixed" && el !== scene.scope);
  }

  return scene.ok;
};

const WAKING = new WeakSet<Element>();

const again = (el: Element, ctx: RuleContext): void => {
  if (el.isConnected) {
    if (ctx.recheck === undefined) {
      ctx.rescan?.();
    } else {
      ctx.recheck(el);
    }
  }
};

const nudged = (el: Element, ctx: RuleContext): boolean => {
  try {
    again(el, ctx);

    return true;
  } catch {
    return false;
  }
};

const wakeAfter = (
  el: Element,
  stirs: readonly Animation[],
  ctx: RuleContext
): void => {
  if (WAKING.has(el)) {
    return;
  }

  let left = stirs.length;

  const wake = (): void => {
    left -= 1;

    if (left === 0) {
      WAKING.delete(el);

      try {
        again(el, ctx);
      } catch {
        WAKING.delete(el);
      }
    }
  };

  WAKING.add(el);

  for (const stir of stirs) {
    void stir.finished.then(wake).catch(wake);
  }
};

const LOADING = new WeakMap<Element, Map<Element, WeakRef<RuleContext>>>();

const wakeOnLoad = (img: Element, el: Element, ctx: RuleContext): void => {
  const waiting = LOADING.get(img);

  if (waiting !== undefined) {
    waiting.set(el, new WeakRef(ctx));

    return;
  }

  const texts = new Map([[el, new WeakRef(ctx)]]);

  const wake = (): void => {
    img.removeEventListener("load", wake);
    img.removeEventListener("error", wake);
    LOADING.delete(img);

    for (const [text, asked] of texts) {
      const live = asked.deref();

      if (live !== undefined) {
        nudged(text, live);
      }
    }
  };

  LOADING.set(img, texts);
  img.addEventListener("load", wake);
  img.addEventListener("error", wake);
};

const drawable = (el: Element): boolean => {
  const own = getComputedStyle(el);

  return (
    !matchMedia("(forced-colors: active)").matches &&
    own.textShadow === "none" &&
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

const sceneOf = (
  request: Request,
  ctx: RuleContext,
  {
    chain,
    frame,
    slip,
  }: { chain: Element[]; frame: Frame | null; slip: Point },
  { rects, win }: { rects: readonly DOMRect[]; win: Box }
): Scene | null => {
  const from = Math.max(
    scopeOf(chain),
    frame === null ? 0 : chain.indexOf(frame.el)
  );
  const scope = chain[from];

  if (chain[0] !== DOC.documentElement(document) || scope === undefined) {
    return null;
  }

  const held = getComputedStyle(scope);
  const open = from > 0 && scrolls(scope, held);
  const start = open ? from + 1 : from;
  const glass = glassIn(chain, start);

  if (
    glass === null ||
    (open && (grouped(held) || boxedPseudo(scope, ctx, false))) ||
    chain.slice(start).some((at) => cut(at, rects, { frame, slip })) ||
    chain.slice(0, from).some((at) => shaped(getComputedStyle(at)))
  ) {
    return null;
  }

  const reach =
    glass.sigma === 0 ? win : grown(win, Math.ceil(glass.sigma * 3) + 2);
  const zoom = frame?.zoom ?? 1;

  return reach.width * reach.height > MAX_AREA
    ? null
    : {
        area: new DOMRect(
          reach.left * zoom - slip.x,
          reach.top * zoom - slip.y,
          reach.width * zoom,
          reach.height * zoom
        ),
        chain,
        ctx,
        el: request.el,
        frame,
        glass: glass.el,
        inChain: new Set(chain),
        loads: [],
        nodes: new Map(),
        ok: true,
        open,
        reach,
        request,
        scope,
        skip: null,
        slip,
        stirs: [],
        top: [],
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
    if (img instanceof HTMLImageElement && !img.complete) {
      wakeOnLoad(img, scene.el, scene.ctx);
    }
  }

  return { below, top };
};

const planOf = (request: Request, ctx: RuleContext): Plan | null => {
  const { el, ink } = request;
  const chain = chainOf(el);
  const frame = frameOf(chain);

  if (frame === false || !drawable(el)) {
    return null;
  }

  const slip = slipOf(chain);
  const rects = linesOf(el).map((rect) => flatRect(rect, frame, slip));
  const win = windowOf(rects);

  if (rects.length === 0 || win.width > MAX_SIDE || win.height > MAX_SIDE) {
    return null;
  }

  const scene = sceneOf(request, ctx, { chain, frame, slip }, { rects, win });

  if (scene === null) {
    return null;
  }

  const painters = gather(scene, scene.area);
  const built = painters !== null && build(scene, painters);
  const stirs = scene.stirs.filter((stir) => !framing(stir, frame));

  if (stirs.length > 0) {
    wakeAfter(el, stirs, ctx);

    return null;
  }

  if (!built) {
    return null;
  }

  const stages = stagesOf(scene, win);

  if (stages === null) {
    return null;
  }

  const { below, top } = stages;
  const twin = twinned(scene, ink);
  const waits = top.facts.loading || below?.facts.loading === true;
  const blank = top.facts.blank || below?.facts.blank === true;
  const lines = rects.map((rect) => ({
    height: rect.height,
    left: rect.left - win.left,
    top: rect.top - win.top,
    width: rect.width,
  }));
  const marks = lines.map(
    (line) => `${line.left},${line.top},${line.width},${line.height}`
  );

  return {
    below,
    blank,
    ink,
    key: hashOf(
      `${below?.body ?? ""}|${top.body}|${win.width},${win.height}|${marks.join(";")}|${ink.r},${ink.g},${ink.b},${ink.a}|${twin}|${waits}|${[
        ...(below?.facts.pictures ?? []),
        ...top.facts.pictures,
      ]
        .map((picture) => picture.token)
        .join(";")}`
    ),
    lines,
    top,
    twin,
    waits,
    win,
  };
};

const cornersOf = (
  facts: Facts,
  range: readonly [readonly number[], readonly number[]]
): string[] => {
  const [low, high] = range;
  const same = low.every((value, at) => value === high[at]);

  if (facts.unknown === 0 || (same && facts.pictures.length === 0)) {
    return [`rgb(${low.join(",")})`];
  }

  if (!facts.cross) {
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
    return `--w:${blind}${pictures.map((_, n) => `;--p${n}:linear-gradient(var(--u),var(--u))`).join("")}`;
  }

  return `--w:${at === 0 ? "#000" : "#fff"}${pictures.map((picture, n) => `;--p${n}:url('${at === 0 ? picture.low : picture.high}')`).join("")}`;
};

const cellsOf = (job: Job): { back: Cell[]; fore: Cell[] } => {
  const { plan, range } = job;
  const stage = plan.below !== null && range === null ? plan.below : plan.top;
  const { pictures } = stage.facts;
  const blind = stage.facts.cross && pictures.length > 0;
  const corners = cornersOf(
    stage.facts,
    range === null || stage.facts.foreign > 0 || blind ? FULL : range
  );
  const cell = (corner: string, at: number, ink: string): Cell => ({
    body: stage.body,
    vars: `--u:${corner};--i:${ink};${shownAs(pictures, blind ? corner : null, at)}`,
    win: stage.win,
    y: 0,
  });
  const final = stage === plan.top;

  return {
    back: corners.map((corner, at) => cell(corner, at, "transparent")),
    fore:
      final && plan.twin
        ? corners.map((corner, at) => cell(corner, at, inkCss(plan.ink)))
        : [],
  };
};

const paintOf = (
  width: number,
  height: number
): CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null => {
  if (typeof OffscreenCanvas === "function") {
    return new OffscreenCanvas(width, height).getContext("2d", {
      willReadFrequently: true,
    });
  }

  const canvas = DOC.createTag(document, "canvas");

  canvas.width = width;
  canvas.height = height;

  return canvas.getContext("2d", { willReadFrequently: true });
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

const raster = async (
  cells: readonly Cell[]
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

  const svg = `<svg xmlns="${SVG}" width="${width}" height="${height}"><foreignObject x="0" y="0" width="${width}" height="${height}"><div xmlns="${XHTML}" style="position:relative;width:${width}px;height:${height}px;margin:0">${body}</div></foreignObject></svg>`;
  const image = DOC.createTag(document, "img");

  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

  if (!(await decoded(image))) {
    return null;
  }

  const paint = paintOf(width, height);

  if (paint === null) {
    return null;
  }

  paint.drawImage(image, 0, 0);

  const shot = {
    data: paint.getImageData(0, 0, width, height).data,
    width,
  };

  return calibrated(shot) ? shot : "skewed";
};

const boundsOf = (shot: Shot, cells: readonly Cell[]): Bounds | null => {
  const [first] = cells;

  if (first === undefined) {
    return null;
  }

  const { height, width } = first.win;
  const low = new Uint8ClampedArray(width * height * 3).fill(BYTE);
  const high = new Uint8ClampedArray(width * height * 3);

  for (const cell of cells) {
    for (let y = 0; y < height; y += 1) {
      let from = (cell.y + y) * shot.width * 4;
      let to = y * width * 3;

      for (let x = 0; x < width; x += 1) {
        for (let channel = 0; channel < 3; channel += 1) {
          const value = shot.data[from + channel] ?? 0;

          if (value < (low[to] ?? 0)) {
            low[to] = value;
          }

          if (value > (high[to] ?? 0)) {
            high[to] = value;
          }

          to += 1;
        }

        from += 4;
      }
    }
  }

  return { high, low };
};

const slackOf = (facts: Facts): number => (facts.haze ? HAZE : TOLERANCE);

const rangeOf = (
  bounds: Bounds,
  slack: number
): readonly [readonly number[], readonly number[]] => {
  const low = [BYTE, BYTE, BYTE];
  const high = [0, 0, 0];

  for (let at = 0; at < bounds.low.length; at += 1) {
    const channel = at % 3;

    low[channel] = Math.min(low[channel] ?? 0, bounds.low[at] ?? 0);
    high[channel] = Math.max(high[channel] ?? 0, bounds.high[at] ?? 0);
  }

  return [
    low.map((level) => Math.max(level - slack, 0)),
    high.map((level) => Math.min(level + slack, BYTE)),
  ];
};

type Span = { x0: number; x1: number; y0: number; y1: number };

const around = (
  bounds: Bounds,
  win: Box,
  span: Span,
  slack: number,
  x: number,
  y: number
): [number, number, number, number, number, number] => {
  const out: [number, number, number, number, number, number] = [
    BYTE,
    BYTE,
    BYTE,
    0,
    0,
    0,
  ];

  for (let dy = -1; dy <= 1; dy += 1) {
    const row = Math.min(Math.max(y + dy, span.y0), span.y1 - 1);

    for (let dx = -1; dx <= 1; dx += 1) {
      const column = Math.min(Math.max(x + dx, span.x0), span.x1 - 1);
      const from = (row * win.width + column) * 3;

      for (let channel = 0; channel < 3; channel += 1) {
        out[channel] = Math.min(
          out[channel] ?? 0,
          bounds.low[from + channel] ?? 0
        );

        out[channel + 3] = Math.max(
          out[channel + 3] ?? 0,
          bounds.high[from + channel] ?? 0
        );
      }
    }
  }

  for (let channel = 0; channel < 3; channel += 1) {
    out[channel] = Math.max((out[channel] ?? 0) - slack, 0);
    out[channel + 3] = Math.min((out[channel + 3] ?? 0) + slack, BYTE);
  }

  return out;
};

const ratioOf = (light: number, dark: number): number =>
  (light + FLARE) / (dark + FLARE);

const lumaAt = (levels: Uint8ClampedArray, at: number): number =>
  lumaOf(levels[at] ?? 0, levels[at + 1] ?? 0, levels[at + 2] ?? 0);

const colorAt = (levels: Uint8ClampedArray, at: number): Rgba => ({
  a: 1,
  b: (levels[at + 2] ?? 0) / BYTE,
  g: (levels[at + 1] ?? 0) / BYTE,
  r: (levels[at] ?? 0) / BYTE,
});

const judge = (
  plan: Plan,
  back: Bounds,
  fore: Bounds | null
): Outcome | null => {
  const { ink, win } = plan;
  const slack = slackOf(plan.top.facts);
  const flat = [
    Math.round(ink.r * BYTE),
    Math.round(ink.g * BYTE),
    Math.round(ink.b * BYTE),
  ] as const;
  const solid = lumaOf(...flat);
  let worst = Number.POSITIVE_INFINITY;
  let best = 0;
  let seen = 0;
  let spot = 0;
  let lighter = true;

  for (const line of plan.lines) {
    const span: Span = {
      x0: Math.max(Math.floor(line.left), 0),
      x1: Math.min(Math.ceil(line.left + line.width), win.width),
      y0: Math.max(Math.floor(line.top), 0),
      y1: Math.min(Math.ceil(line.top + line.height), win.height),
    };

    for (let y = span.y0; y < span.y1; y += 1) {
      for (let x = span.x0; x < span.x1; x += 1) {
        const b = around(back, win, span, slack, x, y);
        const f = fore === null ? null : around(fore, win, span, slack, x, y);
        const backLow = lumaOf(b[0], b[1], b[2]);
        const backHigh = lumaOf(b[3], b[4], b[5]);
        const inkLow = f === null ? solid : lumaOf(f[0], f[1], f[2]);
        const inkHigh = f === null ? solid : lumaOf(f[3], f[4], f[5]);
        const lit = ratioOf(inkHigh, backLow);
        const dim = ratioOf(backHigh, inkLow);
        let near = 1;

        if (inkLow > backHigh) {
          near = ratioOf(inkLow, backHigh);
        } else if (backLow > inkHigh) {
          near = ratioOf(backLow, inkHigh);
        }

        const at = (y * win.width + x) * 3;
        const over = ratioOf(
          fore === null ? solid : lumaAt(fore.high, at),
          lumaAt(back.low, at)
        );
        const under = ratioOf(
          lumaAt(back.high, at),
          fore === null ? solid : lumaAt(fore.low, at)
        );

        worst = Math.min(worst, near);
        best = Math.max(best, lit, dim);

        if (Math.max(over, under) > seen) {
          seen = Math.max(over, under);
          spot = at;
          lighter = over >= under;
        }
      }
    }
  }

  if (best === 0) {
    return null;
  }

  const strokes = lighter ? fore?.high : fore?.low;

  return {
    back: colorAt(lighter ? back.low : back.high, spot),
    best: plan.blank ? Number.POSITIVE_INFINITY : best,
    ink: strokes === undefined ? { ...ink, a: 1 } : colorAt(strokes, spot),
    seen,
    waits: plan.waits,
    worst,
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

const finish = (job: Job, outcome: Outcome | null): void => {
  const { el, plan } = job;
  const before = DONE.get(el);
  const now = performance.now();
  const fresh = before === undefined || now - before.since > RESTLESS_MS;
  const waiting = WAITING.get(el);
  const asked = waiting?.key === plan.key ? waiting.asked : new Set([job.ctx]);

  DONE.set(el, {
    key: plan.key,
    last: plan.key,
    outcome,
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

const settle = (
  job: Job,
  shot: Shot,
  cells: { back: Cell[]; fore: Cell[] }
): Job | null => {
  const back = boundsOf(shot, cells.back);

  if (back === null) {
    finish(job, null);

    return null;
  }

  if (job.plan.below !== null && job.range === null) {
    return { ...job, range: rangeOf(back, slackOf(job.plan.below.facts)) };
  }

  finish(job, judge(job.plan, back, boundsOf(shot, cells.fore)));

  return null;
};

const stageNow = (job: Job): Stage =>
  job.plan.below !== null && job.range === null ? job.plan.below : job.plan.top;

type Pair = { back: Cell[]; fore: Cell[] };

const taken = (): { jobs: Job[]; pairs: Pair[] } => {
  const jobs: Job[] = [];
  const pairs: Pair[] = [];
  let width = STRIP * (PROBES.length + CHECKS.length);
  let height = STRIP;

  for (let [job] = QUEUE; job !== undefined; [job] = QUEUE) {
    const pair = cellsOf(job);
    const { win } = stageNow(job);
    const tall = win.height * (pair.back.length + pair.fore.length);
    const wide = Math.max(width, win.width);

    if (tall > MAX_TALL) {
      QUEUE.shift();
      finish(job, null);
    } else if (
      jobs.length > 0 &&
      (job.solo || wide * (height + tall) > MAX_ATLAS)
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

const pause = async (): Promise<void> => {
  await new NATIVE_PROMISE<void>((resolve) => {
    window.setTimeout(resolve, 0);
  });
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

const batch = async (): Promise<void> => {
  const { jobs, pairs } = taken();
  let shot: Shot | "skewed" | null = null;

  if (jobs.length === 0) {
    return;
  }

  STATE.beat = performance.now();

  try {
    shot = await raster(pairs.flatMap((pair) => [...pair.back, ...pair.fore]));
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

const enqueue = (el: Element, plan: Plan, ctx: RuleContext): void => {
  for (const stale of QUEUE.filter((job) => job.el === el)) {
    QUEUE.splice(QUEUE.indexOf(stale), 1);
    stale.release();
  }

  WAITING.set(el, { asked: new Set([ctx]), key: plan.key });

  QUEUE.push({
    ctx,
    el,
    plan,
    range: null,
    release: held(),
    solo: false,
  });

  schedule();
};

const nudge = (el: Element, ctx: RuleContext): void => {
  if (!NUDGED.has(el)) {
    NUDGED.add(el);

    window.setTimeout(() => {
      NUDGED.delete(el);

      try {
        again(el, ctx);
      } catch {
        NUDGED.delete(el);
      }
    }, RESTLESS_MS);
  }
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

  if (done.last !== key) {
    done.last = key;
    done.still = now;
  }

  if (now - done.still < RESTLESS_MS) {
    nudge(el, ctx);

    return true;
  }

  done.tries = 0;

  return false;
};

const swung = (done: Done | undefined): Outcome | null =>
  done === undefined ||
  done.outcome === null ||
  done.span === null ||
  performance.now() - done.since > RESTLESS_HOLD
    ? null
    : { ...done.outcome, ...done.span, waits: false };

const replayOf = (
  request: Request,
  ctx: RuleContext
): Outcome | "pending" | null => {
  if (STATE.broken) {
    return null;
  }

  const { el } = request;
  const plan = planOf(request, ctx);

  if (plan === null) {
    return null;
  }

  const done = DONE.get(el);

  if (done?.key === plan.key) {
    return done.outcome;
  }

  if (restless(el, done, plan.key, ctx)) {
    return swung(done);
  }

  const waiting = WAITING.get(el);

  if (waiting?.key === plan.key) {
    waiting.asked.add(ctx);
  } else {
    enqueue(el, plan, ctx);
  }

  return "pending";
};

const replayKept = (el: Element): Outcome | null =>
  DONE.get(el)?.outcome ?? null;

const replayBusy = (): boolean =>
  STATE.running || STATE.timer !== 0 || QUEUE.length > 0;

const replayIdle = async (): Promise<void> => {
  if (replayBusy()) {
    await new NATIVE_PROMISE<void>((resolve) => {
      IDLE.push(resolve);
    });
  }
};

export type { Outcome, Request };
export {
  RESTLESS_HOLD,
  RESTLESS_MS,
  RESTLESS_TRIES,
  replayBusy,
  replayIdle,
  replayKept,
  replayOf,
};
