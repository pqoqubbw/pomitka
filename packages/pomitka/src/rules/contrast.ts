import {
  TRANSPARENT,
  WHITE,
  contrastRatio,
  over,
  parseColor,
  premultiply,
  toCss,
  toHex,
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
import {
  attrOf,
  closestOf,
  matchesOf,
  parentOf as elementParent,
} from "../core/el";
import { leadingNumber } from "../core/number";
import { mayHavePseudos } from "../core/pseudo";
import { suggestColor } from "../core/suggest";
import { isTrackedHost } from "../live/focus-style";
import type {
  Data,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
  Target,
} from "../types";

type Flow = "inline" | "atomic" | "block" | "none";

type Paint = "yes" | "no" | "maybe";

type Layer = {
  bg: Rgba;
  flow: Flow;
  opacity: number;
  wide: boolean;
  image: string | null;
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
  "textarea",
  "svg",
]);

const SCROLLING = new Set(["auto", "scroll"]);

const NON_SPACE = /\S/u;

const NO_REASONS: readonly string[] = [];

const LINE_PSEUDO = /:first-(?:line|letter)/u;

const SHEET_RECHECK_MS = 10_000;

const INLINE_REASON =
  "an inline background may not reach behind the text in a nested box";

const SEALED_REASON =
  "the text is slotted into a closed shadow root, so its background can't be read";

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
const BOLD_SIZE = 18.66;
const BOLD_WEIGHT = 700;
const SEMIBOLD_WEIGHT = 600;
const NORMAL_WEIGHT = 400;
const MARGIN = 0.05;
const INSET_PAINT = 3;
const MIN_TEXT = 2;
const EDGE = 1;
const PROBE = 2;
const CENTS = 100;
const TEXT_NODE = 3;
const CDATA_NODE = 4;

const pseudoPaints = (el: Element, pseudo: "::before" | "::after"): boolean => {
  const style = getComputedStyle(el, pseudo);

  if (style.content === "none" || style.content === "normal") {
    return false;
  }

  if (style.backgroundImage !== "none") {
    return true;
  }

  const bg = parseColor(style.backgroundColor);

  return bg === null || bg.rgba.a > 0;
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
  ctx: RuleContext
): string | null => {
  if (!parsed) {
    return "a background colour could not be parsed";
  }

  if (style.backgroundImage !== "none") {
    return "the background is an image or gradient";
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

  if (
    mayHavePseudos(el, ctx) &&
    (pseudoPaints(el, "::before") || pseudoPaints(el, "::after"))
  ) {
    return "a pseudo-element paints behind the text";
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

  const layer: Layer = {
    bg: contents ? TRANSPARENT : (parsed?.rgba ?? TRANSPARENT),
    clips: !contents && (overflowX !== "visible" || overflowY !== "visible"),
    contents,
    flow: flowOf(style.display),
    group: contents ? null : groupReason(style),
    image: contents
      ? null
      : (nativeReason(el, style) ??
        imageReason(el, style, parsed !== null, ctx)),
    opacity: contents ? 1 : Number(style.opacity),
    scrolls: SCROLLING.has(overflowX) || SCROLLING.has(overflowY),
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

  return type === TEXT_NODE || type === CDATA_NODE;
};

const DIRECT: { text: string; first: Text | null } = { first: null, text: "" };

const directText = (el: Element): { text: string; first: Text | null } => {
  let text = "";
  let first: Text | null = null;

  for (let node = el.firstChild; node; node = node.nextSibling) {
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
  elementParent(node) ?? hostOf(node);

const parentOf = (node: Element, ctx?: RuleContext): Element | null => {
  const slot = node.assignedSlot;

  if (slot) {
    return slot;
  }

  const parent = elementParent(node);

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
      next = parentOf(node, ctx);
      parents.set(node, next);

      if (
        next !== null &&
        next === elementParent(node) &&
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

  for (let node: Element | null = el; node; node = parentOf(node)) {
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

const inViewport = (rect: DOMRect): boolean =>
  rect.right > 0 &&
  rect.bottom > 0 &&
  rect.left < innerWidth &&
  rect.top < innerHeight &&
  rect.width > 0;

const clamp = (value: number, max: number): number =>
  Math.min(Math.max(value, EDGE), max - EDGE);

const pointClear = (
  el: Element,
  chain: Set<Element>,
  x: number,
  y: number,
  ctx: RuleContext
): boolean => {
  let sawText = false;

  for (const hit of DOC.elementsFromPoint(document, x, y)) {
    if (ctx.isOwn(hit)) {
      continue;
    }

    if (hit === el || el.contains(hit)) {
      sawText = true;

      if (hit !== el) {
        const layer = readLayer(hit, ctx);

        if (layer.bg.a > 0 || layer.image !== null) {
          return false;
        }
      }

      continue;
    }

    if (!chain.has(hit)) {
      return false;
    }

    if (readLayer(hit, ctx).bg.a >= 1) {
      break;
    }
  }

  return sawText;
};

const overlapFree = (
  el: Element,
  chain: Element[],
  rect: DOMRect,
  ctx: RuleContext
): boolean => {
  const set = new Set(chain);
  const y = clamp(rect.top + rect.height / 2, innerHeight);
  const xs = [
    rect.left + rect.width / 2,
    rect.left + PROBE,
    rect.right - PROBE,
  ].map((x) => clamp(x, innerWidth));

  return xs.every((x) => pointClear(el, set, x, y, ctx));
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
    return "the text has a shadow";
  }

  if (usesLinePseudos(ctx) && linePseudoColors(el, style)) {
    return "a ::first-line or ::first-letter rule changes the colour";
  }

  const stroke = style.webkitTextStrokeWidth;

  if (stroke && leadingNumber(stroke) > 0) {
    return "the text has a stroke";
  }

  if (isAriaHidden(el)) {
    return "the text is hidden from assistive tech and may be decorative";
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

      if (!intersects(rectOf(node, ctx), rect)) {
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

const walkChain = (
  chain: Element[],
  textRect: DOMRect,
  ctx: RuleContext
): Walked =>
  walkWith(chain, { node: null, rect: textRect, sized: false }, ctx) ?? {
    hidden: false,
    offscreen: false,
    opaque: false,
    reasons: [],
    wide: false,
  };

const isSkipped = (el: Element): boolean => {
  if (SKIP_TEXT.has(el.localName) || closestOf(el, "svg")) {
    return true;
  }

  if (isDisabled(el) || isInvisible(el)) {
    return true;
  }

  const label = closestOf(el, "label");

  return label instanceof HTMLLabelElement && label.control
    ? isDisabled(label.control)
    : false;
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
    rule: "contrast",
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
    return review("a wide-gamut colour is clipped to srgb before measuring");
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
  first: Text;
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

const sampleOf = (el: Element): Sample | null => {
  if (SKIP_TEXT.has(el.localName)) {
    return null;
  }

  const { first, text } = directText(el);

  if (!first || text.length < MIN_TEXT || privateUse(text)) {
    return null;
  }

  const style = styleOf(el);
  const size = leadingNumber(style.fontSize);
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
    ? "the page background depends on the colour scheme"
    : null);

const shown = (el: Element, text: TextBox): DOMRect | null => {
  const rect = boxOf(text);

  return rect === null || isSkipped(el) ? null : rect;
};

const checkWith = (el: Element, ctx: RuleContext): Finding | null => {
  const sample = sampleOf(el);

  if (!sample) {
    return null;
  }

  const text = TEXT_BOX;
  const chain = CHAIN;

  text.node = sample.first;
  text.rect = null;
  chain.length = 0;

  const sealed = chainInto(chain, el, ctx);

  readLayer(el, ctx, sample.style);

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
    return iconFont(sample) || shown(el, text) === null
      ? null
      : {
          data: { ...shapeOf(need, sample), ratio: "?" },
          reason,
          rule: "contrast",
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

  const shape = shapeOf(need, sample);
  const data: Data = {
    ...shape,
    bg: toCss(BACK_MIX),
    fg: toCss(TEXT_MIX),
    ratio: Math.floor(ratio * CENTS) / CENTS,
  };

  return verdict(
    { fg: sample.fg, size: sample.size, textRect, weight: shape.weight },
    ratio,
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

const confirm = (el: Element, ctx: RuleContext): boolean | null => {
  const { first } = directText(el);

  if (!first) {
    return false;
  }

  const textRect = textRectOf(first);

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

  return overlapFree(el, chainOf(el, ctx), textRect, ctx);
};

const measured = (issue: Issue): boolean =>
  issue.data?.ratio !== "?" && issue.data?.fg !== undefined;

const headline = (issue: Issue): string => {
  const need = issue.data?.need;

  return measured(issue)
    ? `contrast ${issue.data?.ratio}:1, needs ${need}:1`
    : `contrast can't be measured, needs ${need}:1`;
};

const value = (issue: Issue): string =>
  measured(issue) ? `${issue.data?.ratio}:1` : "contrast ?";

const hexOf = (css: string): string => {
  const parsed = parseColor(css);

  return parsed ? toHex(parsed.rgba) : css;
};

const fix = (issue: Issue): Fix => {
  if (!measured(issue)) {
    return { text: CONTRAST_HELP };
  }

  const suggestion = suggestColor(
    String(issue.data?.fg),
    String(issue.data?.bg),
    Number(issue.data?.need)
  );

  if (!suggestion) {
    return {
      text: "no text colour reaches the ratio on this background, change the background",
    };
  }

  return {
    code: `color: ${suggestion.css};`,
    swatch: suggestion.hex,
    text: `reaches ${suggestion.ratio}:1`,
  };
};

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
      `${data.ratio}:1, needs ${data.need}:1`,
      `${hexOf(fg)} on ${hexOf(bg)}, ${data.size}px ${data.weight}`,
    ],
  };
};

const contrast: Rule = {
  check,
  confirm,
  evidence,
  fix,
  headline,
  meta: {
    family: "contrast",
    help: CONTRAST_HELP,
    id: "contrast",
    label: "contrast",
    level: "aa",
    local: true,
    title: "text contrast is too low",
    wcag: "1.4.3",
  },
  scope: "element",
  value,
};

export {
  THRESHOLDS,
  canvasColor,
  chainOf,
  compose,
  contrast,
  evidence,
  fix,
  headline,
  inViewport,
  intersects,
  isLarge,
  overlapFree,
  value,
  verdict,
  walkChain,
};
