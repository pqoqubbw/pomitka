import {
  TRANSPARENT,
  WHITE,
  contrastRatio,
  over,
  parseColor,
  premultiply,
  toCss,
  toHex,
  luminance,
  unpremultiply,
} from "../core/color";
import type { ParsedColor, Rgba } from "../core/color";
import { DOC } from "../core/doc";
import {
  isAriaHidden,
  isDisabled,
  isInvisible,
  styleOf,
  tagOf,
} from "../core/dom";
import { attrOf, closestOf, matchesOf, parentOf } from "../core/el";
import { inEpoch, indexIn } from "../core/epoch";
import { leadingNumber } from "../core/number";
import { mayHavePseudos } from "../core/pseudo";
import { spaceOf, suggestColor } from "../core/suggest";
import type { Suggestion } from "../core/suggest";
import { isTrackedHost } from "../live/focus-style";
import type {
  CardCopy,
  Data,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
  Target,
} from "../types";

const RULE_ID = "contrast";
const FORMATS = ["hex", "oklch", "p3"] as const;

type Flow = "inline" | "atomic" | "block" | "none";

type Paint = "yes" | "no" | "maybe";

type Layer = {
  bg: Rgba;
  flow: Flow;
  opacity: number;
  wide: boolean;
  image: string | null;
  under: readonly Rgba[];
  group: string | null;
  clips: boolean;
  scrolls: boolean;
  contents: boolean;
};

type Canvas = { color: Rgba; unknown: boolean };

type SheetScan = {
  at: number;
  first: CSSRule | undefined;
  last: CSSRule | undefined;
  length: number;
  uses: boolean;
};

type Walked = {
  hidden: boolean;
  offscreen: boolean;
  opaque: boolean;
  wide: boolean;
  reasons: readonly string[];
};

type Threshold = { normal: number; large: number };

const THRESHOLDS: Record<Target, Threshold> = {
  aa: { large: 3, normal: 4.5 },
  aaa: { large: 4.5, normal: 7 },
};

const CONTRAST_HELP =
  "darken the text or lighten the background until the ratio reaches the threshold.";

const SKIP_TEXT = new Set([
  "script",
  "style",
  "noscript",
  "template",
  "title",
  "option",
  "optgroup",
  "select",
  "svg",
]);

const SCROLLING = new Set(["auto", "scroll"]);

const NON_SPACE = /\S/u;

const NO_REASONS: readonly string[] = [];

const LINE_PSEUDO = /:first-(?:line|letter)/u;

const SHEET_RECHECK_MS = 10_000;

const INLINE_REASON =
  "an inline background may not reach behind the text in a nested box";

const PSEUDO_REASON = "a pseudo-element paints behind the text";

const IMAGE_REASON = "the background is an image or gradient";

const SHADOW_REASON = "the text has a shadow";

const HIDDEN_REASON =
  "the text is hidden from assistive tech and may be decorative";

const INVISIBLE_RATIO = 1.1;

const HALO_OFFSET = 0.5;

const HALO_BLUR = 4;

const BLEND_STEPS = 8;

const GRADIENT_STEPS = 32;

const GRADIENT = /^linear-gradient\((?<args>.*)\)$/u;

const GRADIENT_SPLIT = /,(?![^(]*\))/u;

const GRADIENT_ANGLE = /^(?<value>-?[\d.]+)(?<unit>deg|grad|rad|turn)$/u;

const GRADIENT_SIDES: Record<string, number> = {
  "to bottom": 180,
  "to left": 270,
  "to right": 90,
  "to top": 0,
};

const ANGLE_UNITS: Record<string, number> = {
  deg: 1,
  grad: 0.9,
  rad: 180 / Math.PI,
  turn: 360,
};

const STOP_POSITION = /^(?<value>-?[\d.]+)%$/u;

const SEALED_REASON =
  "the text is slotted into a closed shadow root, so its background can't be read";

const HUMAN_TEXT = /[\p{L}\p{N}]/u;

const VALUE_TYPES = new Set([
  "",
  "text",
  "search",
  "email",
  "url",
  "tel",
  "number",
  "submit",
  "button",
  "reset",
]);

const PRIVATE_FIRST = 0xe0_00;
const PRIVATE_LAST = 0xf8_ff;
const PRIVATE_USE = /^[-\s]*$/u;
const ICON_FONT =
  /material (?:icons|symbols)|font ?awesome|icomoon|glyphicons|ionicons|remixicon|codicon/iu;
const SHADOW_COLOR =
  /rgba?\([^)]*\)|oklch\([^)]*\)|color\([^)]*\)|lab\([^)]*\)|#[0-9a-f]+/giu;
const SHADOW_LENGTH = /-?[\d.]+px/gu;
const SHADOW_SPLIT = /,(?![^(]*\))/u;

const LARGE_SIZE = 24;
const BOLD_SIZE = 18.6;
const BOLD_WEIGHT = 700;
const SEMIBOLD_WEIGHT = 600;
const SPACES = /\s+/u;
const NORMAL_WEIGHT = 400;
const MARGIN = 0.05;
const INSET_PAINT = 3;
const MIN_TEXT = 2;
const EDGE = 1;
const PROBE = 2;
const CENTS = 100;

const pseudoUnder = (
  el: Element,
  pseudo: "::before" | "::after"
): Rgba | null | undefined => {
  const style = getComputedStyle(el, pseudo);

  if (style.content === "none" || style.content === "normal") {
    return undefined;
  }

  const bg = parseColor(style.backgroundColor);

  if (style.backgroundImage === "none" && bg !== null && bg.rgba.a === 0) {
    return undefined;
  }

  return style.backgroundImage === "none" &&
    bg !== null &&
    bg.rgba.a === 1 &&
    !bg.outOfGamut &&
    style.zIndex.startsWith("-") &&
    style.opacity === "1" &&
    style.filter === "none" &&
    style.mixBlendMode === "normal"
    ? bg.rgba
    : null;
};

const PSEUDO_BOXES = ["::before", "::after"] as const;

const NO_UNDER: readonly Rgba[] = [];

const pseudosUnder = (el: Element, ctx: RuleContext): Rgba[] | null => {
  if (!mayHavePseudos(el, ctx)) {
    return [];
  }

  const found: Rgba[] = [];

  for (const pseudo of PSEUDO_BOXES) {
    const color = pseudoUnder(el, pseudo);

    if (color === null) {
      return null;
    }

    if (color !== undefined) {
      found.push(color);
    }
  }

  return found;
};

const paintsInset = (shadow: string): boolean => {
  if (!shadow.includes("inset")) {
    return false;
  }

  return shadow.split(SHADOW_SPLIT).some((part) => {
    if (!part.includes("inset")) {
      return false;
    }

    const lengths = (
      part.replaceAll(SHADOW_COLOR, "").match(SHADOW_LENGTH) ?? []
    ).map((value) => Math.abs(leadingNumber(value)));

    return lengths.reduce((sum, value) => sum + value, 0) > INSET_PAINT;
  });
};

const newColumns = (): Map<Element, boolean> => new Map();

const newLayers = (): Map<Element, Layer> => new Map();

const newRects = (): Map<Element, DOMRect> => new Map();

const newParents = (): Map<Element, Element | null> => new Map();

const newSealed = (): Set<Element> => new Set();

const columnPaints = (el: Element, ctx: RuleContext): boolean => {
  if (el.localName !== "td" && el.localName !== "th") {
    return false;
  }

  const table = closestOf(el, "table");

  if (!table) {
    return false;
  }

  const columns = ctx.pass("contrast:columns", newColumns);
  const cached = columns.get(table);

  if (cached !== undefined) {
    return cached;
  }

  const painted = [...table.querySelectorAll("col, colgroup")].some((col) => {
    const style = getComputedStyle(col);
    const bg = parseColor(style.backgroundColor);

    return style.backgroundImage !== "none" || bg === null || bg.rgba.a > 0;
  });

  columns.set(table, painted);

  return painted;
};

const groupReason = (style: CSSStyleDeclaration): string | null => {
  if (style.filter !== "none") {
    return "a filter is applied";
  }

  if (style.mixBlendMode !== "normal") {
    return "a blend mode is applied";
  }

  return null;
};

const imageReason = (
  el: Element,
  style: CSSStyleDeclaration,
  parsed: boolean,
  under: readonly Rgba[] | null,
  ctx: RuleContext
): string | null => {
  if (!parsed) {
    return "a background color could not be parsed";
  }

  if (style.backgroundImage !== "none") {
    return IMAGE_REASON;
  }

  const backdrop = style.backdropFilter;

  if (backdrop && backdrop !== "none") {
    return "a backdrop filter is applied";
  }

  if (paintsInset(style.boxShadow)) {
    return "an inset shadow paints over the background";
  }

  if (columnPaints(el, ctx)) {
    return "a table column background paints under the cell";
  }

  if (under === null) {
    return PSEUDO_REASON;
  }

  return null;
};

const APPLE_VENDOR = "Apple";

const NATIVE_CONTROLS =
  'button, select, input[type="button" i], input[type="submit" i], input[type="reset" i]';

const NATIVE_REASON =
  "safari draws this control natively, so its background is unknown";

const uaLook = new Map<string, string>();

const lookOf = (style: CSSStyleDeclaration): string =>
  `${style.backgroundColor}|${style.backgroundImage}|${style.borderTopStyle}|${style.borderTopWidth}`;

const defaultLook = (el: Element): string => {
  const type = attrOf(el, "type") ?? "";
  const key = `${el.localName}:${type}`;
  const cached = uaLook.get(key);

  if (cached !== undefined) {
    return cached;
  }

  const holder = DOC.createElement(document, "pomitka-probe");
  const control = DOC.createElement(document, el.localName);

  if (type !== "") {
    control.setAttribute("type", type);
  }

  holder.attachShadow({ mode: "open" }).append(control);
  DOC.documentElement(document).append(holder);

  const look = lookOf(getComputedStyle(control));

  holder.remove();
  uaLook.set(key, look);

  return look;
};

const vendor: { native: boolean | null } = { native: null };

const paintsNatively = (): boolean => {
  vendor.native ??=
    globalThis.navigator?.vendor?.startsWith(APPLE_VENDOR) ?? false;

  return vendor.native;
};

const nativeReason = (el: Element, style: CSSStyleDeclaration): string | null =>
  paintsNatively() &&
  style.appearance !== "none" &&
  matchesOf(el, NATIVE_CONTROLS) &&
  lookOf(style) === defaultLook(el)
    ? NATIVE_REASON
    : null;

const flowOf = (display: string): Flow => {
  if (display === "inline") {
    return "inline";
  }

  if (display === "contents") {
    return "none";
  }

  return display.startsWith("inline") || display.startsWith("ruby")
    ? "atomic"
    : "block";
};

const paintOf = (layer: Layer, below: Flow): Paint => {
  if (layer.flow !== "inline" || below === "none" || below === "inline") {
    return "yes";
  }

  return below === "block" ? "no" : "maybe";
};

const flowBelow = (layer: Layer, below: Flow): Flow =>
  layer.flow === "block" || layer.flow === "atomic" ? layer.flow : below;

const readLayer = (
  el: Element,
  ctx: RuleContext,
  given?: CSSStyleDeclaration
): Layer => {
  const layers = ctx.slice("contrast:layers", newLayers);
  const cached = layers.get(el);

  if (cached) {
    return cached;
  }

  const style = given ?? getComputedStyle(el);
  const contents = style.display === "contents";
  const parsed = parseColor(style.backgroundColor);
  const { overflowX, overflowY } = style;
  const under = contents ? NO_UNDER : pseudosUnder(el, ctx);

  const layer: Layer = {
    bg: contents ? TRANSPARENT : (parsed?.rgba ?? TRANSPARENT),
    clips: !contents && (overflowX !== "visible" || overflowY !== "visible"),
    contents,
    flow: flowOf(style.display),
    group: contents ? null : groupReason(style),
    image: contents
      ? null
      : (nativeReason(el, style) ??
        imageReason(el, style, parsed !== null, under, ctx)),
    opacity: contents ? 1 : Number(style.opacity),
    scrolls: SCROLLING.has(overflowX) || SCROLLING.has(overflowY),
    under: under ?? NO_UNDER,
    wide: parsed?.outOfGamut ?? false,
  };

  layers.set(el, layer);

  return layer;
};

const rectOf = (el: Element, ctx: RuleContext): DOMRect => {
  const rects = ctx.slice("contrast:rects", newRects);
  const cached = rects.get(el);

  if (cached) {
    return cached;
  }

  const rect = el.getBoundingClientRect();

  rects.set(el, rect);

  return rect;
};

const schemeMeta = (): string =>
  DOC.head(document)
    ?.querySelector('meta[name="color-scheme"]')
    ?.getAttribute("content") ?? "";

const canvasColor = (ctx: RuleContext): Canvas =>
  ctx.pass("contrast:canvas", () => {
    const html = DOC.documentElement(document);
    const { body } = document;
    const htmlBg = readLayer(html, ctx).bg;
    let source = TRANSPARENT;

    if (htmlBg.a > 0) {
      source = htmlBg;
    } else if (body !== null) {
      source = readLayer(body, ctx).bg;
    }

    const scheme = `${getComputedStyle(html).colorScheme} ${schemeMeta()}`;
    const dark =
      scheme.includes("dark") &&
      (!scheme.includes("light") ||
        matchMedia("(prefers-color-scheme: dark)").matches);

    return {
      color: unpremultiply(over(premultiply(source), premultiply(WHITE))),
      unknown: source.a < 1 && dark,
    };
  });

const isText = (node: Node): node is Text => {
  const type = node.nodeType;

  return type === Node.TEXT_NODE || type === Node.CDATA_SECTION_NODE;
};

const DIRECT: { text: string; first: Text | null } = { first: null, text: "" };

const readDirect = (owner: ParentNode): void => {
  let text = "";
  let first: Text | null = null;

  for (let node = owner.firstChild; node; node = node.nextSibling) {
    if (isText(node)) {
      const { data } = node;

      if (first === null && NON_SPACE.test(data)) {
        first = node;
      }

      text += data;
    }
  }

  DIRECT.first = first;
  DIRECT.text = first === null ? "" : text.trim();
};

const directText = (el: Element): { text: string; first: Text | null } => {
  readDirect(el);

  if (DIRECT.first === null && el.shadowRoot !== null) {
    readDirect(el.shadowRoot);
  }

  return DIRECT;
};

const ranges = new WeakMap<Document, Range>();

const textRectOf = (node: Text): DOMRect => {
  const doc = node.ownerDocument;
  let range = ranges.get(doc);

  if (!range) {
    range = DOC.createRange(doc);
    ranges.set(doc, range);
  }

  range.selectNodeContents(node);

  const rect = range.getBoundingClientRect();

  range.collapse(true);
  range.setStart(doc, 0);

  return rect;
};

const sealedSlot = (
  node: Element,
  parent: Element,
  ctx: RuleContext
): HTMLSlotElement | null => {
  const root = ctx.shadowRootOf(parent);

  if (root === null || root.mode === "open") {
    return null;
  }

  const name = node.slot;

  for (const slot of root.querySelectorAll("slot")) {
    if (slot.name === name) {
      return slot;
    }
  }

  return null;
};

const isSealed = (parent: Element, ctx: RuleContext): boolean =>
  parent.shadowRoot === null &&
  ctx.shadowRootOf(parent) === null &&
  isTrackedHost(parent);

const hostOf = (node: Element): Element | null => {
  if (node === DOC.documentElement(document)) {
    return null;
  }

  const root = node.getRootNode();

  return root instanceof ShadowRoot ? root.host : null;
};

const lightParent = (node: Element): Element | null =>
  parentOf(node) ?? hostOf(node);

const composedParentOf = (node: Element, ctx?: RuleContext): Element | null => {
  const slot = node.assignedSlot;

  if (slot) {
    return slot;
  }

  const parent = parentOf(node);

  if (parent) {
    return ctx && parent.shadowRoot === null && tagOf(parent).includes("-")
      ? (sealedSlot(node, parent, ctx) ?? parent)
      : parent;
  }

  return hostOf(node);
};

const chainInto = (
  chain: Element[],
  el: Element,
  ctx: RuleContext
): boolean => {
  if (!ctx.hosts) {
    for (let node: Element | null = el; node; node = lightParent(node)) {
      chain.push(node);
    }

    return false;
  }

  const parents = ctx.slice("contrast:parents", newParents);
  const sealed = ctx.slice("contrast:sealed", newSealed);
  let hidden = false;

  for (let node: Element | null = el; node;) {
    chain.push(node);

    let next = parents.get(node);

    if (next === undefined) {
      next = composedParentOf(node, ctx);
      parents.set(node, next);

      if (
        next !== null &&
        next === parentOf(node) &&
        tagOf(next).includes("-") &&
        isSealed(next, ctx)
      ) {
        sealed.add(node);
      }
    }

    hidden ||= sealed.size > 0 && sealed.has(node);
    node = next;
  }

  return hidden;
};

const chainOf = (el: Element, ctx?: RuleContext): Element[] => {
  const chain: Element[] = [];

  if (ctx) {
    chainInto(chain, el, ctx);

    return chain;
  }

  for (let node: Element | null = el; node; node = composedParentOf(node)) {
    chain.push(node);
  }

  return chain;
};

const contains = (outer: DOMRect, inner: DOMRect): boolean =>
  inner.left >= outer.left - EDGE &&
  inner.right <= outer.right + EDGE &&
  inner.top >= outer.top - EDGE &&
  inner.bottom <= outer.bottom + EDGE;

const intersects = (a: DOMRect, b: DOMRect): boolean =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

const showsThrough = (clip: DOMRect, text: DOMRect): boolean =>
  Math.min(clip.right, text.right) - Math.max(clip.left, text.left) > EDGE &&
  Math.min(clip.bottom, text.bottom) - Math.max(clip.top, text.top) > EDGE;

const inViewport = (rect: DOMRect): boolean =>
  rect.right > 0 &&
  rect.bottom > 0 &&
  rect.left < innerWidth &&
  rect.top < innerHeight &&
  rect.width > 0;

const clamp = (value: number, max: number): number =>
  Math.min(Math.max(value, EDGE), max - EDGE);

const MEDIA_TAGS = new Set([
  "img",
  "picture",
  "video",
  "canvas",
  "iframe",
  "embed",
  "object",
  "frame",
  "svg",
  "image",
  "foreignObject",
  "foreignobject",
]);

const MEDIA_REASON = "the text sits over an image or video";

const isMedia = (hit: Element): boolean => {
  if (MEDIA_TAGS.has(hit.localName)) {
    return true;
  }

  const style = getComputedStyle(hit);

  return style.maskImage !== "" && style.maskImage !== "none";
};

const paintsBehind = (hit: Element, ctx: RuleContext): boolean => {
  const layer = readLayer(hit, ctx);

  return (
    isMedia(hit) ||
    layer.bg.a > 0 ||
    layer.image !== null ||
    layer.group !== null
  );
};

const rootsOf = (ctx: RuleContext): Set<Element> => {
  const html = DOC.documentElement(document);
  const roots = new Set<Element>([html]);
  const { body } = document;

  if (readLayer(html, ctx).bg.a === 0 && body !== null) {
    roots.add(body);
  }

  return roots;
};

const pointClear = (
  el: Element,
  chain: Set<Element>,
  x: number,
  y: number,
  ctx: RuleContext
): boolean => {
  const roots = rootsOf(ctx);
  let sawText = false;
  let rooted = false;

  for (const hit of DOC.elementsFromPoint(document, x, y)) {
    if (ctx.isOwn(hit) || (rooted && roots.has(hit))) {
      continue;
    }

    if (hit === el || el.contains(hit)) {
      sawText = true;

      if (hit !== el) {
        const layer = readLayer(hit, ctx);

        if (layer.bg.a > 0 || layer.image !== null || isMedia(hit)) {
          return false;
        }
      }

      continue;
    }

    if (rooted) {
      if (paintsBehind(hit, ctx)) {
        return false;
      }

      continue;
    }

    if (!chain.has(hit)) {
      return false;
    }

    if (roots.has(hit)) {
      rooted = true;
      continue;
    }

    if (readLayer(hit, ctx).bg.a >= 1) {
      break;
    }
  }

  return sawText;
};

const probePoints = (rect: DOMRect): [number, number][] => {
  const y = clamp(rect.top + rect.height / 2, innerHeight);

  return [
    rect.left + rect.width / 2,
    rect.left + PROBE,
    rect.right - PROBE,
  ].map((x) => [clamp(x, innerWidth), y]);
};

const overlapFree = (
  el: Element,
  chain: Element[],
  rect: DOMRect,
  ctx: RuleContext
): boolean => {
  const set = new Set(chain);

  return probePoints(rect).every(([x, y]) => pointClear(el, set, x, y, ctx));
};

const zoomOf = (el: Element): number => {
  const zoom = (el as Element & { currentCSSZoom?: number }).currentCSSZoom;

  return typeof zoom === "number" && zoom > 0 ? zoom : 1;
};

const isLarge = (size: number, weight: number): boolean =>
  size >= LARGE_SIZE || (size >= BOLD_SIZE && weight >= BOLD_WEIGHT);

const isSemiboldLarge = (size: number, weight: number): boolean =>
  size >= BOLD_SIZE &&
  size < LARGE_SIZE &&
  weight >= SEMIBOLD_WEIGHT &&
  weight < BOLD_WEIGHT;

const SHEET_SCANS = new WeakMap<CSSStyleSheet, SheetScan>();

const rulesUse = (rules: CSSRuleList, from: number): boolean => {
  for (let index = from; index < rules.length; index += 1) {
    if (LINE_PSEUDO.test(rules[index]?.cssText ?? "")) {
      return true;
    }
  }

  return false;
};

const scanSheet = (sheet: CSSStyleSheet, rules: CSSRuleList): boolean => {
  const { length } = rules;
  const [first] = rules;
  const last = rules[length - 1];
  const now = performance.now();
  const known = SHEET_SCANS.get(sheet);
  const fresh =
    known !== undefined &&
    known.first === first &&
    now - known.at < SHEET_RECHECK_MS;

  if (fresh && known.length === length && known.last === last) {
    return known.uses;
  }

  const grown =
    fresh &&
    length > known.length &&
    known.length > 0 &&
    rules[known.length - 1] === known.last;
  const uses = grown
    ? known.uses || rulesUse(rules, known.length)
    : rulesUse(rules, 0);

  SHEET_SCANS.set(sheet, {
    at: grown ? known.at : now,
    first,
    last,
    length,
    uses,
  });

  return uses;
};

const sheetUses = (sheet: CSSStyleSheet): boolean => {
  try {
    return scanSheet(sheet, sheet.cssRules);
  } catch {
    return true;
  }
};

const scanLinePseudos = (): boolean =>
  [...DOC.styleSheets(document), ...DOC.adoptedStyleSheets(document)].some(
    sheetUses
  );

const usesLinePseudos = (ctx: RuleContext): boolean =>
  ctx.pass("contrast:line-pseudos", scanLinePseudos);

const linePseudoColors = (el: Element, style: CSSStyleDeclaration): boolean => {
  const firstLine = getComputedStyle(el, "::first-line").color;
  const firstLetter = getComputedStyle(el, "::first-letter").color;

  return (
    (firstLine !== "" && firstLine !== style.color) ||
    (firstLetter !== "" && firstLetter !== style.color)
  );
};

const textReason = (
  el: Element,
  style: CSSStyleDeclaration,
  alpha: number,
  ctx: RuleContext
): string | null => {
  if (alpha === 0 || style.backgroundClip === "text") {
    return "the text is transparent or clipped to a background";
  }

  if (style.textShadow !== "none") {
    return SHADOW_REASON;
  }

  if (usesLinePseudos(ctx) && linePseudoColors(el, style)) {
    return "a ::first-line or ::first-letter rule changes the color";
  }

  const stroke = style.webkitTextStrokeWidth;

  if (stroke && leadingNumber(stroke) > 0) {
    return "the text has a stroke";
  }

  if (isAriaHidden(el)) {
    return HIDDEN_REASON;
  }

  return null;
};

type Mix = { r: number; g: number; b: number; a: number };

const blend = (mix: Mix, bg: Rgba, flat: boolean, opacity: number): void => {
  const br = flat ? 0 : bg.r * bg.a;
  const bgg = flat ? 0 : bg.g * bg.a;
  const bb = flat ? 0 : bg.b * bg.a;
  const ba = flat ? 0 : bg.a;
  const keep = 1 - mix.a;

  mix.a = (mix.a + ba * keep) * opacity;
  mix.b = (mix.b + bb * keep) * opacity;
  mix.g = (mix.g + bgg * keep) * opacity;
  mix.r = (mix.r + br * keep) * opacity;
};

const compose = (
  chain: Element[],
  fg: Rgba,
  canvas: Canvas,
  ctx: RuleContext
): { fg: Rgba; bg: Rgba } => {
  const html = DOC.documentElement(document);
  const propagated =
    readLayer(html, ctx).bg.a === 0 ? DOC.body(document) : html;
  const withText: Mix = {
    a: fg.a,
    b: fg.b * fg.a,
    g: fg.g * fg.a,
    r: fg.r * fg.a,
  };
  const withoutText: Mix = { a: 0, b: 0, g: 0, r: 0 };

  let below: Flow = "none";

  for (const node of chain) {
    const layer = readLayer(node, ctx);
    const flat = node === propagated || node === html;
    const bg = paintOf(layer, below) === "no" ? TRANSPARENT : layer.bg;

    below = flowBelow(layer, below);
    blend(withText, bg, flat, layer.opacity);
    blend(withoutText, bg, flat, layer.opacity);
  }

  const base = premultiply(canvas.color);

  return {
    bg: unpremultiply(over(withoutText, base)),
    fg: unpremultiply(over(withText, base)),
  };
};

const CHAIN: Element[] = [];

const TEXT_MIX: Mix = { a: 0, b: 0, g: 0, r: 0 };

const BACK_MIX: Mix = { a: 0, b: 0, g: 0, r: 0 };

const finishMix = (mix: Mix, base: Rgba): void => {
  const keep = 1 - mix.a;
  const a = mix.a + base.a * keep;
  const b = mix.b + base.b * base.a * keep;
  const g = mix.g + base.g * base.a * keep;
  const r = mix.r + base.r * base.a * keep;

  if (a === 0) {
    mix.a = 0;
    mix.b = 0;
    mix.g = 0;
    mix.r = 0;

    return;
  }

  mix.a = a;
  mix.b = b / a;
  mix.g = g / a;
  mix.r = r / a;
};

const composeMixes = (
  chain: Element[],
  fg: Rgba,
  canvas: Canvas,
  ctx: RuleContext
): void => {
  const html = DOC.documentElement(document);
  const propagated =
    readLayer(html, ctx).bg.a === 0 ? DOC.body(document) : html;

  TEXT_MIX.a = fg.a;
  TEXT_MIX.b = fg.b * fg.a;
  TEXT_MIX.g = fg.g * fg.a;
  TEXT_MIX.r = fg.r * fg.a;
  BACK_MIX.a = 0;
  BACK_MIX.b = 0;
  BACK_MIX.g = 0;
  BACK_MIX.r = 0;

  let below: Flow = "none";

  for (const node of chain) {
    const layer = readLayer(node, ctx);
    const flat = node === propagated || node === html;
    const bg = paintOf(layer, below) === "no" ? TRANSPARENT : layer.bg;

    below = flowBelow(layer, below);
    blend(TEXT_MIX, bg, flat, layer.opacity);
    blend(BACK_MIX, bg, flat, layer.opacity);
  }

  finishMix(TEXT_MIX, canvas.color);
  finishMix(BACK_MIX, canvas.color);
};

type TextBox = { node: Text | null; rect: DOMRect | null; sized: boolean };

const TEXT_BOX: TextBox = { node: null, rect: null, sized: true };

const boxOf = (text: TextBox): DOMRect | null => {
  if (text.rect === null && text.node !== null) {
    text.rect = textRectOf(text.node);
  }

  const { rect } = text;

  if (rect === null) {
    return null;
  }

  return text.sized && (rect.width <= EDGE || rect.height <= EDGE)
    ? null
    : rect;
};

const listed = (reasons: string[] | null): readonly string[] =>
  reasons ?? NO_REASONS;

const withReason = (reasons: string[] | null, reason: string): string[] => {
  const list = reasons ?? [];

  list.push(reason);

  return list;
};

const inlineReason = (
  reasons: string[] | null,
  layer: Layer,
  paint: Paint,
  opaque: boolean
): string[] | null =>
  paint === "maybe" && !opaque && (layer.bg.a > 0 || layer.image !== null)
    ? withReason(reasons, INLINE_REASON)
    : reasons;

const walkWith = (
  chain: Element[],
  text: TextBox,
  ctx: RuleContext
): Walked | null => {
  const html = DOC.documentElement(document);
  const propagated =
    readLayer(html, ctx).bg.a === 0 ? DOC.body(document) : html;
  let reasons: string[] | null = null;
  let offscreen = false;
  let opaque = false;
  let wide = false;
  let below: Flow = "none";

  for (const node of chain) {
    const layer = readLayer(node, ctx);
    const paint = paintOf(layer, below);

    below = flowBelow(layer, below);

    if (layer.group !== null) {
      reasons = withReason(reasons, layer.group);
    }

    if (layer.clips) {
      const rect = boxOf(text);

      if (rect === null) {
        return null;
      }

      if (!showsThrough(rectOf(node, ctx), rect)) {
        if (!layer.scrolls) {
          return {
            hidden: true,
            offscreen,
            opaque,
            reasons: listed(reasons),
            wide,
          };
        }

        offscreen = true;
      }
    }

    if (paint !== "yes") {
      reasons = inlineReason(reasons, layer, paint, opaque);

      continue;
    }

    if (opaque || node === html || node === propagated) {
      continue;
    }

    wide ||= layer.wide;

    if (layer.image !== null) {
      reasons = withReason(reasons, layer.image);
    }

    if (layer.bg.a > 0 && !layer.contents && !layer.scrolls) {
      const rect = boxOf(text);

      if (rect === null) {
        return null;
      }

      if (!contains(rectOf(node, ctx), rect)) {
        reasons = withReason(
          reasons,
          "a background does not fully cover the text"
        );
      }
    }

    if (layer.bg.a >= 1) {
      opaque = true;
    }
  }

  return {
    hidden: false,
    offscreen,
    opaque,
    reasons: listed(reasons),
    wide,
  };
};

const pseudoBacks = (chain: readonly Element[], ctx: RuleContext): Rgba[] =>
  chain.flatMap((node) => readLayer(node, ctx).under);

const flatChain = (chain: readonly Element[], ctx: RuleContext): boolean =>
  chain.every((node) => {
    const layer = readLayer(node, ctx);

    return layer.opacity === 1 && (layer.bg.a === 0 || layer.bg.a === 1);
  });

const walkChain = (
  chain: Element[],
  textRect: DOMRect,
  ctx: RuleContext
): Walked => {
  const walked = walkWith(
    chain,
    { node: null, rect: textRect, sized: false },
    ctx
  ) ?? {
    hidden: false,
    offscreen: false,
    opaque: false,
    reasons: [],
    wide: false,
  };

  return pseudoBacks(chain, ctx).length > 0
    ? { ...walked, reasons: [...walked.reasons, PSEUDO_REASON] }
    : walked;
};

const hasQuery = (node: Node): node is Document | ShadowRoot =>
  "querySelectorAll" in node;

const disabledLabelIds = (root: Document | ShadowRoot): Set<string> => {
  const ids = new Set<string>();

  for (const user of root.querySelectorAll(
    "[aria-labelledby], [aria-describedby]"
  )) {
    if (isDisabled(user)) {
      for (const attribute of ["aria-labelledby", "aria-describedby"]) {
        for (const id of (attrOf(user, attribute) ?? "").split(SPACES)) {
          if (id !== "") {
            ids.add(id);
          }
        }
      }
    }
  }

  return ids;
};

const disabledLabelsIn = (root: Document | ShadowRoot): Set<string> =>
  inEpoch()
    ? indexIn("contrast:disabled-labels", root, () => disabledLabelIds(root))
    : disabledLabelIds(root);

const labelsDisabled = (el: Element): boolean => {
  for (let node: Element | null = el; node; node = parentOf(node)) {
    const id = attrOf(node, "id") ?? "";
    const root = node.getRootNode();

    if (id !== "" && hasQuery(root) && disabledLabelsIn(root).has(id)) {
      return true;
    }

    if (
      node instanceof HTMLLabelElement &&
      node.control &&
      isDisabled(node.control)
    ) {
      return true;
    }
  }

  return false;
};

const CLIPPED_AWAY = /^rect\((?:0(?:px)?[ ,]+){3}0(?:px)?\)$|^inset\(50%\)$/u;

const clippedAway = (style: CSSStyleDeclaration): boolean =>
  style.position !== "static" &&
  style.position !== "relative" &&
  (CLIPPED_AWAY.test(style.getPropertyValue("clip")) ||
    CLIPPED_AWAY.test(style.clipPath));

const isSkipped = (el: Element): boolean => {
  if (SKIP_TEXT.has(el.localName) || closestOf(el, "svg")) {
    return true;
  }

  if (isDisabled(el) || isInvisible(el) || clippedAway(styleOf(el))) {
    return true;
  }

  return labelsDisabled(el);
};

type Measured = {
  size: number;
  weight: number;
  fg: ParsedColor;
  textRect: DOMRect;
};

const verdict = (
  sample: Measured,
  ratio: number,
  data: Data,
  walked: Walked,
  ctx: RuleContext
): Finding => {
  const threshold = THRESHOLDS[ctx.target];
  const large = isLarge(sample.size, sample.weight);
  const need = large ? threshold.large : threshold.normal;
  const failsAa = ratio < (large ? THRESHOLDS.aa.large : THRESHOLDS.aa.normal);
  const base = {
    data,
    level: failsAa ? "aa" : "aaa",
    rule: RULE_ID,
    wcag: failsAa ? "1.4.3" : "1.4.6",
  } as const;
  const review = (reason: string): Finding => ({
    ...base,
    reason,
    tier: "review",
  });

  if (isSemiboldLarge(sample.size, sample.weight) && ratio >= threshold.large) {
    return review(
      `semibold large text sits between the ${threshold.large}:1 and ${threshold.normal}:1 thresholds`
    );
  }

  if (ratio > need - MARGIN) {
    return review("the ratio is within rounding of the threshold");
  }

  if (sample.fg.outOfGamut || walked.wide) {
    return review("a wide-gamut color is clipped to srgb before measuring");
  }

  if (walked.offscreen || !inViewport(sample.textRect)) {
    return {
      ...review("offscreen, confirmed when scrolled into view"),
      pending: true,
    };
  }

  return { ...base, confirm: true, tier: "certain" };
};

type Sample = {
  first: Text | null;
  style: CSSStyleDeclaration;
  size: number;
  fg: ParsedColor;
};

const privateUse = (text: string): boolean => {
  const code = text.codePointAt(0) ?? 0;

  return (
    code >= PRIVATE_FIRST && code <= PRIVATE_LAST && PRIVATE_USE.test(text)
  );
};

const fieldValue = (el: Element): string =>
  (el instanceof HTMLInputElement && VALUE_TYPES.has(el.type)) ||
  el instanceof HTMLTextAreaElement
    ? el.value
    : "";

const sampleOf = (el: Element): Sample | null => {
  if (SKIP_TEXT.has(el.localName)) {
    return null;
  }

  const value = fieldValue(el).trim();

  if (value === "" && el instanceof HTMLTextAreaElement) {
    return null;
  }

  const { first, text } =
    value === "" ? directText(el) : { first: null, text: value };

  if (
    (value === "" && !first) ||
    text.length < MIN_TEXT ||
    privateUse(text) ||
    !HUMAN_TEXT.test(text)
  ) {
    return null;
  }

  const style = styleOf(el);
  const size = leadingNumber(style.fontSize) * zoomOf(el);
  const fg = parseColor(style.webkitTextFillColor || style.color);

  if (!(size > 0) || !fg) {
    return null;
  }

  return { fg, first, size, style };
};

const weightOf = (style: CSSStyleDeclaration): number =>
  Math.trunc(Number(style.fontWeight)) || NORMAL_WEIGHT;

const largeAt = (size: number, style: CSSStyleDeclaration): boolean => {
  if (size >= LARGE_SIZE) {
    return true;
  }

  return size >= BOLD_SIZE && weightOf(style) >= BOLD_WEIGHT;
};

const shapeOf = (
  need: number,
  sample: Sample
): { need: number; size: number; weight: number } => ({
  need,
  size: Math.round(sample.size),
  weight: weightOf(sample.style),
});

const iconFont = (sample: Sample): boolean =>
  ICON_FONT.test(sample.style.fontFamily);

const reasonOf = (
  el: Element,
  sample: Sample,
  walked: Walked,
  canvas: Canvas,
  ctx: RuleContext
): string | null =>
  textReason(el, sample.style, sample.fg.rgba.a, ctx) ??
  walked.reasons[0] ??
  (!walked.opaque && canvas.unknown
    ? "the page background depends on the color scheme"
    : null);

const inkless = (sample: Sample): boolean =>
  sample.fg.rgba.a === 0 &&
  sample.style.backgroundClip !== "text" &&
  sample.style.textShadow === "none" &&
  !(leadingNumber(sample.style.webkitTextStrokeWidth || "0") > 0);

const worstRatio = (
  chain: readonly Element[],
  sample: Sample,
  ratio: number,
  ctx: RuleContext
): number | null => {
  const backs = pseudoBacks(chain, ctx);

  if (backs.length === 0) {
    return ratio;
  }

  if (sample.fg.rgba.a < 1 || !flatChain(chain, ctx)) {
    return null;
  }

  return Math.max(ratio, ...backs.map((back) => contrastRatio(TEXT_MIX, back)));
};

type Stop = { color: Rgba; at: number };

type Gradient = { angle: number; stops: Stop[] };

const mixRgba = (from: Rgba, to: Rgba, t: number): Rgba => ({
  a: 1,
  b: from.b + (to.b - from.b) * t,
  g: from.g + (to.g - from.g) * t,
  r: from.r + (to.r - from.r) * t,
});

const opaqueColor = (raw: string): Rgba | null => {
  const parsed = parseColor(raw.trim());

  return parsed === null || parsed.outOfGamut || parsed.rgba.a < 1
    ? null
    : parsed.rgba;
};

const angleOf = (raw: string): number | null => {
  const side = GRADIENT_SIDES[raw];

  if (side !== undefined) {
    return side;
  }

  const groups = GRADIENT_ANGLE.exec(raw)?.groups;

  return groups === undefined
    ? null
    : Number(groups.value) * (ANGLE_UNITS[groups.unit ?? ""] ?? Number.NaN);
};

const stopOf = (raw: string): { color: Rgba; at: number | null } | null => {
  const part = raw.trim();
  const space = part.lastIndexOf(" ");
  const tail = space === -1 ? "" : part.slice(space + 1);
  const position = STOP_POSITION.exec(tail)?.groups;
  const color = opaqueColor(
    position === undefined ? part : part.slice(0, space)
  );

  if (color === null) {
    return null;
  }

  return {
    at: position === undefined ? null : Number(position.value) / 100,
    color,
  };
};

const fallbackAt = (index: number, count: number): number | null => {
  if (index === 0) {
    return 0;
  }

  return index === count - 1 ? 1 : null;
};

const parseGradient = (raw: string): Gradient | null => {
  const args = GRADIENT.exec(raw.trim())?.groups?.args;

  if (args === undefined) {
    return null;
  }

  const parts = args.split(GRADIENT_SPLIT).map((part) => part.trim());
  const first = parts[0] ?? "";
  const explicit = angleOf(first);
  const angle = explicit ?? 180;
  const raws = explicit === null ? parts : parts.slice(1);
  const parsed = raws.map(stopOf);

  if (parsed.length < 2 || Number.isNaN(angle)) {
    return null;
  }

  const stops: Stop[] = [];
  let last = 0;

  for (const [index, stop] of parsed.entries()) {
    if (stop === null) {
      return null;
    }

    const at = stop.at ?? fallbackAt(index, parsed.length);

    if (at === null) {
      return null;
    }

    last = Math.max(last, at);
    stops.push({ at: last, color: stop.color });
  }

  return { angle, stops };
};

const colorAt = (stops: readonly Stop[], t: number): Rgba => {
  const [first] = stops;
  let previous = first;

  for (const stop of stops) {
    if (previous !== undefined && t <= stop.at) {
      const span = stop.at - previous.at;

      return span <= 0
        ? stop.color
        : mixRgba(previous.color, stop.color, (t - previous.at) / span);
    }

    previous = stop;
  }

  return previous?.color ?? WHITE;
};

const gradientRange = (
  node: Element,
  angle: number,
  text: DOMRect
): [number, number] => {
  const rect = node.getBoundingClientRect();
  const left = rect.left + node.clientLeft;
  const top = rect.top + node.clientTop;
  const width = node.clientWidth;
  const height = node.clientHeight;
  const radians = (angle * Math.PI) / 180;
  const dx = Math.sin(radians);
  const dy = -Math.cos(radians);
  const length = Math.abs(width * dx) + Math.abs(height * dy);
  const cx = left + width / 2;
  const cy = top + height / 2;
  const ts = [
    [text.left, text.top],
    [text.right, text.top],
    [text.left, text.bottom],
    [text.right, text.bottom],
  ].map(([x = 0, y = 0]) =>
    length === 0 ? 0.5 : ((x - cx) * dx + (y - cy) * dy) / length + 0.5
  );

  return [Math.max(0, Math.min(...ts)), Math.min(1, Math.max(...ts))];
};

const plainGradientNode = (node: Element): Gradient | null => {
  const style = getComputedStyle(node);

  if (
    style.backgroundOrigin !== "padding-box" ||
    !["auto", "auto auto"].includes(style.backgroundSize) ||
    style.backgroundPosition !== "0% 0%"
  ) {
    return null;
  }

  return parseGradient(style.backgroundImage);
};

const textExtent = (el: Element): DOMRect => {
  const range = DOC.createRange(el.ownerDocument);

  range.selectNodeContents(el);

  return range.getBoundingClientRect();
};

const gradientClears = (
  el: Element,
  sample: Sample,
  chain: readonly Element[],
  need: number,
  ctx: RuleContext
): boolean => {
  if (sample.fg.rgba.a < 1 || sample.fg.outOfGamut) {
    return false;
  }

  for (const node of chain) {
    const layer = readLayer(node, ctx);

    if (layer.opacity !== 1 || layer.group !== null || layer.under.length > 0) {
      return false;
    }

    if (layer.image !== null) {
      const gradient =
        layer.image === IMAGE_REASON ? plainGradientNode(node) : null;

      if (gradient === null) {
        return false;
      }

      const [from, to] = gradientRange(node, gradient.angle, textExtent(el));
      const points = [
        ...Array.from(
          { length: GRADIENT_STEPS + 1 },
          (_, step) => from + ((to - from) * step) / GRADIENT_STEPS
        ),
        ...gradient.stops
          .map((stop) => stop.at)
          .filter((at) => at > from && at < to),
      ];

      return points.every(
        (t) => contrastRatio(sample.fg.rgba, colorAt(gradient.stops, t)) >= need
      );
    }

    if (layer.bg.a > 0) {
      return false;
    }
  }

  return false;
};

type Shadow = { color: Rgba; x: number; y: number; blur: number };

const shadowsOf = (raw: string): Shadow[] | null => {
  const shadows: Shadow[] = [];

  for (const part of raw.split(SHADOW_SPLIT)) {
    const colors = part.match(SHADOW_COLOR) ?? [];
    const parsed = colors.length === 1 ? parseColor(colors[0] ?? "") : null;
    const lengths = (
      part.replaceAll(SHADOW_COLOR, "").match(SHADOW_LENGTH) ?? []
    ).map(leadingNumber);

    if (parsed === null || parsed.outOfGamut || lengths.length < 2) {
      return null;
    }

    shadows.push({
      blur: lengths[2] ?? 0,
      color: parsed.rgba,
      x: lengths[0] ?? 0,
      y: lengths[1] ?? 0,
    });
  }

  return shadows;
};

const blendRatios = (fg: Rgba, back: Rgba, shadow: Rgba, from: number) =>
  Array.from({ length: BLEND_STEPS + 1 - from }, (_, step) =>
    contrastRatio(
      fg,
      mixRgba(back, shadow, (shadow.a * (from + step)) / BLEND_STEPS)
    )
  );

const isHalo = (shadow: Shadow): boolean =>
  Math.abs(shadow.x) <= HALO_OFFSET &&
  Math.abs(shadow.y) <= HALO_OFFSET &&
  shadow.blur > 0 &&
  shadow.blur <= HALO_BLUR &&
  shadow.color.a === 1;

const shadowClears = (
  el: Element,
  sample: Sample,
  back: Rgba,
  need: number,
  ctx: RuleContext
): boolean => {
  const { style } = sample;

  if (
    sample.fg.rgba.a < 1 ||
    style.backgroundClip === "text" ||
    leadingNumber(style.webkitTextStrokeWidth || "0") > 0 ||
    isAriaHidden(el) ||
    (usesLinePseudos(ctx) && linePseudoColors(el, style))
  ) {
    return false;
  }

  const shadows = shadowsOf(style.textShadow);
  const [first] = shadows ?? [];

  if (
    shadows === null ||
    first === undefined ||
    !shadows.every((shadow) => toCss(shadow.color) === toCss(first.color))
  ) {
    return false;
  }

  const fg = sample.fg.rgba;

  if (blendRatios(fg, back, first.color, 0).every((ratio) => ratio >= need)) {
    return true;
  }

  return (
    shadows.every(isHalo) &&
    blendRatios(fg, back, first.color, BLEND_STEPS / 2).every(
      (ratio) => ratio >= need
    )
  );
};

const clearedBy = (
  reason: string,
  el: Element,
  sample: Sample,
  walked: Walked,
  canvas: Canvas,
  need: number,
  ctx: RuleContext
): boolean => {
  const chain = CHAIN;

  if (reason === IMAGE_REASON) {
    return (
      textReason(el, sample.style, sample.fg.rgba.a, ctx) === null &&
      walked.reasons.every((item) => item === IMAGE_REASON) &&
      gradientClears(el, sample, chain, need, ctx)
    );
  }

  if (
    walked.reasons.length > 0 ||
    (!walked.opaque && canvas.unknown) ||
    sample.fg.rgba.a < 1
  ) {
    return false;
  }

  composeMixes(chain, sample.fg.rgba, canvas, ctx);

  const back: Rgba = { ...BACK_MIX };

  if (reason === HIDDEN_REASON) {
    const ratio = contrastRatio(TEXT_MIX, back);

    return ratio >= need || ratio < INVISIBLE_RATIO;
  }

  return reason === SHADOW_REASON && shadowClears(el, sample, back, need, ctx);
};

const DISABLED_CLASS = /(?:^|[-_])(?:disabled|inactive)$/iu;

const DISABLED_MARK =
  '[disabled], [data-disabled]:not([data-disabled="false" i])';

const DISABLED_DEPTH = 8;

const DISABLED_REASON =
  "the text looks disabled, and inactive components are exempt";

const looksDisabled = (el: Element): boolean => {
  let node: Element | null = el;

  for (let depth = 0; node && depth < DISABLED_DEPTH; depth += 1) {
    for (const token of node.classList) {
      if (DISABLED_CLASS.test(token)) {
        return true;
      }
    }

    if (matchesOf(node, DISABLED_MARK)) {
      return true;
    }

    node = parentOf(node);
  }

  return false;
};

const shown = (el: Element, text: TextBox): DOMRect | null => {
  const rect = boxOf(text);

  return rect === null || isSkipped(el) ? null : rect;
};

const FILL_PROPERTY = "-webkit-text-fill-color";

const FUNCTION_NAME = /^(?<name>[\w-]+)\(/u;

const authoredData = (
  sample: Sample,
  authored: string,
  large: boolean
): Data => {
  const data: Data = large ? { large: 1 } : {};
  const name = FUNCTION_NAME.exec(authored.trim())?.groups?.name;

  if (sample.fg.rgba.a < 1) {
    data.alpha = sample.fg.rgba.a;
  }

  if (
    sample.style.webkitTextFillColor !== "" &&
    sample.style.webkitTextFillColor !== sample.style.color
  ) {
    data.property = FILL_PROPERTY;
  }

  if (name !== undefined && spaceOf(authored) !== "hex") {
    data.format = name.toLowerCase();
  }

  return data;
};

const checkWith = (el: Element, ctx: RuleContext): Finding | null => {
  const sample = sampleOf(el);

  if (!sample) {
    return null;
  }

  const text = TEXT_BOX;
  const chain = CHAIN;

  text.node = sample.first;
  text.rect = sample.first === null ? el.getBoundingClientRect() : null;
  chain.length = 0;

  const sealed = chainInto(chain, el, ctx);

  readLayer(el, ctx, sample.style);

  if (inkless(sample)) {
    return null;
  }

  const walked = walkWith(chain, text, ctx);

  if (walked === null || walked.hidden) {
    return null;
  }

  const canvas = canvasColor(ctx);
  const threshold = THRESHOLDS[ctx.target];
  const need = largeAt(sample.size, sample.style)
    ? threshold.large
    : threshold.normal;
  const reason = sealed
    ? SEALED_REASON
    : reasonOf(el, sample, walked, canvas, ctx);

  if (reason !== null) {
    return iconFont(sample) ||
      shown(el, text) === null ||
      clearedBy(reason, el, sample, walked, canvas, need, ctx)
      ? null
      : {
          data: {
            ...shapeOf(need, sample),
            color: toCss(sample.fg.rgba),
            ratio: "?",
          },
          reason,
          rule: RULE_ID,
          tier: "review",
        };
  }

  composeMixes(chain, sample.fg.rgba, canvas, ctx);

  const ratio = contrastRatio(TEXT_MIX, BACK_MIX);

  if (Number.isNaN(ratio) || ratio >= need || iconFont(sample)) {
    return null;
  }

  const textRect = shown(el, text);

  if (textRect === null) {
    return null;
  }

  const worst = worstRatio(chain, sample, ratio, ctx);

  if (worst === null || worst >= need) {
    return {
      data: {
        ...shapeOf(need, sample),
        color: toCss(sample.fg.rgba),
        ratio: "?",
      },
      reason: PSEUDO_REASON,
      rule: RULE_ID,
      tier: "review",
    };
  }

  const shape = shapeOf(need, sample);
  const authored = sample.style.webkitTextFillColor || sample.style.color;
  const data: Data = {
    ...shape,
    bg: toCss(BACK_MIX),
    fg: toCss(TEXT_MIX),
    ratio: Math.floor(ratio * CENTS) / CENTS,
    space: spaceOf(authored),
    ...authoredData(sample, authored, need === threshold.large),
  };

  if (looksDisabled(el)) {
    return { data, reason: DISABLED_REASON, rule: RULE_ID, tier: "review" };
  }

  return verdict(
    { fg: sample.fg, size: sample.size, textRect, weight: shape.weight },
    worst,
    data,
    walked,
    ctx
  );
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  try {
    return checkWith(el, ctx);
  } finally {
    CHAIN.length = 0;
    TEXT_BOX.node = null;
    TEXT_BOX.rect = null;
  }
};

const plainLayer = (layer: Layer): boolean =>
  layer.group === null &&
  layer.image === null &&
  layer.opacity === 1 &&
  layer.under.length === 0 &&
  (layer.bg.a === 0 || layer.bg.a === 1);

const paintsOver = (hit: Element, ctx: RuleContext): boolean => {
  const layer = readLayer(hit, ctx);

  return layer.bg.a > 0 || layer.image !== null;
};

type Backdrop = Rgba | null | typeof MEDIA_REASON;

const behindRoot = (
  hits: readonly Element[],
  from: number,
  roots: Set<Element>,
  ctx: RuleContext
): Backdrop => {
  for (const hit of hits.slice(from)) {
    if (ctx.isOwn(hit) || roots.has(hit)) {
      continue;
    }

    if (isMedia(hit) || readLayer(hit, ctx).image !== null) {
      return MEDIA_REASON;
    }

    if (paintsBehind(hit, ctx)) {
      return null;
    }
  }

  const canvas = canvasColor(ctx);

  return canvas.unknown ? null : canvas.color;
};

const backdropAt = (
  el: Element,
  chain: Set<Element>,
  point: [number, number],
  text: DOMRect,
  ctx: RuleContext
): Backdrop => {
  const roots = rootsOf(ctx);
  const hits = DOC.elementsFromPoint(document, point[0], point[1]);
  let sawText = false;

  for (const [index, hit] of hits.entries()) {
    if (ctx.isOwn(hit)) {
      continue;
    }

    const inside = hit !== el && el.contains(hit);

    if (inside && (paintsOver(hit, ctx) || isMedia(hit))) {
      return null;
    }

    sawText ||= inside || hit === el;

    if (!sawText) {
      return null;
    }

    if (inside || hit === el) {
      continue;
    }

    if (roots.has(hit)) {
      return behindRoot(hits, index + 1, roots, ctx);
    }

    const layer = readLayer(hit, ctx);

    if (isMedia(hit) || layer.image !== null) {
      return MEDIA_REASON;
    }

    if (!plainLayer(layer)) {
      return null;
    }

    if (layer.bg.a === 1) {
      return chain.has(hit) || contains(rectOf(hit, ctx), text)
        ? layer.bg
        : null;
    }
  }

  return sawText ? behindRoot(hits, hits.length, roots, ctx) : null;
};

const failsOnEveryBackdrop = (
  el: Element,
  chain: Element[],
  text: DOMRect,
  ctx: RuleContext
): boolean | string => {
  const sample = sampleOf(el);

  if (
    sample === null ||
    sample.fg.rgba.a < 1 ||
    sample.fg.outOfGamut ||
    !flatChain(chain, ctx)
  ) {
    return false;
  }

  const threshold = THRESHOLDS[ctx.target];
  const need = largeAt(sample.size, sample.style)
    ? threshold.large
    : threshold.normal;
  const set = new Set(chain);
  const backs = probePoints(text).map((point) =>
    backdropAt(el, set, point, text, ctx)
  );

  if (backs.includes(MEDIA_REASON)) {
    return MEDIA_REASON;
  }

  return backs.every(
    (back) =>
      back !== null &&
      back !== MEDIA_REASON &&
      contrastRatio(sample.fg.rgba, back) < need - MARGIN
  );
};

const confirm = (el: Element, ctx: RuleContext): boolean | string | null => {
  const field = fieldValue(el).trim() !== "";
  const first = field ? null : directText(el).first;

  if (!first && !field) {
    return false;
  }

  const textRect = first ? textRectOf(first) : el.getBoundingClientRect();

  if (!inViewport(textRect)) {
    return null;
  }

  for (const other of ctx.passthrough) {
    if (
      other.isConnected &&
      !other.contains(el) &&
      !el.contains(other) &&
      intersects(other.getBoundingClientRect(), textRect)
    ) {
      return false;
    }
  }

  const chain = chainOf(el, ctx);

  return (
    overlapFree(el, chain, textRect, ctx) ||
    failsOnEveryBackdrop(el, chain, textRect, ctx)
  );
};

const measured = (issue: Issue): boolean =>
  issue.data?.ratio !== "?" &&
  issue.data?.fg !== undefined &&
  issue.reason !== MEDIA_REASON;

const headlineOf =
  (noun: string) =>
  (issue: Issue): string => {
    const need = issue.data?.need;

    return measured(issue)
      ? `${noun} ${Number(issue.data?.ratio).toFixed(2)}:1, needs ${need}:1`
      : `${noun} unknown, needs ${need}:1`;
  };

const headline: (issue: Issue) => string = headlineOf("text contrast");

const value = (issue: Issue): string =>
  measured(issue) ? `${issue.data?.ratio}:1` : "contrast ?";

const hexOf = (css: string): string => {
  const parsed = parseColor(css);

  return parsed ? toHex(parsed.rgba) : css;
};

const fixOf =
  (part: string) =>
  (issue: Issue): Fix => {
    if (!measured(issue)) {
      return { text: CONTRAST_HELP };
    }

    const suggestion = suggestColor(
      String(issue.data?.fg),
      String(issue.data?.bg),
      Number(issue.data?.need),
      FORMATS.find((format) => format === issue.data?.space) ?? "hex"
    );

    if (!suggestion) {
      return {
        text: "no text color reaches the ratio on this background, change the background",
      };
    }

    return {
      code: `color: ${suggestion.css};`,
      swatch: suggestion.hex,
      text: `change the ${part} color to reach ${suggestion.ratio}:1`,
    };
  };

const fix: (issue: Issue) => Fix = fixOf("text");

const evidence = (issue: Issue): Evidence => {
  const data = issue.data ?? {};

  if (!measured(issue)) {
    return {
      kind: "text",
      text: `${issue.reason ?? ""}, needs ${data.need}:1`,
    };
  }

  const fg = String(data.fg);
  const bg = String(data.bg);

  return {
    bg,
    fg,
    kind: "swatch",
    lines: [
      `${data.ratio}:1, needs ${data.need}:1. ${hexOf(fg)} on ${hexOf(bg)} at ${data.size} px, weight ${data.weight}`,
    ],
  };
};

const WIDE_VALUE = /^color\((?<space>[\w-]+) (?<channels>[^)]+)\)$/u;

const UNKNOWN_LINES: Record<string, string> = {
  [HIDDEN_REASON]: "Hidden from assistive tech",
  [IMAGE_REASON]: "Text sits on an image or gradient",
  [INLINE_REASON]: "An inline background may not reach",
  [MEDIA_REASON]: "Text sits on an image",
  [NATIVE_REASON]: "Safari draws this control natively",
  [PSEUDO_REASON]: "A pseudo-element paints behind it",
  [SEALED_REASON]: "Its background is in a closed root",
  [SHADOW_REASON]: "The text has a shadow",
  "a ::first-line or ::first-letter rule changes the color":
    "A ::first-line rule changes the color",
  "the page background depends on the color scheme":
    "The page background follows the scheme",
  "the text has a stroke": "The text has a stroke",
  "the text is transparent or clipped to a background":
    "The text is clipped to a background",
};

const REVIEW_LINES: Record<string, string> = {
  [DISABLED_REASON]: "Looks disabled, which is exempt",
  "a wide-gamut color is clipped to srgb before measuring":
    "Measured after clipping to sRGB",
  "another element overlaps it": "Another element overlaps it",
  "offscreen, confirmed when scrolled into view":
    "Checked again once scrolled into view",
  "the ratio is within rounding of the threshold":
    "Within rounding of the threshold",
};

const capitalized = (text: string): string =>
  `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

const CHANNEL_DIGITS = 3;

const channelText = (channel: string): string => {
  const amount = Number(channel);

  return Number.isFinite(amount)
    ? amount.toFixed(CHANNEL_DIGITS).replace(/^0(?=\.)/u, "")
    : channel;
};

const shortValue = (css: string): string => {
  const wide = WIDE_VALUE.exec(css)?.groups;

  return wide === undefined
    ? css
    : `${wide.space} ${(wide.channels ?? "").trim().split(/\s+/u).map(channelText).join(" ")}`;
};

const ratioText = (ratio: number): string => `${ratio.toFixed(2)}:1`;

const lumaOf = (css: string): number => {
  const parsed = parseColor(css);

  return parsed ? luminance(parsed.rgba) : 0;
};

const fixLine = (data: Data, suggestion: Suggestion): string => {
  const fg = lumaOf(String(data.fg));
  const darker = lumaOf(suggestion.hex) < fg;
  const verb = darker ? "Darkened" : "Lightened";

  if (data.property !== undefined) {
    return `${verb}, on ${data.property}`;
  }

  if (darker === fg > lumaOf(String(data.bg))) {
    return `${verb}, no ${darker ? "lighter" : "darker"} color passes`;
  }

  if (data.large !== undefined) {
    return `${data.size} px counts as large text`;
  }

  if (data.alpha !== undefined) {
    return `Made opaque, ${verb.toLowerCase()} just enough`;
  }

  if (data.space === "p3") {
    return `${verb} just enough, P3 kept`;
  }

  if (data.space === "oklch") {
    return data.format === "oklch"
      ? `${verb} just enough, hue kept`
      : `${verb} just enough, as oklch`;
  }

  return `${verb} just enough to pass`;
};

const unknownCard = (issue: Issue): CardCopy => {
  const color = issue.data?.fg ?? issue.data?.color;

  return {
    line: UNKNOWN_LINES[issue.reason ?? ""] ?? capitalized(issue.reason ?? ""),
    sheet: [
      ...(color === undefined
        ? []
        : [
            {
              kind: "code",
              sign: "-",
              swatch: String(color),
              text: hexOf(String(color)),
            } as const,
          ]),
      { kind: "note", text: "check the weakest spot by eye" },
    ],
  };
};

const cardOf =
  (part: string) =>
  (issue: Issue): CardCopy => {
    if (!measured(issue)) {
      return unknownCard(issue);
    }

    const data = issue.data ?? {};
    const fg = String(data.fg);
    const bg = String(data.bg);
    const before = {
      kind: "code",
      ratio: ratioText(Number(data.ratio)),
      sign: "-",
      swatch: fg,
      text: hexOf(fg),
    } as const;
    const suggestion = suggestColor(
      fg,
      bg,
      Number(data.need),
      FORMATS.find((format) => format === data.space) ?? "hex"
    );
    const review =
      issue.tier === "review"
        ? (REVIEW_LINES[issue.reason ?? ""] ?? capitalized(issue.reason ?? ""))
        : null;

    if (suggestion === null) {
      return {
        line: review ?? `${capitalized(part)} color alone can\u2019t fix this`,
        sheet: [
          before,
          {
            kind: "note",
            text: `make the background ${lumaOf(fg) > lumaOf(bg) ? "darker" : "lighter"}`,
          },
        ],
      };
    }

    return {
      line: review ?? fixLine(data, suggestion),
      sheet: [
        before,
        {
          kind: "code",
          ratio: ratioText(suggestion.ratio),
          sign: "+",
          swatch: suggestion.hex,
          text: shortValue(suggestion.css),
        },
      ],
    };
  };

const card: (issue: Issue) => CardCopy = cardOf("text");

const contrast: Rule = {
  card,
  check,
  confirm,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Contrast?",
    family: "contrast",
    help: CONTRAST_HELP,
    id: RULE_ID,
    label: "contrast",
    level: "aa",
    local: true,
    source: "WCAG 2.2",
    tier: "certain",
    title: "text contrast is too low",
    wcag: "1.4.3",
  },
  scope: "element",
  value,
};

export {
  MEDIA_REASON,
  THRESHOLDS,
  canvasColor,
  chainOf,
  compose,
  contrast,
  evidence,
  fix,
  fixOf,
  headline,
  headlineOf,
  inViewport,
  intersects,
  isLarge,
  isMedia,
  overlapFree,
  rootsOf,
  value,
  verdict,
  walkChain,
};
