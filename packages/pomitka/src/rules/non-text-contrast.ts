import { accessibleName } from "../core/accname";
import { hasPrefix, hasSuffix } from "../core/affix";
import { roleOf } from "../core/aria";
import {
  TRANSPARENT,
  WHITE,
  contrastRatio,
  luminance,
  parseColor,
  ratioText,
  toCss,
  hexOf,
  blend,
  rgbaOf,
} from "../core/color";
import type { Rgba } from "../core/color";
import { besideVeils, mightBeCovered, outOfReach, veiled } from "../core/cover";
import type { Harmless } from "../core/cover";
import { rulesMatching } from "../core/css-index";
import type { Matched } from "../core/css-index";
import { DOC } from "../core/doc";
import {
  cutAway,
  isAriaHidden,
  isDisabled,
  isInert,
  isInvisible,
  looksOff,
  tagOf,
  visuallyHidden,
} from "../core/dom";
import {
  attrOf,
  checkVisibilityOf,
  closestOf,
  flatParentOf,
  hasAttrOf,
  holdsFlat,
  isTextNode,
  matchesOf,
  namedParentOf,
  parentOf,
} from "../core/el";
import { inertFilter, wordless, visibleShadow } from "../core/fills";
import { glassy } from "../core/glass";
import { styleAt } from "../core/held-page";
import { pageHost } from "../core/here";
import { hoverTainted } from "../core/hover";
import { stopTones, tilesWide } from "../core/hull";
import { drawsIcon, setInIcons } from "../core/icon-font";
import { PSEUDOS, SIDES, HUMAN_TEXT, WEB_PROTOCOLS } from "../core/keywords";
import { argsOfList } from "../core/layers";
import { contextOf, fontOf } from "../core/meter";
import { leadingNumber, pixelsOf } from "../core/number";
import {
  isGauge,
  beforeEither,
  paintsAbove,
  paintsBefore,
  paintsBetween,
} from "../core/order";
import { floorUnder, isSheer, plateUnder, underPlate } from "../core/plate";
import type { Floor } from "../core/plate";
import { prepareCssAndCover } from "../core/prepare";
import { mayHavePseudos } from "../core/pseudo";
import {
  COVERED_LINE,
  COVERED_REASON,
  MEDIA_REASON,
  ROUNDING_REASON,
  SCHEME_REASON,
  WIDE_REASON,
} from "../core/reasons";
import {
  flatInside,
  flatKids,
  flatNodes,
  flatWords,
  foundAcross,
  selectIn,
} from "../core/roots";
import { seatedIn, seatedPseudo } from "../core/seat";
import type { Seated } from "../core/seat";
import { note } from "../core/sheet";
import { standInOf } from "../core/stand-in";
import { suggestColor } from "../core/suggest";
import { capitalize, SVG_NS } from "../core/text";
import type {
  CardCopy,
  Data,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
  SheetRow,
} from "../types";
import {
  aloneLine,
  backgroundNote,
  canvasColor,
  chainOf,
  compose,
  hullLayers,
  DISABLED_CLASS,
  DISABLED_MARK,
  FAINT_REASON,
  INACTIVE_CLASS,
  PAGE_TAGS,
  barelyThere,
  throughFade,
  throughFaint,
  watchGrounds,
  unloadedUnder,
  svgMisses,
  IMAGE_REASON,
  linesAside,
  walkChain,
  soleFill,
  spreadOf,
  SHADOW_LENGTH,
  SHADOW_SPLIT,
} from "./contrast";
import type { Layers, Walked } from "./contrast";

type Kind = "box" | "switch" | "icon" | "mark" | "thumb" | "selected";

type Cue = { part: string; color: Rgba; ratio: number };

type Canvas = ReturnType<typeof canvasColor>;

type Scene = {
  canvas: Canvas;
  chain: Element[];
  layers: Layers;
  walked: Walked;
  outside: Rgba;
  reasons: string[];
};

type Paint = {
  color: Rgba | null;
  colors?: readonly Rgba[];
  reasons: string[];
  rim?: Rgba;
} | null;

type Look = {
  cues: Cue[];
  fill: Rgba;
  reasons: string[];
  inside: Rgba;
};

type Graphic = {
  el: Element;
  loose?: boolean;
  pseudo: "::before" | "::after" | null;
};

type Content =
  | { kind: "text" }
  | { kind: "other" }
  | { kind: "graphic"; graphic: Graphic }
  | { kind: "many"; graphics: readonly Graphic[] }
  | { kind: "empty" };

type Target = {
  el: Element;
  allowed: readonly Element[];
  owner: Element;
  visual: Element;
  plates?: readonly Element[];
};

const RULE_ID = "non-text-contrast";

const CORNERS = ["top-left", "top-right", "bottom-right", "bottom-left"];

const NEED = 3;

const MARGIN = 0.05;

const VISIBLE = 1.05;

const CENTS = 100;

const BOX_MIN = 8;

const BOX_MAX = 40;

const SQUARE = 1.35;

const SWITCH_WIDTH = 72;

const ICON_MIN = 4;

const MAX_NODES = 80;

const MAX_SHAPES = 64;

const MAX_DEPTH = 12;

const MAX_CHILDREN = 8;

const MAX_TABS = 24;

const HAIRLINE = 1;

const DASH_SLACK = 0.02;

const DASH_SPLIT = /[\s,]+/u;

const COLOR_STEP = 1.5 / 255;

const PRIVATE_FIRST = 0xe0_00;

const PRIVATE_LAST = 0xf8_ff;

const QUOTED = /^"(?<text>.*)"$/u;

const PLAIN_BORDERS = new Set(["solid", "dashed", "dotted", "double"]);

const SHADOW_COLOR: Readonly<RegExp> =
  /(?:rgba?|hsla?|color|oklch|oklab|lab|lch)\([^)]*\)|#[\da-f]+|transparent/iu;

const SHAPES =
  "path, circle, rect, ellipse, line, polyline, polygon, text, use, image";

const UNPAINTED =
  "defs, clipPath, mask, symbol, pattern, marker, linearGradient, radialGradient, filter";

const MEDIA = new Set([
  "img",
  "picture",
  "canvas",
  "video",
  "object",
  "embed",
  "iframe",
  "input",
  "math",
]);

const GROUPS: Record<string, string> = {
  radio: '[role="radiogroup"]',
  tab: '[role="tablist"]',
};

const ICON_ROLES = new Set(["button", "link"]);

const CHOICE_ROLES = new Set(["checkbox", "radio", "switch"]);

const LOGO = /(?:(?<!ana|cata|dia|ico)logo|Logo|LOGO)(?!ff(?![a-z])|ut)/u;

const BRAND = /brand/iu;

const BRAND_SLOT =
  /^(?:(?:app|footer|header|main|menu|nav|navbar|site)[-_]*)?brand$|__brand$/iu;

const LOGO_STRIP =
  /(?:(?<!no)[-_]|^)logos(?![a-z])|Logos(?![a-z])|(?:[-_]|^)logo[-_]?(?:carousel|cloud|grid|marquee|slider|strip|wall)(?![a-z])/u;

const SOCIAL = /social/iu;

const SOCIAL_DEPTH = 4;

const UNFINISHED =
  /^(?:|#|https?:(?:\/\/)?|javascript:\s*(?:void\s*\(?0\)?)?;?|mailto:|tel:)$/iu;

const LOGO_WIDTH = 48;

const WORDMARK_SHAPE = 2;

const WORDMARK_STROKES = 4;

const WORDMARK_WEIGHT: Readonly<Record<string, number>> = {
  image: WORDMARK_STROKES,
  text: WORDMARK_STROKES,
  use: WORDMARK_STROKES,
};

const DRAWN_PARTS =
  "path, rect, circle, ellipse, line, polyline, polygon, text, image, use";

const STRIP_DEPTH = 6;

const BRANDS =
  /\b(?:github|gitlab|twitter|x\.com|facebook|instagram|linkedin|youtube|discord|slack|tiktok|reddit|mastodon|bluesky|threads|dribbble|behance|figma|google|apple|microsoft|whatsapp|telegram|pinterest|twitch|spotify|medium|npm|vercel)\b/iu;

const DARK_CANVAS: Rgba = { a: 1, b: 18 / 255, g: 18 / 255, r: 18 / 255 };

const REASONS = {
  blend: "the icon blends with what is behind it",
  border: "the border style shades its own color",
  brand: "the icon may be a logo, which 1.4.11 exempts",
  children: "something inside the control also paints",
  colors: "the icon uses more than one color",
  context: "the icon color comes from context paint",
  disabled: "the control looks disabled, and inactive components are exempt",
  drawn: "nothing on the control itself draws it, a neighbor may",
  filter: "a filter changes the icon color",
  hairline: "the edge is thinner than a pixel",
  image: "the control has a background image",
  inside: "the edge stands out only against the control's own fill",
  mask: "a mask shapes the icon, it may change its colors",
  marker: "markers draw part of the icon",
  mark: "the check mark is faint against the box",
  paint: "the icon is painted with a gradient or pattern",
  pseudo: "a pseudo-element draws part of the control",
  rounding: ROUNDING_REASON,
  sample: "the fill may be a color to pick, which has to stay as it is",
  scheme: SCHEME_REASON,
  selected: "the selected item is marked only by a faint line or fill",
  shadow: "a soft shadow may outline the control",
  slider: "the slider thumb is hard to see",
  sprite: "the icon comes from a sprite, its colors may be set inside it",
  switch: "a switch is judged by its track and thumb together",
  translucent: "part of the icon is see-through",
  unparsed: "a color could not be read",
  wide: WIDE_REASON,
} as const;

const isWide = (value: string): boolean =>
  parseColor(value)?.outOfGamut ?? false;

const faded = (color: Rgba, opacity: number): Rgba => ({
  ...color,
  a: color.a * opacity,
});

const privateUse = (text: string): boolean => {
  const trimmed = text.trim();
  const code = trimmed.codePointAt(0) ?? 0;

  return (
    trimmed.length > 0 &&
    trimmed.length <= 2 &&
    code >= PRIVATE_FIRST &&
    code <= PRIVATE_LAST
  );
};

const DRAWN_SIGN =
  /^(?:[-+<>‹›«»×−←→↑↓⇐⇒⟨⟩≡⋮⋯…⌃⌄⌵▴▵▸▹▾▿◂◃△▲▽▼►◄☰✕✗✘❮❯➔➜➝⟵⟶⨉⨯]|<<|>>|\.\.\.)$/u;

const pseudoText = (el: Element, pseudo: "::before" | "::after"): string => {
  const { content } = getComputedStyle(el, pseudo);

  return QUOTED.exec(content)?.groups?.text ?? "";
};

const iconFontText = (el: Element, text: string, pseudo: string): boolean =>
  privateUse(text) || setInIcons(getComputedStyle(el, pseudo));

const setInPlace = (el: Element, style: CSSStyleDeclaration): boolean =>
  leadingNumber(style.fontSize) > 0 &&
  Math.abs(pixelsOf(style.textIndent)) < el.getBoundingClientRect().width / 2;

const drawnAt = (graphic: Graphic, seated: Seated): Graphic[] =>
  seated === "out" ? [] : [{ ...graphic, loose: seated === "unsure" }];

const wordsIn = (el: Element, ctx: RuleContext): Text | null =>
  flatNodes(el, ctx)
    .filter(isTextNode)
    .find((node) => node.data.trim() !== "") ?? null;

const drawnAlone = (
  el: Element,
  own: string,
  style: CSSStyleDeclaration,
  ctx: RuleContext
): boolean =>
  privateUse(own) ||
  DRAWN_SIGN.test(own.trim()) ||
  drawsIcon(wordsIn(el, ctx), style);

const seatedWords = (el: Element, ctx: RuleContext): Graphic[] => {
  const words = wordsIn(el, ctx);
  const ink = parseColor(getComputedStyle(el).webkitTextFillColor);

  if (words === null || ink?.rgba.a === 0) {
    return [];
  }

  const range = DOC.createRange(document);

  range.selectNodeContents(words);

  const glyph = range.getBoundingClientRect();
  const box = el.getBoundingClientRect();

  return glyph.width > 0
    ? drawnAt({ el, pseudo: null }, box.width > 0 ? seatedIn(glyph, box) : "in")
    : [];
};

const shownPseudo = (style: CSSStyleDeclaration): boolean =>
  style.display !== "none" &&
  style.visibility === "visible" &&
  style.opacity !== "0";

const pseudoGraphic = (el: Element): Graphic | "text" | null => {
  for (const pseudo of PSEUDOS) {
    const text = pseudoText(el, pseudo);

    if (text.trim() === "") {
      continue;
    }

    if (iconFontText(el, text, pseudo) || DRAWN_SIGN.test(text.trim())) {
      const style = getComputedStyle(el, pseudo);

      const [graphic] = shownPseudo(style)
        ? drawnAt({ el, pseudo }, seatedPseudo(el, style))
        : [];

      if (graphic !== undefined) {
        return graphic;
      }

      continue;
    }

    if (HUMAN_TEXT.test(text)) {
      return "text";
    }
  }

  return null;
};

const PLAIN_GRADIENT = /^(?:linear|radial|conic)-gradient\(/u;

const FULL_SIZE = new Set(["auto", "100%", "100% 100%", "cover"]);

const spreadsGradient = (
  style: CSSStyleDeclaration,
  image: string = style.backgroundImage
): boolean =>
  PLAIN_GRADIENT.test(image) &&
  !style.backgroundClip.includes("text") &&
  argsOfList(image).every((layer) => PLAIN_GRADIENT.test(layer)) &&
  (argsOfList(style.backgroundSize).every((size) =>
    FULL_SIZE.has(size.trim())
  ) ||
    argsOfList(image).every((_, index) => tilesWide(style, index)));

const inspect = (
  el: Element,
  control: Element,
  graphics: Graphic[],
  ctx: RuleContext
): "text" | "other" | "skip" | "descend" => {
  const boxless = el !== control && getComputedStyle(el).display === "contents";

  if (el !== control && !boxless && (isInvisible(el) || visuallyHidden(el))) {
    return "skip";
  }

  const tag = tagOf(el);

  if (tag === "svg") {
    graphics.push({ el, pseudo: null });

    return "skip";
  }

  const style = getComputedStyle(el);
  const image = style.backgroundImage;

  if (
    MEDIA.has(tag) ||
    (image !== "none" && !spreadsGradient(style, image)) ||
    (style.maskImage !== "" && style.maskImage !== "none")
  ) {
    return "other";
  }

  const own = flatWords(el, ctx);

  if (own.trim() !== "") {
    if (drawnAlone(el, own, style, ctx)) {
      graphics.push(...seatedWords(el, ctx));
    } else if (HUMAN_TEXT.test(own)) {
      return "text";
    }
  }

  const pseudo = mayHavePseudos(el, ctx) ? pseudoGraphic(el) : null;

  if (pseudo === "text") {
    return "text";
  }

  if (pseudo !== null) {
    graphics.push(pseudo);
  }

  return "descend";
};

const PLAIN_SHAPES = new Set([
  "circle",
  "ellipse",
  "line",
  "path",
  "polygon",
  "polyline",
  "rect",
]);

const SVG_FRAMES = new Set(["desc", "g", "metadata", "style", "title"]);

const clearPaint = (raw: string): boolean =>
  raw === "none" || parseColor(raw)?.rgba.a === 0;

const leavesNoMark = (part: Element): boolean => {
  if (SVG_FRAMES.has(part.localName) || closestOf(part, UNPAINTED) !== null) {
    return true;
  }

  if (!PLAIN_SHAPES.has(part.localName)) {
    return false;
  }

  const style = getComputedStyle(part);

  return (
    clearPaint(style.fill) &&
    clearPaint(style.stroke) &&
    MARKERS.every((name) => style.getPropertyValue(name) === "none")
  );
};

const drawsNothing = (svg: Element): boolean =>
  !paintsBox(getComputedStyle(svg)) &&
  [...svg.querySelectorAll("*")].every(leavesNoMark);

const SAME_BOX = 0.5;

const solidDrawing = (svg: Element, stop: Element): boolean => {
  for (let at: Element | null = svg; at && at !== stop; at = parentOf(at)) {
    const style = getComputedStyle(at);

    if (
      style.opacity !== "1" ||
      !inertFilter(style.filter) ||
      style.mixBlendMode !== "normal" ||
      style.clipPath !== "none" ||
      !["", "none"].includes(style.maskImage) ||
      (style.overflowX !== "visible" && at !== svg)
    ) {
      return false;
    }
  }

  return [...svg.querySelectorAll("*")].every((part) => {
    if (SVG_FRAMES.has(part.localName)) {
      return getComputedStyle(part).opacity === "1";
    }

    const style = getComputedStyle(part);

    return (
      PLAIN_SHAPES.has(part.localName) &&
      style.opacity === "1" &&
      style.fillOpacity === "1" &&
      style.clipPath === "none" &&
      ["", "none"].includes(style.maskImage) &&
      parseColor(style.fill)?.rgba.a === 1 &&
      clearPaint(style.stroke)
    );
  });
};

const hidesTwin = (over: Element, under: Element, stop: Element): boolean => {
  const a = over.getBoundingClientRect();
  const b = under.getBoundingClientRect();

  return (
    [
      a.left - b.left,
      a.top - b.top,
      a.right - b.right,
      a.bottom - b.bottom,
    ].every((gap) => Math.abs(gap) <= SAME_BOX) &&
    over.innerHTML === under.innerHTML &&
    attrOf(over, "viewBox") === attrOf(under, "viewBox") &&
    [...under.querySelectorAll("*")].every((part) =>
      clearPaint(getComputedStyle(part).stroke)
    ) &&
    solidDrawing(over, stop) &&
    paintsBefore(under, over)
  );
};

const shownDrawings = (
  graphics: readonly Graphic[],
  control: Element
): readonly Graphic[] => {
  const drawn = graphics.filter(
    ({ el }) => tagOf(el) !== "svg" || !drawsNothing(el)
  );

  if (drawn.length < 2 || drawn.some(({ el }) => tagOf(el) !== "svg")) {
    return drawn;
  }

  return drawn.filter(
    ({ el }) =>
      !drawn.some(
        (other) => other.el !== el && hidesTwin(other.el, el, control)
      )
  );
};

const isSign = ({ el, pseudo }: Graphic, ctx: RuleContext): boolean =>
  DRAWN_SIGN.test(
    (pseudo === null ? flatWords(el, ctx) : pseudoText(el, pseudo)).trim()
  );

const repaints = (el: Element): boolean =>
  ["::first-letter", "::first-line"].some(
    (name) => getComputedStyle(el, name).color !== getComputedStyle(el).color
  );

const contentOf = (control: Element, ctx: RuleContext): Content => {
  const graphics: Graphic[] = [];
  const queue: [Element, number][] = [[control, 0]];
  let seen = 0;
  let washedInside = false;

  for (let item = queue.shift(); item; item = queue.shift()) {
    const [el, depth] = item;

    seen += 1;

    if (seen > MAX_NODES || depth > MAX_DEPTH) {
      return { kind: "other" };
    }

    const found = inspect(el, control, graphics, ctx);

    if (found === "text" || found === "other") {
      return { kind: found };
    }

    if (found === "descend") {
      washedInside ||= getComputedStyle(el).backgroundImage !== "none";

      for (const child of flatKids(el, ctx)) {
        queue.push([child, depth + 1]);
      }
    }
  }

  const drawn =
    graphics.length > 1 ? shownDrawings(graphics, control) : graphics;

  if (drawn.length > 1) {
    return { graphics: drawn, kind: "many" };
  }

  const [graphic] = drawn;

  if (graphic) {
    if (isSign(graphic, ctx) && repaints(graphic.el)) {
      return { kind: "other" };
    }

    return { graphic, kind: "graphic" };
  }

  return { kind: washedInside ? "other" : "empty" };
};

const canvasesOf = (ctx: RuleContext): Canvas[] => {
  const canvas = canvasColor(ctx);

  return canvas.unknown
    ? [
        canvas,
        { color: DARK_CANVAS, dark: true, sheer: canvas.sheer, unknown: true },
      ]
    : [canvas];
};

const sceneOf = (
  el: Element,
  rect: DOMRect,
  ctx: RuleContext,
  canvas = canvasColor(ctx)
): Scene | null => {
  const chain = chainOf(el, ctx).slice(1);
  const walked = walkChain(chain, rect, ctx);

  if (walked.hidden) {
    return null;
  }

  const reasons = [...walked.reasons];

  if (walked.wide) {
    reasons.push(REASONS.wide);
  }

  if (!walked.opaque && canvas.unknown) {
    reasons.push(REASONS.scheme);
  }

  return {
    canvas,
    chain,
    layers: walked,
    outside: compose(chain, TRANSPARENT, canvas, ctx, walked).bg,
    reasons,
    walked,
  };
};

const paintOn = (scene: Scene, color: Rgba, ctx: RuleContext): Rgba =>
  compose(scene.chain, color, scene.canvas, ctx, scene.layers).fg;

const shadowParts = (raw: string) =>
  raw === "none"
    ? []
    : raw.split(SHADOW_SPLIT).map((part) => {
        const color = SHADOW_COLOR.exec(part)?.[0] ?? "";
        const [x = 0, y = 0, blur = 0, spread = 0] = (
          part.replace(color, "").match(SHADOW_LENGTH) ?? []
        ).map(leadingNumber);

        return {
          blur,
          color: rgbaOf(color === "" ? "currentcolor" : color),
          inset: part.includes("inset"),
          raw: color,
          spread,
          x,
          y,
        };
      });

type Painter = {
  scene: Scene;
  opacity: number;
  fill: Rgba;
  under: Rgba;
  inside: Rgba;
  cues: Cue[];
  reasons: string[];
  ctx: RuleContext;
};

const addCue = (painter: Painter, part: string, local: Rgba): void => {
  const { scene, inside } = painter;
  const painted = paintOn(scene, faded(local, painter.opacity), painter.ctx);
  const ratio = contrastRatio(painted, scene.outside);

  painter.cues.push({ color: painted, part, ratio });

  if (ratio < NEED && contrastRatio(painted, inside) >= NEED) {
    painter.reasons.push(REASONS.inside);
  }
};

const addBorder = (
  painter: Painter,
  style: CSSStyleDeclaration,
  side: (typeof SIDES)[number]
): void => {
  const width = leadingNumber(style.getPropertyValue(`border-${side}-width`));
  const kind = style.getPropertyValue(`border-${side}-style`);
  const raw = style.getPropertyValue(`border-${side}-color`);
  const color = rgbaOf(raw);

  if (!(width > 0) || kind === "none" || kind === "hidden") {
    return;
  }

  if (color === null) {
    painter.reasons.push(REASONS.unparsed);

    return;
  }

  if (color.a === 0) {
    return;
  }

  if (!PLAIN_BORDERS.has(kind)) {
    painter.reasons.push(REASONS.border);
  }

  if (width < HAIRLINE) {
    painter.reasons.push(REASONS.hairline);
  }

  if (isWide(raw)) {
    painter.reasons.push(REASONS.wide);
  }

  addCue(
    painter,
    "border",
    style.backgroundClip === "border-box" ? blend(color, painter.fill) : color
  );
};

type Layer = { color: Rgba; inset: boolean; ring: boolean; spread: number };

const MAX_LAYERS = 6;

const stack = (layers: readonly Layer[]): Rgba => {
  let color = TRANSPARENT;

  for (const layer of layers.toReversed()) {
    color = blend(layer.color, color);
  }

  return color;
};

const subsetsOf = (layers: readonly Layer[]): Layer[][] => {
  const subsets: Layer[][] = [[]];

  for (const layer of layers) {
    subsets.push(...subsets.map((subset) => [...subset, layer]));
  }

  return subsets;
};

const layersOf = (painter: Painter, style: CSSStyleDeclaration): Layer[] => {
  const layers: Layer[] = [];

  for (const shadow of shadowParts(style.boxShadow)) {
    if (shadow.color === null) {
      painter.reasons.push(REASONS.unparsed);
      continue;
    }

    if (
      shadow.color.a === 0 ||
      (shadow.x === 0 &&
        shadow.y === 0 &&
        shadow.blur === 0 &&
        shadow.spread <= 0)
    ) {
      continue;
    }

    if (isWide(shadow.raw)) {
      painter.reasons.push(REASONS.wide);
    }

    layers.push({
      color: shadow.color,
      inset: shadow.inset,
      ring:
        shadow.blur === 0 &&
        shadow.spread >= HAIRLINE &&
        Math.abs(shadow.x) < HAIRLINE &&
        Math.abs(shadow.y) < HAIRLINE,
      spread: shadow.spread,
    });
  }

  return layers;
};

const softReaches = (painter: Painter, group: readonly Layer[]): boolean =>
  group.length > MAX_LAYERS ||
  subsetsOf(group).some((subset) => {
    if (subset.every((layer) => layer.ring)) {
      return false;
    }

    const top = stack(subset);
    const locals =
      subset[0]?.inset === true
        ? [blend(top, painter.fill)]
        : [top, blend(top, painter.under)];

    return locals.some((local) => {
      const painted = paintOn(
        painter.scene,
        faded(local, painter.opacity),
        painter.ctx
      );

      return contrastRatio(painted, painter.scene.outside) >= NEED - MARGIN;
    });
  });

const addShadows = (painter: Painter, style: CSSStyleDeclaration): void => {
  const layers = layersOf(painter, style);

  for (const inset of [false, true]) {
    const group = layers.filter((layer) => layer.inset === inset);
    const rings = group.filter((layer) => layer.ring);

    for (const spread of new Set(rings.map((ring) => ring.spread))) {
      const top = stack(rings.filter((ring) => ring.spread >= spread));

      addCue(
        painter,
        inset ? "inset ring" : "ring",
        inset ? blend(top, painter.fill) : top
      );
    }

    if (rings.length < group.length && softReaches(painter, group)) {
      painter.reasons.push(REASONS.shadow);
    }
  }
};

const addOutline = (painter: Painter, style: CSSStyleDeclaration): void => {
  const outline = rgbaOf(style.outlineColor);

  if (
    style.outlineStyle !== "none" &&
    leadingNumber(style.outlineWidth) > 0 &&
    outline !== null &&
    outline.a > 0
  ) {
    addCue(painter, "outline", outline);
  }
};

const ROW_GRADIENT =
  /^linear-gradient\(to (?<side>right|left), (?<args>(?:[^()]|\([^()]*\))+)\)$/u;

const ROW_STOP = /^(?<color>.+) (?<at>-?\d+(?:\.\d+)?)%$/u;

const PERCENT = /^-?\d+(?:\.\d+)?%$/u;

const PIXELS = /^\d+(?:\.\d+)?px$/u;

type RowStop = { at: number; color: Rgba };

const rowStops = (args: string): RowStop[] | null => {
  const stops: RowStop[] = [];

  for (const raw of args.split(SHADOW_SPLIT)) {
    const groups = ROW_STOP.exec(raw.trim())?.groups;
    const color = parseColor(groups?.color ?? "");
    const at = Number(groups?.at ?? "") / 100;

    if (color === null || at < (stops.at(-1)?.at ?? 0)) {
      return null;
    }

    stops.push({ at, color: color.rgba });
  }

  return stops;
};

const shownSpan = (
  style: CSSStyleDeclaration
): readonly [number, number] | null => {
  const [size = "", tall] = style.backgroundSize.split(" ");
  const place = style.backgroundPosition.split(" ")[0] ?? "";
  const width = leadingNumber(style.width);

  if (
    !PIXELS.test(size) ||
    tall !== "100%" ||
    !PERCENT.test(place) ||
    style.backgroundRepeat !== "no-repeat" ||
    style.backgroundClip !== "border-box" ||
    style.backgroundBlendMode !== "normal" ||
    SIDES.some(
      (side) =>
        leadingNumber(style.getPropertyValue(`border-${side}-width`)) > 0 ||
        leadingNumber(style.getPropertyValue(`padding-${side}`)) > 0
    )
  ) {
    return null;
  }

  const wide = leadingNumber(size);
  const start = -(width - wide) * (leadingNumber(place) / 100);

  return width > 0 && start >= 0 && start + width <= wide
    ? [start / wide, (start + width) / wide]
    : null;
};

const slidFill = (style: CSSStyleDeclaration): Rgba | null => {
  const groups = ROW_GRADIENT.exec(style.backgroundImage)?.groups;
  const span = groups === undefined ? null : shownSpan(style);
  const stops = rowStops(groups?.args ?? "");

  if (span === null || stops === null || stops.length < 2) {
    return null;
  }

  const [from, to] =
    groups?.side === "left" ? [1 - span[1], 1 - span[0]] : span;
  const before = stops.findLast((stop) => stop.at <= from) ?? stops[0];
  const after = stops.find((stop) => stop.at >= to) ?? stops.at(-1);
  const met = stops.filter((stop) => stop.at > from && stop.at < to);
  const [first, ...others] = [before, ...met, after];

  return first !== undefined &&
    others.every(
      (stop) => stop !== undefined && toCss(stop.color) === toCss(first.color)
    )
    ? first.color
    : null;
};

const lookOf = (
  style: CSSStyleDeclaration,
  scene: Scene,
  opacity: number,
  ctx: RuleContext,
  under = TRANSPARENT
): Look => {
  const base = rgbaOf(style.backgroundColor);

  if (base === null) {
    return {
      cues: [],
      fill: under,
      inside: scene.outside,
      reasons: [REASONS.unparsed],
    };
  }

  const slid = slidFill(style);
  const own = slid === null ? base : blend(slid, base);
  const fill = blend(own, under);
  const inside = paintOn(scene, faded(fill, opacity), ctx);
  const painter: Painter = {
    ctx,
    cues: [],
    fill,
    inside,
    opacity,
    reasons: isWide(style.backgroundColor) ? [REASONS.wide] : [],
    scene,
    under,
  };

  if (own.a > 0) {
    painter.cues.push({
      color: inside,
      part: "fill",
      ratio: contrastRatio(inside, scene.outside),
    });
  }

  for (const side of SIDES) {
    addBorder(painter, style, side);
  }

  addOutline(painter, style);
  addShadows(painter, style);

  if (
    (style.backgroundImage !== "none" && slid === null) ||
    style.borderImageSource !== "none"
  ) {
    painter.reasons.push(REASONS.image);
  }

  return { cues: painter.cues, fill, inside, reasons: painter.reasons };
};

const washed = (
  look: Look,
  style: CSSStyleDeclaration,
  scene: Scene,
  opacity: number,
  ctx: RuleContext,
  under: Rgba
): Look => {
  const tones =
    look.reasons.includes(REASONS.image) &&
    style.borderImageSource === "none" &&
    style.backgroundBlendMode === "normal" &&
    style.backgroundClip !== "text" &&
    argsOfList(style.backgroundImage).length === 1
      ? stopTones(style.backgroundImage)
      : null;
  const own = rgbaOf(style.backgroundColor);

  if (tones === null || own === null) {
    return look;
  }

  const base = blend(own, under);

  const cues = tones.map((tone): Cue => {
    const color = paintOn(scene, faded(blend(tone, base), opacity), ctx);

    return {
      color,
      part: "fill",
      ratio: contrastRatio(color, scene.outside),
    };
  });

  return cues.some((cue) => cue.ratio > NEED - MARGIN)
    ? look
    : {
        ...look,
        cues: [...look.cues, ...cues],
        reasons: look.reasons.filter((reason) => reason !== REASONS.image),
      };
};

const strongest = <T extends { ratio: number }>(
  cues: readonly T[]
): T | null => {
  let top: T | null = null;

  for (const cue of cues) {
    if (top === null || cue.ratio > top.ratio) {
      top = cue;
    }
  }

  return top;
};

type Parts = {
  best: number;
  depth: number;
  outer: number;
  present: boolean;
  reasons: string[];
  sure: boolean;
  top: Cue | null;
  track: boolean;
};

const noParts = (): Parts => ({
  best: 0,
  depth: 0,
  outer: 0,
  present: false,
  reasons: [],
  sure: true,
  top: null,
  track: false,
});

const unfiltered = (style: CSSStyleDeclaration): boolean =>
  style.filter === "none" && style.mixBlendMode === "normal" && !glassy(style);

const addPart = (
  parts: Parts,
  drawn: Look,
  style: CSSStyleDeclaration,
  surface: Rgba
): void => {
  parts.present = true;
  parts.reasons.push(...drawn.reasons);
  parts.sure &&= drawn.reasons.length === 0 && unfiltered(style);

  for (const cue of drawn.cues) {
    parts.best = Math.max(parts.best, cue.ratio);
    parts.outer = Math.max(parts.outer, contrastRatio(cue.color, surface));
  }

  parts.top = strongest([...(parts.top ? [parts.top] : []), ...drawn.cues]);
};

const UNMOVED = ["transform", "translate", "rotate", "scale"] as const;

const drawnWhole = (style: CSSStyleDeclaration): boolean =>
  style.opacity === "1" &&
  style.clipPath === "none" &&
  (style.maskImage === "" || style.maskImage === "none") &&
  UNMOVED.every((name) => style[name] === "none") &&
  SIDES.every(
    (side) => leadingNumber(style.getPropertyValue(`margin-${side}`)) === 0
  );

const flowsInside = (host: Element, style: CSSStyleDeclaration): boolean => {
  const own = getComputedStyle(host);

  return (
    style.position === "static" &&
    style.float === "none" &&
    !paintsBox(own) &&
    leadingNumber(style.width) <= leadingNumber(own.width) &&
    leadingNumber(style.height) <= leadingNumber(own.height)
  );
};

const sitsInside = (host: Element, style: CSSStyleDeclaration): boolean =>
  drawnWhole(style) &&
  (flowsInside(host, style) ||
    (style.position === "absolute" &&
      getComputedStyle(host).position !== "static" &&
      SIDES.every((side) => leadingNumber(style.getPropertyValue(side)) >= 0)));

const HOST_SHARE = 0.75;

const fillsHost = (host: Element, style: CSSStyleDeclaration): boolean => {
  const { height, width } = getComputedStyle(host);

  return (
    leadingNumber(style.width) >= leadingNumber(width) * HOST_SHARE &&
    leadingNumber(style.height) >= leadingNumber(height) * HOST_SHARE
  );
};

const blankPseudo = (style: CSSStyleDeclaration): boolean =>
  style.opacity === "0" ||
  (style.content === '""' &&
    style.outlineStyle === "none" &&
    !paintsBox(style));

const onlyBefore = (
  host: Element,
  ctx: RuleContext
): CSSStyleDeclaration | null => {
  if (!mayHavePseudos(host, ctx)) {
    return null;
  }

  const [before, after] = PSEUDOS.map((pseudo) => {
    const style = getComputedStyle(host, pseudo);

    return style.content === "none" ||
      style.content === "normal" ||
      style.display === "none" ||
      (pseudo === "::after" && blankPseudo(style))
      ? null
      : style;
  });

  return before?.visibility === "visible" &&
    ["auto", "0"].includes(before.zIndex) &&
    after === null
    ? before
    : null;
};

const sheer = (style: CSSStyleDeclaration): boolean =>
  visibleShadow(style.boxShadow) ||
  [
    style.backgroundColor,
    ...SIDES.filter(
      (side) =>
        leadingNumber(style.getPropertyValue(`border-${side}-width`)) > 0
    ).map((side) => style.getPropertyValue(`border-${side}-color`)),
  ].some((raw) => {
    const color = rgbaOf(raw);

    return color === null || (color.a > 0 && color.a < 1);
  });

const pseudoLook = (
  el: Element,
  scene: Scene,
  look: Look,
  opacity: number,
  ctx: RuleContext,
  surface = scene.outside,
  strict = false
): Parts => {
  const parts = noParts();

  if (!mayHavePseudos(el, ctx)) {
    return parts;
  }

  let painted = 0;
  let mixes = false;

  for (const pseudo of PSEUDOS) {
    const style = getComputedStyle(el, pseudo);

    if (style.content === "none" || style.content === "normal") {
      continue;
    }

    if (style.display === "none" || style.visibility !== "visible") {
      continue;
    }

    const inner: Scene = { ...scene, outside: look.inside };
    const plain = lookOf(style, inner, opacity, ctx, look.fill);
    const drawn = strict
      ? plain
      : washed(plain, style, inner, opacity, ctx, look.fill);

    addPart(parts, drawn, style, surface);

    parts.sure &&= wordless(style) && (!strict || sitsInside(el, style));

    if (drawn.cues.length > 0) {
      painted += 1;
      mixes ||= sheer(style);
      parts.depth = 1;
    }
  }

  parts.sure &&= painted < 2 || !mixes;

  return parts;
};

const paintsBox = (style: CSSStyleDeclaration): boolean => {
  const fill = rgbaOf(style.backgroundColor);

  return (
    (fill !== null && fill.a > 0) ||
    style.backgroundImage !== "none" ||
    visibleShadow(style.boxShadow) ||
    SIDES.some(
      (side) =>
        leadingNumber(style.getPropertyValue(`border-${side}-width`)) > 0 &&
        style.getPropertyValue(`border-${side}-style`) !== "none"
    )
  );
};

const paintsSomething = (el: Element): boolean =>
  tagOf(el) === "svg" ? !drawsNothing(el) : paintsBox(getComputedStyle(el));

const paintsPseudo = (el: Element): boolean =>
  PSEUDOS.some((pseudo) => {
    const style = getComputedStyle(el, pseudo);

    return (
      style.content !== "none" &&
      style.content !== "normal" &&
      style.display !== "none" &&
      style.visibility === "visible" &&
      style.opacity !== "0" &&
      paintsBox(style)
    );
  });

const HOLD_SLACK = 1;

const holdsBox = (outer: DOMRect, inner: DOMRect): boolean =>
  inner.left >= outer.left - HOLD_SLACK &&
  inner.right <= outer.right + HOLD_SLACK;

const MAX_PARTS = 12;

const drawsPseudo = (el: Element, ctx: RuleContext): boolean =>
  mayHavePseudos(el, ctx) &&
  PSEUDOS.some((pseudo) => {
    const { content } = getComputedStyle(el, pseudo);

    return content !== "none" && content !== "normal";
  });

const hidesParts = (el: Element, ctx: RuleContext): boolean => {
  const parts = flatInside(el, ctx);

  return (
    parts.length > MAX_PARTS ||
    drawsPseudo(el, ctx) ||
    parts.some(
      (part) =>
        !isInvisible(part) &&
        (paintsSomething(part) ||
          MEDIA.has(tagOf(part)) ||
          flatWords(part, ctx).trim() !== "" ||
          drawsPseudo(part, ctx))
    )
  );
};

const blendsIn = (
  svg: Element,
  grounds: readonly Rgba[],
  ctx: RuleContext
): boolean => {
  const paint = svgPaint(svg, ctx);

  if (paint === null) {
    return true;
  }

  const { color, reasons } = paint;

  return (
    color !== null &&
    reasons.length === 0 &&
    grounds.every(
      (ground) => contrastRatio(blend(color, ground), ground) < NEED
    )
  );
};

const showsPseudo = (el: Element): boolean =>
  PSEUDOS.some((pseudo) => {
    const { content, display } = getComputedStyle(el, pseudo);

    return content !== "none" && content !== "normal" && display !== "none";
  });

const holdsWhole = (outer: DOMRect, inner: DOMRect): boolean =>
  holdsBox(outer, inner) &&
  inner.top >= outer.top - HOLD_SLACK &&
  inner.bottom <= outer.bottom + HOLD_SLACK;

const overlap = (a: DOMRect, b: DOMRect): boolean =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

const onlyShown = (wrapper: Element, ctx: RuleContext): Element | null => {
  const shown = [...flatKids(wrapper, ctx)].filter(
    (kid) => !isInvisible(kid) && !visuallyHidden(kid)
  );

  return shown.length === 1 ? (shown[0] ?? null) : null;
};

const standsAlone = (
  part: Element,
  host: Element,
  ctx: RuleContext
): boolean => {
  const rect = part.getBoundingClientRect();
  const parts = flatInside(host, ctx);

  return (
    parts.length <= MAX_PARTS &&
    parts.every(
      (other) =>
        other === part ||
        other.contains(part) ||
        isInvisible(other) ||
        visuallyHidden(other) ||
        !overlap(rect, other.getBoundingClientRect())
    )
  );
};

const wrappedPart = (
  wrapper: Element,
  host: Element,
  ctx: RuleContext
): Element | null => {
  const part = onlyShown(wrapper, ctx);
  const box = host.getBoundingClientRect();

  if (
    part === null ||
    tagOf(part) === "svg" ||
    !paintsSomething(part) ||
    !standsAlone(part, host, ctx)
  ) {
    return null;
  }

  const rect = part.getBoundingClientRect();

  return rect.width * 2 >= box.width &&
    rect.height * 2 >= box.height &&
    [wrapper, part].every((el) => {
      const style = getComputedStyle(el);

      return unfiltered(style) && drawnWhole(style) && !showsPseudo(el);
    }) &&
    [host, wrapper].every((el) => holdsWhole(el.getBoundingClientRect(), rect))
    ? part
    : null;
};

const childrenLook = (
  el: Element,
  look: Look,
  scene: Scene,
  opacity: number,
  ctx: RuleContext,
  {
    nested,
    surface,
    track,
  }: { nested: boolean; surface: Rgba; track: DOMRect | null }
): Parts => {
  const parts = noParts();
  let count = 0;

  for (const child of flatKids(el, ctx)) {
    count += 1;

    if (count > MAX_CHILDREN) {
      return { ...noParts(), present: true, sure: false };
    }

    if (isInvisible(child) || visuallyHidden(child)) {
      continue;
    }

    if (!paintsSomething(child)) {
      parts.sure &&= !hidesParts(child, ctx);

      if (track === null && !nested) {
        const part = wrappedPart(child, el, ctx);

        if (part !== null) {
          const { cues } = lookOf(
            getComputedStyle(part),
            { ...scene, outside: look.inside },
            opacity,
            ctx,
            look.fill
          );

          parts.best = Math.max(parts.best, ...cues.map(({ ratio }) => ratio));
        }
      }

      continue;
    }

    if (track !== null && !holdsBox(track, child.getBoundingClientRect())) {
      parts.sure = false;
      continue;
    }

    if (tagOf(child) === "svg") {
      if (!blendsIn(child, [look.inside, scene.outside], ctx)) {
        parts.present = true;
        parts.sure = false;
      }

      continue;
    }

    const style = getComputedStyle(child);
    const inner: Scene = { ...scene, outside: look.inside };
    const drawn = lookOf(style, inner, opacity, ctx, look.fill);
    const own = drawn.cues.length > 0 ? 1 : 0;

    addPart(parts, drawn, style, surface);

    if (!nested) {
      parts.sure &&= !hidesParts(child, ctx);
      parts.depth = Math.max(parts.depth, own);
      continue;
    }

    const deeper = childrenLook(child, drawn, inner, opacity, ctx, {
      nested: false,
      surface,
      track: child.getBoundingClientRect(),
    });

    const marks = pseudoLook(child, inner, drawn, opacity, ctx, surface);

    for (const part of [deeper, marks]) {
      parts.best = Math.max(parts.best, part.best);
      parts.outer = Math.max(parts.outer, part.outer);
      parts.reasons.push(...part.reasons);
      parts.sure &&= part.sure;
      parts.depth = Math.max(parts.depth, own + part.depth);
    }
  }

  return parts;
};

const shapeOf = (rect: DOMRect, role: string): Kind | null => {
  const { width, height } = rect;

  if (width < BOX_MIN || height < BOX_MIN) {
    return null;
  }

  const wide = width > height * SQUARE;

  if (role === "switch" || wide) {
    return width <= SWITCH_WIDTH && height <= BOX_MAX ? "switch" : null;
  }

  if (width > BOX_MAX || height > BOX_MAX || height > width * SQUARE) {
    return null;
  }

  return "box";
};

const opacityOf = (el: Element, stop: Element | null): number => {
  let opacity = 1;
  let depth = 0;

  for (
    let node: Element | null = el;
    node && node !== stop && depth < MAX_DEPTH;
    node = flatParentOf(node)
  ) {
    opacity *= Number(getComputedStyle(node).opacity);
    depth += 1;
  }

  return opacity;
};

const alikeColor = (a: Rgba, b: Rgba): boolean =>
  Math.abs(a.r - b.r) < COLOR_STEP &&
  Math.abs(a.g - b.g) < COLOR_STEP &&
  Math.abs(a.b - b.b) < COLOR_STEP &&
  Math.abs(a.a - b.a) < COLOR_STEP;

const addPaint = (
  raw: string,
  alpha: number,
  colors: Rgba[],
  reasons: string[]
): void => {
  if (raw === "none" || raw === "") {
    return;
  }

  if (raw.includes("url(")) {
    reasons.push(REASONS.paint);

    return;
  }

  if (hasPrefix(raw, "context")) {
    reasons.push(REASONS.context);

    return;
  }

  const color = rgbaOf(raw);

  if (color === null) {
    reasons.push(REASONS.unparsed);

    return;
  }

  const a = color.a * alpha;

  if (a === 0) {
    return;
  }

  if (a < 1) {
    reasons.push(REASONS.translucent);
  }

  if (isWide(raw)) {
    reasons.push(REASONS.wide);
  }

  const paint = { ...color, a };

  if (!colors.some((known) => alikeColor(known, paint))) {
    colors.push(paint);
  }
};

type Drawn = {
  shape: SVGGeometryElement | null;
  fill: boolean;
  stroke: boolean;
};

const SAMPLES = 48;

const MAX_OVERLAP = 0.2;

const shows = (raw: string, alpha: number): boolean =>
  raw !== "none" &&
  raw !== "" &&
  !raw.includes("url(") &&
  (rgbaOf(raw)?.a ?? 0) * alpha > 0;

const sameSpace = (shapes: readonly SVGGeometryElement[]): boolean => {
  const [first] = shapes;
  const base = first?.getCTM();

  return shapes.every((shape) => {
    const ctm = shape.getCTM();

    return (
      base !== null &&
      base !== undefined &&
      ctm !== null &&
      ctm.a === base.a &&
      ctm.b === base.b &&
      ctm.c === base.c &&
      ctm.d === base.d &&
      ctm.e === base.e &&
      ctm.f === base.f
    );
  });
};

const pointsOn = (shape: SVGGeometryElement, stroke: boolean): DOMPoint[] => {
  const points: DOMPoint[] = [];

  if (stroke) {
    const length = shape.getTotalLength();

    for (let step = 0; step < SAMPLES; step += 1) {
      points.push(shape.getPointAtLength((length * (step + 0.5)) / SAMPLES));
    }

    return points;
  }

  const box = shape.getBBox();
  const side = Math.ceil(Math.sqrt(SAMPLES));

  for (let row = 0; row < side; row += 1) {
    for (let col = 0; col < side; col += 1) {
      const point = new DOMPoint(
        box.x + (box.width * (col + 0.5)) / side,
        box.y + (box.height * (row + 0.5)) / side
      );

      if (shape.isPointInFill(point)) {
        points.push(point);
      }
    }
  }

  return points;
};

const hits = (other: Drawn, point: DOMPoint): boolean =>
  (other.fill && other.shape?.isPointInFill(point) === true) ||
  (other.stroke && other.shape?.isPointInStroke(point) === true);

const apart = (drawn: readonly Drawn[]): boolean => {
  const painted = drawn.filter((item) => item.fill || item.stroke);

  const shapes = painted.flatMap((item) => (item.shape ? [item.shape] : []));

  if (
    shapes.length !== painted.length ||
    painted.some((item) => item.fill && item.stroke) ||
    !sameSpace(shapes)
  ) {
    return false;
  }

  let total = 0;
  let shared = 0;

  for (const item of painted) {
    for (const point of item.shape ? pointsOn(item.shape, item.stroke) : []) {
      total += 1;

      if (painted.some((other) => other !== item && hits(other, point))) {
        shared += 1;
      }
    }
  }

  return total > 0 && shared / total <= MAX_OVERLAP;
};

type Styler = (el: Element, prop: string) => string | null;

type Ink = { colors: Rgba[]; reasons: string[]; drawn: Drawn[] };

type Budget = { shapes: number; uses: Set<Element>; split: boolean };

type Copy = { top: Element; styler: Styler; opacity: number };

type MaskKind = { fill: boolean; stroke: boolean } | null;

const MAX_USES = 3;

const INHERITED = [
  "color",
  "fill",
  "stroke",
  "fill-opacity",
  "stroke-opacity",
  "stroke-width",
  "visibility",
] as const;

const COLOR_PROPS = new Set(["color", "fill", "stroke"]);

const ANY_VALUE = /[^]/u;

const HIDING = /none|contents|var\(|inherit|initial|unset|revert/iu;

const RESTYLES: ReadonlyMap<string, RegExp> = new Map([
  ...[
    "color",
    "fill",
    "stroke",
    "fill-opacity",
    "stroke-opacity",
    "stroke-width",
    "visibility",
    "-webkit-mask-image",
    "filter",
    "mask",
    "mask-image",
    "mask-mode",
    "mask-type",
    "marker-end",
    "marker-mid",
    "marker-start",
    "mix-blend-mode",
    "opacity",
  ].map((name): [string, RegExp] => [name, ANY_VALUE]),
  ["display", HIDING],
]);

const SPRITE_TOPS = new Set([
  "symbol",
  "svg",
  "g",
  ...SHAPES.split(", ").filter((tag) => tag !== "image"),
]);

const MASK_PARTS = new Set([
  "g",
  "path",
  "circle",
  "rect",
  "ellipse",
  "line",
  "polyline",
  "polygon",
]);

const MASK_MODES = new Set(["", "match-source", "luminance"]);

const MARKERS = ["marker-start", "marker-mid", "marker-end"];

const DEFERS = /^(?:inherit|unset)$/iu;

const CURRENT = /^currentcolor$/iu;

const KEYWORD = /^(?:initial|revert|revert-layer)$/iu;

const LOCAL_REF = /^#(?<id>.+)$/su;

const LOCAL_URL = /^url\(\s*(?<quote>["']?)#(?<id>[^"')]+)\k<quote>\s*\)$/u;

const HEX = /^#(?<hex>[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/iu;

const WORD = /^[a-z]+$/iu;

const SENTINELS = ["#010203", "#040506"];

const PALETTE: { ctx: OffscreenCanvasRenderingContext2D | null | undefined } = {
  ctx: undefined,
};

const live: Styler = (el, prop) =>
  getComputedStyle(el).getPropertyValue(prop).trim();

const declaredOn = (el: Element, prop: string): string | null => {
  const inline =
    el instanceof SVGElement ? el.style.getPropertyValue(prop).trim() : "";
  const value = inline === "" ? (attrOf(el, prop)?.trim() ?? "") : inline;

  return value === "" ? null : value;
};

const paletteOf = (): OffscreenCanvasRenderingContext2D | null => {
  if (PALETTE.ctx === undefined) {
    PALETTE.ctx =
      typeof OffscreenCanvas === "function"
        ? new OffscreenCanvas(1, 1).getContext("2d")
        : null;
  }

  return PALETTE.ctx;
};

const hexColor = (hex: string): Rgba => {
  const digits = hex.length <= 4 ? hex.replace(/./gu, "$&$&") : hex;
  const byte = (at: number): number =>
    Number.parseInt(digits.slice(at, at + 2), 16) / 255;

  return {
    a: digits.length === 8 ? byte(6) : 1,
    b: byte(4),
    g: byte(2),
    r: byte(0),
  };
};

const namedColor = (word: string): string | null => {
  const palette = paletteOf();

  if (palette === null) {
    return null;
  }

  const seen = SENTINELS.map((sentinel) => {
    palette.fillStyle = sentinel;
    palette.fillStyle = word;

    return palette.fillStyle;
  });
  const [first] = seen;

  return first !== undefined && seen.every((item) => item === first)
    ? first
    : null;
};

const colorOf = (raw: string): Rgba | null => {
  const hex = HEX.exec(raw)?.groups?.hex;

  if (hex !== undefined) {
    return hexColor(hex);
  }

  const named = WORD.test(raw) ? namedColor(raw) : null;

  return rgbaOf(raw) ?? (named === null ? null : colorOf(named));
};

const canonical = (prop: string, raw: string): string | null => {
  const lower = raw.toLowerCase();

  if (
    !COLOR_PROPS.has(prop) ||
    lower === "none" ||
    hasPrefix(lower, "url(") ||
    hasPrefix(lower, "context") ||
    rgbaOf(raw) !== null
  ) {
    return raw;
  }

  const color = colorOf(raw);

  return color === null
    ? null
    : `rgba(${String(color.r * 255)}, ${String(color.g * 255)}, ${String(color.b * 255)}, ${String(color.a)})`;
};

const sameColorText = (a: string | null, b: string | null): boolean => {
  const first = a === null ? null : rgbaOf(a);
  const second = b === null ? null : rgbaOf(b);

  return first !== null && second !== null && alikeColor(first, second);
};

const UNCOPIED = new Set(["image", "foreignObject", "script", "feImage"]);

const copyable = (el: Element): boolean =>
  el.namespaceURI === SVG_NS &&
  !UNCOPIED.has(tagOf(el)) &&
  (tagOf(el) !== "use" ||
    hasPrefix(attrOf(el, "href") ?? attrOf(el, "xlink:href") ?? "#", "#"));

const twinsOf = (top: Element): Map<Element, Element> | null => {
  const inside = [...top.querySelectorAll("*")];

  if (!copyable(top) || !inside.every(copyable)) {
    return null;
  }

  const root = top.cloneNode(true);

  if (!(root instanceof Element)) {
    return null;
  }

  const copies = [...root.querySelectorAll("*")];

  return new Map([
    [top, root],
    ...inside.flatMap((el, index): [Element, Element][] => {
      const twin = copies[index];

      return twin === undefined ? [] : [[el, twin]];
    }),
  ]);
};

const twinOf = (
  el: Element,
  top: Element,
  ctx: RuleContext
): Element | undefined => {
  const all = ctx.pass(
    "non-text-contrast:twins",
    () => new Map<Element, Map<Element, Element> | null>()
  );
  let twins = all.get(top);

  if (twins === undefined) {
    twins = twinsOf(top);
    all.set(top, twins);
  }

  return twins?.get(el);
};

const agreed = (values: readonly string[]): string | null | undefined => {
  const [first] = values;

  if (first === undefined) {
    return null;
  }

  return values.every((item) => item.toLowerCase() === first.toLowerCase())
    ? first
    : undefined;
};

const declaredBy = (
  el: Element,
  prop: string,
  matched: readonly Matched[] | null
): string | null | undefined => {
  if (matched === null) {
    return undefined;
  }

  const inline =
    el instanceof SVGElement ? el.style.getPropertyValue(prop).trim() : "";
  const strong =
    el instanceof SVGElement && el.style.getPropertyPriority(prop) !== "";
  const important: string[] = [];
  const normal: string[] = [];

  for (const rule of matched) {
    const value = rule.style.getPropertyValue(prop).trim();

    if (value !== "" && !rule.exact) {
      return undefined;
    }

    if (value !== "" && rule.style.getPropertyPriority(prop) !== "") {
      important.push(value);
    } else if (value !== "") {
      normal.push(value);
    }
  }

  if (strong) {
    return inline;
  }

  if (important.length > 0) {
    return agreed(important);
  }

  if (inline !== "") {
    return inline;
  }

  return normal.length > 0 ? agreed(normal) : declaredOn(el, prop);
};

type Lookup = (el: Element, prop: string) => string | null | undefined;

const originalLookup =
  (ctx: RuleContext): Lookup =>
  (el, prop) =>
    declaredBy(el, prop, rulesMatching(el, RESTYLES, ctx));

const copyLookup =
  (top: Element, ctx: RuleContext): Lookup =>
  (el, prop) => {
    const twin = twinOf(el, top, ctx);

    return twin === undefined
      ? undefined
      : declaredBy(el, prop, rulesMatching(el, RESTYLES, ctx, twin));
  };

const paintsOther = (style: CSSStyleDeclaration): boolean =>
  [...RESTYLES].some(
    ([name, pattern]) =>
      !(INHERITED as readonly string[]).includes(name) &&
      pattern.test(style.getPropertyValue(name).trim()) &&
      style.getPropertyValue(name).trim() !== ""
  );

const copyUnsure = (el: Element, top: Element, ctx: RuleContext): boolean => {
  const twin = twinOf(el, top, ctx);

  if (twin === undefined) {
    return true;
  }

  const mine = rulesMatching(el, RESTYLES, ctx);
  const theirs = rulesMatching(el, RESTYLES, ctx, twin);

  if (mine === null || theirs === null) {
    return true;
  }

  const shared = new Set(
    mine
      .map((rule) => rule.style)
      .filter((style) => theirs.some((rule) => rule.style === style))
  );

  return [...mine, ...theirs].some(
    (rule) =>
      !rule.exact || (paintsOther(rule.style) && !shared.has(rule.style))
  );
};

const cloneStyler = (
  top: Element,
  base: (prop: string) => string | null,
  lookup: Lookup
): Styler => {
  const value: Styler = (el, prop) => {
    for (
      let node: Element | null = el;
      node !== null;
      node = node === top ? null : parentOf(node)
    ) {
      const own = lookup(node, prop);

      if (own === undefined) {
        return null;
      }

      if (
        own !== null &&
        !DEFERS.test(own) &&
        !(prop === "color" && CURRENT.test(own))
      ) {
        if (KEYWORD.test(own)) {
          return null;
        }

        return CURRENT.test(own) ? value(el, "color") : canonical(prop, own);
      }
    }

    const outer = base(prop);

    if (
      outer === null ||
      outer === "none" ||
      (prop !== "fill" && prop !== "stroke")
    ) {
      return outer;
    }

    return sameColorText(value(el, "color"), base("color")) ? outer : null;
  };

  return value;
};

const sameValue = (prop: string, a: string | null, b: string): boolean => {
  if (a === null) {
    return false;
  }

  if (a.toLowerCase() === b.toLowerCase()) {
    return true;
  }

  if (COLOR_PROPS.has(prop)) {
    const first = rgbaOf(a);
    const second = rgbaOf(b);

    return first !== null && second !== null && alikeColor(first, second);
  }

  return prop !== "visibility" && Number(a) === leadingNumber(b);
};

const restyled = (el: Element, top: Element, ctx: RuleContext): boolean => {
  const parent = flatParentOf(top);

  if (parent === null || copyUnsure(el, top, ctx)) {
    return true;
  }

  const outer = getComputedStyle(parent);
  const predict = cloneStyler(
    top,
    (prop) => outer.getPropertyValue(prop).trim(),
    originalLookup(ctx)
  );

  return INHERITED.some(
    (prop) => !sameValue(prop, predict(el, prop), live(el, prop) ?? "")
  );
};

const numberOf = (raw: string | null): number | null => {
  const value = raw === null ? Number.NaN : Number(raw);

  return Number.isFinite(value) ? value : null;
};

const paintShape = (
  shape: Element,
  styler: Styler,
  opacity: number,
  ink: Ink,
  masked: readonly Drawn[] | null
): boolean => {
  const fill = styler(shape, "fill");
  const stroke = styler(shape, "stroke");
  const fillOpacity = numberOf(styler(shape, "fill-opacity"));
  const strokeOpacity = numberOf(styler(shape, "stroke-opacity"));
  const width = styler(shape, "stroke-width");

  if (
    fill === null ||
    stroke === null ||
    fillOpacity === null ||
    strokeOpacity === null ||
    width === null
  ) {
    return false;
  }

  const fillAlpha = opacity * fillOpacity;
  const strokeAlpha = opacity * strokeOpacity;
  const stroked = leadingNumber(width) > 0;

  addPaint(fill, fillAlpha, ink.colors, ink.reasons);

  if (stroked) {
    addPaint(stroke, strokeAlpha, ink.colors, ink.reasons);
  }

  ink.drawn.push(
    ...(masked ?? [
      {
        fill: shows(fill, fillAlpha),
        shape: shape instanceof SVGGeometryElement ? shape : null,
        stroke: stroked && shows(stroke, strokeAlpha),
      },
    ])
  );

  return true;
};

const maskPaint = (
  raw: string | null,
  opacityRaw: string | null
): "white" | "none" | null => {
  const opacity = numberOf(opacityRaw);

  if (raw === "none") {
    return "none";
  }

  const color = raw === null ? null : rgbaOf(raw);

  if (color === null || opacity === null) {
    return null;
  }

  const alpha = color.a * opacity;
  const channels = [color.r, color.g, color.b];

  if (alpha === 0 || (alpha === 1 && channels.every((c) => c === 0))) {
    return "none";
  }

  return alpha === 1 && channels.every((c) => c === 1) ? "white" : null;
};

const maskKind = (part: Element, styler: Styler): MaskKind => {
  const fill = maskPaint(styler(part, "fill"), styler(part, "fill-opacity"));
  const width = styler(part, "stroke-width");
  const stroke =
    width !== null && leadingNumber(width) > 0
      ? maskPaint(styler(part, "stroke"), styler(part, "stroke-opacity"))
      : "none";

  if (
    fill === null ||
    stroke === null ||
    width === null ||
    styler(part, "visibility") !== "visible"
  ) {
    return null;
  }

  return { fill: fill === "white", stroke: stroke === "white" };
};

const maskOf = (shape: Element, ctx: RuleContext): Element | "none" | null => {
  const style = getComputedStyle(shape);
  const image = style.maskImage || "none";

  if (image === "none") {
    return "none";
  }

  const id = LOCAL_URL.exec(image)?.groups?.id;
  const mask = id === undefined ? null : ctx.byId(shape, id);

  return mask !== null &&
    tagOf(mask) === "mask" &&
    MASK_MODES.has(style.maskMode)
    ? mask
    : null;
};

const plainPart = (
  part: Element,
  top: Element | null,
  ctx: RuleContext
): boolean => {
  const style = getComputedStyle(part);

  return (
    MASK_PARTS.has(tagOf(part)) &&
    style.display !== "none" &&
    Number(style.opacity) === 1 &&
    style.filter === "none" &&
    maskOf(part, ctx) === "none" &&
    !(top !== null && copyUnsure(part, top, ctx))
  );
};

const agreedKind = (part: Element, stylers: readonly Styler[]): MaskKind => {
  const kinds = stylers.map((styler) => maskKind(part, styler));
  const [first] = kinds;

  return first !== null &&
    first !== undefined &&
    kinds.every(
      (kind) =>
        kind !== null &&
        kind.fill === first.fill &&
        kind.stroke === first.stroke
    )
    ? first
    : null;
};

const maskInk = (
  mask: Element,
  stylers: readonly Styler[],
  top: Element | null,
  ctx: RuleContext
): Drawn[] | null => {
  const parts = mask.querySelectorAll("*");
  const white: Drawn[] = [];

  if (
    !MASK_MODES.has(live(mask, "mask-type") ?? "") ||
    parts.length > MAX_SHAPES ||
    (top !== null && copyUnsure(mask, top, ctx))
  ) {
    return null;
  }

  for (const part of parts) {
    const kind = plainPart(part, top, ctx) ? agreedKind(part, stylers) : null;

    if (kind === null) {
      return null;
    }

    if (tagOf(part) !== "g" && (kind.fill || kind.stroke)) {
      white.push({
        fill: kind.fill,
        shape: part instanceof SVGGeometryElement ? part : null,
        stroke: kind.stroke,
      });
    }
  }

  return white.length > 0 ? white : null;
};

const maskImageOf = (el: Element): string => {
  const style = getComputedStyle(el);

  return style.maskImage || "none";
};

const maskedBetween = (el: Element, stop: Element | null): boolean => {
  for (
    let node = flatParentOf(el);
    node !== null && node !== stop;
    node = flatParentOf(node)
  ) {
    if (maskImageOf(node) !== "none") {
      return true;
    }
  }

  return false;
};

const targetOf = (use: Element, ctx: RuleContext): Element | null => {
  const href = attrOf(use, "href") ?? attrOf(use, "xlink:href") ?? "";
  const id = LOCAL_REF.exec(href)?.groups?.id;
  const target = id === undefined ? null : ctx.byId(use, id);

  return target instanceof SVGElement &&
    SPRITE_TOPS.has(tagOf(target)) &&
    !holdsFlat(target, use)
    ? target
    : null;
};

const insideUnpainted = (shape: Element, top: Element): boolean => {
  for (
    let node: Element | null = shape;
    node !== null && node !== top;
    node = parentOf(node)
  ) {
    if (matchesOf(node, UNPAINTED)) {
      return true;
    }
  }

  return false;
};

const chainUp = (shape: Element, top: Element): Element[] => {
  const chain: Element[] = [];

  for (
    let node: Element | null = shape;
    node !== null;
    node = node === top ? null : parentOf(node)
  ) {
    chain.push(node);
  }

  return chain;
};

const spriteInk = (
  use: Element,
  outer: Styler,
  opacity: number,
  ink: Ink,
  budget: Budget,
  ctx: RuleContext
): boolean => {
  const top = targetOf(use, ctx);

  if (top === null || budget.uses.has(top) || budget.uses.size >= MAX_USES) {
    return false;
  }

  budget.uses.add(top);

  const base = (prop: string): string | null => outer(use, prop);
  const asSymbol = cloneStyler(top, base, originalLookup(ctx));
  const asCopy = cloneStyler(top, base, copyLookup(top, ctx));

  const styler: Styler = (el, prop) => {
    const first = asSymbol(el, prop);
    const second = asCopy(el, prop);

    if (second !== null && sameValue(prop, first, second)) {
      return first;
    }

    budget.split ||= first !== null && second !== null;

    return null;
  };

  const shapes = [
    ...(matchesOf(top, SHAPES) ? [top] : []),
    ...top.querySelectorAll(SHAPES),
  ];

  for (const shape of shapes) {
    if (
      !insideUnpainted(shape, top) &&
      !copyInk(shape, { opacity, styler, top }, ink, budget, ctx)
    ) {
      return false;
    }
  }

  budget.uses.delete(top);

  return true;
};

const ancestry = (el: Element, stop: Element): Element[] => {
  const chain: Element[] = [];

  for (
    let node: Element | null = el;
    node !== null && node !== stop && chain.length < MAX_DEPTH;
    node = flatParentOf(node)
  ) {
    chain.push(node);
  }

  return chain;
};

const effectsOf = (chain: readonly Element[]): string[] => {
  const found = new Set<string>();

  for (const node of chain) {
    const style = getComputedStyle(node);

    if (style.filter !== "none") {
      found.add(REASONS.filter);
    }

    if (style.mixBlendMode !== "normal" && style.mixBlendMode !== "") {
      found.add(REASONS.blend);
    }

    if (
      MARKERS.some(
        (name) => (style.getPropertyValue(name).trim() || "none") !== "none"
      )
    ) {
      found.add(REASONS.marker);
    }
  }

  return [...found];
};

const copyInk = (
  shape: Element,
  copy: Copy,
  ink: Ink,
  budget: Budget,
  ctx: RuleContext
): boolean => {
  const { styler, top } = copy;
  const chain = chainUp(shape, top);
  const styles = chain.map((node) => getComputedStyle(node));
  const visibility = styler(shape, "visibility");

  budget.shapes += 1;

  if (
    visibility === null ||
    budget.shapes > MAX_SHAPES ||
    chain.some((node) => restyled(node, top, ctx)) ||
    chain.slice(1).some((node) => maskImageOf(node) !== "none")
  ) {
    return false;
  }

  ink.reasons.push(...effectsOf(chain));

  if (
    visibility !== "visible" ||
    styles.some((style) => style.display === "none")
  ) {
    return true;
  }

  const alpha = styles.reduce(
    (product, style) => product * Number(style.opacity),
    copy.opacity
  );
  const tag = tagOf(shape);
  const mask = maskOf(shape, ctx);
  const cloned = mask !== null && mask !== "none" && holdsFlat(top, mask);
  const masked =
    mask === null || mask === "none"
      ? null
      : maskInk(
          mask,
          cloned ? [live, styler] : [live],
          cloned ? top : null,
          ctx
        );

  if (
    tag === "image" ||
    mask === null ||
    (mask !== "none" && masked === null)
  ) {
    return false;
  }

  return tag === "use"
    ? spriteInk(shape, styler, alpha, ink, budget, ctx)
    : paintShape(shape, styler, alpha, ink, masked);
};

const liveMask = (
  shape: Element,
  svg: Element,
  ink: Ink,
  ctx: RuleContext
): Drawn[] | null => {
  const mask = maskOf(shape, ctx);
  const masked =
    mask === null || mask === "none" ? null : maskInk(mask, [live], null, ctx);

  if (
    mask === null ||
    (mask !== "none" && masked === null) ||
    maskedBetween(shape, svg)
  ) {
    ink.reasons.push(REASONS.mask);
  }

  return masked;
};

const mergeInk = (into: Ink, from: Ink): void => {
  for (const color of from.colors) {
    if (!into.colors.some((known) => alikeColor(known, color))) {
      into.colors.push(color);
    }
  }

  into.reasons.push(...from.reasons);
  into.drawn.push(...from.drawn);
};

const flattened = (shape: Element): boolean => {
  const { height, width } = shape.getBoundingClientRect();

  if (width > 0 || height > 0 || !(shape instanceof SVGGraphicsElement)) {
    return false;
  }

  const drawn = shape.getBBox();

  return drawn.width > 0 && drawn.height > 0;
};

const undrawn = (shape: Element): boolean => {
  if (!(shape instanceof SVGGeometryElement)) {
    return false;
  }

  const { strokeDasharray, strokeDashoffset, vectorEffect } =
    getComputedStyle(shape);
  const parts = strokeDasharray.split(DASH_SPLIT);

  if (
    strokeDasharray === "none" ||
    vectorEffect !== "none" ||
    strokeDashoffset.includes("%") ||
    parts.some((part) => part.includes("%"))
  ) {
    return false;
  }

  const once = parts.map(leadingNumber);
  const dashes = once.length % 2 === 0 ? once : [...once, ...once];
  let total = 0;

  for (const size of dashes) {
    total += size;
  }

  if (!(total > 0)) {
    return false;
  }

  const declared = leadingNumber(attrOf(shape, "pathLength") ?? "");
  const length = declared > 0 ? declared : shape.getTotalLength();
  const slack = length * DASH_SLACK;
  const offset = leadingNumber(strokeDashoffset) % total;
  const from = offset < 0 ? offset + total : offset;
  let start = 0;

  return dashes.some((size, index) => {
    const inside =
      index % 2 === 1 &&
      from >= start - slack &&
      from + length <= start + size + slack;

    start += size;

    return inside;
  });
};

const liveInk: Styler = (el, prop) =>
  prop === "stroke" && undrawn(el) ? "none" : live(el, prop);

const RIM_WIDTH = 1;

const RIM_SLACK = 0.1;

const rimmed = (drawn: readonly Drawn[], svg: Element): boolean => {
  const [only] = drawn;

  if (drawn.length !== 1 || !only?.shape || !only.fill || !only.stroke) {
    return false;
  }

  const { shape } = only;
  const m = shape.getScreenCTM();
  const { paintOrder, strokeDasharray, strokeWidth, vectorEffect } =
    getComputedStyle(shape);

  if (
    m === null ||
    strokeDasharray !== "none" ||
    vectorEffect !== "none" ||
    paintOrder !== "normal" ||
    svg.querySelector("use") !== null
  ) {
    return false;
  }

  const scale = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
  const half = leadingNumber(strokeWidth) / 2;
  const { height, width, x, y } = shape.getBBox();
  const port = svg.getBoundingClientRect();
  const around = getComputedStyle(svg);
  const spare =
    RIM_SLACK -
    Math.max(
      ...["top", "right", "bottom", "left"].map(
        (side) =>
          leadingNumber(around.getPropertyValue(`padding-${side}`)) +
          leadingNumber(around.getPropertyValue(`border-${side}-width`))
      )
    );
  const corners = [
    [x - half, y - half],
    [x + width + half, y - half],
    [x - half, y + height + half],
    [x + width + half, y + height + half],
  ] as const;

  return (
    half * 2 * scale >= RIM_WIDTH &&
    corners.every(([across, down]) => {
      const left = m.a * across + m.c * down + m.e;
      const top = m.b * across + m.d * down + m.f;

      return (
        left >= port.left - spare &&
        left <= port.right + spare &&
        top >= port.top - spare &&
        top <= port.bottom + spare
      );
    }) &&
    [svg, ...ancestry(shape, svg)].every((node) => {
      const { clipPath, maskImage } = getComputedStyle(node);

      return clipPath === "none" && (maskImage || "none") === "none";
    })
  );
};

const svgPaint = (svg: Element, ctx: RuleContext): Paint => {
  const ink: Ink = { colors: [], drawn: [], reasons: [] };
  const { colors, reasons, drawn } = ink;
  const shapes = svg.querySelectorAll(SHAPES);
  const budget: Budget = {
    shapes: shapes.length,
    split: false,
    uses: new Set(),
  };

  if (shapes.length > MAX_SHAPES) {
    return null;
  }

  for (const shape of shapes) {
    if (closestOf(shape, UNPAINTED) !== null) {
      continue;
    }

    const style = getComputedStyle(shape);

    if (
      style.display === "none" ||
      style.visibility !== "visible" ||
      flattened(shape)
    ) {
      continue;
    }

    const tag = tagOf(shape);

    if (tag === "image") {
      return null;
    }

    reasons.push(...effectsOf(ancestry(shape, svg)));

    const opacity = opacityOf(shape, svg);
    const masked = liveMask(shape, svg, ink, ctx);

    if (tag === "use") {
      const sprite: Ink = { colors: [], drawn: [], reasons: [] };

      if (spriteInk(shape, live, opacity, sprite, budget, ctx)) {
        mergeInk(ink, sprite);
      } else {
        reasons.push(REASONS.sprite);
        paintShape(shape, live, opacity, ink, null);
      }
    } else {
      paintShape(shape, liveInk, opacity, ink, masked);
    }
  }

  if (budget.split) {
    return { color: null, reasons: [REASONS.sprite] };
  }

  if (
    colors.length === 1 &&
    reasons.includes(REASONS.translucent) &&
    apart(drawn)
  ) {
    reasons.splice(
      0,
      reasons.length,
      ...reasons.filter((reason) => reason !== REASONS.translucent)
    );
  }

  if (colors.length > 1) {
    reasons.push(REASONS.colors);
  }

  const [color, rim] = colors;

  if (color === undefined) {
    return reasons.length > 0 ? { color: null, reasons } : null;
  }

  return rim !== undefined && reasons.length === 1 && rimmed(drawn, svg)
    ? { color, colors, reasons, rim }
    : { color, colors, reasons };
};

const sameColor = (a: Rgba, b: Rgba): boolean =>
  a.a === 1 && b.a === 1 && alikeColor(a, b);

const outlinedGlyph = (
  style: CSSStyleDeclaration,
  raw: string,
  fill: Rgba
): boolean => {
  if (
    leadingNumber(style.webkitTextStrokeWidth || "0") === 0 ||
    style.webkitTextStrokeColor === raw
  ) {
    return false;
  }

  const stroke = rgbaOf(style.webkitTextStrokeColor);

  return stroke === null || (stroke.a !== 0 && !sameColor(stroke, fill));
};

const fontPaint = (graphic: Graphic): Paint => {
  const style = getComputedStyle(graphic.el, graphic.pseudo);
  const raw = style.webkitTextFillColor || style.color;
  const color = rgbaOf(raw);

  if (color === null) {
    return null;
  }

  const reasons: string[] = [];

  if (color.a < 1) {
    reasons.push(REASONS.translucent);
  }

  if (isWide(raw)) {
    reasons.push(REASONS.wide);
  }

  if (visibleShadow(style.textShadow)) {
    reasons.push(REASONS.shadow);
  }

  if (outlinedGlyph(style, raw, color)) {
    reasons.push(REASONS.colors);
  }

  return color.a === 0 ? null : { color, reasons };
};

const paintOf = (graphic: Graphic, ctx: RuleContext): Paint =>
  graphic.pseudo === null && tagOf(graphic.el) === "svg"
    ? svgPaint(graphic.el, ctx)
    : fontPaint(graphic);

const measured = (
  kind: Kind,
  fg: Rgba,
  bg: Rgba,
  ratio: number,
  part: string
): Data => ({
  bg: toCss(bg),
  fg: toCss(fg),
  kind,
  need: NEED,
  part,
  ratio: Math.floor(ratio * CENTS) / CENTS,
});

const review = (reason: string, data: Data): Finding => ({
  data,
  reason,
  rule: RULE_ID,
  tier: "review",
});

const wordlessNode = (node: Element): boolean =>
  [...node.childNodes].every(
    (child) => !isTextNode(child) || (child.nodeValue ?? "").trim() === ""
  );

const flatBox = (node: Element, style: CSSStyleDeclaration): boolean =>
  style.backgroundImage === "none" &&
  style.opacity === "1" &&
  style.filter === "none" &&
  style.mixBlendMode === "normal" &&
  (style.maskImage === "" || style.maskImage === "none") &&
  (style.backdropFilter ?? "none") === "none" &&
  !visibleShadow(style.boxShadow) &&
  style.outlineStyle === "none" &&
  style.clipPath === "none" &&
  style.transform === "none" &&
  style.translate === "none" &&
  style.rotate === "none" &&
  style.scale === "none" &&
  wordlessNode(node) &&
  PSEUDOS.every((pseudo) => getComputedStyle(node, pseudo).content === "none");

const insideBorders = (
  node: Element,
  style: CSSStyleDeclaration,
  rect: DOMRect
): boolean => {
  const box = node.getBoundingClientRect();
  const [top = 0, right = 0, bottom = 0, left = 0] = SIDES.map((side) =>
    leadingNumber(style.getPropertyValue(`border-${side}-width`))
  );
  const round = Math.max(
    ...CORNERS.map((corner) => {
      const radius = style.getPropertyValue(`border-${corner}-radius`);

      return radius.split(" ").every((part) => hasSuffix(part, "px"))
        ? Math.max(...radius.split(" ").map(leadingNumber))
        : Number.POSITIVE_INFINITY;
    })
  );

  return (
    rect.left >= box.left + Math.max(left, round) &&
    rect.right <= box.right - Math.max(right, round) &&
    rect.top >= box.top + Math.max(top, round) &&
    rect.bottom <= box.bottom - Math.max(bottom, round)
  );
};

const borderless = (style: CSSStyleDeclaration): boolean =>
  SIDES.every(
    (side) =>
      leadingNumber(style.getPropertyValue(`border-${side}-width`)) === 0
  );

const CONTROLS: ReadonlySet<string> = new Set(["input", "select", "textarea"]);

const STILL_OVERFLOW: ReadonlySet<string> = new Set([
  "clip",
  "hidden",
  "visible",
]);

const paintsNothing = (node: Element, style: CSSStyleDeclaration): boolean =>
  borderless(style) &&
  style.borderImageSource === "none" &&
  (style.display !== "list-item" ||
    (style.listStyleType === "none" && style.listStyleImage === "none")) &&
  style.columnRuleStyle === "none" &&
  STILL_OVERFLOW.has(style.overflowX) &&
  STILL_OVERFLOW.has(style.overflowY) &&
  node instanceof HTMLElement &&
  node.shadowRoot === null &&
  !CONTROLS.has(tagOf(node));

type GroundsUnder = (node: Element) => readonly Rgba[];

const branchBeside = (el: Element, node: Element): Element => {
  let branch = el;

  for (
    let up = flatParentOf(el);
    up !== null && !holdsFlat(up, node);
    up = flatParentOf(up)
  ) {
    branch = up;
  }

  return branch;
};

const paintsPlain = (node: Element, branch: Element): boolean => {
  const parent = flatParentOf(branch);

  for (
    let up: Element | null = node;
    up !== null && up !== parent;
    up = flatParentOf(up)
  ) {
    const { filter, mixBlendMode } = getComputedStyle(up);

    if (mixBlendMode !== "normal" || !inertFilter(filter)) {
      return false;
    }
  }

  return true;
};

const coatless = ({
  backgroundColor,
  backgroundImage,
  boxShadow,
}: CSSStyleDeclaration): boolean =>
  backgroundImage === "none" &&
  boxShadow === "none" &&
  parseColor(backgroundColor)?.rgba.a === 0;

const paintsNone = (el: Element, branch: Element): boolean => {
  for (
    let up: Element | null = el;
    up !== null && holdsFlat(branch, up);
    up = flatParentOf(up)
  ) {
    const at = up;

    if (
      !coatless(getComputedStyle(at)) ||
      !PSEUDOS.every((name) => {
        const style = getComputedStyle(at, name);

        return style.content === "none" || coatless(style);
      })
    ) {
      return false;
    }
  }

  return true;
};

const inClearGroups = (branch: Element): boolean => {
  for (let up = flatParentOf(branch); up !== null; up = flatParentOf(up)) {
    if (getComputedStyle(up).opacity !== "1") {
      return false;
    }
  }

  return true;
};

const groundsOf = (
  el: Element,
  back: Rgba,
  rect: DOMRect,
  ctx: RuleContext
): GroundsUnder => {
  const known = new Map<Element, readonly Rgba[]>();

  const around = (branch: Element): readonly Rgba[] => {
    const scene = inClearGroups(branch) ? sceneOf(branch, rect, ctx) : null;

    return scene !== null &&
      scene.reasons.length === 0 &&
      scene.walked.maybe.length === 0
      ? [scene.outside]
      : [];
  };

  return (node) => {
    const branch = branchBeside(el, node);
    const bare = paintsNone(el, branch);

    if (
      holdsFlat(el, node) ||
      !paintsPlain(node, branch) ||
      (paintsAbove(node, branch) && !bare)
    ) {
      return [];
    }

    const found = known.get(branch) ?? around(branch);

    known.set(branch, found);

    return bare && inClearGroups(branch) ? [back, ...found] : found;
  };
};

const paintsAlike = (
  {
    el,
    node,
    rect,
    style,
  }: { el: Element; node: Element; rect: DOMRect; style: CSSStyleDeclaration },
  bg: { outOfGamut: boolean; rgba: Rgba },
  groundsUnder: GroundsUnder,
  away: boolean
): boolean => {
  const clear = bg.rgba.a === 0 && !away;

  const matches = (): boolean =>
    groundsUnder(node).some((ground) => sameColor(bg.rgba, ground));

  return (
    (clear && paintsNothing(node, style)) ||
    (insideBorders(node, style, rect) &&
      (clear || (!bg.outOfGamut && !paintsAbove(node, el) && matches())))
  );
};

const sameBackUnder =
  (
    el: Element,
    groundsUnder: GroundsUnder,
    { plates, rect }: { plates: readonly Element[]; rect: DOMRect },
    ctx: RuleContext
  ): Harmless =>
  (node, style, shadow, away, spill, at) => {
    if (plates.some((plate) => underPlate(node, style, plate))) {
      return true;
    }

    if (
      !shadow &&
      !away &&
      spill === undefined &&
      at === undefined &&
      STILL_OVERFLOW.has(style.overflowX) &&
      STILL_OVERFLOW.has(style.overflowY) &&
      linesAside(node, style, el, rect, ctx)
    ) {
      return true;
    }

    if (tagOf(node) === "svg") {
      return !shadow && !away && svgMisses(node, el, rect, ctx);
    }

    const bg = parseColor(style.backgroundColor);

    if (
      shadow ||
      spill !== undefined ||
      bg === null ||
      MEDIA.has(tagOf(node)) ||
      isGauge(node) ||
      !flatBox(node, style)
    ) {
      return false;
    }

    return paintsAlike(
      { el, node, rect: at ?? rect, style },
      bg,
      groundsUnder,
      away
    );
  };

const SPACES = /\s+/u;

const TOGGLE =
  'input[type="checkbox" i], input[type="radio" i], [role="checkbox" i], [role="radio" i], [role="switch" i], [role="tab" i], [aria-checked], [aria-expanded], [aria-pressed], [aria-selected]';

const marksDisabled = (node: Element, toggles: boolean): boolean =>
  matchesOf(node, DISABLED_MARK) ||
  (attrOf(node, "class") ?? "")
    .split(SPACES)
    .some(
      (token) =>
        DISABLED_CLASS.test(token) && !(toggles && INACTIVE_CLASS.test(token))
    );

const OFF_WIDGET = ".disabled, .is-disabled, .ui-state-disabled";

const WIDGET_DEPTH = 3;

const inOffWidget = (el: Element): boolean => {
  let node = namedParentOf(el);

  for (let depth = 0; node !== null && depth < WIDGET_DEPTH; depth += 1) {
    if (PAGE_TAGS.has(node.localName)) {
      return false;
    }

    if (matchesOf(node, OFF_WIDGET)) {
      return true;
    }

    node = namedParentOf(node);
  }

  return false;
};

const wrapsOnly = (outer: Element, inner: Element, ctx: RuleContext): boolean =>
  ctx.shadowRootOf(outer) === inner.getRootNode() ||
  outer.childElementCount === 1;

const looksDisabled = (
  el: Element,
  toggles: boolean,
  ctx: RuleContext
): boolean => {
  let node: Element | null = el;

  while (node !== null && !PAGE_TAGS.has(node.localName)) {
    if (marksDisabled(node, toggles)) {
      return true;
    }

    const parent: Element | null = namedParentOf(node);

    node = parent !== null && wrapsOnly(parent, node, ctx) ? parent : null;
  }

  return false;
};

const decide = (
  target: Target,
  rect: DOMRect,
  measure: {
    back: Rgba;
    reasons: readonly string[];
    ratio: number;
    data: Data;
  },
  ctx: RuleContext
): Finding | null => {
  const { back, data, ratio, reasons } = measure;
  const [reason] = reasons;

  if (outOfReach(target.el, rect)) {
    return null;
  }

  const { owner, visual } = target;
  const toggles = matchesOf(owner, TOGGLE);

  if (
    looksDisabled(owner, toggles, ctx) ||
    looksDisabled(visual, toggles, ctx) ||
    inOffWidget(owner) ||
    looksOff(target.el)
  ) {
    return review(REASONS.disabled, data);
  }

  if (reason !== undefined) {
    return review(reason, data);
  }

  if (ratio > NEED - MARGIN) {
    return review(REASONS.rounding, data);
  }

  if (
    mightBeCovered(
      target.el,
      rect,
      ctx,
      target.allowed,
      sameBackUnder(
        target.el,
        groundsOf(target.el, back, rect, ctx),
        { plates: target.plates ?? [], rect },
        ctx
      )
    )
  ) {
    return review(COVERED_REASON, data);
  }

  return unloadedUnder(target.el, rect, ctx)
    ? review(MEDIA_REASON, data)
    : { data, rule: RULE_ID, tier: "certain" };
};

const isHome = (control: Element): boolean => {
  if (!(control instanceof HTMLAnchorElement) || control.href === "") {
    return false;
  }

  try {
    const url = new URL(control.href);
    const own = (DOC.defaultView(control.ownerDocument) ?? globalThis).origin;
    const origin = own === "null" ? new URL(control.baseURI).origin : own;

    return (
      url.origin === origin &&
      (url.pathname === "/" || url.pathname === "") &&
      url.hash === ""
    );
  } catch {
    return false;
  }
};

const COLOR_CLASS =
  /(?:^|:)!?-?(?:accent|bg|border|btn|button|caret|decoration|divide|fill|from|outline|ring|shadow|stroke|text|to|via)-/iu;

const namedBy = (node: Element, words: RegExp): boolean =>
  ["id", "aria-label"].some((name) => words.test(attrOf(node, name) ?? ""));

const tokensOf = (node: Element): string[] =>
  (attrOf(node, "class") ?? "").split(SPACES);

const namesLogo = (node: Element): boolean =>
  namedBy(node, LOGO) || tokensOf(node).some((token) => LOGO.test(token));

const namesBrand = (node: Element, words: RegExp): boolean =>
  namedBy(node, words) ||
  tokensOf(node).some((token) => words.test(token) && !COLOR_CLASS.test(token));

const tintsBrand = (control: Element, graphic: Element): boolean =>
  control instanceof HTMLAnchorElement &&
  [control, graphic].some((node) =>
    tokensOf(node).some((token) => BRAND.test(token))
  );

const inLogoStrip = (control: Element): boolean => {
  if (!(control instanceof HTMLAnchorElement)) {
    return false;
  }

  let at = namedParentOf(control);

  for (let step = 0; at && step < STRIP_DEPTH; step += 1) {
    if (at === DOC.body(document)) {
      return false;
    }

    if (tokensOf(at).some((token) => LOGO_STRIP.test(token))) {
      return true;
    }

    at = namedParentOf(at);
  }

  return false;
};

const logoLike = (control: Element, graphic: Element): boolean => {
  if (
    isHome(control) ||
    [control, graphic].some(
      (node) => namesLogo(node) || namesBrand(node, BRAND)
    )
  ) {
    return true;
  }

  let at = flatParentOf(graphic);

  while (at !== null && at !== control && at !== DOC.body(document)) {
    if (namesLogo(at) || namesBrand(at, BRAND_SLOT)) {
      return true;
    }

    at = flatParentOf(at);
  }

  return (
    inLogoStrip(control) && graphic.getBoundingClientRect().width >= LOGO_WIDTH
  );
};

const SHARED_LABELS: ReadonlySet<string> = new Set(
  "ac co com edu go gob gouv gov mil ne net or org".split(" ")
);

const LOOPBACK = /(?:^|\.)localhost$|^127\.|^\[::1\]$/u;

const NUMERIC_HOST = /^\[|^[\d.]+$/u;

const siteOf = (hostname: string): string => {
  if (LOOPBACK.test(hostname)) {
    return "localhost";
  }

  if (NUMERIC_HOST.test(hostname)) {
    return hostname;
  }

  const labels = hostname.split(".");
  const [second = "", top = ""] = labels.slice(-2);
  const shared = top.length === 2 && SHARED_LABELS.has(second);

  return labels.slice(shared ? -3 : -2).join(".");
};

const isOtherSite = (control: Element): boolean => {
  if (!(control instanceof HTMLAnchorElement)) {
    return false;
  }

  const { hostname, pathname, protocol, search } = control;
  const own = pageHost();

  return (
    WEB_PROTOCOLS.has(protocol) &&
    hostname !== own &&
    (siteOf(hostname) !== siteOf(own) || (pathname === "/" && search === ""))
  );
};

const covers = (outer: DOMRect, inner: DOMRect): boolean =>
  outer.left <= inner.left &&
  outer.right >= inner.right &&
  outer.top <= inner.top &&
  outer.bottom >= inner.bottom;

const overlaps = (a: DOMRect, b: DOMRect): boolean =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

const clipsBox = (style: CSSStyleDeclaration): boolean =>
  style.display !== "contents" &&
  style.display !== "inline" &&
  (style.overflowX !== "visible" || style.overflowY !== "visible");

const alters = (style: CSSStyleDeclaration): boolean =>
  style.opacity !== "1" ||
  !inertFilter(style.filter) ||
  style.mixBlendMode !== "normal" ||
  style.clipPath !== "none" ||
  !["", "none"].includes(style.maskImage);

const shownIn = (
  node: Element,
  control: Element,
  rect: DOMRect
): "cut" | "mixed" | "whole" => {
  let free = false;
  let state: "mixed" | "whole" = "whole";

  for (let at: Element | null = node; at && at !== control;) {
    const style = styleAt(at);
    const box = at.getBoundingClientRect();

    if (at !== node && clipsBox(style) && !covers(box, rect)) {
      if (!free && !overlaps(box, rect)) {
        return "cut";
      }

      state = "mixed";
    }

    state = alters(style) ? "mixed" : state;
    free ||= style.position === "absolute" || style.position === "fixed";
    at = flatParentOf(at);
  }

  return state;
};

const flatFill = (node: Element, rect: DOMRect): Rgba | null => {
  const style = getComputedStyle(node);
  const color = parseColor(style.backgroundColor);

  return color !== null &&
    !color.outOfGamut &&
    color.rgba.a === 1 &&
    style.backgroundImage === "none" &&
    covers(node.getBoundingClientRect(), rect)
    ? color.rgba
    : null;
};

const faceOver = (
  control: Element,
  icon: Element,
  rect: DOMRect,
  faces: readonly Element[]
): "over" | "part" | "under" => {
  let where: "over" | "part" | "under" = "over";

  for (
    let at = flatParentOf(icon);
    at !== null && at !== control;
    at = flatParentOf(at)
  ) {
    const holder = at;

    if (alters(getComputedStyle(holder)) || paintsPseudo(holder)) {
      where = "part";
    } else if (paintsSomething(holder)) {
      if (
        flatFill(holder, rect) !== null &&
        faces.every((face) => paintsBefore(face, holder))
      ) {
        return "under";
      }

      where = "part";
    }
  }

  return where;
};

const paintsBeside = (
  node: Element,
  icon: Element,
  control: Element
): boolean =>
  (paintsSomething(node) || paintsPseudo(node)) &&
  !(
    tagOf(node) === "svg" &&
    tagOf(icon) === "svg" &&
    hidesTwin(icon, node, control)
  );

const faceUnder = (
  control: Element,
  icon: Element,
  rect: DOMRect,
  ctx: RuleContext
): Rgba | "unknown" | null => {
  const faces: Element[] = [];
  const mixed = new Set<Element>();

  for (const node of flatInside(control, ctx)) {
    if (
      holdsFlat(node, icon) ||
      holdsFlat(icon, node) ||
      isInvisible(node) ||
      !paintsBeside(node, icon, control)
    ) {
      continue;
    }

    const shown = overlaps(node.getBoundingClientRect(), rect)
      ? shownIn(node, control, rect)
      : "cut";

    if (shown === "cut") {
      continue;
    }

    faces.push(node);

    if (
      shown === "mixed" ||
      flatFill(node, rect) === null ||
      paintsPseudo(node) ||
      !paintsBetween(node, icon, control)
    ) {
      mixed.add(node);
    }
  }

  const place =
    faces.length === 0 ? "under" : faceOver(control, icon, rect, faces);

  if (place === "under") {
    return null;
  }

  const [top] = faces.toSorted((a, b) => (paintsBefore(a, b) ? 1 : -1));

  return top === undefined || mixed.has(top) || place === "part"
    ? "unknown"
    : flatFill(top, rect);
};

const unfinished = (control: HTMLAnchorElement): boolean =>
  UNFINISHED.test(attrOf(control, "href")?.trim() ?? "none");

const inSocialRow = (control: Element): boolean => {
  if (!(control instanceof HTMLAnchorElement) || !unfinished(control)) {
    return false;
  }

  let at: Element | null = control;

  for (let step = 0; at && step < SOCIAL_DEPTH; step += 1) {
    if (
      SOCIAL.test(attrOf(at, "id") ?? "") ||
      tokensOf(at).some((token) => SOCIAL.test(token))
    ) {
      return true;
    }

    at = namedParentOf(at);
  }

  return false;
};

const spriteOf = (use: Element): Element | null => {
  const href = use.getAttribute("href") ?? use.getAttribute("xlink:href") ?? "";

  if (!hasPrefix(href, "#") || href.length < 2) {
    return null;
  }

  const root = use.getRootNode();
  const named = `#${CSS.escape(href.slice(1))}`;

  return root instanceof ShadowRoot
    ? root.querySelector(named)
    : use.ownerDocument.querySelector(named);
};

const strokesOf = (part: Element, depth = 0): number => {
  if (part.localName === "path") {
    return part.getAttribute("d")?.match(/m/giu)?.length ?? 0;
  }

  const target = part.localName === "use" ? spriteOf(part) : null;

  if (target === null || depth > 1) {
    return WORDMARK_WEIGHT[part.localName] ?? 1;
  }

  let strokes = 0;

  for (const inner of [target, ...target.querySelectorAll(DRAWN_PARTS)]) {
    strokes += inner.matches(DRAWN_PARTS) ? strokesOf(inner, depth + 1) : 0;
  }

  return strokes;
};

const isWordmark = (control: Element, graphic: Element): boolean => {
  if (!(
    control instanceof HTMLAnchorElement && graphic instanceof SVGSVGElement
  )) {
    return false;
  }

  let [bottom, left, right, strokes, top] = [
    Number.NEGATIVE_INFINITY,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    0,
    Number.POSITIVE_INFINITY,
  ];

  for (const part of graphic.querySelectorAll(DRAWN_PARTS)) {
    const rect = part.getBoundingClientRect();

    if (rect.width > 0 || rect.height > 0) {
      bottom = Math.max(bottom, rect.bottom);
      left = Math.min(left, rect.left);
      right = Math.max(right, rect.right);
      strokes += strokesOf(part);
      top = Math.min(top, rect.top);
    }
  }

  return (
    strokes >= WORDMARK_STROKES &&
    right - left >= LOGO_WIDTH &&
    right - left >= (bottom - top) * WORDMARK_SHAPE
  );
};

const SLOT_DEPTH = 3;

const inLogoSlot = (control: Element): boolean => {
  let at = control instanceof HTMLAnchorElement ? namedParentOf(control) : null;

  for (
    let step = 0;
    at !== null && at !== DOC.body(document) && step < SLOT_DEPTH;
    step += 1
  ) {
    if (namesLogo(at)) {
      return true;
    }

    at = namedParentOf(at);
  }

  return false;
};

const mayBeBrand = (control: Element, graphic: Element): boolean =>
  isWordmark(control, graphic) ||
  BRANDS.test(accessibleName(control).name) ||
  isOtherSite(control) ||
  tintsBrand(control, graphic) ||
  inLogoStrip(control) ||
  inLogoSlot(control) ||
  inSocialRow(control);

const pseudoPlate = ({ el, pseudo }: Graphic): Rgba | "unknown" | null => {
  if (pseudo === null) {
    return null;
  }

  const style = getComputedStyle(el, pseudo);
  const fill = parseColor(style.backgroundColor);
  const size = leadingNumber(style.fontSize);

  if (style.backgroundImage === "none" && fill?.rgba.a === 0) {
    return null;
  }

  return fill === null ||
    fill.outOfGamut ||
    fill.rgba.a < 1 ||
    style.backgroundImage !== "none" ||
    style.backgroundClip === "text" ||
    leadingNumber(style.height) < size ||
    leadingNumber(style.width) < size / 2 ||
    opacityOf(el, null) * Number(style.opacity) !== 1
    ? "unknown"
    : fill.rgba;
};

const behindIcon = (
  control: Element,
  graphic: Graphic,
  rect: DOMRect,
  { bg, color, fg }: { bg: Rgba; color: Rgba; fg: Rgba },
  ctx: RuleContext
): "clear" | string[] => {
  const plate = pseudoPlate(graphic);
  const face = faceUnder(control, graphic.el, rect, ctx);

  if (face !== null && face !== "unknown" && contrastRatio(fg, face) >= NEED) {
    return "clear";
  }

  if (face !== null) {
    return [REASONS.children];
  }

  if (plate === null || (plate !== "unknown" && sameColor(plate, bg))) {
    return [];
  }

  return plate !== "unknown" && contrastRatio(color, plate) >= NEED
    ? "clear"
    : [REASONS.pseudo];
};

const SHARP = new Set(["", "0px", "auto"]);

const plainFill = ({ el, pseudo }: Graphic, rect: DOMRect): boolean => {
  const [part, ...others] = el.children;

  if (pseudo !== null || part?.localName !== "rect" || others.length > 0) {
    return false;
  }

  const { clipPath, fill, maskImage, rx, ry, transform } =
    getComputedStyle(part);
  const { height, width } = part.getBoundingClientRect();

  return (
    clipPath === "none" &&
    (parseColor(fill)?.rgba.a ?? 0) === 1 &&
    maskImage === "none" &&
    !hasAttrOf(part, "mask") &&
    transform === "none" &&
    !hasAttrOf(part, "transform") &&
    SHARP.has(rx) &&
    SHARP.has(ry) &&
    Math.abs(width - height) <= 1 &&
    width >= rect.width - 1 &&
    height >= rect.height - 1
  );
};

const LIFT_LEVELS = 6;

const isLifted = (el: Element, control: Element): boolean => {
  let at: Element | null = el;

  for (let level = 0; at !== null && level < LIFT_LEVELS; level += 1) {
    const { position } = getComputedStyle(at);

    if (position === "absolute") {
      return true;
    }

    if (at !== control && holdsFlat(at, control) && position !== "static") {
      return false;
    }

    at = flatParentOf(at);
  }

  return false;
};

const floorOf = (
  graphic: Graphic,
  rect: DOMRect,
  allowed: readonly Element[],
  ctx: RuleContext
): Floor | null => {
  const painters: Element[] = [];

  mightBeCovered(graphic.el, rect, ctx, allowed, (node, _, shadow, away) => {
    if (!shadow && !away) {
      painters.push(node);
    }

    return true;
  });

  const floor = floorUnder(graphic, rect, painters);

  return floor !== null &&
    insideBorders(floor.el, getComputedStyle(floor.el), rect)
    ? floor
    : null;
};

type Stage = {
  canvas: Canvas;
  canvases: Canvas[];
  chain: Element[];
  floor: Floor | null;
};

const stageOf = (
  graphic: Graphic,
  rect: DOMRect,
  [control, owner]: readonly [Element, Element],
  ctx: RuleContext
): Stage => {
  const chain = chainOf(graphic.el, ctx);
  const floor = isLifted(graphic.el, control)
    ? floorOf(graphic, rect, [control, owner], ctx)
    : null;
  const color =
    floor === null
      ? null
      : parseColor(getComputedStyle(floor.el).backgroundColor);

  if (floor === null || color === null || color.outOfGamut) {
    return {
      canvas: canvasColor(ctx),
      canvases: canvasesOf(ctx),
      chain,
      floor: null,
    };
  }

  const canvas = {
    color: color.rgba,
    dark: false,
    sheer: false,
    unknown: false,
  };

  return {
    canvas,
    canvases: [canvas],
    chain: chain.filter((node) => !holdsFlat(node, floor.top)),
    floor,
  };
};

const platesFor = (
  kind: Kind,
  graphic: Graphic,
  rect: DOMRect,
  { floor, veil }: { floor: Floor | null; veil: Element | null }
): Element[] =>
  kind === "icon"
    ? [plateUnder(graphic, rect) ?? floor?.el ?? null, veil].filter(
        (plate) => plate !== null
      )
    : [];

const onEveryTone = (
  canvases: readonly Canvas[],
  { chain, color, walked }: { chain: Element[]; color: Rgba; walked: Walked },
  ctx: RuleContext
): boolean =>
  walked.reasons.length === 1 &&
  walked.maybe.length > 0 &&
  (walked.opaque || !canvases.some(({ unknown }) => unknown)) &&
  !walked.wide &&
  canvases.every(
    (canvas) => spreadOf(chain, color, canvas, walked, NEED, ctx) === "passes"
  );

const cornersOf = (colors: readonly Rgba[]): readonly [Rgba, Rgba] => {
  const corner = (pick: (...values: number[]) => number): Rgba => ({
    a: 1,
    b: pick(...colors.map((color) => color.b)),
    g: pick(...colors.map((color) => color.g)),
    r: pick(...colors.map((color) => color.r)),
  });

  return [corner(Math.min), corner(Math.max)];
};

type Pair = { bg: Rgba; fg: Rgba };

type Spread = { look: "clear" | "fails" | "mixed"; pair: Pair };

const cornerLooks = (
  pairs: readonly Pair[]
): { lighter: boolean; ratio: number }[] => {
  const backs = cornersOf(pairs.map(({ bg }) => bg));

  return cornersOf(pairs.map(({ fg }) => fg)).flatMap((ink) =>
    backs.map((back) => ({
      lighter: luminance(ink) > luminance(back),
      ratio: contrastRatio(ink, back),
    }))
  );
};

const failingPlate = (
  graphic: Graphic,
  rect: DOMRect,
  { chain, color, walked }: { chain: Element[]; color: Rgba; walked: Walked },
  ctx: RuleContext
): Element | null => {
  const plate = plateUnder(graphic, rect, isSheer);

  if (
    plate === null ||
    !chain.includes(plate) ||
    walked.maybe.length > 0 ||
    plate.getAnimations().length > 0
  ) {
    return null;
  }

  const above = chain.slice(0, chain.indexOf(plate) + 1);
  const pairs = [{ ...WHITE, b: 0, g: 0, r: 0 }, WHITE].map((tone) =>
    compose(
      above,
      color,
      { color: tone, dark: false, sheer: false, unknown: false },
      ctx,
      walked
    )
  );

  return cornerLooks(pairs).every(({ ratio }) => ratio <= NEED - MARGIN)
    ? plate
    : null;
};

const CURVED = /(?:conic|radial)-gradient\(/u;

const curved = (el: Element): boolean =>
  CURVED.test(getComputedStyle(el).backgroundImage);

const iconOverGradient = (
  {
    chain,
    color,
    unsure,
    walked,
  }: { chain: Element[]; color: Rgba; unsure: boolean; walked: Walked },
  rect: DOMRect,
  canvases: readonly Canvas[],
  ctx: RuleContext
): Spread | null => {
  if (
    unsure ||
    walked.maybe.length > 0 ||
    !walked.reasons.includes(IMAGE_REASON)
  ) {
    return null;
  }

  const pairs =
    hullLayers(chain, rect, walked, ctx)?.flatMap((layers) =>
      canvases.map((canvas) => compose(chain, color, canvas, ctx, layers))
    ) ?? [];
  const sorted = pairs.toSorted(
    (a, b) => contrastRatio(b.fg, b.bg) - contrastRatio(a.fg, a.bg)
  );
  const [best] = sorted;
  const worst = sorted.at(-1);

  if (best === undefined || worst === undefined) {
    return null;
  }

  const looks = cornerLooks(pairs);

  if (
    new Set(looks.map(({ lighter }) => lighter)).size === 1 &&
    looks.every(({ ratio }) => ratio >= NEED)
  ) {
    return { look: "clear", pair: best };
  }

  if (looks.every(({ ratio }) => ratio < NEED)) {
    return { look: "fails", pair: best };
  }

  return contrastRatio(worst.fg, worst.bg) < NEED && !chain.some(curved)
    ? { look: "mixed", pair: worst }
    : null;
};

const pairOver = (
  spread: Spread | null,
  {
    canvases,
    chain,
    color,
    walked,
  }: Omit<Stage, "canvas" | "floor"> & { color: Rgba; walked: Walked },
  ctx: RuleContext
): Pair | null => {
  if (spread !== null) {
    return spread.look === "clear" ? null : spread.pair;
  }

  const [lowest = null] = canvases
    .map((each) => compose(chain, color, each, ctx, walked))
    .toSorted((a, b) => contrastRatio(a.fg, a.bg) - contrastRatio(b.fg, b.bg));

  return lowest;
};

const clearRatio = (
  ratio: number,
  maybe: Parameters<typeof soleFill>[0]
): boolean => Number.isNaN(ratio) || (ratio >= NEED && !soleFill(maybe));

const unmeasured = (kind: Kind): Data => ({
  kind,
  need: NEED,
  part: "icon",
  ratio: "?",
});

const pictured = (
  control: Element,
  graphic: Graphic,
  rect: DOMRect
): string[] => [
  ...(graphic.loose === true ? [REASONS.pseudo] : []),
  ...(plainFill(graphic, rect) ? [REASONS.sample] : []),
  ...(mayBeBrand(control, graphic.el) ? [REASONS.brand] : []),
];

const rimClears = (
  rim: Rgba | undefined,
  {
    canvases,
    chain,
    walked,
  }: Omit<Stage, "canvas" | "floor"> & { walked: Walked },
  ctx: RuleContext
): boolean =>
  rim !== undefined &&
  canvases.every((each) => {
    const { bg, fg } = compose(chain, rim, each, ctx, walked);

    return clearRatio(contrastRatio(fg, bg), walked.maybe);
  });

const signClears = (
  { colors = [], reasons, rim }: NonNullable<Paint>,
  stage: Omit<Stage, "canvas" | "floor"> & { walked: Walked },
  ctx: RuleContext
): boolean => {
  const { canvases, chain, walked } = stage;
  const drawn = colors.map((color) =>
    canvases.map((each) => compose(chain, color, each, ctx, walked))
  );
  const shown = drawn.filter((looks) =>
    looks.some(({ bg, fg }) => !sameColor(fg, bg))
  );

  return (
    rimClears(rim, stage, ctx) ||
    (reasons.every((reason) => reason === REASONS.colors) &&
      walked.reasons.length + walked.maybe.length === 0 &&
      shown.length > 0 &&
      shown.every((looks) =>
        looks.every(({ bg, fg }) =>
          clearRatio(contrastRatio(fg, bg), walked.maybe)
        )
      ))
  );
};

const iconFinding = (
  owner: Element,
  control: Element,
  graphic: Graphic,
  kind: Kind,
  ctx: RuleContext
): Finding | null => {
  const rect = graphic.el.getBoundingClientRect();

  if (rect.width < ICON_MIN || rect.height < ICON_MIN) {
    return null;
  }

  const paint = paintOf(graphic, ctx);

  if (paint === null) {
    return null;
  }

  const { canvas, canvases, chain, floor } = stageOf(
    graphic,
    rect,
    [control, owner],
    ctx
  );
  const walked = walkChain(chain, rect, ctx);

  if (walked.hidden) {
    return null;
  }

  const unsure = [
    ...(walked.wide ? [REASONS.wide] : []),
    ...(!walked.opaque && canvas.unknown ? [REASONS.scheme] : []),
  ];

  if (paint.color === null) {
    const [reason = REASONS.paint] = [
      ...paint.reasons,
      ...walked.reasons,
      ...unsure,
    ];

    return review(reason, unmeasured(kind));
  }

  const { color } = paint;
  const spread = iconOverGradient(
    { chain, color, unsure: unsure.length > 0, walked },
    rect,
    canvases,
    ctx
  );
  const pair = pairOver(spread, { canvases, chain, color, walked }, ctx);

  if (pair === null) {
    return null;
  }

  const reasons = [
    ...paint.reasons,
    ...(spread?.look === "fails"
      ? walked.reasons.filter((reason) => reason !== IMAGE_REASON)
      : walked.reasons),
    ...unsure,
  ];
  const ratio = contrastRatio(pair.fg, pair.bg);

  if (
    clearRatio(ratio, walked.maybe) ||
    onEveryTone(canvases, { chain, color, walked }, ctx) ||
    signClears(paint, { canvases, chain, walked }, ctx)
  ) {
    return null;
  }

  const data: Data =
    walked.maybe.length > 0
      ? unmeasured(kind)
      : measured(kind, pair.fg, pair.bg, ratio, "icon");

  if (kind === "mark") {
    return review(REASONS.mark, data);
  }

  const behind = behindIcon(control, graphic, rect, { ...pair, color }, ctx);

  if (behind === "clear") {
    return null;
  }

  reasons.unshift(...pictured(control, graphic, rect), ...behind);

  return decide(
    {
      allowed: [control, owner],
      el: graphic.el,
      owner,
      plates: platesFor(kind, graphic, rect, {
        floor,
        veil: failingPlate(graphic, rect, { chain, color, walked }, ctx),
      }),
      visual: control,
    },
    rect,
    { back: pair.bg, data, ratio, reasons },
    ctx
  );
};

const TEXT_BUTTONS = new Set(["button", "reset", "submit"]);

const drawnIn = (control: Element, ctx: RuleContext): Content => {
  if (!(control instanceof HTMLInputElement)) {
    return contentOf(control, ctx);
  }

  const style = getComputedStyle(control);

  return DRAWN_SIGN.test(control.value.trim()) &&
    TEXT_BUTTONS.has(control.type) &&
    setInPlace(control, style) &&
    style.backgroundImage === "none"
    ? { graphic: { el: control, pseudo: null }, kind: "graphic" }
    : { kind: "other" };
};

const iconOnly = (control: Element, ctx: RuleContext): Finding | null => {
  const content = drawnIn(control, ctx);

  if (content.kind !== "graphic") {
    return null;
  }

  const { graphic } = content;

  if (logoLike(control, graphic.el)) {
    return null;
  }

  return iconFinding(control, control, graphic, "icon", ctx);
};

const isChecked = (el: Element): boolean =>
  (el instanceof HTMLInputElement && el.checked) ||
  attrOf(el, "aria-checked") === "true" ||
  attrOf(el, "data-state") === "checked";

const markFinding = (
  owner: Element,
  visual: Element,
  ctx: RuleContext
): Finding | null => {
  const svg = flatInside(visual, ctx).find((part) => tagOf(part) === "svg");

  return svg === undefined
    ? null
    : iconFinding(owner, visual, { el: svg, pseudo: null }, "mark", ctx);
};

const cueOver = (
  visual: Element,
  scene: Scene,
  opacity: number,
  ctx: RuleContext
): Cue | null => {
  const style = getComputedStyle(visual);
  const look = lookOf(style, scene, opacity, ctx);
  const { top } = pseudoLook(
    visual,
    scene,
    look,
    opacity,
    ctx,
    scene.outside,
    true
  );

  return strongest([...look.cues, ...(top ? [top] : [])]);
};

const clearsAll = (
  cue: Cue | null,
  [low, high]: readonly [Rgba, Rgba]
): boolean =>
  cue !== null &&
  luminance(cue.color) > luminance(low) ===
    luminance(cue.color) > luminance(high) &&
  contrastRatio(cue.color, low) >= NEED &&
  contrastRatio(cue.color, high) >= NEED;

const missesAll = (cue: Cue | null, corners: readonly [Rgba, Rgba]): boolean =>
  cue === null ||
  corners.every((corner) => contrastRatio(cue.color, corner) < NEED);

const overGradient = (
  visual: Element,
  rect: DOMRect,
  opacity: number,
  scene: Scene,
  ctx: RuleContext
): Scene => {
  if (
    scene.reasons.length === 0 ||
    scene.reasons.some((reason) => reason !== IMAGE_REASON)
  ) {
    return scene;
  }

  const tones = hullLayers(scene.chain, rect, scene.walked, ctx)?.map(
    (layers) => {
      const at: Scene = {
        ...scene,
        layers,
        outside: compose(scene.chain, TRANSPARENT, scene.canvas, ctx, layers)
          .bg,
        reasons: [],
      };

      return { at, cue: cueOver(visual, at, opacity, ctx) };
    }
  );

  if (tones === undefined || tones.length === 0) {
    return scene;
  }

  const corners = cornersOf(tones.map(({ at }) => at.outside));
  const sorted = tones.toSorted(
    (a, b) => (b.cue?.ratio ?? 0) - (a.cue?.ratio ?? 0)
  );

  if (tones.every(({ cue }) => missesAll(cue, corners))) {
    return sorted[0]?.at ?? scene;
  }

  const weak = sorted.at(-1)?.at ?? scene;

  return tones.every(({ cue }) => clearsAll(cue, corners))
    ? weak
    : { ...weak, reasons: scene.reasons };
};

type Worst = { scene: Scene; look: Look; best: Cue | null };

const worstLook = (
  visual: Element,
  rect: DOMRect,
  opacity: number,
  ctx: RuleContext
): { scene: Scene; look: Look; best: Cue | null } | null => {
  let worst: Worst | null = null;

  for (const canvas of canvasesOf(ctx)) {
    const plain = sceneOf(visual, rect, ctx, canvas);

    if (plain === null) {
      return null;
    }

    const scene = overGradient(visual, rect, opacity, plain, ctx);
    const look = lookOf(getComputedStyle(visual), scene, opacity, ctx);
    const best = strongest(look.cues);

    if (worst === null || (best?.ratio ?? 0) < (worst.best?.ratio ?? 0)) {
      worst = { best, look, scene };
    }
  }

  return worst;
};

const holdsParts = (visual: Element, ctx: RuleContext): boolean => {
  const box = visual.getBoundingClientRect();

  return flatKids(visual, ctx).every((child) => {
    const rect = child.getBoundingClientRect();

    return (
      isInvisible(child) ||
      (holdsBox(box, rect) &&
        rect.top >= box.top - HOLD_SLACK &&
        rect.bottom <= box.bottom + HOLD_SLACK)
    );
  });
};

const judged = (
  kind: Kind,
  visual: Element,
  look: Look,
  [pseudos, children]: readonly [Parts, Parts],
  ctx: RuleContext
): boolean =>
  pseudos.sure &&
  children.sure &&
  (kind === "switch"
    ? (look.cues.length > 0 || pseudos.track ? 1 : 0) +
        Math.max(pseudos.track ? 0 : pseudos.depth, children.depth) >=
      2
    : kind === "box" &&
      (pseudos.depth > 0 ||
        ((pseudos.present || children.present) && look.cues.length > 0)) &&
      (!children.present || holdsParts(visual, ctx))) &&
  Math.max(pseudos.outer, children.outer) < NEED &&
  Math.max(pseudos.best, children.best) <= NEED - MARGIN &&
  contentOf(visual, ctx).kind === "empty";

const boxReasons = (
  kind: Kind,
  scene: Scene,
  look: Look,
  shown: Cue | null,
  [pseudos, children]: readonly [Parts, Parts],
  sure: boolean
): string[] => {
  const reasons = [...scene.reasons, ...look.reasons];
  const faint = shown === null || shown.ratio < VISIBLE;

  if (sure) {
    return faint ? [...reasons, REASONS.drawn] : reasons;
  }

  if (kind === "switch") {
    reasons.unshift(...pseudos.reasons, ...children.reasons, REASONS.switch);
  }

  if (pseudos.present) {
    reasons.push(REASONS.pseudo);
  }

  if (children.present || !children.sure) {
    reasons.push(REASONS.children);
  }

  if (faint) {
    reasons.push(REASONS.drawn);
  }

  return reasons;
};

const shownCue = (
  kind: Kind,
  best: Cue | null,
  parts: readonly Parts[]
): Cue | null => {
  const drawn = strongest(
    parts.map((part) => part.top).filter((top) => top !== null)
  );

  return kind === "box" && drawn !== null && drawn.ratio > (best?.ratio ?? 0)
    ? drawn
    : (best ?? drawn);
};

const trackOf = (
  visual: Element,
  { look, scene }: Pick<Worst, "look" | "scene">,
  opacity: number,
  ctx: RuleContext
): Look | null => {
  const style = look.cues.length === 0 ? onlyBefore(visual, ctx) : null;

  if (
    style === null ||
    !unfiltered(style) ||
    !drawnWhole(style) ||
    !flowsInside(visual, style) ||
    !fillsHost(visual, style)
  ) {
    return null;
  }

  const drawn = lookOf(style, scene, opacity, ctx, look.fill);

  return drawn.reasons.length === 0 && drawn.cues.length > 0 ? drawn : null;
};

const partsOf = (
  kind: Kind,
  visual: Element,
  { look, scene }: Pick<Worst, "look" | "scene">,
  opacity: number,
  ctx: RuleContext
): readonly [Parts, Parts] => {
  const track =
    kind === "switch" ? trackOf(visual, { look, scene }, opacity, ctx) : null;

  return [
    {
      ...pseudoLook(
        visual,
        scene,
        look,
        opacity,
        ctx,
        scene.outside,
        kind === "box"
      ),
      track: track !== null,
    },
    childrenLook(visual, track ?? look, scene, opacity, ctx, {
      nested: kind === "switch",
      surface: scene.outside,
      track: null,
    }),
  ];
};

const AROUND = 2;

const cardUnder = (box: Element, rect: DOMRect): Element | null => {
  const holder = flatParentOf(box);

  return (
    holder &&
    plateUnder(
      { el: holder, pseudo: null },
      new DOMRect(
        rect.left - AROUND,
        rect.top - AROUND,
        rect.width + AROUND * 2,
        rect.height + AROUND * 2
      )
    )
  );
};

const CHOICES =
  'input[type="radio"], input[type="checkbox"], [role="radio"], [role="checkbox"]';

type Choice = { el: Element; visual: Element };

const fillsKey = (
  { el, visual }: Choice,
  by: "class" | "name"
): string | null => {
  const own = by === "name" ? attrOf(el, "name") : attrOf(visual, "class");

  return own === null || own === "" ? null : `${by} ${tagOf(visual)} ${own}`;
};

const FILLS_AT_REST = new WeakMap<Element, string>();

const fillAtRest = (
  { el, visual }: Choice,
  ctx: RuleContext
): string | null => {
  if (
    hoverTainted(visual, ctx) ||
    matchesOf(el, ":focus-within") ||
    matchesOf(visual, ":focus-within") ||
    visual.getAnimations().length > 0
  ) {
    return FILLS_AT_REST.get(visual) ?? null;
  }

  const { backgroundColor } = getComputedStyle(visual);

  FILLS_AT_REST.set(visual, backgroundColor);

  return backgroundColor;
};

const addFill = (
  fills: Map<string, Set<string>>,
  choice: Choice,
  ctx: RuleContext
): void => {
  const fill = fillAtRest(choice, ctx);

  if (fill === null || (rgbaOf(fill)?.a ?? 0) === 0) {
    return;
  }

  for (const by of ["name", "class"] as const) {
    const key = fillsKey(choice, by);

    if (key !== null) {
      const known = fills.get(key) ?? new Set();

      known.add(fill);
      fills.set(key, known);
    }
  }
};

const isMixed = (el: Element): boolean =>
  (el instanceof HTMLInputElement && el.indeterminate) ||
  attrOf(el, "aria-checked") === "mixed";

const everywhere = (
  what: string,
  el: Element,
  ctx: RuleContext
): readonly Element[] =>
  foundAcross(`non-text:${what}`, el, ctx, (root) => selectIn(root, what));

const restFills = (
  within: Element,
  ctx: RuleContext
): Map<string, Set<string>> =>
  ctx.pass("non-text:rest-fills", () => {
    const fills = new Map<string, Set<string>>();

    for (const el of everywhere(CHOICES, within, ctx)) {
      if (!isChecked(el) && !isMixed(el) && !isDisabled(el)) {
        addFill(fills, { el, visual: standInOf(el) ?? el }, ctx);
      }
    }

    return fills;
  });

const FEWEST = { class: 3, name: 2 } as const;

const farApart = (fills: ReadonlySet<string>): boolean => {
  const tones = [...fills].map(rgbaOf).filter((tone) => tone !== null);

  return tones.some((tone) =>
    tones.some((other) => contrastRatio(tone, other) >= NEED)
  );
};

const picksColor = (
  choice: Choice,
  ofFill: boolean,
  ctx: RuleContext
): boolean =>
  (["name", "class"] as const).some((by) => {
    const key = fillsKey(choice, by);
    const fills = key === null ? undefined : restFills(choice.el, ctx).get(key);

    return (
      fills !== undefined &&
      fills.size >= FEWEST[by] &&
      (ofFill || farApart(fills))
    );
  });

const faintBox = (
  choice: Choice,
  rect: DOMRect,
  kind: Kind,
  { best, look, scene }: Worst,
  parts: readonly [Parts, Parts],
  ctx: RuleContext
): Finding | null => {
  const { el: owner, visual } = choice;
  const sure = judged(kind, visual, look, parts, ctx);
  const shown = shownCue(kind, best, sure ? parts : []);
  const ratio = shown?.ratio ?? 1;
  const data = measured(
    kind,
    shown?.color ?? scene.outside,
    scene.outside,
    ratio,
    shown?.part ?? "none"
  );
  const reasons = boxReasons(kind, scene, look, shown, parts, sure);
  const allowed = owner === visual ? [visual] : [visual, owner];

  if (reasons.length === 0 && picksColor(choice, shown?.part === "fill", ctx)) {
    reasons.push(REASONS.sample);
  }

  return decide(
    {
      allowed,
      el: visual,
      owner,
      plates: [cardUnder(visual, rect)].filter((card) => card !== null),
      visual,
    },
    rect,
    { back: scene.outside, data, ratio, reasons },
    ctx
  );
};

const boxFinding = (
  choice: Choice,
  worst: Worst,
  role: string,
  ctx: RuleContext
): Finding | null => {
  const { visual } = choice;
  const rect = visual.getBoundingClientRect();
  const kind = shapeOf(rect, role);

  if (kind === null) {
    return null;
  }

  const opacity = Number(getComputedStyle(visual).opacity);
  const parts = partsOf(kind, visual, worst, opacity, ctx);

  return parts.some((part) => part.best >= NEED)
    ? null
    : faintBox(choice, rect, kind, worst, parts, ctx);
};

const boxedBy = (visual: Element, icon: Element): Element[] =>
  ancestry(icon, visual).filter(
    (at) =>
      at !== icon &&
      at !== visual &&
      (paintsBox(getComputedStyle(at)) || paintsPseudo(at))
  );

const FRAME_SHARE = 0.75;

const boxedBeside = (
  visual: Element,
  icon: Element,
  role: string,
  ctx: RuleContext
): Element[] => {
  const inner = icon.getBoundingClientRect();

  return flatInside(visual, ctx).filter((at) => {
    const box = at.getBoundingClientRect();
    const style = getComputedStyle(at);

    return (
      !holdsFlat(at, icon) &&
      !holdsFlat(icon, at) &&
      shapeOf(box, role) !== null &&
      box.width >= inner.width * FRAME_SHARE &&
      box.height >= inner.height * FRAME_SHARE &&
      overlaps(box, inner) &&
      style.clipPath === "none" &&
      paintsBox(style) &&
      !isInvisible(at)
    );
  });
};

type Boxed = { box: Element; worst: Worst | null };

const looksOf = (boxes: readonly Element[], ctx: RuleContext): Boxed[] =>
  boxes.map((box) => ({
    box,
    worst: worstLook(
      box,
      box.getBoundingClientRect(),
      Number(getComputedStyle(box).opacity),
      ctx
    ),
  }));

const isClear = ({ worst }: Boxed): boolean =>
  (worst?.best?.ratio ?? 0) >= NEED;

const isPlain = ({ box, worst }: Boxed): boolean =>
  worst !== null &&
  worst.look.reasons.length === 0 &&
  worst.scene.reasons.length === 0 &&
  !paintsPseudo(box);

const graphicChoice = (
  owner: Element,
  visual: Element,
  graphic: Graphic,
  role: string,
  ctx: RuleContext
): Finding | null => {
  const unpainted = paintOf(graphic, ctx) === null;
  const around = boxedBy(visual, graphic.el);
  const boxes =
    unpainted && around.length === 0
      ? boxedBeside(visual, graphic.el, role, ctx)
      : around;
  const looks = looksOf(boxes, ctx);

  if (looks.some(isClear)) {
    return isChecked(owner) ? markFinding(owner, visual, ctx) : null;
  }

  const [first] = looks;
  const found =
    unpainted && first !== undefined && first.worst !== null
      ? boxFinding({ el: owner, visual: first.box }, first.worst, role, ctx)
      : iconFinding(owner, visual, graphic, "box", ctx);

  return found === null ||
    found.tier === "review" ||
    (boxes === around && looks.every(isPlain))
    ? found
    : review(REASONS.children, found.data ?? {});
};

const liesOver = (mark: Element, visual: Element): boolean => {
  const styles = ancestry(mark, visual)
    .filter((at) => at !== visual)
    .map((at) => getComputedStyle(at));

  return (
    styles.some(
      ({ position, transform }) => position !== "static" || transform !== "none"
    ) && styles.every(({ zIndex }) => !hasPrefix(zIndex, "-"))
  );
};

const shellFill = (style: CSSStyleDeclaration): string => {
  const rim = (side: string): number =>
    leadingNumber(style.getPropertyValue(`border-${side}-width`));
  const [first = "", ...others] = SIDES.map(
    (side) =>
      `${style.getPropertyValue(`border-${side}-style`)} ${style.getPropertyValue(`border-${side}-color`)}`
  );

  return style.boxSizing === "border-box" &&
    rim("left") + rim("right") >= leadingNumber(style.width) &&
    hasPrefix(first, "solid ") &&
    others.every((other) => other === first)
    ? style.borderTopColor
    : style.backgroundColor;
};

const shellOf = (
  visual: Element,
  mark: Element,
  ctx: RuleContext
): Rgba | null => {
  const style = onlyBefore(visual, ctx);
  const { height, width } = mark.getBoundingClientRect();

  if (
    style === null ||
    style.backgroundImage !== "none" ||
    style.backgroundClip === "text" ||
    !unfiltered(style) ||
    !sitsInside(visual, style) ||
    !fillsHost(visual, style) ||
    leadingNumber(style.width) < width ||
    leadingNumber(style.height) < height ||
    (style.position !== "static" && !liesOver(mark, visual)) ||
    boxedBy(visual, mark).length > 0
  ) {
    return null;
  }

  const fill = rgbaOf(shellFill(style));

  return fill?.a === 1 ? fill : null;
};

const onShell = (
  owner: Element,
  visual: Element,
  graphic: Graphic,
  { scene }: Worst,
  ctx: RuleContext
): Finding | "clear" | null => {
  const shell =
    (isChecked(owner) || isMixed(owner)) && graphic.pseudo === null
      ? shellOf(visual, graphic.el, ctx)
      : null;
  const color = paintOf(graphic, ctx)?.color ?? null;

  if (shell === null || color === null || opacityOf(graphic.el, null) !== 1) {
    return null;
  }

  const seen = blend(color, shell);
  const ratio = contrastRatio(seen, shell);

  if (ratio < NEED) {
    return review(REASONS.mark, measured("mark", seen, shell, ratio, "icon"));
  }

  return contrastRatio(shell, scene.outside) >= NEED ? "clear" : null;
};

const skinOf = (visual: Element, ctx: RuleContext): Element | null => {
  const parts = flatInside(visual, ctx);

  if (parts.length > MAX_PARTS || paintsPseudo(visual)) {
    return null;
  }

  const [skin, ...others] = parts.filter(
    (part) => !isInvisible(part) && paintsSomething(part)
  );

  if (
    skin === undefined ||
    others.some((part) => !holdsFlat(skin, part)) ||
    !(skin instanceof HTMLElement) ||
    skin instanceof HTMLInputElement ||
    skin.isContentEditable ||
    visuallyHidden(skin) ||
    opacityOf(skin, null) !== 1 ||
    contentOf(visual, ctx).kind !== "empty"
  ) {
    return null;
  }

  const outer = visual.getBoundingClientRect();
  const inner = skin.getBoundingClientRect();

  return Math.abs(outer.width - inner.width) <= SAME_BOX &&
    Math.abs(outer.height - inner.height) <= SAME_BOX &&
    Math.abs(outer.left - inner.left) <= SAME_BOX &&
    Math.abs(outer.top - inner.top) <= SAME_BOX
    ? skin
    : null;
};

const UNCUT_PATHS = new Set(["none", "inset(0px)"]);

const holdsAll = (outer: DOMRect, inner: DOMRect): boolean =>
  holdsBox(outer, inner) &&
  inner.top >= outer.top - HOLD_SLACK &&
  inner.bottom <= outer.bottom + HOLD_SLACK;

const uncut = ({ clipPath, maskImage }: CSSStyleDeclaration): boolean =>
  UNCUT_PATHS.has(clipPath) && ["", "none"].includes(maskImage);

const LINKED = /^url\("#(?<id>[^"]+)"\)$/u;

const framedWhole = (part: Element, ctx: RuleContext): boolean => {
  const id = LINKED.exec(getComputedStyle(part).clipPath)?.groups?.id;
  const clip = id === undefined ? null : ctx.byId(part, id);
  const frame = clip?.firstElementChild;

  if (
    !(part instanceof SVGGraphicsElement) ||
    !(clip instanceof SVGClipPathElement) ||
    !(frame instanceof SVGRectElement) ||
    clip.childElementCount !== 1 ||
    clip.clipPathUnits.baseVal !== SVGUnitTypes.SVG_UNIT_TYPE_USERSPACEONUSE ||
    [clip, frame].some((el) => getComputedStyle(el).transform !== "none") ||
    getComputedStyle(clip).clipPath !== "none"
  ) {
    return false;
  }

  const inner = part.getBBox();
  const { height, width, x, y } = getComputedStyle(frame);
  const left = leadingNumber(x);
  const top = leadingNumber(y);

  return (
    [height, width, x, y].every((size) => hasSuffix(size, "px")) &&
    inner.x >= left &&
    inner.y >= top &&
    inner.x + inner.width <= left + leadingNumber(width) &&
    inner.y + inner.height <= top + leadingNumber(height)
  );
};

const showsShapes = (mark: Element, ctx: RuleContext): boolean => {
  const box = mark.getBoundingClientRect();

  return flatInside(mark, ctx)
    .filter(
      (part) => checkVisibilityOf(part) && closestOf(part, UNPAINTED) === null
    )
    .every(
      (part) =>
        (uncut(getComputedStyle(part)) || framedWhole(part, ctx)) &&
        (!(part instanceof SVGGeometryElement) ||
          holdsAll(box, part.getBoundingClientRect()))
    );
};

const showsWhole = (
  mark: Element,
  stop: Element,
  ctx: RuleContext
): boolean => {
  const rect = mark.getBoundingClientRect();

  return (
    showsShapes(mark, ctx) &&
    [...ancestry(mark, stop), stop].every((at) => {
      const style = getComputedStyle(at);

      return (
        uncut(style) &&
        Number(style.opacity) === 1 &&
        (style.overflowX === "visible" ||
          at === mark ||
          holdsAll(at.getBoundingClientRect(), rect))
      );
    })
  );
};

const HAZE = 0.1;

const RIM_MAX = 2;

const shadesInside = (shadow: string): boolean =>
  shadowParts(shadow).some(
    ({ blur, color, inset, spread, x, y }) =>
      inset &&
      (color?.a ?? 1) > HAZE &&
      [blur, spread, x, y].some((size) => Math.abs(size) > RIM_MAX)
  );

const tints = (style: CSSStyleDeclaration): boolean =>
  style.backgroundImage !== "none" ||
  shadesInside(style.boxShadow) ||
  (parseColor(style.backgroundColor)?.rgba.a ?? 1) * Number(style.opacity) >
    HAZE;

const tintsAfter = (host: Element, mark: Element): boolean =>
  PSEUDOS.some((pseudo) => {
    const style = getComputedStyle(host, pseudo);

    return (
      style.content !== "none" &&
      style.content !== "normal" &&
      style.display !== "none" &&
      style.visibility === "visible" &&
      tints(style) &&
      !beforeEither(
        { el: host, fore: { last: pseudo === "::after", style } },
        { el: mark, fore: null }
      )
    );
  });

const paintedOver = (
  mark: Element,
  visual: Element,
  ctx: RuleContext
): boolean => {
  const box = mark.getBoundingClientRect();

  return [visual, ...flatInside(visual, ctx)].some(
    (part) =>
      !holdsFlat(mark, part) &&
      !isInvisible(part) &&
      (tintsAfter(part, mark) ||
        (!holdsFlat(part, mark) &&
          tints(getComputedStyle(part)) &&
          overlaps(part.getBoundingClientRect(), box) &&
          !paintsBefore(part, mark)))
  );
};

const graphicsIn = (content: Content): readonly Graphic[] => {
  if (content.kind === "many") {
    return content.graphics;
  }

  return content.kind === "graphic" ? [content.graphic] : [];
};

const markClears = (
  owner: Element,
  visual: Element,
  graphics: readonly Graphic[],
  ctx: RuleContext
): boolean => {
  const top = graphics.at(-1);

  if (
    top === undefined ||
    top.pseudo !== null ||
    !showsWhole(top.el, visual, ctx) ||
    paintedOver(top.el, visual, ctx) ||
    graphics.some(
      ({ el, pseudo }) =>
        el !== top.el && (pseudo !== null || !paintsBefore(el, top.el))
    )
  ) {
    return false;
  }

  const { height, width } = top.el.getBoundingClientRect();
  const paint = paintOf(top, ctx);

  return (
    Math.min(height, width) >= ICON_MIN &&
    paint !== null &&
    paint.color !== null &&
    paint.reasons.length === 0 &&
    iconFinding(owner, visual, top, "box", ctx) === null
  );
};

const choiceFinding = (
  owner: Element,
  visual: Element,
  role: string,
  ctx: RuleContext
): Finding | null => {
  if (tagOf(visual) === "svg") {
    return iconFinding(owner, visual, { el: visual, pseudo: null }, "box", ctx);
  }

  const rect = visual.getBoundingClientRect();

  if (shapeOf(rect, role) === null) {
    return null;
  }

  const opacity = Number(getComputedStyle(visual).opacity);
  const worst = worstLook(visual, rect, opacity, ctx);

  if (worst === null) {
    return null;
  }

  const { best } = worst;

  if (best !== null && best.ratio >= NEED) {
    return isChecked(owner) ? markFinding(owner, visual, ctx) : null;
  }

  const content = contentOf(visual, ctx);

  if (
    shapeOf(rect, role) === "box" &&
    (best !== null || content.kind === "many") &&
    markClears(owner, visual, graphicsIn(content), ctx)
  ) {
    return null;
  }

  if (best === null) {
    if (content.kind === "graphic") {
      const { graphic } = content;
      const found = onShell(owner, visual, graphic, worst, ctx);

      return found === "clear"
        ? null
        : (found ?? graphicChoice(owner, visual, graphic, role, ctx));
    }

    const skin = skinOf(visual, ctx);

    if (skin !== null) {
      return choiceFinding(owner, skin, role, ctx);
    }
  }

  return boxFinding({ el: owner, visual }, worst, role, ctx);
};

const labelLiesIn = (
  input: HTMLInputElement,
  visual: Element,
  ctx: RuleContext
): boolean => {
  const label = closestOf(input, "label");
  const box = visual.getBoundingClientRect();

  return (
    label !== null &&
    flatKids(label, ctx).some((part) => {
      const rect = part.getBoundingClientRect();

      return (
        part !== visual &&
        HUMAN_TEXT.test(flatWords(part, ctx)) &&
        !isInvisible(part) &&
        !visuallyHidden(part) &&
        holdsBox(box, rect) &&
        rect.top >= box.top - HOLD_SLACK &&
        rect.bottom <= box.bottom + HOLD_SLACK
      );
    })
  );
};

const hiddenInputVisual = (
  input: HTMLInputElement,
  ctx: RuleContext
): Element | null => {
  const visual = standInOf(input);

  return visual === null ||
    contentOf(visual, ctx).kind === "text" ||
    labelLiesIn(input, visual, ctx)
    ? null
    : visual;
};

const WORDS = /\p{N}|\p{L}.*\p{L}/u;

const ZERO_LENGTHS = [
  "marginLeft",
  "marginRight",
  "paddingLeft",
  "paddingRight",
  "textIndent",
] as const;

const fitsInside = (
  el: Element,
  text: string,
  style: CSSStyleDeclaration
): boolean => {
  const context = contextOf(document);

  if (
    context === null ||
    style.position !== "static" ||
    style.float !== "none" ||
    style.transform !== "none" ||
    style.translate !== "none" ||
    style.opacity !== "1" ||
    ZERO_LENGTHS.some((side) => leadingNumber(style[side]) !== 0)
  ) {
    return false;
  }

  context.font = fontOf(style);

  return context.measureText(text).width <= el.clientWidth;
};

const readsInside = (
  el: Element,
  style: CSSStyleDeclaration,
  ctx: RuleContext
): boolean => {
  const fill = rgbaOf(getComputedStyle(el).backgroundColor);
  const ink = rgbaOf(style.color);

  if (fill === null || ink === null) {
    return false;
  }

  const scene =
    fill.a === 1 ? null : sceneOf(el, el.getBoundingClientRect(), ctx);

  if (scene !== null && (fill.a > 0 || scene.reasons.length > 0)) {
    return false;
  }

  const ground = scene?.outside ?? fill;

  return contrastRatio(blend(ink, ground), ground) >= NEED;
};

const wordsDrawn = (el: Element, ctx: RuleContext): boolean =>
  PSEUDOS.some((pseudo) => {
    const text = pseudoText(el, pseudo);
    const style = getComputedStyle(el, pseudo);

    return (
      WORDS.test(text) &&
      !iconFontText(el, text, pseudo) &&
      shownPseudo(style) &&
      fitsInside(el, text, style) &&
      readsInside(el, style, ctx)
    );
  });

const SPOT_SIDES = ["left", "right", "top", "bottom"] as const;

const radiosNamed = (
  within: Element,
  ctx: RuleContext
): Map<string, HTMLInputElement[]> =>
  ctx.pass("non-text:radios", () => {
    const named = new Map<string, HTMLInputElement[]>();

    for (const el of everywhere("input[type=radio]", within, ctx)) {
      if (el instanceof HTMLInputElement && el.name !== "") {
        const known = named.get(el.name) ?? [];

        known.push(el);
        named.set(el.name, known);
      }
    }

    return named;
  });

const sameSpot = (a: DOMRect, b: DOMRect): boolean =>
  SPOT_SIDES.every((side) => Math.abs(a[side] - b[side]) < 1);

const uncutWithin = (visual: Element, ctx: RuleContext): boolean =>
  [visual, ...flatInside(visual, ctx)].every((part) =>
    uncut(getComputedStyle(part))
  );

const sharesSpot = (
  input: HTMLInputElement,
  visual: Element,
  ctx: RuleContext
): boolean => {
  const group = radiosNamed(input, ctx).get(input.name) ?? [];
  const box = visual.getBoundingClientRect();

  return group.some((other) => {
    const drawn =
      other !== input && other.form === input.form ? standInOf(other) : null;

    return (
      drawn !== null &&
      drawn !== visual &&
      !isInvisible(drawn) &&
      sameSpot(drawn.getBoundingClientRect(), box) &&
      uncutWithin(drawn, ctx) &&
      (paintsBefore(visual, drawn) || !uncutWithin(visual, ctx))
    );
  });
};

const nativeChoice = (el: HTMLInputElement, ctx: RuleContext) => {
  const role = roleOf(el);

  if (getComputedStyle(el).appearance === "none" && !visuallyHidden(el)) {
    return isInvisible(el) || wordsDrawn(el, ctx)
      ? null
      : choiceFinding(el, el, role, ctx);
  }

  const visual = hiddenInputVisual(el, ctx);

  return visual === null || sharesSpot(el, visual, ctx)
    ? null
    : choiceFinding(el, visual, role, ctx);
};

const customChoice = (
  el: Element,
  role: string,
  ctx: RuleContext
): Finding | null => {
  if (isInvisible(el) || contentOf(el, ctx).kind === "text") {
    return null;
  }

  return choiceFinding(el, el, role, ctx);
};

const thumbFinding = (el: Element, ctx: RuleContext): Finding | null => {
  if (el instanceof HTMLInputElement || isInvisible(el)) {
    return null;
  }

  const rect = el.getBoundingClientRect();

  if (rect.width < BOX_MIN || rect.height < BOX_MIN) {
    return null;
  }

  const scene = sceneOf(el, rect, ctx);

  if (scene === null) {
    return null;
  }

  const opacity = Number(getComputedStyle(el).opacity);
  const look = lookOf(getComputedStyle(el), scene, opacity, ctx);
  const best = strongest(look.cues);

  if (best === null || best.ratio >= NEED || best.ratio < VISIBLE) {
    return null;
  }

  return review(
    REASONS.slider,
    measured("thumb", best.color, scene.outside, best.ratio, best.part)
  );
};

const paintKey = (el: Element): string => {
  const style = getComputedStyle(el);
  const parts = [
    style.backgroundColor,
    style.backgroundImage,
    style.boxShadow,
    style.outlineStyle,
    ...SIDES.map((side) => {
      const width = style.getPropertyValue(`border-${side}-width`);
      const kind = style.getPropertyValue(`border-${side}-style`);

      return leadingNumber(width) > 0 && kind !== "none"
        ? `${width} ${kind} ${style.getPropertyValue(`border-${side}-color`)}`
        : "";
    }),
  ];

  for (const pseudo of PSEUDOS) {
    const before = getComputedStyle(el, pseudo);

    parts.push(
      before.content,
      before.backgroundColor,
      leadingNumber(before.borderBottomWidth) > 0
        ? before.borderBottomColor
        : "",
      before.borderBottomWidth
    );
  }

  return parts.join("|");
};

const isSelected = (el: Element, role: string): boolean => {
  if (role === "tab") {
    return attrOf(el, "aria-selected") === "true";
  }

  if (role === "radio") {
    return attrOf(el, "aria-checked") === "true";
  }

  return attrOf(el, "aria-pressed") === "true";
};

const groupOf = (el: Element, role: string): Element | null => {
  const owner = GROUPS[role];

  return owner === undefined ? parentOf(el) : closestOf(el, owner);
};

const markedByGroup = (
  el: Element,
  role: string,
  scene: Scene,
  ctx: RuleContext
): boolean => {
  const group = groupOf(el, role);
  const rect = el.getBoundingClientRect();

  const members = group === null ? [] : flatKids(group, ctx);

  if (group === null || members.length > MAX_TABS) {
    return false;
  }

  for (const node of members) {
    const box = node.getBoundingClientRect();

    if (
      holdsFlat(node, el) ||
      roleOf(node) === role ||
      isInvisible(node) ||
      !paintsSomething(node) ||
      Math.min(box.right, rect.right) - Math.max(box.left, rect.left) <
        rect.width / 2
    ) {
      continue;
    }

    const look = lookOf(
      getComputedStyle(node),
      scene,
      opacityOf(node, group),
      ctx
    );

    if ((strongest(look.cues)?.ratio ?? 0) >= NEED) {
      return true;
    }
  }

  return false;
};

const peerOf = (
  el: Element,
  role: string,
  ctx: RuleContext
): Element | null => {
  const group = groupOf(el, role);

  if (group === null) {
    return null;
  }

  const mark = role === "button" ? "[aria-pressed]" : `[role="${role}"]`;
  const peers = flatInside(group, ctx).filter((at) => matchesOf(at, mark));

  if (peers.length > MAX_TABS) {
    return null;
  }

  for (const peer of peers) {
    if (
      peer !== el &&
      !isSelected(peer, role) &&
      !isDisabled(peer) &&
      !isInvisible(peer)
    ) {
      return peer;
    }
  }

  return null;
};

const textKey = (style: CSSStyleDeclaration): string =>
  `${style.color}|${style.fontWeight}|${style.textDecorationLine}|${style.textDecorationColor}`;

const selectedFinding = (
  el: Element,
  role: string,
  ctx: RuleContext
): Finding | null => {
  if (!isSelected(el, role) || isInvisible(el)) {
    return null;
  }

  const peer = peerOf(el, role, ctx);

  if (
    peer === null ||
    textKey(getComputedStyle(el)) !== textKey(getComputedStyle(peer)) ||
    paintKey(el) === paintKey(peer)
  ) {
    return null;
  }

  const rect = el.getBoundingClientRect();
  const scene = sceneOf(el, rect, ctx);

  if (scene === null || markedByGroup(el, role, scene, ctx)) {
    return null;
  }

  const opacity = Number(getComputedStyle(el).opacity);
  const look = lookOf(getComputedStyle(el), scene, opacity, ctx);
  const pseudos = pseudoLook(el, scene, look, opacity, ctx);
  const best = strongest(look.cues);
  const top = Math.max(best?.ratio ?? 0, pseudos.best);

  if (top >= NEED || (best === null && !pseudos.present)) {
    return null;
  }

  return review(
    REASONS.selected,
    measured(
      "selected",
      best?.color ?? scene.outside,
      scene.outside,
      top,
      best?.part ?? "indicator"
    )
  );
};

const isSegment = (el: Element, role: string, ctx: RuleContext): boolean => {
  if (
    role !== "radio" ||
    !isSelected(el, role) ||
    contentOf(el, ctx).kind !== "graphic"
  ) {
    return false;
  }

  const peer = peerOf(el, role, ctx);

  return (
    peer !== null &&
    !paintsSomething(peer) &&
    contentOf(peer, ctx).kind === "graphic"
  );
};

const skipped = (el: Element, ctx: RuleContext): boolean =>
  ctx.isOwn(el) || isDisabled(el) || isInert(el) || isAriaHidden(el);

const findingFor = (el: Element, ctx: RuleContext): Finding | null => {
  const role = roleOf(el);

  if (
    el instanceof HTMLInputElement &&
    (el.type === "checkbox" || el.type === "radio")
  ) {
    return nativeChoice(el, ctx);
  }

  if (CHOICE_ROLES.has(role)) {
    if (role === "radio" && contentOf(el, ctx).kind === "text") {
      return selectedFinding(el, role, ctx);
    }

    return isSegment(el, role, ctx)
      ? (iconOnly(el, ctx) ?? selectedFinding(el, role, ctx))
      : customChoice(el, role, ctx);
  }

  if (role === "slider") {
    return thumbFinding(el, ctx);
  }

  if (role === "tab") {
    return selectedFinding(el, role, ctx);
  }

  if (!ICON_ROLES.has(role) || isInvisible(el)) {
    return null;
  }

  if (role === "button" && attrOf(el, "aria-pressed") !== null) {
    return contentOf(el, ctx).kind === "text"
      ? selectedFinding(el, "button", ctx)
      : iconOnly(el, ctx);
  }

  return iconOnly(el, ctx);
};

const drawnFor = (el: Element): Element =>
  el instanceof HTMLInputElement &&
  (isInvisible(el) ||
    visuallyHidden(el) ||
    getComputedStyle(el).appearance !== "none")
    ? (standInOf(el) ?? el)
    : el;

const checkBare = (el: Element, ctx: RuleContext): Finding | null => {
  if (skipped(el, ctx)) {
    return null;
  }

  watchGrounds(el, ctx);

  const found = findingFor(el, ctx);

  if (found === null || veiled(el, ctx)) {
    return null;
  }

  const drawn = drawnFor(el);
  const again = (): Finding | null => findingFor(el, ctx);

  return barelyThere(drawn) || cutAway(drawn)
    ? null
    : throughFaint(
        drawn,
        throughFade(drawn, found, again, ctx),
        {
          again,
          ask: ({ data = {} }) => review(FAINT_REASON, data),
        },
        ctx
      );
};

const check = (el: Element, ctx: RuleContext): Finding | null =>
  besideVeils(el, ctx, () => checkBare(el, ctx));

const PARTS: Record<string, string> = {
  box: "control",
  icon: "icon",
  mark: "check mark",
  selected: "selected marker",
  switch: "switch",
  thumb: "slider thumb",
};

const known = (issue: Issue): boolean =>
  typeof issue.data?.ratio === "number" && issue.data.fg !== undefined;

const EDGES: Record<string, string> = {
  border: "border",
  fill: "fill",
  "inset ring": "ring",
  outline: "outline",
  ring: "ring",
};

const SURE: ReadonlySet<string> = new Set([
  REASONS.mark,
  REASONS.rounding,
  REASONS.selected,
  REASONS.slider,
  COVERED_REASON,
]);

const LINES: Record<string, string> = {
  [COVERED_REASON]: COVERED_LINE,
  [REASONS.blend]: "It blends with what is behind it",
  [REASONS.border]: "Its border style shades the color",
  [REASONS.brand]: "It may be a logo, which is exempt",
  [REASONS.children]: "Something inside it also paints",
  [REASONS.colors]: "It uses more than one color",
  [REASONS.context]: "Its color comes from context paint",
  [REASONS.disabled]: "Looks disabled, which is exempt",
  [REASONS.drawn]: "A neighbor may draw its edge",
  [REASONS.filter]: "A filter changes its color",
  [REASONS.hairline]: "Its edge is thinner than a pixel",
  [REASONS.inside]: "It stands out only on its own fill",
  [REASONS.marker]: "Markers draw part of it",
  [REASONS.mark]: "The mark is faint inside the box",
  [REASONS.mask]: "A mask may change its colors",
  [REASONS.paint]: "It is painted with a gradient or pattern",
  [REASONS.pseudo]: "A pseudo-element draws part of it",
  [REASONS.rounding]: "Within rounding of the threshold",
  [REASONS.scheme]: "The background follows the color scheme",
  [REASONS.selected]: "Only a faint line or fill marks it",
  [REASONS.shadow]: "A soft shadow may outline it",
  [REASONS.slider]: "The thumb is hard to see",
  [REASONS.sprite]: "Its colors may be set in the sprite",
  [REASONS.switch]: "Judged by track and thumb together",
  [REASONS.translucent]: "Part of it is see-through",
  [REASONS.unparsed]: "A color could not be read",
  [REASONS.wide]: "Its wide-gamut color is clipped",
  [MEDIA_REASON]: "It sits over an image or video",
};

const NOTES: Record<string, string> = {
  [REASONS.brand]: "fine if it is a brand mark",
};

const GRADIENT = /gradient\(/u;

const backdropOf = (el: Element): string => {
  for (let node: Element | null = el; node; node = flatParentOf(node)) {
    const image = getComputedStyle(node).backgroundImage;

    if (image !== "none" && image !== "") {
      return GRADIENT.test(image) ? "gradient" : "image";
    }
  }

  return "image";
};

const isBackdrop = (reason: string): boolean =>
  reason !== REASONS.paint &&
  (reason === REASONS.image || reason.includes("gradient"));

const isSure = (issue: Issue): boolean =>
  known(issue) && (issue.tier === "certain" || SURE.has(String(issue.reason)));

const partOf = (issue: Issue): string => {
  const kind = String(issue.data?.kind);
  const edge = EDGES[String(issue.data?.part)];

  return kind === "box" && edge !== undefined
    ? edge
    : (PARTS[kind] ?? "control");
};

const headline = (issue: Issue): string =>
  isSure(issue)
    ? `${PARTS[String(issue.data?.kind)] ?? "control"} contrast ${ratioText(Number(issue.data?.ratio))}, needs 3:1`
    : `${partOf(issue)} contrast unknown, needs 3:1`;

const reasonLine = (issue: Issue): string => {
  const reason = issue.reason ?? "";

  if (isBackdrop(reason)) {
    return `It sits on ${backdropOf(issue.el) === "gradient" ? "a gradient" : "an image"}`;
  }

  return LINES[reason] ?? capitalize(reason);
};

const noteOf = (issue: Issue): string | undefined => {
  const reason = issue.reason ?? "";

  if (isBackdrop(reason) && backdropOf(issue.el) === "gradient") {
    return "check the edge at both ends";
  }

  return NOTES[reason];
};

const value = (issue: Issue): string =>
  known(issue) ? ratioText(Number(issue.data?.ratio)) : "contrast ?";

const fix = (issue: Issue): Fix =>
  issue.data?.kind === "icon" || issue.data?.kind === "mark"
    ? {
        text: "darken the icon or change the background behind it until the ratio reaches 3:1",
      }
    : {
        text: "give the control a border or fill with at least 3:1 against the background next to it",
      };

const evidence = (issue: Issue): Evidence => {
  const data = issue.data ?? {};

  if (!known(issue)) {
    return { kind: "text", text: `${issue.reason ?? ""}, needs 3:1` };
  }

  const fg = String(data.fg);
  const bg = String(data.bg);
  const part = String(data.part);
  const shown = capitalize(part);

  return {
    bg,
    fg,
    kind: "swatch",
    lines: [
      `${ratioText(Number(data.ratio))}, needs 3:1. ${shown} ${hexOf(fg)} on ${hexOf(bg)}`,
    ],
  };
};

const isShown = (data: Data): boolean =>
  typeof data.fg === "string" && data.part !== "none" && data.ratio !== "?";

const verbOf = (fgCss: string, nextCss: string): string => {
  const fg = parseColor(fgCss)?.rgba;
  const next = parseColor(nextCss)?.rgba;

  return fg !== undefined &&
    next !== undefined &&
    luminance(next) > luminance(fg)
    ? "Lightened"
    : "Darkened";
};

const fixedLine = (issue: Issue, nextCss: string): string => {
  const verb = verbOf(String(issue.data?.fg), nextCss);
  const kind = String(issue.data?.kind);

  return kind === "icon" || kind === "mark"
    ? `${verb} just enough to pass`
    : `${verb} the ${partOf(issue)} just enough`;
};

const card = (issue: Issue): CardCopy => {
  const data = issue.data ?? {};
  const sure = isSure(issue);
  const shown = isShown(data);
  const sheet: SheetRow[] = shown
    ? [
        {
          kind: "code",
          ratio: sure ? ratioText(Number(data.ratio)) : undefined,
          sign: "-",
          swatch: String(data.fg),
          text: hexOf(String(data.fg)),
        },
      ]
    : [];
  const suggestion =
    sure && shown
      ? suggestColor(String(data.fg), String(data.bg), NEED, "hex")
      : null;
  const hint = noteOf(issue);

  if (suggestion !== null) {
    sheet.push({
      kind: "code",
      ratio: ratioText(suggestion.ratio),
      sign: "+",
      swatch: suggestion.hex,
      text: suggestion.css,
    });
  } else if (sure) {
    sheet.push(backgroundNote(String(data.fg), String(data.bg)));
  }

  if (hint !== undefined) {
    sheet.push(note(hint));
  }

  if (issue.tier !== "certain") {
    return { line: reasonLine(issue), sheet };
  }

  return {
    line:
      suggestion === null
        ? aloneLine(partOf(issue))
        : fixedLine(issue, suggestion.hex),
    sheet,
  };
};

const nonTextContrast: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Contrast?",
    family: "contrast",
    gate: { attrs: ["role", "href"], tags: ["input", "button"] },
    help: "checkboxes, radios, switches and icon-only buttons need 3:1 contrast against the colors next to them, so people can find them and see their state.",
    id: RULE_ID,
    label: "non-text contrast",
    level: "aa",
    shadow: true,
    source: "WCAG 2.2",
    tier: "certain",
    title: "control or icon contrast is too low",
    wcag: "1.4.11",
  },
  prepare: prepareCssAndCover,
  scope: "element",
  value,
};

export { SHADOW_COLOR, nonTextContrast, strongest };
