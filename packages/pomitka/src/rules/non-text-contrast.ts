import { accessibleName } from "../core/accname";
import { roleOf } from "../core/aria";
import {
  TRANSPARENT,
  contrastRatio,
  luminance,
  over,
  parseColor,
  premultiply,
  toCss,
  toHex,
  unpremultiply,
} from "../core/color";
import type { Rgba } from "../core/color";
import { DOC } from "../core/doc";
import {
  isAriaHidden,
  isDisabled,
  isInert,
  isInvisible,
  tagOf,
  clipsAll,
} from "../core/dom";
import { attrOf, closestOf, isTextNode, parentOf } from "../core/el";
import { leadingNumber } from "../core/number";
import { mayHavePseudos } from "../core/pseudo";
import { suggestColor } from "../core/suggest";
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
  MEDIA_REASON,
  canvasColor,
  chainOf,
  compose,
  inViewport,
  intersects,
  isMedia,
  rootsOf,
  walkChain,
} from "./contrast";

type Kind = "box" | "switch" | "icon" | "mark" | "thumb" | "selected";

type Cue = { part: string; color: Rgba; ratio: number };

type Canvas = ReturnType<typeof canvasColor>;

type Scene = {
  canvas: Canvas;
  chain: Element[];
  outside: Rgba;
  reasons: string[];
};

type Paint = { color: Rgba | null; reasons: string[] } | null;

type Look = {
  cues: Cue[];
  reasons: string[];
  inside: Rgba;
};

type Graphic = { el: Element; pseudo: "::before" | "::after" | null };

type Content =
  | { kind: "text" }
  | { kind: "other" }
  | { kind: "graphic"; graphic: Graphic }
  | { kind: "empty" };

type Target = { el: Element; allowed: readonly Element[] };

const RULE_ID = "non-text-contrast";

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

const PROBE = 2;

const HAIRLINE = 1;

const COLOUR_STEP = 1.5 / 255;

const PRIVATE_FIRST = 0xe0_00;

const PRIVATE_LAST = 0xf8_ff;

const HUMAN_TEXT = /[\p{L}\p{N}]/u;

const ICON_FONT =
  /material (?:icons|symbols)|font ?awesome|icomoon|glyphicons|ionicons|remixicon|codicon|bootstrap-icons|lucide|tabler/iu;

const QUOTED = /^"(?<text>.*)"$/u;

const SIDES = ["top", "right", "bottom", "left"] as const;

const PSEUDOS = ["::before", "::after"] as const;

const PLAIN_BORDERS = new Set(["solid", "dashed", "dotted", "double"]);

const SHADOW_SPLIT = /,(?![^(]*\))/u;

const SHADOW_COLOR =
  /(?:rgba?|hsla?|color|oklch|oklab|lab|lch)\([^)]*\)|#[\da-f]+|transparent/iu;

const PX = /-?[\d.]+px/gu;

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

const LOGO = /logo|brand/iu;

const BRANDS =
  /\b(?:github|gitlab|twitter|x\.com|facebook|instagram|linkedin|youtube|discord|slack|tiktok|reddit|mastodon|bluesky|threads|dribbble|behance|figma|google|apple|microsoft|whatsapp|telegram|pinterest|twitch|spotify|medium|npm|vercel)\b/iu;

const DARK_CANVAS: Rgba = { a: 1, b: 18 / 255, g: 18 / 255, r: 18 / 255 };

const OFFSCREEN = "offscreen, confirmed when scrolled into view";

const REASONS = {
  border: "the border style shades its own color",
  brand: "the icon may be a logo, which 1.4.11 exempts",
  children: "something inside the control also paints",
  colors: "the icon uses more than one color",
  context: "the icon color comes from context paint",
  drawn: "nothing on the control itself draws it, a neighbour may",
  filter: "a filter changes the icon color",
  hairline: "the edge is thinner than a pixel",
  image: "the control has a background image",
  inside: "the edge stands out only against the control's own fill",
  mark: "the check mark is faint against the box",
  paint: "the icon is painted with a gradient or pattern",
  pseudo: "a pseudo-element draws part of the control",
  rounding: "the ratio is within rounding of the threshold",
  scheme: "the page background depends on the color scheme",
  selected: "the selected item is marked only by a faint line or fill",
  shadow: "a soft shadow may outline the control",
  slider: "the slider thumb is hard to see",
  sprite: "the icon comes from a sprite, its colors may be set inside it",
  switch: "a switch is judged by its track and thumb together",
  translucent: "part of the icon is see-through",
  unparsed: "a color could not be read",
  wide: "a wide-gamut color is clipped to srgb before measuring",
} as const;

const TARGETS = new WeakMap<Element, Target>();

const colorOf = (value: string): Rgba | null => parseColor(value)?.rgba ?? null;

const isWide = (value: string): boolean =>
  parseColor(value)?.outOfGamut ?? false;

const stack = (top: Rgba, bottom: Rgba): Rgba =>
  unpremultiply(over(premultiply(top), premultiply(bottom)));

const faded = (color: Rgba, opacity: number): Rgba => ({
  ...color,
  a: color.a * opacity,
});

const clippedAway = (style: CSSStyleDeclaration): boolean =>
  style.position !== "static" &&
  style.position !== "relative" &&
  clipsAll(style);

const tiny = (el: Element, style: CSSStyleDeclaration): boolean => {
  const rect = el.getBoundingClientRect();

  return (
    (rect.width <= 1 || rect.height <= 1) &&
    (style.overflow !== "visible" || style.position === "absolute")
  );
};

const visuallyHidden = (el: Element): boolean => {
  const style = getComputedStyle(el);

  return clippedAway(style) || tiny(el, style) || Number(style.opacity) === 0;
};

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

const pseudoText = (el: Element, pseudo: "::before" | "::after"): string => {
  const { content } = getComputedStyle(el, pseudo);

  return QUOTED.exec(content)?.groups?.text ?? "";
};

const iconFontText = (el: Element, text: string): boolean =>
  privateUse(text) || ICON_FONT.test(getComputedStyle(el).fontFamily);

const directText = (el: Element): string => {
  let text = "";

  for (let node = el.firstChild; node; node = node.nextSibling) {
    if (isTextNode(node)) {
      text += node.nodeValue ?? "";
    }
  }

  return text;
};

const pseudoGraphic = (el: Element): Graphic | "text" | null => {
  for (const pseudo of PSEUDOS) {
    const text = pseudoText(el, pseudo);

    if (text.trim() === "") {
      continue;
    }

    if (iconFontText(el, text)) {
      return { el, pseudo };
    }

    if (HUMAN_TEXT.test(text)) {
      return "text";
    }
  }

  return null;
};

const inspect = (
  el: Element,
  control: Element,
  graphics: Graphic[],
  pseudos: boolean
): "text" | "other" | "skip" | "descend" => {
  if (el !== control && (isInvisible(el) || visuallyHidden(el))) {
    return "skip";
  }

  const tag = tagOf(el);

  if (tag === "svg") {
    graphics.push({ el, pseudo: null });

    return "skip";
  }

  const style = getComputedStyle(el);

  if (
    MEDIA.has(tag) ||
    style.backgroundImage !== "none" ||
    (style.maskImage !== "" && style.maskImage !== "none")
  ) {
    return "other";
  }

  const own = directText(el);

  if (own.trim() !== "") {
    if (iconFontText(el, own)) {
      graphics.push({ el, pseudo: null });
    } else if (HUMAN_TEXT.test(own)) {
      return "text";
    }
  }

  const pseudo = pseudos ? pseudoGraphic(el) : null;

  if (pseudo === "text") {
    return "text";
  }

  if (pseudo !== null) {
    graphics.push(pseudo);
  }

  return "descend";
};

const contentOf = (control: Element, ctx: RuleContext): Content => {
  const graphics: Graphic[] = [];
  const pseudos = mayHavePseudos(control, ctx);
  const queue: [Element, number][] = [[control, 0]];
  let seen = 0;

  for (let item = queue.shift(); item; item = queue.shift()) {
    const [el, depth] = item;

    seen += 1;

    if (seen > MAX_NODES || depth > MAX_DEPTH) {
      return { kind: "other" };
    }

    const found = inspect(el, control, graphics, pseudos);

    if (found === "text" || found === "other") {
      return { kind: found };
    }

    if (found === "descend") {
      for (const child of el.children) {
        queue.push([child, depth + 1]);
      }
    }
  }

  if (graphics.length > 1) {
    return { kind: "other" };
  }

  const [graphic] = graphics;

  return graphic ? { graphic, kind: "graphic" } : { kind: "empty" };
};

const canvasesOf = (ctx: RuleContext): Canvas[] => {
  const canvas = canvasColor(ctx);

  return canvas.unknown
    ? [canvas, { color: DARK_CANVAS, unknown: true }]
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
    outside: compose(chain, TRANSPARENT, canvas, ctx).bg,
    reasons,
  };
};

const paintOn = (scene: Scene, color: Rgba, ctx: RuleContext): Rgba =>
  compose(scene.chain, color, scene.canvas, ctx).fg;

const shadowParts = (raw: string) =>
  raw === "none"
    ? []
    : raw.split(SHADOW_SPLIT).map((part) => {
        const colour = SHADOW_COLOR.exec(part)?.[0] ?? "";
        const [x = 0, y = 0, blur = 0, spread = 0] = (
          part.replace(colour, "").match(PX) ?? []
        ).map(leadingNumber);

        return {
          blur,
          color: colorOf(colour === "" ? "currentcolor" : colour),
          inset: part.includes("inset"),
          raw: colour,
          spread,
          x,
          y,
        };
      });

type Painter = {
  scene: Scene;
  opacity: number;
  fill: Rgba;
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
  const color = colorOf(raw);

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
    style.backgroundClip === "border-box" ? stack(color, painter.fill) : color
  );
};

const addShadows = (painter: Painter, style: CSSStyleDeclaration): void => {
  for (const shadow of shadowParts(style.boxShadow)) {
    if (shadow.color === null) {
      painter.reasons.push(REASONS.unparsed);
      continue;
    }

    if (shadow.color.a === 0) {
      continue;
    }

    if (isWide(shadow.raw)) {
      painter.reasons.push(REASONS.wide);
    }

    const ring =
      shadow.blur === 0 &&
      shadow.spread >= HAIRLINE &&
      Math.abs(shadow.x) < HAIRLINE &&
      Math.abs(shadow.y) < HAIRLINE;
    const local = shadow.inset
      ? stack(shadow.color, painter.fill)
      : shadow.color;

    if (ring) {
      addCue(painter, shadow.inset ? "inset ring" : "ring", local);
      continue;
    }

    const painted = paintOn(
      painter.scene,
      faded(local, painter.opacity),
      painter.ctx
    );

    if (contrastRatio(painted, painter.scene.outside) >= NEED - MARGIN) {
      painter.reasons.push(REASONS.shadow);
    }
  }
};

const addOutline = (painter: Painter, style: CSSStyleDeclaration): void => {
  const outline = colorOf(style.outlineColor);

  if (
    style.outlineStyle !== "none" &&
    leadingNumber(style.outlineWidth) > 0 &&
    outline !== null &&
    outline.a > 0
  ) {
    addCue(painter, "outline", outline);
  }
};

const lookOf = (
  style: CSSStyleDeclaration,
  scene: Scene,
  opacity: number,
  ctx: RuleContext
): Look => {
  const fill = colorOf(style.backgroundColor);

  if (fill === null) {
    return { cues: [], inside: scene.outside, reasons: [REASONS.unparsed] };
  }

  const inside = paintOn(scene, faded(fill, opacity), ctx);
  const painter: Painter = {
    ctx,
    cues: [],
    fill,
    inside,
    opacity,
    reasons: isWide(style.backgroundColor) ? [REASONS.wide] : [],
    scene,
  };

  if (fill.a > 0) {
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

  if (style.backgroundImage !== "none") {
    painter.reasons.push(REASONS.image);
  }

  return { cues: painter.cues, inside, reasons: painter.reasons };
};

const strongest = (cues: readonly Cue[]): Cue | null => {
  let top: Cue | null = null;

  for (const cue of cues) {
    if (top === null || cue.ratio > top.ratio) {
      top = cue;
    }
  }

  return top;
};

const pseudoLook = (
  el: Element,
  scene: Scene,
  look: Look,
  opacity: number,
  ctx: RuleContext
): { best: number; present: boolean } => {
  let best = 0;
  let present = false;

  for (const pseudo of PSEUDOS) {
    const style = getComputedStyle(el, pseudo);

    if (style.content === "none" || style.content === "normal") {
      continue;
    }

    present = true;

    const inner: Scene = { ...scene, outside: look.inside };
    const drawn = lookOf(style, inner, opacity, ctx);

    for (const cue of drawn.cues) {
      best = Math.max(best, cue.ratio);
    }
  }

  return { best, present };
};

const paintsSomething = (el: Element): boolean => {
  if (tagOf(el) === "svg") {
    return true;
  }

  const style = getComputedStyle(el);
  const fill = colorOf(style.backgroundColor);

  return (
    (fill !== null && fill.a > 0) ||
    style.backgroundImage !== "none" ||
    style.boxShadow !== "none" ||
    SIDES.some(
      (side) =>
        leadingNumber(style.getPropertyValue(`border-${side}-width`)) > 0 &&
        style.getPropertyValue(`border-${side}-style`) !== "none"
    )
  );
};

const childrenLook = (
  el: Element,
  look: Look,
  scene: Scene,
  opacity: number,
  ctx: RuleContext
): { best: number; present: boolean } => {
  let best = 0;
  let present = false;
  let count = 0;

  for (const child of el.children) {
    count += 1;

    if (count > MAX_CHILDREN) {
      return { best: 0, present: true };
    }

    if (
      isInvisible(child) ||
      visuallyHidden(child) ||
      !paintsSomething(child)
    ) {
      continue;
    }

    present = true;

    if (tagOf(child) === "svg") {
      continue;
    }

    const inner: Scene = { ...scene, outside: look.inside };
    const drawn = lookOf(getComputedStyle(child), inner, opacity, ctx);

    for (const cue of drawn.cues) {
      best = Math.max(best, cue.ratio);
    }
  }

  return { best, present };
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
    node = parentOf(node)
  ) {
    opacity *= Number(getComputedStyle(node).opacity);
    depth += 1;
  }

  return opacity;
};

const sameColour = (a: Rgba, b: Rgba): boolean =>
  Math.abs(a.r - b.r) < COLOUR_STEP &&
  Math.abs(a.g - b.g) < COLOUR_STEP &&
  Math.abs(a.b - b.b) < COLOUR_STEP &&
  Math.abs(a.a - b.a) < COLOUR_STEP;

const addPaint = (
  raw: string,
  alpha: number,
  colours: Rgba[],
  reasons: string[]
): void => {
  if (raw === "none" || raw === "") {
    return;
  }

  if (raw.includes("url(")) {
    reasons.push(REASONS.paint);

    return;
  }

  if (raw.startsWith("context")) {
    reasons.push(REASONS.context);

    return;
  }

  const color = colorOf(raw);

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

  if (!colours.some((known) => sameColour(known, paint))) {
    colours.push(paint);
  }
};

const svgPaint = (svg: Element): Paint => {
  const colours: Rgba[] = [];
  const reasons: string[] = [];
  const shapes = svg.querySelectorAll(SHAPES);

  if (shapes.length > MAX_SHAPES) {
    return null;
  }

  for (const shape of shapes) {
    if (closestOf(shape, UNPAINTED) !== null) {
      continue;
    }

    const style = getComputedStyle(shape);

    if (style.display === "none" || style.visibility !== "visible") {
      continue;
    }

    const tag = tagOf(shape);

    if (tag === "image") {
      return null;
    }

    if (tag === "use") {
      reasons.push(REASONS.sprite);
    }

    if (style.filter !== "none") {
      reasons.push(REASONS.filter);
    }

    const opacity = opacityOf(shape, svg);

    addPaint(style.fill, opacity * Number(style.fillOpacity), colours, reasons);

    if (leadingNumber(style.strokeWidth) > 0) {
      addPaint(
        style.stroke,
        opacity * Number(style.strokeOpacity),
        colours,
        reasons
      );
    }
  }

  if (colours.length > 1) {
    reasons.push(REASONS.colors);
  }

  const [color] = colours;

  if (color === undefined) {
    return reasons.length > 0 ? { color: null, reasons } : null;
  }

  return { color, reasons };
};

const fontPaint = (graphic: Graphic): Paint => {
  const style = getComputedStyle(graphic.el, graphic.pseudo);
  const raw = style.webkitTextFillColor || style.color;
  const color = colorOf(raw);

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

  if (style.textShadow !== "none") {
    reasons.push(REASONS.shadow);
  }

  return color.a === 0 ? null : { color, reasons };
};

const paintOf = (graphic: Graphic): Paint =>
  graphic.pseudo === null && tagOf(graphic.el) === "svg"
    ? svgPaint(graphic.el)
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

const decide = (
  el: Element,
  target: Target,
  rect: DOMRect,
  reasons: readonly string[],
  ratio: number,
  data: Data
): Finding => {
  const [reason] = reasons;

  if (reason !== undefined) {
    return review(reason, data);
  }

  if (ratio > NEED - MARGIN) {
    return review(REASONS.rounding, data);
  }

  if (!inViewport(rect)) {
    return { ...review(OFFSCREEN, data), pending: true };
  }

  TARGETS.set(el, target);

  return { confirm: true, data, rule: RULE_ID, tier: "certain" };
};

const isHome = (control: Element): boolean => {
  if (!(control instanceof HTMLAnchorElement) || control.href === "") {
    return false;
  }

  try {
    const url = new URL(control.href);

    return (
      url.origin === globalThis.location.origin &&
      (url.pathname === "/" || url.pathname === "") &&
      url.hash === ""
    );
  } catch {
    return false;
  }
};

const logoLike = (control: Element, graphic: Element): boolean =>
  isHome(control) ||
  [control, graphic].some((node) =>
    LOGO.test(
      `${attrOf(node, "class") ?? ""} ${attrOf(node, "id") ?? ""} ${attrOf(node, "aria-label") ?? ""}`
    )
  );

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

  const paint = paintOf(graphic);

  if (paint === null) {
    return null;
  }

  const chain = chainOf(graphic.el, ctx);
  const walked = walkChain(chain, rect, ctx);

  if (walked.hidden) {
    return null;
  }

  const canvas = canvasColor(ctx);
  const reasons = [...paint.reasons, ...walked.reasons];

  if (walked.wide) {
    reasons.push(REASONS.wide);
  }

  if (!walked.opaque && canvas.unknown) {
    reasons.push(REASONS.scheme);
  }

  if (paint.color === null) {
    return review(reasons[0] ?? REASONS.paint, {
      kind,
      need: NEED,
      part: "icon",
      ratio: "?",
    });
  }

  const { color } = paint;
  const [colors] = canvasesOf(ctx)
    .map((each) => compose(chain, color, each, ctx))
    .toSorted((a, b) => contrastRatio(a.fg, a.bg) - contrastRatio(b.fg, b.bg));

  if (colors === undefined) {
    return null;
  }

  const ratio = contrastRatio(colors.fg, colors.bg);

  if (Number.isNaN(ratio) || ratio >= NEED) {
    return null;
  }

  const data = measured(kind, colors.fg, colors.bg, ratio, "icon");

  if (kind === "mark") {
    return review(REASONS.mark, data);
  }

  if (BRANDS.test(accessibleName(control).name)) {
    reasons.unshift(REASONS.brand);
  }

  return decide(
    owner,
    { allowed: [control, owner], el: graphic.el },
    rect,
    reasons,
    ratio,
    data
  );
};

const iconOnly = (control: Element, ctx: RuleContext): Finding | null => {
  if (control instanceof HTMLInputElement) {
    return null;
  }

  const content = contentOf(control, ctx);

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
  const svg = visual.querySelector("svg");

  return svg === null
    ? null
    : iconFinding(owner, visual, { el: svg, pseudo: null }, "mark", ctx);
};

const worstLook = (
  visual: Element,
  rect: DOMRect,
  opacity: number,
  ctx: RuleContext
): { scene: Scene; look: Look; best: Cue | null } | null => {
  let worst: { scene: Scene; look: Look; best: Cue | null } | null = null;

  for (const canvas of canvasesOf(ctx)) {
    const scene = sceneOf(visual, rect, ctx, canvas);

    if (scene === null) {
      return null;
    }

    const look = lookOf(getComputedStyle(visual), scene, opacity, ctx);
    const best = strongest(look.cues);

    if (worst === null || (best?.ratio ?? 0) < (worst.best?.ratio ?? 0)) {
      worst = { best, look, scene };
    }
  }

  return worst;
};

const boxReasons = (
  kind: Kind,
  scene: Scene,
  look: Look,
  best: Cue | null,
  [pseudos, children]: readonly { present: boolean }[]
): string[] => {
  const reasons = [...scene.reasons, ...look.reasons];

  if (kind === "switch") {
    reasons.unshift(REASONS.switch);
  }

  if (pseudos?.present === true) {
    reasons.push(REASONS.pseudo);
  }

  if (children?.present === true) {
    reasons.push(REASONS.children);
  }

  if (best === null || best.ratio < VISIBLE) {
    reasons.push(REASONS.drawn);
  }

  return reasons;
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
  const kind = shapeOf(rect, role);

  if (kind === null) {
    return null;
  }

  const opacity = Number(getComputedStyle(visual).opacity);
  const worst = worstLook(visual, rect, opacity, ctx);

  if (worst === null) {
    return null;
  }

  const { scene, look, best } = worst;

  if (best !== null && best.ratio >= NEED) {
    return isChecked(owner) ? markFinding(owner, visual, ctx) : null;
  }

  if (best === null) {
    const content = contentOf(visual, ctx);

    if (content.kind === "graphic") {
      return iconFinding(owner, visual, content.graphic, "box", ctx);
    }
  }

  const pseudos = pseudoLook(visual, scene, look, opacity, ctx);
  const children = childrenLook(visual, look, scene, opacity, ctx);

  if (pseudos.best >= NEED || children.best >= NEED) {
    return null;
  }

  const ratio = best?.ratio ?? 1;
  const data = measured(
    kind,
    best?.color ?? scene.outside,
    scene.outside,
    ratio,
    best?.part ?? "none"
  );
  const reasons = boxReasons(kind, scene, look, best, [pseudos, children]);
  const allowed = owner === visual ? [visual] : [visual, owner];

  return decide(owner, { allowed, el: visual }, rect, reasons, ratio, data);
};

const hiddenInputVisual = (
  input: HTMLInputElement,
  ctx: RuleContext
): Element | null => {
  let anchor: Element = input;
  const parent = parentOf(input);

  if (
    parent !== null &&
    parent.childElementCount === 1 &&
    visuallyHidden(parent)
  ) {
    anchor = parent;
  } else if (!visuallyHidden(input)) {
    return null;
  }

  const visual = anchor.nextElementSibling;

  if (
    visual === null ||
    isInvisible(visual) ||
    visuallyHidden(visual) ||
    tagOf(visual) === "input"
  ) {
    return null;
  }

  return contentOf(visual, ctx).kind === "text" ? null : visual;
};

const nativeChoice = (el: HTMLInputElement, ctx: RuleContext) => {
  const role = roleOf(el);

  if (getComputedStyle(el).appearance === "none" && !visuallyHidden(el)) {
    return isInvisible(el) ? null : choiceFinding(el, el, role, ctx);
  }

  const visual = hiddenInputVisual(el, ctx);

  return visual === null ? null : choiceFinding(el, visual, role, ctx);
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

const textKey = (style: CSSStyleDeclaration): string =>
  `${style.color}|${style.fontWeight}|${style.textDecorationLine}|${style.textDecorationColor}`;

const paintKey = (el: Element): string => {
  const style = getComputedStyle(el);
  const parts = [
    style.backgroundColor,
    style.backgroundImage,
    style.boxShadow,
    style.outlineStyle,
    ...SIDES.map(
      (side) =>
        `${style.getPropertyValue(`border-${side}-width`)} ${style.getPropertyValue(`border-${side}-style`)} ${style.getPropertyValue(`border-${side}-color`)}`
    ),
  ];

  for (const pseudo of PSEUDOS) {
    const before = getComputedStyle(el, pseudo);

    parts.push(
      before.content,
      before.backgroundColor,
      before.borderBottomColor,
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

const peerOf = (el: Element, role: string): Element | null => {
  const owner = GROUPS[role];
  const group = owner === undefined ? parentOf(el) : closestOf(el, owner);

  if (group === null) {
    return null;
  }

  const peers = group.querySelectorAll(
    role === "button" ? "[aria-pressed]" : `[role="${role}"]`
  );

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

const selectedFinding = (
  el: Element,
  role: string,
  ctx: RuleContext
): Finding | null => {
  if (!isSelected(el, role) || isInvisible(el)) {
    return null;
  }

  const peer = peerOf(el, role);

  if (
    peer === null ||
    textKey(getComputedStyle(el)) !== textKey(getComputedStyle(peer)) ||
    paintKey(el) === paintKey(peer)
  ) {
    return null;
  }

  const rect = el.getBoundingClientRect();
  const scene = sceneOf(el, rect, ctx);

  if (scene === null) {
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

const skipped = (el: Element, ctx: RuleContext): boolean =>
  ctx.isOwn(el) || isDisabled(el) || isInert(el) || isAriaHidden(el);

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (skipped(el, ctx)) {
    return null;
  }

  const role = roleOf(el);

  if (el instanceof HTMLInputElement) {
    return el.type === "checkbox" || el.type === "radio"
      ? nativeChoice(el, ctx)
      : null;
  }

  if (CHOICE_ROLES.has(role)) {
    return role === "radio" && contentOf(el, ctx).kind === "text"
      ? selectedFinding(el, role, ctx)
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

const probePoints = (rect: DOMRect): [number, number][] => {
  const y = rect.top + rect.height / 2;

  return [
    [rect.left + rect.width / 2, y],
    [rect.left + PROBE, y],
    [rect.right - PROBE, y],
  ];
};

const clearAt = (
  target: Target,
  chain: Set<Element>,
  [x, y]: [number, number],
  ctx: RuleContext
): boolean | string => {
  const roots = rootsOf(ctx);
  let rooted = false;

  for (const hit of DOC.elementsFromPoint(document, x, y)) {
    if (
      ctx.isOwn(hit) ||
      hit === target.el ||
      target.el.contains(hit) ||
      target.allowed.includes(hit) ||
      (rooted && roots.has(hit))
    ) {
      continue;
    }

    if (isMedia(hit)) {
      return MEDIA_REASON;
    }

    const painted = colorOf(getComputedStyle(hit).backgroundColor);

    if (rooted) {
      if (painted !== null && painted.a > 0) {
        return false;
      }

      continue;
    }

    if (!chain.has(hit)) {
      return false;
    }

    if (roots.has(hit)) {
      rooted = true;
    } else if (painted?.a === 1) {
      return true;
    }
  }

  return true;
};

const confirm = (el: Element, ctx: RuleContext): boolean | string | null => {
  const target = TARGETS.get(el);

  if (target === undefined || !target.el.isConnected) {
    return false;
  }

  const rect = target.el.getBoundingClientRect();

  if (!inViewport(rect)) {
    return null;
  }

  for (const other of ctx.passthrough) {
    if (
      other.isConnected &&
      !other.contains(target.el) &&
      !target.el.contains(other) &&
      !target.allowed.includes(other) &&
      intersects(other.getBoundingClientRect(), rect)
    ) {
      return false;
    }
  }

  const chain = new Set(chainOf(target.el, ctx));

  const results = probePoints(rect).map((point) =>
    clearAt(target, chain, point, ctx)
  );
  const reason = results.find((result) => typeof result === "string");

  return reason ?? results.every((result) => result === true);
};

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
  OFFSCREEN,
]);

const LINES: Record<string, string> = {
  [REASONS.border]: "Its border style shades the color",
  [REASONS.brand]: "It may be a logo, which is exempt",
  [REASONS.children]: "Something inside it also paints",
  [REASONS.colors]: "It uses more than one color",
  [REASONS.context]: "Its color comes from context paint",
  [REASONS.drawn]: "A neighbor may draw its edge",
  [REASONS.filter]: "A filter changes its color",
  [REASONS.hairline]: "Its edge is thinner than a pixel",
  [REASONS.inside]: "It stands out only on its own fill",
  [REASONS.mark]: "The mark is faint inside the box",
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
  [OFFSCREEN]: "Confirmed once scrolled into view",
};

const NOTES: Record<string, string> = {
  [REASONS.brand]: "fine if it is a brand mark",
};

const GRADIENT = /gradient\(/u;

const backdropOf = (el: Element): string => {
  for (let node: Element | null = el; node; node = parentOf(node)) {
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
    ? `${PARTS[String(issue.data?.kind)] ?? "control"} contrast ${issue.data?.ratio}:1, needs 3:1`
    : `${partOf(issue)} contrast unknown, needs 3:1`;

const reasonLine = (issue: Issue): string => {
  const reason = issue.reason ?? "";

  if (isBackdrop(reason)) {
    return `It sits on ${backdropOf(issue.el) === "gradient" ? "a gradient" : "an image"}`;
  }

  return LINES[reason] ?? `${reason.charAt(0).toUpperCase()}${reason.slice(1)}`;
};

const noteOf = (issue: Issue): string | undefined => {
  const reason = issue.reason ?? "";

  if (isBackdrop(reason) && backdropOf(issue.el) === "gradient") {
    return "check the edge at both ends";
  }

  return NOTES[reason];
};

const value = (issue: Issue): string =>
  known(issue) ? `${issue.data?.ratio}:1` : "contrast ?";

const hexOf = (css: string): string => {
  const parsed = parseColor(css);

  return parsed ? toHex(parsed.rgba) : css;
};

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
  const shown = `${part.charAt(0).toUpperCase()}${part.slice(1)}`;

  return {
    bg,
    fg,
    kind: "swatch",
    lines: [
      `${data.ratio}:1, needs 3:1. ${shown} ${hexOf(fg)} on ${hexOf(bg)}`,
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
          ratio: sure ? `${data.ratio}:1` : undefined,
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
  const note = noteOf(issue);

  if (suggestion !== null) {
    sheet.push({
      kind: "code",
      ratio: `${suggestion.ratio}:1`,
      sign: "+",
      swatch: suggestion.hex,
      text: suggestion.css,
    });
  } else if (sure) {
    sheet.push({ kind: "note", text: "change the background behind it" });
  }

  if (note !== undefined) {
    sheet.push({ kind: "note", text: note });
  }

  if (issue.tier !== "certain") {
    return { line: reasonLine(issue), sheet };
  }

  return {
    line:
      suggestion === null
        ? "No lighter or darker shade passes"
        : fixedLine(issue, suggestion.hex),
    sheet,
  };
};

const nonTextContrast: Rule = {
  card,
  check,
  confirm,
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
    source: "WCAG 2.2",
    tier: "certain",
    title: "control or icon contrast is too low",
    wcag: "1.4.11",
  },
  scope: "element",
  value,
};

export { nonTextContrast };
