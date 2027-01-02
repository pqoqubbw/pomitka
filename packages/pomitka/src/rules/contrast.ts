import { buttonText } from "../core/accname";
import { hasPrefix, hasSuffix } from "../core/affix";
import { playingOn } from "../core/animated";
import { WIDGET_ROLES, roleOf } from "../core/aria";
import { wakeOnLoad, wakeOnShown } from "../core/awaited";
import { watchBuried } from "../core/buried";
import { canvasBlank, canvasInked } from "../core/canvas";
import { clipBounds, clipsAway } from "../core/clip";
import { shutFor } from "../core/closed";
import {
  COLOR_TOKEN,
  TRANSPARENT,
  WHITE,
  contrastRatio,
  endsOf,
  over,
  parseColor,
  piled,
  premultiply,
  ratioText,
  toCss,
  tonesIn,
  hexOf,
  holdsAll,
  luminance,
  unpremultiply,
  blend as onto,
} from "../core/color";
import type { ParsedColor, Rgba } from "../core/color";
import { columnFill } from "../core/columns";
import { conjures } from "../core/conjure";
import type { Harmless } from "../core/cover";
import {
  layersAt,
  drawnBox,
  freed,
  freeOf,
  besideVeils,
  isVeil,
  veilsSpeech,
  mightBeCovered,
  opensBehind,
  inkOver,
  outOfReach,
  pageSides,
  paintedPseudos,
  reachStop,
  shutBox,
  projectInto,
  hazeOver,
  pseudoReach,
  slides,
  quietIn,
  stirAnew,
  stirs,
  sweepsClear,
  textCovered,
  textRects,
  tilted,
  underOthers,
  upright,
  veiled,
  viewFixed,
  viewportFlow,
  lazyBoxes,
} from "../core/cover";
import { crossedBy, openedNow } from "../core/crossed";
import { derived, flatSheet, selectorsMention } from "../core/css-rules";
import type { FlatSheet } from "../core/css-rules";
import { heldInside, pictureHeld, switchesPictures } from "../core/deferred";
import { hidesBack } from "../core/depth";
import { DOC } from "../core/doc";
import {
  FOCUSABLE,
  isDisabled,
  isInvisibleWith,
  isUnexposed,
  looksOff,
  styleOf,
  tagOf,
  probeControl,
  clippedAway,
  hasOwnText,
} from "../core/dom";
import { driverOf } from "../core/driven";
import {
  attrOf,
  checkVisibilityOf,
  closestOf,
  boxParentOf,
  flatClosestOf,
  flatParentOf,
  holdsFlat,
  isPicture,
  isStubbed,
  matchesOf,
  nodeAfter,
  namedParentOf,
  parentOf,
} from "../core/el";
import { wakeInMiddle } from "../core/entering";
import { inEpoch, indexIn, sliceIn } from "../core/epoch";
import { eraOf } from "../core/era";
import { fadedBy, maskOver, sheetOver } from "../core/fade";
import type { FadeSheet } from "../core/fade";
import {
  boundsOf as boxAround,
  filledBox,
  TABLES,
  flareOf,
  lensed,
  lensKeeps,
  onlyBlurs,
  FAR,
  blendsAlone,
  fillsUnder,
  scrollsAway,
  seenFrom,
  imageMisses,
  imagesSized,
  inertFilter,
  castsOver,
  outOfFlow,
  staysInItem,
  outlines,
  paintedBox,
  paintsAcross,
  paintsBox,
  arriving,
  drawsContent,
  pullsBack,
  pseudoLook,
  besideRects,
  castBands,
  castOf,
  collapsed,
  stripOf,
  insetRoom,
  dropReach,
  dropsOf,
  filterDrops,
  filterSpill,
  growthOf,
  haloSheets,
  stillPulse,
  haloBounds,
  pseudoHalos,
  wordless,
  staysAside,
  leavesHost,
  swollen,
  reachOfPseudo,
  shadowTones,
  tornOf,
  visibleShadow,
  same,
  blockOf,
  sweptPseudo,
  topRims,
} from "../core/fills";
import type {
  Fill,
  Free,
  Look,
  Maybe,
  Painted,
  Ridden,
  Tint,
  Tones,
  Halo,
  Torn,
  Veil,
  View,
} from "../core/fills";
import { evenPicture, filmed } from "../core/film";
import { focusRing } from "../core/focus-ring";
import {
  depthOf,
  glassesOver,
  glassy,
  groupAbove,
  pseudoGlass,
  rootAbove,
  rootsBackdrop,
  sheeted,
  sheetsUnder,
  underRoot,
} from "../core/glass";
import { glowBeside } from "../core/glow";
import { pageHeight, styleAt } from "../core/held-page";
import {
  canClip,
  escapeOf,
  holds as holdsFree,
  holdsAbsolute,
  holdsFixed,
} from "../core/holds";
import {
  gradientHull,
  keptHull,
  opaqueGradient,
  stopTones,
} from "../core/hull";
import type { Line } from "../core/hull";
import { drawsIcon } from "../core/icon-font";
import {
  inkOf,
  inkRects,
  inkUnder,
  overlapOf,
  pickedBox,
  valueShows,
  saidIn,
} from "../core/ink";
import {
  BORDER_SIDES,
  HUMAN_TEXT,
  OUT_OF_FLOW,
  PSEUDOS,
  SCROLLING,
  SIDES,
  ANGLE,
  WIDE_COLOR,
} from "../core/keywords";
import { recheckIn, recheckLater, recheckQuietly } from "../core/later";
import {
  GRADIENT_CALL,
  GRADIENT_SETUP,
  argsOfList,
  cycled,
  boxIn,
  frameFills,
  hasFrame,
  linearLayers,
  paintsNoImage,
  noImage,
  attachedOf,
  unblended,
} from "../core/layers";
import { lazy } from "../core/lazy";
import {
  fadeAxes,
  maskCuts,
  maskHides,
  maskIsInert,
  maskPeak,
  maskPunches,
  maskRange,
  paintsNothing,
  maskTruncates,
  scrollFade,
} from "../core/mask";
import {
  drawnOver,
  driftOf,
  leftOf,
  longRun,
  motionIn,
  passagesOver,
  roams,
  scrubbed,
  slidIn,
  stirring,
  valuesOf,
} from "../core/motion";
import type { Passage, Shift, Side, State } from "../core/motion";
import { indexed, times } from "../core/native";
import { erf, leadingNumber } from "../core/number";
import { offstage } from "../core/offstage";
import type { Sure } from "../core/offstage";
import { throughLoop, wakeOnOpen } from "../core/opening";
import {
  commonOf,
  appleEngine,
  CLEAR,
  inkParent,
  isGauge,
  MEDIA,
  foreAbove,
  flowsInline,
  isolates,
  paintsAbove,
  paintsBefore,
  paintsBelow,
  paintsBetween,
  paintsOver,
  sunkBelow,
  buriedUnder,
  stacks,
  holdsSunk,
  precedes,
} from "../core/order";
import type { Levels } from "../core/picture";
import {
  homeOf,
  pinHolder,
  restNow,
  stillHome,
  swaysUnder,
} from "../core/pin-look";
import type { Home } from "../core/pin-look";
import { pinsAt } from "../core/pinned";
import { askAnew, toneSamples, whenRead } from "../core/pixels";
import { prepareCssAndCover } from "../core/prepare";
import { isSpared, mayHavePseudos } from "../core/pseudo";
import { animatesForever, keysIn, peaksOf, pulsesOf } from "../core/pulse";
import type { Drop } from "../core/pulse";
import {
  COVERED_LINE,
  COVERED_REASON,
  CROSSED_REASON,
  MEDIA_REASON,
  OVERLAP_REASON,
  ROUNDING_REASON,
  SPOT_REASON,
  SCHEME_REASON,
  VEIL_REASON,
  WIDE_REASON,
} from "../core/reasons";
import {
  TOLERANCE,
  raised,
  clearScene,
  SCENE,
  replayOf,
  glidesOver,
  groupedOver,
  turnedRange,
  startsOwn,
} from "../core/replay";
import type { Outcome, Spot, Witness } from "../core/replay";
import { atRest, wakeAtRest } from "../core/rest";
import {
  restyledAt,
  swungIn,
  unwatchRestyle,
  watchRestyle,
} from "../core/restyle";
import { RIM, rimWeight } from "../core/rim";
import {
  selectIn,
  flatInside,
  flatKids,
  flatText,
  foundAcross,
} from "../core/roots";
import { steadied } from "../core/rovers";
import { note } from "../core/sheet";
import {
  boxHolds,
  boxless,
  outgrown,
  resizes,
  skippedIn,
  stretched,
} from "../core/skipped";
import { maySnow } from "../core/snow";
import {
  leadsAmong,
  leadsSentence,
  leavesSentence,
  lightsByWord,
} from "../core/split";
import { spaceOf, suggestColor, writeIn } from "../core/suggest";
import type { Suggestion } from "../core/suggest";
import { svgBudget, svgInk } from "../core/svg-ink";
import type { Budget, SvgInk } from "../core/svg-ink";
import { movedReach, partsStir } from "../core/svg-moves";
import { scalesPaint, wakeOnSwell } from "../core/swelling";
import { capitalize, SVG_NS } from "../core/text";
import {
  cornersOf,
  frameOf,
  intoFrame,
  planeOf,
  rectCorners,
  steadyBox,
  textFrame,
  unturned,
} from "../core/tilt";
import type { Point } from "../core/tilt";
import { parseTransitions } from "../core/transitions";
import { restsOf, turnOf } from "../core/turns";
import { typedSpan } from "../core/typed";
import { dropFrom, keepIn, undoable } from "../core/undo";
import { unposedUp } from "../core/unposed";
import { noteSeen, wasSeen } from "../core/unseen";
import { WIN } from "../core/win";
import { zoomOf } from "../core/zoom";
import { hostSet, isTrackedHost } from "../live/hosts";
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
  Target,
} from "../types";

const RULE_ID = "contrast";
const FORMATS = ["hex", "lab", "lch", "oklab", "oklch", "p3"] as const;

type Flow = "inline" | "atomic" | "backed" | "block" | "none";

type Paint = "yes" | "no" | "maybe";

type Edge = {
  side: (typeof BORDER_SIDES)[number];
  tones: readonly Rgba[];
  width: number;
};

type Layer = {
  bg: Rgba;
  flow: Flow;
  opacity: number;
  wide: boolean;
  image: string | null;
  blur: number;
  insets: readonly Inset[];
  look: Look | null;
  style: CSSStyleDeclaration;
  group: string | null;
  casts: boolean;
  clips: boolean;
  scrolls: boolean;
  contents: boolean;
  raised: boolean;
  rims: readonly Edge[];
  veil: number;
  notched: boolean;
};

type Canvas = {
  color: Rgba;
  dark: boolean;
  sheer: boolean;
  unknown: boolean;
};

type SheetScan = {
  at: number;
  first: CSSRule | undefined;
  last: CSSRule | undefined;
  length: number;
  uses: boolean;
};

type Fills = readonly (readonly Rgba[])[];

type Grain = { apart: boolean; strength: number };

type Layers = {
  fills: Fills;
  grain?: Grain;
  over: readonly Veil[];
  bare: ReadonlySet<number>;
  tints: readonly Tint[];
};

type Walked = Layers & {
  hidden: boolean;
  unfelt?: ReadonlySet<number>;
  dry?: ReadonlySet<number>;
  maybe: readonly Maybe[];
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
  "svg",
]);

const NON_SPACE = /\S/u;

const NO_REASONS: readonly string[] = [];

const LINE_PSEUDO = /:first-(?:line|letter)/u;

const SHEET_RECHECK_MS = 10_000;

const INLINE_REASON =
  "an inline background may not reach behind the text in a nested box";

const PSEUDO_REASON = "a pseudo-element paints over or under the text";

const CLIPPED_REASON = "the text is transparent or clipped to a background";

const FIRST_LINE_REASON =
  "a ::first-line or ::first-letter rule changes the color";

const STROKE_REASON = "the text has a stroke";

const IMAGE_REASON = "the background is an image or gradient";

const FRAME_REASON = "a border image paints under the text";

const RIM_REASON = "a border paints under the text";

const COVER_REASON = "a background does not fully cover the text";

const FILTER_REASON = "a filter is applied";

const SMEARED_REASON = "a blur makes the text unreadable";

const BLEND_REASON = "a blend mode is applied";

const MASK_REASON = "a mask is applied";

const SCROLL_END_REASON =
  "a mask still fades the text at the end of its scroll, where pages often remove the fade";

const SHADOW_REASON = "the text has a shadow";

const REVEAL_REASON = "a script sets its opacity, so it may still be fading in";

const LAZY_REASON =
  "the browser has not laid out its section yet, so its background may change";

const GROWTH_REASON =
  "an image that has not loaded yet may move it to another part of its background";

const SLOT_REASON =
  "the text can hardly be seen over an empty box, so a picture may still load there";

const UNSEEN_REASON =
  "the text has almost the same color as its background, and a picture may load there once it scrolls into view";

const MATCHED_REASON =
  "the text has exactly the color of its background, so it may be hidden on purpose or wait for a picture";

const FAINT_REASON = "it is almost faded out, so it may still be fading in";

const WORDS_REASON =
  "the text is split into words that may light up one by one as the page scrolls";

const MOVING_REASON = "the text is animating, so its colors may still change";

const RANGE_REASON =
  "its opacity is animated, and it passes at only some of the values";

const GRADIENT_INK_REASON =
  "the text is filled with a gradient, and it passes in only some of its colors";

const HALO_OFFSET = 0.5;

const HALO_BLUR = 4;

const HALO_STEM = 0.05;

const REGULAR = 400;

const GRADIENT_STEPS = 32;

const GRADIENT = /^linear-gradient\((?<args>.*)\)$/u;

const GRADIENT_SPLIT = /,(?![^(]*\))/u;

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

const TOP_REASON =
  "it opens above the page from inside a wrapper with an opacity or an effect";

const BEHIND_REASON = "the backdrop of a dialog or popover shows through";

const SEALED_REASON =
  "the text is slotted into a closed shadow root, so its background can't be read";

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
const SHADOW_LENGTH: Readonly<RegExp> = /-?[\d.]+px/gu;
const SHADOW_SPLIT: Readonly<RegExp> = /,(?![^(]*\))/u;

const LARGE_SIZE = 24;
const BOLD_SIZE = 18.65;
const BOLD_WEIGHT = 700;
const SEMIBOLD_WEIGHT = 600;
const SPACES = /\s+/u;
const NORMAL_WEIGHT = 400;
const WEIGHT_AXIS = /["']wght["']\s+(?<value>-?[\d.]+)/gu;
const MARGIN = 0.05;
const VANISH = 1 / 512;
const BYTE = 255;
const EPSILON = 1e-6;
const INSET_PAINT = 3;
const EDGE = 1;
const CENTS = 100;

const paintsInset = (shadow: string): boolean => {
  if (!shadow.includes("inset")) {
    return false;
  }

  return shadow.split(SHADOW_SPLIT).some((part) => {
    if (!part.includes("inset")) {
      return false;
    }

    const lengths = (
      part.replace(COLOR_TOKEN, "").match(SHADOW_LENGTH) ?? []
    ).map((value) => Math.abs(leadingNumber(value)));

    return lengths.reduce((sum, value) => sum + value, 0) > INSET_PAINT;
  });
};

const MAX_INSETS = 4;

const INSET_REASON = "an inset shadow paints over the background";

const NO_INSETS: readonly Inset[] = [];

type Inset = { color: Rgba; reach: number };

const CURVES = [
  "borderTopLeftRadius",
  "borderTopRightRadius",
  "borderBottomRightRadius",
  "borderBottomLeftRadius",
] as const;

const curved = (style: CSSStyleDeclaration): boolean =>
  CURVES.some((corner) => leadingNumber(style[corner]) > 0);

const insetColors = (shadow: string, bent = false): Inset[] | null => {
  const colors: Inset[] = [];

  for (const part of shadow.split(SHADOW_SPLIT)) {
    if (part.includes("inset")) {
      const tokens = part.match(COLOR_TOKEN) ?? [];
      const parsed = tokens.length === 1 ? parseColor(tokens[0] ?? "") : null;
      const [x = 0, y = 0, blur = 0, spread = 0] = (
        part.replace(COLOR_TOKEN, "").match(SHADOW_LENGTH) ?? []
      ).map((value) => Math.abs(leadingNumber(value)));

      if (parsed === null || parsed.outOfGamut) {
        return null;
      }

      if (parsed.rgba.a > 0) {
        colors.push({
          color: parsed.rgba,
          reach: (bent ? Math.hypot(x, y) : Math.max(x, y)) + blur + spread,
        });
      }
    }
  }

  return colors;
};

const insetsOf = (shadow: string, bent: boolean): readonly Inset[] =>
  paintsInset(shadow) ? (insetColors(shadow, bent) ?? NO_INSETS) : NO_INSETS;

const newLayers = (): Map<Element, Layer> => new Map();

const newRects = (): Map<Element, DOMRect> => new Map();

const newParents = (): Map<Element, Element | null> => new Map();

const newSealed = (): Set<Element> => new Set();

const POSED = 0.2;

const LENGTH = /(?:[1-9]|\d*\.\d*[1-9])[\d.]*(?:px|r?em|[dls]?v[hw]|cq[hw])/u;

const MOVES = /^\s*(?:rotate|scale|transform|translate)\s*:/u;

const RESHAPED = /(?:matrix|rotate|scale|skew)/u;

const shiftOf = (node: Element): "none" | "shaped" | "shifted" => {
  const { rotate, scale, transform, translate } = getComputedStyle(node);
  const moved = [rotate, scale, translate].some(
    (move) => move !== "none" && move !== ""
  );

  if (
    !moved &&
    (transform === "none" || new DOMMatrixReadOnly(transform).isIdentity)
  ) {
    return "none";
  }

  const authored = (attrOf(node, "style") ?? "")
    .split(";")
    .filter((line) => MOVES.test(line))
    .join(";");

  if (LENGTH.test(authored)) {
    return "shifted";
  }

  return RESHAPED.test(authored) ? "shaped" : "none";
};

const offPlace = (node: Element): boolean =>
  (attrOf(node, "style") ?? "").includes("opacity") &&
  Number(getComputedStyle(node).opacity) < 1 &&
  shiftOf(node) !== "none" &&
  playingOn(node).length === 0;

const scripted = (el: Element, ctx: RuleContext): boolean =>
  driverOf(el, ctx) !== null || offPlace(el);

const groupReason = (
  el: Element,
  style: CSSStyleDeclaration,
  ctx: RuleContext
): string | null => {
  if (!HELD.has(el) && Number(style.opacity) < 1 && scripted(el, ctx)) {
    return REVEAL_REASON;
  }

  if (!inertFilter(style.filter)) {
    return FILTER_REASON;
  }

  if (style.mixBlendMode !== "normal") {
    return BLEND_REASON;
  }

  return style.maskImage !== "" && style.maskImage !== "none"
    ? MASK_REASON
    : null;
};

const BACKDROP_REASON = "a backdrop filter is applied";

const BLUR_ONLY = /^blur\((?<radius>[\d.e-]+)px\)$/u;

const blurOf = (backdrop: string | undefined): number => {
  const radius = BLUR_ONLY.exec(backdrop ?? "")?.groups?.radius;

  return radius === undefined ? 0 : Number(radius);
};

const BLUR_STEP = /blur\((?<radius>[\d.e-]+)px\)/gu;

const reachBlur = (backdrop: string | undefined): number =>
  [...(backdrop ?? "").matchAll(BLUR_STEP)].reduce(
    (sum, { groups }) => sum + Number(groups?.radius),
    0
  );

type Painting = {
  backdrop: string | undefined;
  clipped: boolean;
  flat: boolean;
  framed: boolean;
  lost: boolean;
  parsed: boolean;
  shadow: string;
};

const FLAT_STOP =
  /^(?<color>[a-z-]+\((?:[^()]|\([^()]*\))*\)|#[\da-f]+|[a-z]+)(?<rest>.*)$/iu;

const flatStop = (raw: string): Rgba | null => {
  const color = FLAT_STOP.exec(raw.trim())?.groups?.color;
  const parsed = color === undefined ? null : parseColor(color);

  return parsed === null || parsed.outOfGamut ? null : parsed.rgba;
};

const flatGradient = (layer: string): Rgba | null => {
  const image = layer.trim();
  const inner =
    linearLayers(image)?.[0] ?? GRADIENT_CALL.exec(image)?.groups?.inner;

  if (inner === undefined) {
    return null;
  }

  const args = argsOfList(inner);
  const setup = (args[0] ?? "").trim();

  if (setup.includes("longer hue")) {
    return null;
  }

  const stops = GRADIENT_SETUP.test(setup) ? args.slice(1) : args;
  const colors = stops.map(flatStop);
  const [first] = colors;

  return first !== undefined &&
    first !== null &&
    colors.every((color) => color !== null && same(color, first))
    ? first
    : null;
};

const flatImage = (
  el: Element,
  style: CSSStyleDeclaration,
  skip: boolean
): Rgba | null => {
  const image = style.backgroundImage;

  if (
    skip ||
    noImage(image) ||
    !unblended(style) ||
    el === DOC.documentElement(document) ||
    el === DOC.body(document) ||
    !argsOfList(style.backgroundSize).every((size) =>
      ["auto", "auto auto"].includes(size.trim())
    ) ||
    !argsOfList(style.backgroundRepeat).every((repeat) =>
      ["repeat", "repeat repeat"].includes(repeat.trim())
    ) ||
    new Set(argsOfList(style.backgroundClip).map((clip) => clip.trim())).size >
      1
  ) {
    return null;
  }

  let color: Rgba = TRANSPARENT;

  for (const layer of argsOfList(image).toReversed()) {
    if (layer.trim() !== "none") {
      const flat = flatGradient(layer);

      if (flat === null) {
        return null;
      }

      color = onto(flat, color);
    }
  }

  return color;
};

const frosted = (backdrop: string | undefined): boolean =>
  backdrop !== undefined &&
  backdrop !== "" &&
  backdrop !== "none" &&
  blurOf(backdrop) === 0;

const RIM_SCALE = /^(?:0px|[\d.]+)$/u;

const WHOLE_FILL = /^(?:0%? )*0%? fill$/u;

const PLAIN_BOX = /^(?:flow-root|(?:inline-)?(?:block|flex|grid))$/u;

const UNFRAMED: ReadonlySet<string> = new Set(["body", "fieldset", "html"]);

const flatFrame = (
  el: Element,
  style: CSSStyleDeclaration,
  skip: boolean
): Rgba | null =>
  !skip &&
  frameFills(style) &&
  paintsNoImage(style) &&
  PLAIN_BOX.test(style.display) &&
  !UNFRAMED.has(tagOf(el)) &&
  !paintsInset(style.boxShadow) &&
  WHOLE_FILL.test(style.borderImageSlice) &&
  BORDER_SIDES.every(
    (side) => leadingNumber(style[`border${side}Width`]) === 0
  ) &&
  style.borderImageWidth.split(" ").every((width) => RIM_SCALE.test(width))
    ? flatGradient(style.borderImageSource)
    : null;

const framedBy = (frame: Rgba | null, back: Rgba): Rgba =>
  frame === null ? back : onto(frame, back);

const imageReason = (
  el: Element,
  style: CSSStyleDeclaration,
  { backdrop, clipped, flat, framed, lost, parsed, shadow }: Painting
): string | null => {
  if (!parsed) {
    return "a background color could not be parsed";
  }

  const covered = !framed && frameFills(style);

  if (covered && style.borderImageSlice.includes("fill")) {
    return FRAME_REASON;
  }

  if (!clipped && !flat && !paintsNoImage(style)) {
    return IMAGE_REASON;
  }

  if (covered) {
    return FRAME_REASON;
  }

  if (frosted(backdrop)) {
    return BACKDROP_REASON;
  }

  if (paintsInset(shadow) && insetColors(shadow) === null) {
    return INSET_REASON;
  }

  return lost ? "a table column background paints under the cell" : null;
};

const APPLE_VENDOR = "Apple";

const NATIVE_CONTROLS =
  'button, select, input[type="button" i], input[type="submit" i], input[type="reset" i]';

const NATIVE_REASON =
  "safari draws this control natively, so its background is unknown";

type UaLook = { color: string; look: string };

const UA_LOOK = new Map<string, UaLook>();

const lookOf = (style: CSSStyleDeclaration): string =>
  `${style.backgroundColor}|${style.backgroundImage}|${style.borderTopStyle}|${style.borderTopWidth}`;

const defaultLook = (el: Element, scheme: string): UaLook => {
  const type = attrOf(el, "type") ?? "";
  const key = `${tagOf(el)}:${type}:${scheme}`;
  const cached = UA_LOOK.get(key);

  if (cached !== undefined) {
    return cached;
  }

  const look = probeControl(
    document,
    tagOf(el),
    (control) => {
      control.style.colorScheme = scheme;

      if (type !== "") {
        control.setAttribute("type", type);
      }
    },
    (control) => {
      const style = getComputedStyle(control);

      return { color: style.color, look: lookOf(style) };
    }
  );

  UA_LOOK.set(key, look);

  return look;
};

const vendor: { native: boolean | null } = { native: null };

const paintsNatively = (): boolean => {
  vendor.native ??= hasPrefix(globalThis.navigator?.vendor ?? "", APPLE_VENDOR);

  return vendor.native;
};

const nativeReason = (el: Element, style: CSSStyleDeclaration): string | null =>
  paintsNatively() &&
  style.appearance !== "none" &&
  matchesOf(el, NATIVE_CONTROLS) &&
  lookOf(style) === defaultLook(el, style.colorScheme).look
    ? NATIVE_REASON
    : null;

const LIFTED: ReadonlySet<string> = new Set(["absolute", "fixed"]);

const flowOf = ({ display, position }: CSSStyleDeclaration): Flow => {
  if (display === "inline") {
    return "inline";
  }

  if (display === "contents") {
    return "none";
  }

  return LIFTED.has(position) ||
    hasPrefix(display, "table-") ||
    hasPrefix(display, "inline") ||
    hasPrefix(display, "ruby")
    ? "atomic"
    : "block";
};

const BACKED_SLACK = 0.5;

const encloses = (outer: DOMRect, inner: DOMRect): boolean =>
  outer.left <= inner.left + BACKED_SLACK &&
  outer.top <= inner.top + BACKED_SLACK &&
  outer.right >= inner.right - BACKED_SLACK &&
  outer.bottom >= inner.bottom - BACKED_SLACK;

const backed = (el: Element, style: CSSStyleDeclaration): boolean => {
  if (
    LIFTED.has(style.position) ||
    hasPrefix(style.zIndex, "-") ||
    el.scrollWidth > el.clientWidth ||
    el.scrollHeight > el.clientHeight
  ) {
    return false;
  }

  const box = el.getBoundingClientRect();

  for (let at = flatParentOf(el); at; at = flatParentOf(at)) {
    const { display } = getComputedStyle(at);

    if (display === "contents") {
      continue;
    }

    if (display !== "inline") {
      return true;
    }

    if (![...at.getClientRects()].some((rect) => encloses(rect, box))) {
      return false;
    }
  }

  return true;
};

const flowAt = (el: Element, style: CSSStyleDeclaration): Flow => {
  const flow = flowOf(style);

  return flow === "atomic" && backed(el, style) ? "backed" : flow;
};

const paintOf = (layer: Layer, below: Flow): Paint => {
  if (layer.flow !== "inline" || below === "none" || below === "inline") {
    return "yes";
  }

  return below === "block" ? "no" : "maybe";
};

const flowBelow = (layer: Layer, below: Flow): Flow => {
  if (layer.flow === "backed") {
    return below === "atomic" ? below : "inline";
  }

  return layer.flow === "block" || layer.flow === "atomic" ? layer.flow : below;
};

const backOf = (
  contents: boolean,
  flat: Rgba | null,
  parsed: ParsedColor | null
): Rgba => {
  const own = parsed?.rgba ?? TRANSPARENT;

  if (contents) {
    return TRANSPARENT;
  }

  return flat === null ? own : onto(flat, own);
};

const opacityOf = (
  contents: boolean,
  held: number | undefined,
  style: CSSStyleDeclaration
): number => {
  if (contents) {
    return 1;
  }

  return held ?? Number(style.opacity);
};

const TEXT_CLIPS = ["background-clip", "-webkit-background-clip"];

const inkFills = (style: CSSStyleDeclaration): boolean =>
  (parseColor(style.webkitTextFillColor || style.color)?.rgba.a ?? 0) > 0;

const clipsToText = (value: string): boolean =>
  value.includes("text") && argsOfList(value).every((clip) => clip === "text");

const textClipped = (style: CSSStyleDeclaration): boolean =>
  TEXT_CLIPS.some((name) => clipsToText(style.getPropertyValue(name))) &&
  !(
    CLEAR.has(style.backgroundColor) &&
    paintsNoImage(style) &&
    inkFills(style)
  );

const clipsAt = (el: Element, style: CSSStyleDeclaration): boolean =>
  canClip(el, style) &&
  (style.overflowX !== "visible" || style.overflowY !== "visible");

const scrollsAt = (el: Element, style: CSSStyleDeclaration): boolean =>
  canClip(el, style) &&
  (SCROLLING.has(style.overflowX) || SCROLLING.has(style.overflowY));

const underlaid = (own: Rgba, column: Rgba | null): Rgba =>
  column === null || column.a === 0 ? own : onto(own, column);

const paintsCanvas = (el: Element, ctx: RuleContext): boolean =>
  el === DOC.documentElement(document) ||
  (el === DOC.body(document) && canvasOwner(ctx) === el);

const unpainted = (
  el: Element,
  style: CSSStyleDeclaration,
  ctx: RuleContext
): boolean =>
  style.display === "contents" ||
  (style.visibility !== "visible" && !paintsCanvas(el, ctx));

const surfaceReason = (
  el: Element,
  bare: boolean,
  style: CSSStyleDeclaration,
  painting: Painting
): string | null => {
  if (!bare) {
    return nativeReason(el, style) ?? imageReason(el, style, painting);
  }

  return style.display !== "contents" && frosted(painting.backdrop)
    ? BACKDROP_REASON
    : null;
};

const mayNotch = (el: Element, style: CSSStyleDeclaration): boolean =>
  tagOf(el) === "fieldset" || TABLES.has(style.display);

const veilUnder = (el: Element): number => {
  const style = getComputedStyle(el, "::backdrop");

  if (style.display === "none" || style.opacity === "0") {
    return 0;
  }

  return style.backgroundImage === "none" &&
    style.filter === "none" &&
    ["", "none", undefined].includes(style.backdropFilter) &&
    !visibleShadow(style.boxShadow) &&
    BORDER_SIDES.every(
      (side) => leadingNumber(style[`border${side}Width`]) === 0
    )
    ? (parseColor(style.backgroundColor)?.rgba.a ?? 1) * Number(style.opacity)
    : 1;
};

const NO_RIMS: readonly Edge[] = [];

const TABLE_LINES = /^table-(?!cell|caption)/u;

const FLAT_EDGE = /^(?:solid|dashed|dotted|double)$/u;

const edgeTones = (line: string, color: string): readonly Rgba[] => {
  const parsed = parseColor(color);

  if (parsed === null || parsed.outOfGamut) {
    return [BLACK, WHITE];
  }

  if (parsed.rgba.a === 0) {
    return NO_COLORS;
  }

  return FLAT_EDGE.test(line)
    ? [parsed.rgba]
    : [parsed.rgba, { ...BLACK, a: parsed.rgba.a }];
};

const paintsNoRim = (style: CSSStyleDeclaration): boolean =>
  style.display === "contents" ||
  (TABLE_LINES.test(style.display) && style.borderCollapse !== "collapse") ||
  BORDER_SIDES.every((side) => style[`border${side}Width`] === "0px") ||
  frameFills(style);

const rimTones = (
  style: CSSStyleDeclaration,
  side: (typeof BORDER_SIDES)[number]
): readonly Rgba[] => {
  const tones = edgeTones(
    style[`border${side}Style`],
    style[`border${side}Color`]
  );
  const sheer = tones.length === 0 || tones.some(({ a }) => a < 1);

  return style.borderImageSource !== "none" ||
    (sheer && style.backgroundClip !== "border-box")
    ? [BLACK, WHITE]
    : tones;
};

const rimsOf = (style: CSSStyleDeclaration): readonly Edge[] => {
  if (paintsNoRim(style)) {
    return NO_RIMS;
  }

  const shared =
    style.borderCollapse === "collapse" && hasPrefix(style.display, "table-")
      ? 2
      : 1;

  return BORDER_SIDES.map((side) => ({
    side,
    tones: rimTones(style, side),
    width: leadingNumber(style[`border${side}Width`]) / shared,
  })).filter(({ tones, width }) => width > 0 && tones.length > 0);
};

const layerOf = (
  el: Element,
  ctx: RuleContext,
  given: CSSStyleDeclaration | undefined
): Layer => {
  const held = HELD.get(el);
  const style = given ?? styleAt(el);
  const inked = el === INK.at || textClipped(style);
  const contents = style.display === "contents";
  const bare = unpainted(el, style, ctx);
  const parsed = parseColor(style.backgroundColor);
  const look = mayHavePseudos(el, ctx) ? pseudoLook(el, style) : null;
  const plain = bare || inked;
  const flat = flatImage(el, style, plain || parsed === null);
  const frame = flatFrame(el, style, plain);
  const own = framedBy(frame, backOf(plain, flat, parsed));
  const column = own.a < 1 && !bare ? columnFill(el, ctx) : TRANSPARENT;
  const top = el !== DOC.documentElement(document) && raised(el);
  const painting: Painting = {
    backdrop: style.backdropFilter,
    clipped: inked,
    flat: flat !== null,
    framed: frame !== null,
    lost: column === null,
    parsed: parsed !== null,
    shadow: style.boxShadow,
  };

  const layer: Layer = {
    bg: underlaid(own, column),
    blur: contents ? 0 : blurOf(painting.backdrop),
    casts: visibleShadow(style.boxShadow),
    clips: !contents && !viewportFlow(el) && clipsAt(el, style),
    contents,
    flow: flowAt(el, style),
    group: contents ? null : groupReason(el, style, ctx),
    image: surfaceReason(el, bare, style, painting),
    insets: bare
      ? NO_INSETS
      : [
          ...(painting.shadow.includes("inset")
            ? insetsOf(castOf(el, painting.shadow), curved(style))
            : NO_INSETS),
          ...pulsesOf(style, keysIn(loopsOf(el, ctx))).flatMap(
            ({ rims }) => rims
          ),
        ],
    look,
    notched: mayNotch(el, style),
    opacity: opacityOf(contents, held, style),
    raised: top,
    rims: rimsOf(style),
    scrolls: scrollsAt(el, style),
    style,
    veil: top ? veilUnder(el) : 0,
    wide: !bare && (parsed?.outOfGamut ?? false),
  };

  return layer;
};

const readLayer = (
  el: Element,
  ctx: RuleContext,
  given?: CSSStyleDeclaration
): Layer => {
  const layers = ctx.slice("contrast:layers", newLayers);
  const keep = !HELD.has(el) && el !== INK.at;
  const cached = keep ? layers.get(el) : undefined;

  if (cached) {
    return cached;
  }

  const layer = layerOf(el, ctx, given);

  if (keep) {
    layers.set(el, layer);
  }

  return layer;
};

const newSteady = (): Map<Element, boolean> => new Map();

const UNSETTLED = { now: false };

const steady = (node: Element, ctx: RuleContext): boolean => {
  if (UNSETTLED.now) {
    return false;
  }

  const seen = ctx.pass("contrast:steady", newSteady);
  let known = seen.get(node);

  if (known === undefined) {
    known = steadyBox(node) && !slidIn(node, ctx);
    seen.set(node, known);
  }

  return known;
};

const rectOf = (el: Element, ctx: RuleContext): DOMRect => {
  const rects = ctx.slice("contrast:rects", newRects);
  const cached = rects.get(el);

  if (cached) {
    return cached;
  }

  const rect = drawnBox(el);

  rects.set(el, rect);

  return rect;
};

type Grown = { rect: DOMRect; section: Element | null; text: Element };

const GROWN: { now: Grown | null } = { now: null };

const growsIn = ({ section, text }: Grown, el: Element): boolean =>
  section === null ? holdsFlat(el, text) : section === el;

const grownBox = (el: Element, box: DOMRect): DOMRect => {
  const { now } = GROWN;

  if (now === null || !growsIn(now, el)) {
    return box;
  }

  const { rect } = now;
  const left = Math.min(box.left, rect.left);
  const top = Math.min(box.top, rect.top);

  return new DOMRect(
    left,
    top,
    Math.max(box.right, rect.right) - left,
    Math.max(box.bottom, rect.bottom) - top
  );
};

const newFills = (): Map<Element, DOMRect> => new Map();

const fillOf = (el: Element, ctx: RuleContext): DOMRect => {
  const boxes = ctx.slice("contrast:fills", newFills);
  const box =
    boxes.get(el) ?? filledBox(el, readLayer(el, ctx).style, rectOf(el, ctx));

  boxes.set(el, box);

  return grownBox(el, box);
};

const newUpright = (): Map<Element, boolean> => new Map();

const uprightIn = (el: Element, ctx: RuleContext): boolean => {
  const known = ctx.slice("contrast:upright", newUpright);
  const line: Element[] = [];
  let result = true;

  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    const found = known.get(at);

    if (found !== undefined) {
      result = found;

      break;
    }

    line.push(at);

    if (tilted(getComputedStyle(at))) {
      result = false;

      break;
    }
  }

  for (const at of line) {
    known.set(at, result);
  }

  return result;
};

const schemeMeta = (doc: Document): string =>
  DOC.head(doc)
    ?.querySelector('meta[name="color-scheme" i]')
    ?.getAttribute("content") ?? "";

const canvasOwner = (ctx: RuleContext): Element | null => {
  const html = DOC.documentElement(document);
  const layer = readLayer(html, ctx);

  return layer.bg.a === 0 && layer.style.backgroundImage === "none"
    ? DOC.body(document)
    : html;
};

const DARK_CANVAS: { color: Rgba | null | undefined } = { color: undefined };

const darkCanvas = (): Rgba | null => {
  if (DARK_CANVAS.color === undefined) {
    const read = probeControl(
      document,
      "div",
      (control) => {
        control.style.colorScheme = "dark";
        control.style.backgroundColor = "Canvas";
      },
      (control) => getComputedStyle(control).backgroundColor
    );
    const parsed = parseColor(read);

    DARK_CANVAS.color =
      parsed === null || parsed.outOfGamut || parsed.rgba.a !== 1
        ? null
        : parsed.rgba;
  }

  return DARK_CANVAS.color;
};

const ownCanvas = (): boolean => {
  if (window.top === window) {
    return true;
  }

  const owner = window.frameElement;

  if (owner === null) {
    return false;
  }

  const { colorScheme } = getComputedStyle(owner);

  return !(
    colorScheme === "normal" ? schemeMeta(owner.ownerDocument) : colorScheme
  ).includes("dark");
};

const canvasColor = (ctx: RuleContext): Canvas =>
  ctx.pass("contrast:canvas", () => {
    const html = DOC.documentElement(document);
    const owner = canvasOwner(ctx);
    const source = owner === null ? TRANSPARENT : readLayer(owner, ctx).bg;

    const scheme = `${getComputedStyle(html).colorScheme} ${schemeMeta(document)}`;
    const dark =
      scheme.includes("dark") &&
      (!scheme.includes("light") ||
        matchMedia("(prefers-color-scheme: dark)").matches);

    const own = ownCanvas();
    const floor = dark && own ? darkCanvas() : WHITE;

    return {
      color: unpremultiply(
        over(premultiply(source), premultiply(floor ?? WHITE))
      ),
      dark: source.a < 1 && dark,
      sheer: source.a > 0 && source.a < 1,
      unknown: source.a < 1 && ((dark && !own) || floor === null),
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

  for (let node = owner.firstChild; node; node = nodeAfter(node)) {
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

const RANGES = new WeakMap<Document, Range>();

const BOXLESS = new Set(["contents", "inline", "none"]);

const clipped = (style: CSSStyleDeclaration, axis: string): boolean => {
  if (axis !== "clip") {
    return false;
  }

  const margin: string | undefined = style.overflowClipMargin;

  return margin === undefined || margin === "" || leadingNumber(margin) === 0;
};

const clamped = (style: CSSStyleDeclaration): boolean =>
  style.overflowY === "hidden" &&
  style.webkitLineClamp !== "" &&
  style.webkitLineClamp !== "none";

const ELLIPSIS_FLOWS = new Set([
  "block",
  "flow-root",
  "inline-block",
  "list-item",
  "table-caption",
  "table-cell",
]);

type Clip = {
  boxed: boolean;
  pad: number | null;
  x: boolean;
  y: boolean;
  stop: boolean;
};

const padOf = (style: CSSStyleDeclaration): number | null =>
  style.textOverflow === "ellipsis" &&
  style.overflowX !== "visible" &&
  ELLIPSIS_FLOWS.has(style.display) &&
  style.direction === "ltr" &&
  style.writingMode === "horizontal-tb"
    ? leadingNumber(style.paddingRight) + leadingNumber(style.borderRightWidth)
    : null;

const readClip = (at: Element): Clip => {
  const style = getComputedStyle(at);
  const boxed = !BOXLESS.has(style.display);

  return {
    boxed,
    pad: padOf(style),
    stop: style.position === "absolute" || style.position === "fixed",
    x: boxed && clipped(style, style.overflowX),
    y: boxed && (clipped(style, style.overflowY) || clamped(style)),
  };
};

const clipOf = (at: Element): Clip =>
  inEpoch() ? indexIn("contrast:clip", at, () => readClip(at)) : readClip(at);

const visibleOf = (rect: DOMRect, from: Element): DOMRect => {
  const doc = from.ownerDocument;
  let { left, top, right, bottom } = rect;
  let holder = true;

  for (
    let at: Element | null = from;
    at && at !== DOC.body(doc) && at !== DOC.documentElement(doc);
    at = flatParentOf(at)
  ) {
    const { boxed, pad: own, stop, x, y } = clipOf(at);
    const pad = holder ? own : null;

    holder &&= !boxed;

    if (x || y || pad !== null) {
      const box = at.getBoundingClientRect();

      if (pad !== null) {
        right = Math.min(right, box.right - pad);
      }

      if (x) {
        left = Math.max(left, box.left);
        right = Math.min(right, box.right);
      }

      if (y) {
        top = Math.max(top, box.top);
        bottom = Math.min(bottom, box.bottom);
      }
    }

    if (stop) {
      break;
    }
  }

  return right > left && bottom > top
    ? new DOMRect(left, top, right - left, bottom - top)
    : rect;
};

const textRectOf = (node: Text): DOMRect => {
  const doc = node.ownerDocument;
  let range = RANGES.get(doc);

  if (!range) {
    range = DOC.createRange(doc);
    RANGES.set(doc, range);
  }

  range.selectNodeContents(node);

  const rect = range.getBoundingClientRect();
  const lines = [...range.getClientRects()];

  range.collapse(true);
  range.setStart(doc, 0);

  const parent = node.parentElement;

  return parent === null
    ? rect
    : visibleOf(
        inkOf(lines, node.data, getComputedStyle(parent), doc) ?? rect,
        parent
      );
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

  for (const slot of selectIn<HTMLSlotElement>(root, "slot")) {
    if (slot.name === name) {
      return slot;
    }
  }

  return null;
};

const isSealed = (parent: Element, ctx: RuleContext): boolean =>
  isTrackedHost(parent) &&
  parent.shadowRoot === null &&
  ctx.shadowRootOf(parent) === null;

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
    const tracked = hostSet() !== null;
    let hidden = false;

    for (let node: Element | null = el; node; node = lightParent(node)) {
      chain.push(node);

      const parent = parentOf(node);

      hidden ||= tracked && parent !== null && isSealed(parent, ctx);
    }

    return hidden;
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

      if (next !== null && next === parentOf(node) && isSealed(next, ctx)) {
        sealed.add(node);
      }
    }

    hidden ||= sealed.size > 0 && sealed.has(node);
    node = next;
  }

  return hidden;
};

const clearLayer = ({ group, opacity }: Layer): boolean =>
  group === null && opacity === 1;

const liftOut = (chain: Element[], ctx: RuleContext): void => {
  const top = chain.findIndex((node) => readLayer(node, ctx).raised);

  if (top === -1) {
    return;
  }

  const clear = chain.map((node) => clearLayer(readLayer(node, ctx)));

  if (!clear.includes(false, top + 1)) {
    return;
  }

  const floor = chain.findIndex((node, _, [from = node]) =>
    solidUnder(readLayer(node, ctx), fillOf(node, ctx), rectOf(from, ctx))
  );

  if (
    floor === -1 ||
    floor > top ||
    clear.slice(floor, top + 1).includes(false)
  ) {
    return;
  }

  const kept = chain.filter((_, at) => at <= top || clear[at] === true);

  chain.splice(0, chain.length, ...kept);
};

const chainOf = (el: Element, ctx?: RuleContext): Element[] => {
  const chain: Element[] = [];

  if (ctx) {
    chainInto(chain, el, ctx);
    liftOut(chain, ctx);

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

const isLarge = (size: number, weight: number): boolean =>
  size >= LARGE_SIZE || (size >= BOLD_SIZE && weight >= BOLD_WEIGHT);

const isSemiboldLarge = (size: number, weight: number, axis: number): boolean =>
  size >= BOLD_SIZE &&
  size < LARGE_SIZE &&
  Math.max(weight, axis) >= SEMIBOLD_WEIGHT &&
  weight < BOLD_WEIGHT;

const SHEET_SCANS = new WeakMap<CSSStyleSheet, SheetScan>();

const rulesUse = (rules: CSSRuleList, from: number): boolean => {
  for (let index = from; index < rules.length; index += 1) {
    const rule = rules[index];

    if (rule && selectorsMention(rule, LINE_PSEUDO)) {
      return true;
    }
  }

  return false;
};

const USES = new WeakMap<FlatSheet, boolean>();

const sheetMentions = (sheet: CSSStyleSheet, rules: CSSRuleList): boolean => {
  const flat = flatSheet(sheet);

  if (flat === null) {
    return rulesUse(rules, 0);
  }

  return derived(USES, flat, () =>
    flat.items.some(
      ({ imported, nested, selector }) =>
        !imported && !nested && LINE_PSEUDO.test(selector)
    )
  );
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
    : sheetMentions(sheet, rules);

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

const LINE_PSEUDOS = ["::first-line", "::first-letter"];

const lineFill = (node: Element): boolean => {
  const own = getComputedStyle(node);

  return LINE_PSEUDOS.some((name) => {
    const { backgroundColor, backgroundImage } = getComputedStyle(node, name);

    return (
      (backgroundColor !== "" &&
        !CLEAR.has(backgroundColor) &&
        backgroundColor !== own.backgroundColor) ||
      (backgroundImage !== "" &&
        backgroundImage !== "none" &&
        backgroundImage !== own.backgroundImage)
    );
  });
};

const lineFilled = (el: Element): boolean =>
  indexIn("contrast:line-filled", el, () => {
    const parent = flatParentOf(el);

    return lineFill(el) || (parent !== null && lineFilled(parent));
  });

const lineColors = (el: Element): readonly [string, string] =>
  indexIn("contrast:line-colors", el, () => [
    getComputedStyle(el, "::first-line").color,
    getComputedStyle(el, "::first-letter").color,
  ]);

const linePseudoColors = (el: Element, style: CSSStyleDeclaration): boolean => {
  const [firstLine, firstLetter] = lineColors(el);

  return (
    (firstLine !== "" && firstLine !== style.color) ||
    (firstLetter !== "" && firstLetter !== style.color) ||
    lineFilled(el)
  );
};

const SUNK_SHADOW = /(?:^|\s)0px 0px 0px(?:[\s,]|$)/u;

const THICKENS = /^(?<x>-?(?:0?\.\d+|0))px (?<y>-?(?:0?\.\d+|0))px 0px$/u;

const THICKEN_REACH = 0.5;

const thickens = (parts: readonly string[], ink: Rgba): Set<string> => {
  const found = new Set<string>();
  let across = 0;
  let down = 0;

  for (const part of parts) {
    const color = parseColor(part.match(COLOR_TOKEN)?.[0] ?? "");
    const { x = "", y = "" } =
      THICKENS.exec(part.replace(COLOR_TOKEN, "").trim())?.groups ?? {};

    if (
      color !== null &&
      !color.outOfGamut &&
      toCss(color.rgba) === toCss(ink) &&
      Math.max(Math.abs(Number(x)), Math.abs(Number(y))) <= THICKEN_REACH &&
      x !== ""
    ) {
      across += Number(x);
      down += Number(y);
      found.add(part);
    }
  }

  return Math.hypot(across, down) < THICKEN_REACH / 10 ? found : new Set();
};

const SMOOTHING = 0.0101;

const alphaOf = (shadow: string): number =>
  parseColor(shadow.match(COLOR_TOKEN)?.[0] ?? "")?.rgba.a ?? 1;

const smoothsOnly = (textShadow: string): boolean => {
  let alpha = 0;

  for (const part of textShadow.split(SHADOW_SPLIT)) {
    alpha += alphaOf(part);
  }

  return alpha <= SMOOTHING;
};

const castBy = (style: CSSStyleDeclaration): string => {
  const { textShadow } = style;

  if (textShadow === "none" || stroked(style)) {
    return textShadow;
  }

  if (smoothsOnly(textShadow)) {
    return "none";
  }

  const ink = parseColor(style.webkitTextFillColor || style.color);

  if (ink === null || ink.outOfGamut || ink.rgba.a !== 1) {
    return textShadow;
  }

  const parts = textShadow.split(SHADOW_SPLIT);
  const bold = thickens(parts, ink.rgba);

  return (
    parts
      .filter((part) => !SUNK_SHADOW.test(part) && !bold.has(part))
      .join(",") || "none"
  );
};

const SHADOW_SPILL = 2;

const UNTURNED = ["transform", "rotate", "scale"] as const;

const clipsShadows = (el: Element, style: CSSStyleDeclaration): boolean => {
  const shadows = shadowsOf(castBy(style));
  const rects = textRects(el);

  if (shadows === null || rects.length === 0) {
    return false;
  }

  const spread = (shadow: Shadow) =>
    rects.map(
      (rect) =>
        new DOMRect(
          rect.left + shadow.x - shadow.blur * SHADOW_SPILL,
          rect.top + shadow.y - shadow.blur * SHADOW_SPILL,
          rect.width + shadow.blur * SHADOW_SPILL * 2,
          rect.height + shadow.blur * SHADOW_SPILL * 2
        )
    );
  const casts = shadows.flatMap(spread);

  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    const own = at === el ? style : getComputedStyle(at);

    if (UNTURNED.some((name) => !["", "none"].includes(own[name]))) {
      return false;
    }

    const clipX = own.overflowX !== "visible";
    const clipY = own.overflowY !== "visible";

    if (
      (clipX || clipY) &&
      ["", "0px"].includes(own.getPropertyValue("overflow-clip-margin")) &&
      at instanceof HTMLElement &&
      at.scrollWidth <= at.clientWidth &&
      at.scrollHeight <= at.clientHeight
    ) {
      const box = at.getBoundingClientRect();
      const left = box.left + at.clientLeft;
      const top = box.top + at.clientTop;

      if (
        casts.every(
          (cast) =>
            (clipX &&
              (cast.right <= left || cast.left >= left + at.clientWidth)) ||
            (clipY && (cast.bottom <= top || cast.top >= top + at.clientHeight))
        )
      ) {
        return true;
      }
    }

    if (own.position === "absolute" || own.position === "fixed") {
      return false;
    }
  }

  return false;
};

const newClipped = (): WeakMap<Element, boolean> => new WeakMap();

const shadowsClipped = (
  el: Element,
  style: CSSStyleDeclaration,
  ctx: RuleContext
): boolean => {
  const seen = ctx.pass("contrast:clipped-shadows", newClipped);
  let cut = seen.get(el);

  if (cut === undefined) {
    cut = clipsShadows(el, style);
    seen.set(el, cut);
  }

  return cut;
};

const showsClipped = (el: Element): boolean => {
  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    const style = getComputedStyle(at);

    if (textClipped(style)) {
      return true;
    }

    if ((parseColor(style.backgroundColor)?.rgba.a ?? 0) >= 1) {
      return false;
    }
  }

  return false;
};

const textReason = (
  el: Element,
  style: CSSStyleDeclaration,
  alpha: number,
  ctx: RuleContext
): string | null => {
  if (INK.at === null && (alpha === 0 || (alpha < 1 && showsClipped(el)))) {
    return CLIPPED_REASON;
  }

  if (
    (castBy(style) !== "none" &&
      (shadowsOf(castBy(style))?.some((shadow) => shadow.color.a > 0) ??
        true) &&
      !shadowsClipped(el, style, ctx)) ||
    haloStroke(style)
  ) {
    return SHADOW_REASON;
  }

  if (usesLinePseudos(ctx) && linePseudoColors(el, style)) {
    return FIRST_LINE_REASON;
  }

  return stroked(style) ? STROKE_REASON : null;
};

const HAIRLINE = 1 / 64;

const PAINTS = ["fill", "stroke", "markers"];

const haloStroke = (style: CSSStyleDeclaration): boolean => {
  const named = style.paintOrder
    .split(/\s+/u)
    .filter((part) => PAINTS.includes(part));
  const order = [...named, ...PAINTS.filter((part) => !named.includes(part))];

  return stroked(style) && order.indexOf("stroke") < order.indexOf("fill");
};

const strokeHalo = (style: CSSStyleDeclaration): Shadow[] | null => {
  if (!haloStroke(style)) {
    return [];
  }

  const color = parseColor(style.webkitTextStrokeColor);

  return color === null || color.outOfGamut
    ? null
    : [{ blur: 0, color: color.rgba, x: 0, y: 0 }];
};

const stroked = (style: CSSStyleDeclaration): boolean => {
  const width = leadingNumber(style.webkitTextStrokeWidth || "0");

  if (!(width > 0) || width < HAIRLINE) {
    return false;
  }

  const color = parseColor(style.webkitTextStrokeColor || "");

  return (
    color === null ||
    (color.rgba.a > 0 && style.webkitTextStrokeColor !== style.color)
  );
};

type Mix = { r: number; g: number; b: number; a: number };

const NO_FILLS: Fills = [];

const NO_MAYBE: readonly Maybe[] = [];

const NO_OVER: readonly Veil[] = [];

const NO_PAINT: Painted = { maybe: [], over: [], tints: [], under: [] };

const NO_COLORS: readonly Rgba[] = [];

const NO_BARE: ReadonlySet<number> = new Set();

const NO_TINTS: readonly Tint[] = [];

const NO_LAYERS: Layers = {
  bare: NO_BARE,
  fills: NO_FILLS,
  over: NO_OVER,
  tints: NO_TINTS,
};

const MODE_MIX: Readonly<
  Record<Exclude<Tint["mode"], "normal">, (back: number, top: number) => number>
> = {
  darken: Math.min,
  exclusion: (back, top) => back + top - 2 * back * top,
  lighten: Math.max,
  multiply: (back, top) => back * top,
  screen: (back, top) => back + top - back * top,
};

const tinted = (mix: Mix, tints: readonly Tint[]): void => {
  for (const { color, mode } of tints.toReversed()) {
    if (mode !== "normal") {
      const apply = MODE_MIX[mode];

      mix.r += (apply(mix.r, color.r) - mix.r) * color.a;
      mix.g += (apply(mix.g, color.g) - mix.g) * color.a;
      mix.b += (apply(mix.b, color.b) - mix.b) * color.a;
    }
  }
};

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

const CHAIN: Element[] = [];

const TEXT_MIX: Mix = { a: 0, b: 0, g: 0, r: 0 };

const BACK_MIX: Mix = { a: 0, b: 0, g: 0, r: 0 };

const EMPTY_MIX: Readonly<Mix> = { a: 0, b: 0, g: 0, r: 0 };

const under = (mix: Mix, top: Mix): void => {
  const keep = 1 - top.a;

  mix.r = top.r + mix.r * mix.a * keep;
  mix.g = top.g + mix.g * mix.a * keep;
  mix.b = top.b + mix.b * mix.a * keep;
  mix.a = top.a + mix.a * keep;

  if (mix.a > 0) {
    mix.r /= mix.a;
    mix.g /= mix.a;
    mix.b /= mix.a;
  }
};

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

const layerBack = (layer: Layer, mapped: boolean): Rgba =>
  (mapped && layer.wide
    ? parseColor(layer.style.backgroundColor)?.mapped
    : undefined) ?? layer.bg;

const opacityAt = (layer: Layer, at: number, shown: boolean): number =>
  (shown && layer.group === REVEAL_REASON ? 1 : layer.opacity) *
  (FADE.get(at) ?? 1);

const leaned = (mix: Mix, tone: number, strength: number): void => {
  mix.r += (tone - mix.r) * strength;
  mix.g += (tone - mix.g) * strength;
  mix.b += (tone - mix.b) * strength;
};

const grained = ({ apart, strength }: Grain): void => {
  const lighter = luminance(TEXT_MIX) > luminance(BACK_MIX);

  leaned(TEXT_MIX, lighter === apart ? 1 : 0, strength);
  leaned(BACK_MIX, lighter === apart ? 0 : 1, strength);

  if (luminance(TEXT_MIX) > luminance(BACK_MIX) !== lighter) {
    Object.assign(TEXT_MIX, BACK_MIX);
  }
};

const lay = (mix: Mix, { a, b, g, r }: Rgba): void => {
  const keep = 1 - a;

  mix.a = a + mix.a * keep;
  mix.b = b * a + mix.b * keep;
  mix.g = g * a + mix.g * keep;
  mix.r = r * a + mix.r * keep;
};

const veilWith = (
  overlays: readonly Veil[],
  from: number,
  to: number
): void => {
  for (const { color, slot } of overlays.toReversed()) {
    if (slot >= from && slot <= to) {
      lay(TEXT_MIX, color);
      lay(BACK_MIX, color);
    }
  }
};

const composeMixes = (
  chain: Element[],
  fg: Rgba,
  canvas: Canvas,
  ctx: RuleContext,
  { fills, grain, over: overlays, bare, tints }: Layers = NO_LAYERS,
  mapped = false,
  shown = false,
  bytes = false
): void => {
  const split = tints[0]?.slot ?? null;
  const last = split ?? chain.length;
  let front: { back: Mix; text: Mix } | null = null;

  const html = DOC.documentElement(document);
  const propagated = canvasOwner(ctx);

  for (const mix of [TEXT_MIX, BACK_MIX]) {
    mix.a = 0;
    mix.b = 0;
    mix.g = 0;
    mix.r = 0;
  }

  blend(TEXT_MIX, fg, false, 1);

  let below: Flow = "none";

  for (const [at, node] of indexed(chain)) {
    const layer = readLayer(node, ctx);
    const flat = node === propagated || node === html;
    const painted =
      paintOf(layer, below) === "no" || bare.has(at)
        ? TRANSPARENT
        : layerBack(layer, mapped);
    const bg = bytes
      ? { ...painted, a: Math.round(painted.a * BYTE) / BYTE }
      : painted;

    below = flowBelow(layer, below);

    veilWith(overlays, at, at < last ? at : -1);

    if (at === split) {
      front = { back: { ...BACK_MIX }, text: { ...TEXT_MIX } };
      Object.assign(TEXT_MIX, EMPTY_MIX);
      Object.assign(BACK_MIX, EMPTY_MIX);
    }

    for (const fill of fills[at] ?? NO_COLORS) {
      blend(TEXT_MIX, fill, false, 1);
      blend(BACK_MIX, fill, false, 1);
    }

    const opacity = opacityAt(layer, at, shown);

    blend(TEXT_MIX, bg, flat, opacity);
    blend(BACK_MIX, bg, flat, opacity);
  }

  finishMix(TEXT_MIX, canvas.color);
  finishMix(BACK_MIX, canvas.color);
  tinted(TEXT_MIX, tints);
  tinted(BACK_MIX, tints);

  if (front !== null) {
    under(TEXT_MIX, front.text);
    under(BACK_MIX, front.back);
  }

  veilWith(overlays, last, chain.length);

  if (grain !== undefined) {
    grained(grain);
  }
};

const compose = (
  chain: Element[],
  fg: Rgba,
  canvas: Canvas,
  ctx: RuleContext,
  layers: Layers = NO_LAYERS
): { fg: Rgba; bg: Rgba } => {
  composeMixes(chain, fg, canvas, ctx, layers);

  return { bg: { ...BACK_MIX }, fg: { ...TEXT_MIX } };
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

const withRaised = (
  reasons: string[] | null,
  reason: string | null
): string[] | null => (reason === null ? reasons : withReason(reasons, reason));

const inlineReason = (
  reasons: string[] | null,
  layer: Layer,
  paint: Paint,
  opaque: boolean
): string[] | null =>
  paint === "maybe" && !opaque && (layer.bg.a > 0 || layer.image !== null)
    ? withReason(reasons, INLINE_REASON)
    : reasons;

const clipTo = (text: DOMRect, box: DOMRect): DOMRect => {
  const left = Math.max(text.left, box.left);
  const top = Math.max(text.top, box.top);

  return new DOMRect(
    left,
    top,
    Math.min(text.right, box.right) - left,
    Math.min(text.bottom, box.bottom) - top
  );
};

type Step = { hidden: boolean; rect: DOMRect | null };

const throughClip = (
  node: Element,
  layer: Layer,
  rect: DOMRect,
  ctx: RuleContext
): Step => {
  const box = rectOf(node, ctx);

  if (layer.scrolls) {
    return { hidden: false, rect: projectInto(rect, box) };
  }

  const clip = new DOMRect(
    layer.style.overflowX === "visible" ? -FAR : box.left,
    layer.style.overflowY === "visible" ? -FAR : box.top,
    layer.style.overflowX === "visible" ? FAR * 2 : box.width,
    layer.style.overflowY === "visible" ? FAR * 2 : box.height
  );

  if (!showsThrough(clip, rect)) {
    return { hidden: true, rect };
  }

  return { hidden: false, rect: clipTo(rect, clip) };
};

const outside = (box: DOMRect, raw: DOMRect | null): boolean =>
  raw !== null && (raw.bottom <= box.top || raw.top >= box.bottom);

const scrollsOn = (
  node: Element,
  layer: Layer,
  { ctx, raw }: { ctx: RuleContext; raw: () => DOMRect | null }
): boolean =>
  layer.scrolls &&
  node.scrollHeight > node.clientHeight &&
  (SCROLLING.has(layer.style.overflowY) ||
    (layer.style.overflowY === "hidden" && outside(rectOf(node, ctx), raw())));

const solidStep = (style: CSSStyleDeclaration): boolean =>
  style.opacity === "1" &&
  style.mixBlendMode === "normal" &&
  inertFilter(style.filter) &&
  (style.maskImage === "" || style.maskImage === "none") &&
  style.clipPath === "none";

const behindFloor = (
  host: Element,
  floor: { node: Element; style: CSSStyleDeclaration } | undefined
): boolean =>
  floor !== undefined &&
  (floor.style.position !== "static" || floor.style.transform !== "none") &&
  PSEUDOS.every((name) => {
    const style = getComputedStyle(host, name);

    return (
      !paintsBox(style) ||
      !foreAbove(host, { last: name === "::after", style }, floor.node)
    );
  });

const EDGE_SHARE = 0.4;

const spanOf = (rect: DOMRect, across: boolean): Lane =>
  across
    ? { from: rect.left, to: rect.right }
    : { from: rect.top, to: rect.bottom };

const narrow = ({ across, port }: Berth, rect: DOMRect): boolean => {
  const [low, high] = port;
  const { from, to } = spanOf(rect, across);

  return Math.min(to, high) - Math.max(from, low) <= (high - low) * EDGE_SHARE;
};

const hugs = (berth: Berth, rect: DOMRect): boolean => {
  const [low, high] = berth.port;
  const { from, to } = spanOf(rect, berth.across);

  return narrow(berth, rect) && (from <= low + EDGE || to >= high - EDGE);
};

const atEdge = (way: Way, rect: DOMRect): boolean =>
  narrow(way, rect) && !way.spots.some((spot) => intersects(rect, spot));

const alongWay = <T extends { look: Layer["look"]; node: Element }>(
  step: T,
  around: (node: Element, rect: DOMRect) => Way | null
): T =>
  step.look === null || step.look.fills.length === 0
    ? step
    : {
        ...step,
        look: {
          ...step.look,
          fills: step.look.fills.filter(
            ({ after, pinned, pulse, rect, style }) => {
              if (pinned || pulse !== null || style === null) {
                return true;
              }

              const way = around(step.node, rect);

              return (
                way === null ||
                !atEdge(way, rect) ||
                !foreAbove(step.node, { last: after, style }, way.track)
              );
            }
          ),
        },
      };

const lifts = (style: CSSStyleDeclaration): boolean =>
  /^(?:opacity|visibility)(?:, (?:opacity|visibility))*$/u.test(
    style.transitionProperty
  ) && /[1-9]/u.test(style.transitionDuration);

const endsFaded = (
  el: Element,
  steps: Parameters<typeof scrollsAway>[1],
  ctx: RuleContext
): boolean =>
  steps.some(({ look, node }, at) => {
    const edges = (look?.fills ?? []).filter(
      (fill) =>
        fill.style !== null && !fill.pinned && scrollsAway(fill, steps, at)
    );

    return edges.some(({ after, rect, style }) => {
      const way = style === null ? null : wayAround(el, node, rect, ctx);

      return (
        way !== null &&
        style !== null &&
        !way.loops &&
        !lifts(style) &&
        way.spots.some((spot) => intersects(rect, spot)) &&
        foreAbove(node, { last: after, style }, way.track)
      );
    });
  });

const pseudoFills = (
  chain: readonly Element[],
  {
    current,
    raw,
    stops,
  }: {
    current: () => DOMRect | null;
    raw: () => DOMRect | null;
    stops: readonly Ridden[];
  },
  ctx: RuleContext,
  floor: number
): Painted | null | undefined => {
  const root = DOC.documentElement(document);
  const steps = chain.map((node) => {
    const layer = readLayer(node, ctx);
    const x =
      node !== root &&
      layer.scrolls &&
      SCROLLING.has(layer.style.overflowX) &&
      node.scrollWidth > node.clientWidth;
    const y = node !== root && scrollsOn(node, layer, { ctx, raw });

    return {
      look: layer.look,
      node,
      scroller: x || y ? { rect: rectOf(node, ctx), x, y } : null,
      style: layer.style,
    };
  });

  const bare = steps.every(
    (step) => step.look === null || step.look.fills.length === 0
  );
  const [el] = chain;

  if (bare && !steps.some((step) => step.look?.aside === true)) {
    return NO_PAINT;
  }

  const text = current();
  const inner = steps.find((step) => step.scroller !== null);
  const still = inner === undefined;

  if (text === null) {
    return undefined;
  }

  if (
    steps.some((step, at) => {
      const near = seenFrom(stops, at + 1) ?? text;

      return (
        step.look?.aside === true &&
        steps
          .slice(0, at)
          .some(
            (below) =>
              outOfFlow(below.style, step.style) ||
              pullsBack(below.style, step.style)
          ) &&
        !staysInItem(steps[at - 1]?.node, step.node, [near]) &&
        !(
          steps.slice(0, at).every((below) => solidStep(below.style)) &&
          behindFloor(step.node, floor < at ? steps[floor] : undefined)
        ) &&
        (paintsNear(step.node, near) ||
          (intersects(rectOf(step.node, ctx), near) &&
            !(
              still && !steps.slice(0, at).some((below) => pinsAt(below.style))
            )))
      );
    })
  ) {
    return null;
  }

  if (!bare && el !== undefined && endsFaded(el, steps, ctx)) {
    return null;
  }

  return bare
    ? NO_PAINT
    : fillsUnder(
        el === undefined
          ? steps
          : steps.map((step) =>
              alongWay(step, (node, rect) => wayAround(el, node, rect, ctx))
            ),
        {
          raw: inner === undefined || upright(inner.node) ? raw() : null,
          stops,
          text,
        },
        floor
      );
};

const DROP_ONLY = /^(?:drop-shadow\((?:[^()]|\([^()]*\))*\)\s*)+$/u;

const DROPS = /drop-shadow\((?<args>(?:[^()]|\([^()]*\))*)\)/gu;

const dropTones = (layer: Layer): Rgba[] | null => {
  const { style } = layer;

  if (
    !DROP_ONLY.test(style.filter) ||
    style.mixBlendMode !== "normal" ||
    !(style.maskImage === "" || style.maskImage === "none") ||
    layer.opacity !== 1
  ) {
    return null;
  }

  const tones: Rgba[] = [];

  for (const match of style.filter.matchAll(DROPS)) {
    const colors = match.groups?.args?.match(COLOR_TOKEN) ?? [];
    const color = colors.length === 1 ? parseColor(colors[0] ?? "") : null;

    if (color === null || color.outOfGamut) {
      return null;
    }

    if (color.rgba.a > 0) {
      tones.push(color.rgba);
    }
  }

  return tones;
};

const castsOnly = (layer: Layer): boolean =>
  layer.group === FILTER_REASON && dropTones(layer) !== null;

const seals = (layer: Layer, sealed: boolean): boolean =>
  sealed && layer.opacity === 1 && layer.group === null;

const shadowedOnly = (
  node: Element,
  layer: Layer,
  text: DOMRect,
  sealed: boolean,
  ctx: RuleContext
): boolean =>
  DROP_ONLY.test(layer.style.filter) &&
  layer.style.mixBlendMode === "normal" &&
  (layer.style.maskImage === "" || layer.style.maskImage === "none") &&
  (sealed ||
    (layer.bg.a >= 1 &&
      layer.image === null &&
      contains(fillOf(node, ctx), text)));

type Scrollers = { x: Element | null; y: Element | null };

const scrollerOn = (
  node: Element,
  layer: Layer,
  axis: "x" | "y"
): Element | null => {
  const scrolls =
    axis === "x"
      ? SCROLLING.has(layer.style.overflowX) &&
        node.scrollWidth > node.clientWidth
      : SCROLLING.has(layer.style.overflowY) &&
        node.scrollHeight > node.clientHeight;

  return scrolls ? node : null;
};

const noteScroller = (
  scrollers: Scrollers,
  node: Element,
  layer: Layer,
  free: Free
): void => {
  if (layer.scrolls && free === "") {
    scrollers.x ??= scrollerOn(node, layer, "x");
    scrollers.y ??= scrollerOn(node, layer, "y");
  }
};

const flipped = (
  style: CSSStyleDeclaration,
  axis: "x" | "y"
): boolean | null => {
  if (style.writingMode !== "horizontal-tb") {
    return null;
  }

  const flex = style.display === "flex" || style.display === "inline-flex";

  if (axis === "y") {
    return flex && style.flexDirection === "column-reverse";
  }

  return (
    (style.direction === "rtl") !==
    (flex && style.flexDirection === "row-reverse")
  );
};

const stuckIn = (still: boolean, layer: Layer, scrollers: Scrollers): boolean =>
  still ||
  (layer.style.position === "sticky" &&
    scrollers.x === null &&
    scrollers.y === null);

type Travel = {
  port: [number, number];
  rest: number;
  span: [number, number];
};

const travelIn = (
  scroller: Element | null,
  { box, seen, still }: { box: DOMRect; seen: DOMRect; still: boolean },
  axis: "x" | "y",
  ctx: RuleContext
): Travel | null | undefined => {
  if (scroller === null) {
    return null;
  }

  const across = axis === "x";
  const start = across ? seen.left - box.left : seen.top - box.top;
  const size = across ? seen.width : seen.height;

  if (still) {
    return {
      port: [start, start + size],
      rest: start,
      span: [start, start + size],
    };
  }

  const reversed = flipped(readLayer(scroller, ctx).style, axis);

  if (reversed === null) {
    return undefined;
  }

  const port = rectOf(scroller, ctx);
  const from = across
    ? port.left + scroller.clientLeft - box.left
    : port.top + scroller.clientTop - box.top;
  const to = from + (across ? scroller.clientWidth : scroller.clientHeight);
  const room = Math.max(
    0,
    across
      ? scroller.scrollWidth - scroller.clientWidth
      : scroller.scrollHeight - scroller.clientHeight
  );
  const now = across ? scroller.scrollLeft : scroller.scrollTop;
  const low = reversed ? -room : 0;
  const first = Math.max(from, start + now - low - room);
  const last = Math.min(to, start + now - low + size);

  return last > first
    ? {
        port: room > 0 ? [from, to] : [first, last],
        rest: Math.min(
          Math.max(start + now, first),
          Math.max(first, last - size)
        ),
        span: [first, last],
      }
    : {
        port: [start, start + size],
        rest: start + now,
        span: [start, start + size],
      };
};

const sweptRect = (
  seen: DOMRect,
  box: DOMRect,
  { x, y }: { x: Travel | null; y: Travel | null }
): DOMRect => {
  const [left, right] = x?.span ?? [
    seen.left - box.left,
    seen.right - box.left,
  ];
  const [top, bottom] = y?.span ?? [seen.top - box.top, seen.bottom - box.top];

  return new DOMRect(
    box.left + left,
    box.top + top,
    right - left,
    bottom - top
  );
};

const spanOver = (
  [from, to]: [number, number],
  seen: DOMRect,
  words: DOMRect,
  axis: "x" | "y"
): [number, number] =>
  axis === "x"
    ? [from + words.left - seen.left, to + words.right - seen.right]
    : [from + words.top - seen.top, to + words.bottom - seen.bottom];

const restRect = (
  seen: DOMRect,
  box: DOMRect,
  { x, y }: { x: Travel | null; y: Travel | null }
): DOMRect =>
  new DOMRect(
    box.left + (x?.rest ?? seen.left - box.left),
    box.top + (y?.rest ?? seen.top - box.top),
    seen.width,
    seen.height
  );

const clearsInPort = (
  layer: Layer,
  box: DOMRect,
  seen: DOMRect,
  { x, y }: { x: Travel | null; y: Travel | null }
): boolean =>
  maskIsInert(layer.style, box, seen, {
    x: x === null ? null : x.port,
    y: y === null ? null : y.port,
  });

const UNFOLDS = "button, [role=button], summary, [aria-expanded]";

const UNFOLD_GAP = 24;

const UNFOLD_LEVELS = 3;

const unfoldsAt = (node: Element, box: DOMRect): boolean => {
  const middle = box.top + box.height / 2;
  let host = namedParentOf(node);

  for (let level = 0; host !== null && level < UNFOLD_LEVELS; level += 1) {
    const found = [...host.querySelectorAll(UNFOLDS)].some((button) => {
      const rect = button.getBoundingClientRect();
      const center = (rect.top + rect.bottom) / 2;

      return (
        !node.contains(button) &&
        rect.width > 0 &&
        rect.right > box.left &&
        rect.left < box.right &&
        center > middle &&
        rect.top <= box.bottom + UNFOLD_GAP
      );
    });

    if (found) {
      return true;
    }

    host = namedParentOf(host);
  }

  return false;
};

const foldedUnder = (
  node: Element,
  { style }: Layer,
  box: DOMRect
): boolean => {
  if (node.scrollHeight - node.clientHeight <= FADE_REST) {
    return false;
  }

  const edge = new DOMRect(box.left, box.bottom - 1, box.width, 1);

  return (
    (maskRange(style, box, edge)?.hi ?? 1) <= FADE_LOW && unfoldsAt(node, box)
  );
};

type Fade = {
  at: number;
  end: () => boolean;
  folds: () => boolean;
  hi: number;
  blanks: (words: DOMRect) => boolean;
  least: () => number;
  lo: number;
  ready: boolean;
};

const FADES: Fade[] = [];

const FADE = new Map<number, number>();

const FADE_LINES = 2.5;

const FADE_LOW = 0.5;

const FADE_REST = 4;

const MIRROR_MIN = 2;

const linesOf = (text: TextBox): DOMRect[] => {
  const { node } = text;

  if (node === null) {
    return [];
  }

  const range = DOC.createRange(node.ownerDocument);

  range.selectNodeContents(node);

  return [...range.getClientRects()].filter(
    (rect) => rect.width > 0 && rect.height > 0
  );
};

const oneLine = (lines: readonly DOMRect[]): boolean =>
  lines.every(
    (line) =>
      Math.abs(line.top - (lines[0]?.top ?? 0)) <= EDGE &&
      Math.abs(line.bottom - (lines[0]?.bottom ?? 0)) <= EDGE
  );

const truncated = (
  node: Element,
  layer: Layer,
  seen: DOMRect,
  text: TextBox,
  ctx: RuleContext,
  scroll: { x: unknown; y: unknown }
): boolean => {
  if (scroll.x !== null || scroll.y !== null) {
    return false;
  }

  const lines = linesOf(text);
  const [line] = lines;

  if (line === undefined || !upright(node)) {
    return false;
  }

  const { style } = layer;
  const box = rectOf(node, ctx);
  const pad = boxIn(box, style, "padding-box");

  return (
    (CLIPPING.has(style.overflowX) &&
      oneLine(lines) &&
      maskTruncates(style, box, seen, {
        axis: "x",
        clip: [pad.left - box.left, pad.right - box.left],
        fade: line.height * FADE_LINES,
        least: line.height / 2,
      })) ||
    (CLIPPING.has(style.overflowY) &&
      maskTruncates(style, box, seen, {
        axis: "y",
        clip: [pad.top - box.top, pad.bottom - box.top],
        fade: line.height * FADE_LINES,
        least: line.height,
      }))
  );
};

type Span = { hi: number; lo: number };

type Path = { ahead: Shift; behind: Shift };

type Ride = Span | "carried" | "lost" | "ready" | "still";

type Masked = { box: DOMRect; seen: DOMRect; style: CSSStyleDeclaration };

type Twins = Map<string, Map<Element, DOMRect>>;

const RIDE_STEPS = 16;

const TWIN_GAP = 1.5;

const TWIN_TURNS = 4;

const TWIN_SLACK = 0.1;

const newTwins = (): Map<Element, Twins> => new Map();

const twinsIn = (root: Element, ctx: RuleContext): Twins => {
  const known = ctx.pass("contrast:twins", newTwins);
  let twins = known.get(root);

  if (twins === undefined) {
    twins = new Map();
    known.set(root, twins);

    const walker = DOC.createTreeWalker(document, root, NodeFilter.SHOW_TEXT);

    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const words = node.nodeValue?.trim() ?? "";
      const holder = node.parentElement;

      if (words !== "" && holder !== null) {
        const rects = twins.get(words) ?? new Map<Element, DOMRect>();

        rects.set(holder, holder.getBoundingClientRect());
        twins.set(words, rects);
      }
    }
  }

  return twins;
};

const copiesAlong = (
  twins: ReadonlyMap<Element, DOMRect>,
  own: DOMRect,
  step: Shift
): number => {
  const across = Math.abs(step.x) >= Math.abs(step.y);
  const length = Math.abs(across ? step.x : step.y);
  const size = across ? own.width : own.height;
  const reach = Math.max(Math.min(size, length) / 2, length * TWIN_SLACK);
  const wide = across ? reach : TWIN_GAP;
  const tall = across ? TWIN_GAP : reach;
  const rects = [...twins.values()];
  let at = own;

  for (let count = 0; count < TWIN_TURNS; count += 1) {
    const { left, top } = at;
    const next = rects.find(
      (rect) =>
        Math.abs(rect.left - left - step.x) <= wide &&
        Math.abs(rect.top - top - step.y) <= tall &&
        Math.abs(rect.width - own.width) <= TWIN_GAP
    );

    if (next === undefined) {
      return count;
    }

    at = next;
  }

  return TWIN_TURNS;
};

const streamOf = (
  { ahead, behind }: Path,
  text: TextBox,
  root: Element,
  ctx: RuleContext
): Path => {
  const holder = text.node?.parentElement ?? null;
  const twins = twinsIn(root, ctx).get(text.node?.data.trim() ?? "");
  const own = holder === null ? undefined : twins?.get(holder);

  if (twins === undefined || own === undefined) {
    return { ahead, behind };
  }

  const net = { x: ahead.x - behind.x, y: ahead.y - behind.y };
  const before = copiesAlong(twins, own, { x: -net.x, y: -net.y });
  const after = copiesAlong(twins, own, net);

  return {
    ahead: { x: ahead.x + after * net.x, y: ahead.y + after * net.y },
    behind: { x: behind.x - before * net.x, y: behind.y - before * net.y },
  };
};

const portOf = (
  clips: readonly Element[],
  box: DOMRect,
  across: boolean
): [number, number] => {
  let low = across ? box.left : box.top;
  let high = across ? box.right : box.bottom;

  for (const el of clips) {
    const style = getComputedStyle(el);
    const flow = across ? style.overflowX : style.overflowY;

    if (flow === "auto" || flow === "scroll") {
      break;
    }

    if (CLIPPING.has(flow)) {
      const clip = el.getBoundingClientRect();

      low = Math.max(low, across ? clip.left : clip.top);
      high = Math.min(high, across ? clip.right : clip.bottom);
    }
  }

  return [low, high];
};

const alongOf = (
  { ahead, behind }: Path,
  { box, seen, style }: Masked,
  clips: readonly Element[]
): Ride | null => {
  const net = { x: ahead.x - behind.x, y: ahead.y - behind.y };
  const across = Math.abs(net.x) >= Math.abs(net.y);

  if (Math.abs(across ? net.y : net.x) > EDGE) {
    return "lost";
  }

  const [low, high] = portOf(clips, box, across);
  const at = across ? seen.left : seen.top;
  const size = across ? seen.width : seen.height;
  const piece =
    size > high - low ? Math.min(seen.width, seen.height, high - low) : size;
  const shifts = across ? [behind.x, ahead.x] : [behind.y, ahead.y];
  const from = Math.max(at + Math.min(...shifts), low);
  const to = Math.min(at + Math.max(...shifts) + size - piece, high - piece);
  let best = { hi: 0, lo: 0 };

  if (to < from) {
    return "still";
  }

  for (const step of times(RIDE_STEPS + 1, (index) => index / RIDE_STEPS)) {
    const where = from + (to - from) * step;
    const range = maskRange(
      style,
      box,
      across
        ? new DOMRect(where, seen.top, piece, seen.height)
        : new DOMRect(seen.left, where, seen.width, piece)
    );

    if (range === null) {
      return null;
    }

    best = { hi: Math.max(best.hi, range.hi), lo: Math.max(best.lo, range.lo) };
  }

  return best.lo >= 1 - EPSILON ? "carried" : best;
};

const SLID = { far: "carried", near: "ready", still: "still" } as const;

const FREELY: [number, number] = [-1e6, 1e6];

const slidOver = (
  path: readonly Element[],
  { box, seen, style }: Masked,
  ctx: RuleContext
): Ride => {
  const { x, y } = slides(path, ctx);
  const axes = fadeAxes(style, box);

  if (axes?.size === 1) {
    return SLID[axes.has("x") ? x : y];
  }

  if (x === "still" && y === "still") {
    return "still";
  }

  return maskIsInert(style, box, seen, {
    x: x === "far" ? FREELY : null,
    y: y === "far" ? FREELY : null,
  })
    ? "carried"
    : "lost";
};

const rideOf = (
  chain: readonly Element[],
  at: number,
  masked: Masked,
  text: TextBox,
  ctx: RuleContext
): Ride => {
  for (const [index, node] of indexed(chain.slice(0, at))) {
    const drift = driftOf(node, ctx);

    if (drift === "lost" || (roams(drift) && !upright(node))) {
      return "lost";
    }

    const ride = roams(drift)
      ? alongOf(
          streamOf(drift, text, chain[at] ?? node, ctx),
          masked,
          chain.slice(index + 1)
        )
      : null;

    if (ride !== null) {
      return ride;
    }

    if (roams(drift)) {
      break;
    }
  }

  return slidOver(chain.slice(0, at + 1), masked, ctx);
};

const settles = (
  ride: Ride,
  node: Element,
  layer: Layer,
  { box, seen }: Masked,
  text: TextBox,
  scroll: { x: [number, number] | null; y: [number, number] | null },
  ctx: RuleContext
): boolean =>
  ride === "carried" ||
  maskIsInert(layer.style, box, seen, scroll) ||
  (ride === "still" &&
    scroll.x === null &&
    scroll.y === null &&
    maskPunches(layer.style, box, seen)) ||
  (ride === "still" && truncated(node, layer, seen, text, ctx, scroll));

const rangeOf = (ride: Ride, rest: () => Span | null): Span | null => {
  if (ride === "lost") {
    return null;
  }

  return typeof ride === "object" ? ride : rest();
};

const roomOn = (node: Element, axis: "x" | "y"): number =>
  axis === "x"
    ? node.scrollWidth - node.clientWidth
    : node.scrollHeight - node.clientHeight;

const mirrorsScroll = (node: Element, axis: "x" | "y"): boolean => {
  const style = node instanceof HTMLElement ? node.style : null;

  if (style === null) {
    return false;
  }

  const done = Math.abs(axis === "x" ? node.scrollLeft : node.scrollTop);
  const room = roomOn(node, axis);

  if (room < MIRROR_MIN) {
    return false;
  }

  const values: number[] = [];

  for (let at = 0; at < style.length; at += 1) {
    const name = style.item(at);
    const value = style.getPropertyValue(name).trim();

    if (hasPrefix(name, "--") && hasSuffix(value, "px")) {
      values.push(Number(value.slice(0, -2)));
    }
  }

  const start = values.findIndex((value) => Math.abs(value - done) <= 1);
  const end = values.findIndex(
    (value, at) => at !== start && Math.abs(value - (room - done)) <= 1
  );

  return start !== -1 && end !== -1;
};

const FRAME_META: ReadonlySet<string> = new Set([
  "composite",
  "computedOffset",
  "easing",
  "offset",
]);

const reshapesMask = (effect: AnimationEffect | null): boolean =>
  effect instanceof KeyframeEffect &&
  effect
    .getKeyframes()
    .every((frame) =>
      Object.keys(frame).every(
        (key) =>
          FRAME_META.has(key) || hasPrefix(key, "--") || hasPrefix(key, "mask")
      )
    );

const AXES = { x: ["inline", "x"], y: ["block", "y"] } as const;

const ridesScroll = (node: Element, axis: "x" | "y"): boolean =>
  roomOn(node, axis) >= MIRROR_MIN &&
  playingOn(node).some(
    ({ effect, timeline }) =>
      timeline !== null &&
      "source" in timeline &&
      timeline.source === node &&
      "axis" in timeline &&
      AXES[axis].some((name) => name === timeline.axis) &&
      reshapesMask(effect)
  );

const liftsAtEnds = (node: Element, axis: "x" | "y"): boolean =>
  mirrorsScroll(node, axis) || ridesScroll(node, axis);

const edgeFade = (
  node: Element,
  layer: Layer,
  box: DOMRect,
  seen: DOMRect
): boolean =>
  (scrollerOn(node, layer, "x") === node &&
    scrollFade(layer.style, box, "x", seen) &&
    liftsAtEnds(node, "x")) ||
  (scrollerOn(node, layer, "y") === node &&
    scrollFade(layer.style, box, "y", seen) &&
    liftsAtEnds(node, "y"));

const idleFade = (ride: Ride, { hi, lo }: Span): boolean =>
  ride !== "ready" && lo >= 1 && hi >= 1;

const showsOnWay = (
  { style }: Layer,
  box: DOMRect,
  seen: DOMRect,
  travels: { x: Travel | null; y: Travel | null }
): boolean =>
  (maskRange(style, box, sweptRect(seen, box, travels))?.hi ?? 1) > 0;

const maskReasons = (
  node: Element,
  layer: Layer,
  reasons: string[] | null,
  seen: DOMRect,
  {
    at,
    chain,
    fades,
    scrollers,
    still,
    text,
  }: {
    at: number;
    chain: readonly Element[];
    fades: Fade[] | undefined;
    scrollers: Scrollers;
    still: boolean;
    text: TextBox;
  },
  ctx: RuleContext
): string[] | null => {
  const box = rectOf(node, ctx);

  if (edgeFade(node, layer, box, seen)) {
    return reasons;
  }

  const where = { box, seen, still };
  const x = travelIn(
    scrollers.x ?? scrollerOn(node, layer, "x"),
    where,
    "x",
    ctx
  );
  const y = travelIn(
    scrollers.y ?? scrollerOn(node, layer, "y"),
    where,
    "y",
    ctx
  );

  if (x === undefined || y === undefined) {
    return withReason(reasons, MASK_REASON);
  }

  const masked = { box, seen, style: layer.style };
  const ride = rideOf(chain, at, masked, text, ctx);
  const scroll = { x: x?.span ?? null, y: y?.span ?? null };

  if (settles(ride, node, layer, masked, text, scroll, ctx)) {
    return reasons;
  }

  const range =
    fades === undefined || !(upright(node) || paintsNothing(layer.style))
      ? null
      : rangeOf(ride, () =>
          maskRange(layer.style, box, restRect(seen, box, { x, y }))
        );

  if (
    range === null ||
    (range.hi <= 0 && showsOnWay(layer, box, seen, { x, y }))
  ) {
    return withReason(reasons, MASK_REASON);
  }

  if (idleFade(ride, range)) {
    return reasons;
  }

  fades?.push({
    at,
    end: () => clearsInPort(layer, box, seen, { x, y }),
    folds: () => foldedUnder(node, layer, box),
    blanks: (words) =>
      maskHides(
        layer.style,
        box,
        sweptRect(words, box, {
          x: x && { ...x, span: spanOver(x.span, seen, words, "x") },
          y: y && { ...y, span: spanOver(y.span, seen, words, "y") },
        })
      ),
    least: () => maskRange(layer.style, box, box)?.lo ?? 0,
    ready: ride === "ready",
    ...range,
  });

  return reasons;
};

const DROP_SLOT = "drop:";

const INK_OVER = 0.2;

const ECHO_SLOT = "echo:";

const HALF_SLOT = "half:";

const RIM_SLOT = "rim:";

const allIn = (maybe: readonly Maybe[], slot: string): boolean =>
  maybe.every((item) => hasPrefix(item.top ?? "", slot));

const spreadReason = ({ maybe }: Walked): string => {
  if (maybe.length > 0 && maybe.every((item) => item.inset === true)) {
    return INSET_REASON;
  }

  if (allIn(maybe, DROP_SLOT)) {
    return FILTER_REASON;
  }

  if (allIn(maybe, HALF_SLOT)) {
    return COVER_REASON;
  }

  if (allIn(maybe, RIM_SLOT)) {
    return RIM_REASON;
  }

  return allIn(maybe, ECHO_SLOT) ? BACKDROP_REASON : PSEUDO_REASON;
};

const filled = (size: number, blur: number): number =>
  blur === 0 ? 1 : erf((size * Math.SQRT1_2) / blur);

const castCap = (
  node: Element,
  el: Element | undefined,
  { bg, image, style }: Layer
): number => {
  const drops = filterDrops(style.filter);
  const [drop] = drops ?? [];

  if (
    node !== el ||
    drop === undefined ||
    drops?.length !== 1 ||
    node.childElementCount > 0 ||
    bg.a > 0 ||
    image !== null ||
    style.borderWidth !== "0px" ||
    style.textShadow !== "none" ||
    style.textDecorationLine !== "none" ||
    visibleShadow(style.boxShadow) ||
    outlines(style) ||
    !pseudoFree(node)
  ) {
    return 1;
  }

  const { height, width } = textExtent(node);
  const edge = leadingNumber(style.fontSize) * INK_OVER;

  return (
    filled(height + edge * 2, drop.blur) * filled(width + edge * 2, drop.blur)
  );
};

const castUnder = (
  chain: readonly Element[],
  at: number,
  layer: Layer,
  ctx: RuleContext
): Maybe[] | null => {
  const tones = dropTones(layer);
  const ink = chain[0] === undefined ? null : getComputedStyle(chain[0]);

  if (
    tones === null ||
    ink === null ||
    parseColor(ink.webkitTextFillColor || ink.color)?.rgba.a !== 1 ||
    at + 1 >= chain.length ||
    !chain.slice(0, at).every((node) => {
      const inner = readLayer(node, ctx);

      return inner.opacity === 1 && (inner.group === null || castsOnly(inner));
    })
  ) {
    return null;
  }

  const node = chain[at];
  const cap = node === undefined ? 1 : castCap(node, chain[0], layer);

  return tones.flatMap(endsOf).map((color, index) => ({
    above: false,
    color: fadeBy(color, cap),
    slot: at + 1,
    top: `${DROP_SLOT}${at}:${index}`,
  }));
};

const groupReasons = (
  node: Element,
  layer: Layer,
  reasons: string[] | null,
  current: () => DOMRect | null,
  {
    at,
    chain,
    fades,
    insets,
    scrollers,
    sealed,
    still,
    text,
  }: {
    at: number;
    insets: Maybe[];
    chain: readonly Element[];
    fades: Fade[] | undefined;
    scrollers: Scrollers;
    sealed: boolean;
    still: boolean;
    text: TextBox;
  },
  ctx: RuleContext
): string[] | null | false => {
  if (layer.group === null) {
    return reasons;
  }

  if (layer.group !== MASK_REASON && layer.group !== FILTER_REASON) {
    return withReason(reasons, layer.group);
  }

  const seen = current();

  if (seen === null) {
    return false;
  }

  if (layer.group === FILTER_REASON) {
    if (shadowedOnly(node, layer, seen, sealed, ctx)) {
      return reasons;
    }

    const cast = castUnder(chain, at, layer, ctx);

    if (cast === null) {
      return withReason(reasons, FILTER_REASON);
    }

    insets.push(...cast);

    return reasons;
  }

  return maskReasons(
    node,
    layer,
    reasons,
    seen,
    { at, chain, fades, scrollers, still, text },
    ctx
  );
};

const SPILL = 3;

const screensBlur = (
  node: Element,
  box: DOMRect,
  ctx: RuleContext
): boolean => {
  const own = readLayer(node, ctx);

  if (own.scrolls || pinsAt(own.style)) {
    return false;
  }

  for (let at = flatParentOf(node); at; at = flatParentOf(at)) {
    const layer = readLayer(at, ctx);

    if (layer.opacity < 1) {
      return false;
    }

    if (
      layer.bg.a >= 1 &&
      layer.image === null &&
      contains(fillOf(at, ctx), box)
    ) {
      return true;
    }

    if (layer.scrolls || pinsAt(layer.style)) {
      return false;
    }
  }

  return false;
};

const blurBox = (
  node: Element,
  blur: number,
  text: DOMRect,
  { ctx, rim }: { ctx: RuleContext; rim: number }
): DOMRect => {
  const reach = blur * SPILL;
  const host = rectOf(node, ctx);
  const left = Math.max(text.left - reach, host.left - rim);
  const top = Math.max(text.top - reach, host.top - rim);

  return new DOMRect(
    left,
    top,
    Math.min(text.right + reach, host.right + rim) - left,
    Math.min(text.bottom + reach, host.bottom + rim) - top
  );
};

const sweptUnder = (node: Element, box: DOMRect, ctx: RuleContext): boolean =>
  !sweepsClear(node, box, ctx) && !screensBlur(node, box, ctx);

const blursOther = (
  node: Element,
  blur: number,
  text: DOMRect | null,
  ctx: RuleContext
): boolean => {
  if (text === null) {
    return true;
  }

  const box = blurBox(node, blur, text, { ctx, rim: RIM });

  return (
    sweptUnder(node, box, ctx) || mightBeCovered(node, box, ctx, [], null, true)
  );
};

type Back = { at: number; reason: string };

const solidUnder = (layer: Layer, box: DOMRect, text: DOMRect): boolean =>
  contains(box, text) &&
  !textClipped(layer.style) &&
  (layer.bg.a >= 1 ||
    (layer.style.visibility === "visible" && opaqueGradient(layer.style)));

const solidOf = (
  next: { bare: boolean; box: DOMRect; text: DOMRect },
  layer: Layer
): { floor: boolean; opaque: boolean } => {
  if (next.bare) {
    return { floor: false, opaque: false };
  }

  const floor = solidUnder(layer, next.box, next.text);

  return { floor, opaque: floor || layer.bg.a >= 1 };
};

const travels = (
  chain: readonly Element[],
  node: Element,
  ctx: RuleContext
): boolean =>
  chain.slice(0, chain.indexOf(node)).some((item) => {
    const layer = readLayer(item, ctx);

    return layer.scrolls || pinsAt(layer.style);
  });

const pinnedUnder = (
  chain: readonly Element[],
  node: Element,
  ctx: RuleContext
): boolean =>
  chain
    .slice(0, chain.indexOf(node))
    .some((item) => pinsAt(readLayer(item, ctx).style));

const viewOf = (
  chain: readonly Element[],
  owner: Element,
  text: DOMRect,
  ctx: RuleContext
): View | null => {
  const root = DOC.documentElement(document);
  const body = DOC.body(document);

  if (
    DOC.compatMode(document) !== "CSS1Compat" ||
    chain
      .slice(Math.max(0, chain.indexOf(owner)))
      .some((item) => holdsFixed(readLayer(item, ctx).style))
  ) {
    return null;
  }

  const loose = readLayer(root, ctx).style.overflowY === "visible";
  let across = 0;
  let along = 0;

  for (const item of chain) {
    if (
      item !== root &&
      readLayer(item, ctx).scrolls &&
      !(item === body && loose)
    ) {
      across += Math.max(0, item.scrollWidth - item.clientWidth);
      along += Math.max(0, item.scrollHeight - item.clientHeight);
    }
  }

  const right = Math.max(0, root.scrollWidth - root.clientWidth);
  const down = Math.max(
    0,
    Math.max(root.scrollHeight, body.scrollHeight) - root.clientHeight
  );
  const x = Math.max(0, WIN.scrollX);
  const y = Math.max(0, WIN.scrollY);

  return {
    height: root.clientHeight,
    width: root.clientWidth,
    x: [text.left - across - Math.max(0, right - x), text.right + across + x],
    y: [text.top - along - Math.max(0, down - y), text.bottom + along + y],
  };
};

const tornIn = (
  node: Element,
  layer: Layer,
  chain: readonly Element[],
  ctx: RuleContext
): Torn | null =>
  tornOf(
    node,
    layer.style,
    !chain
      .slice(0, chain.indexOf(node))
      .some((item) => outOfFlow(readLayer(item, ctx).style))
  );

const crossesFill = (
  layer: Layer,
  { box, seen, whole }: { box: DOMRect; seen: DOMRect; whole: DOMRect }
): boolean =>
  box !== whole &&
  layer.image === null &&
  layer.blur === 0 &&
  intersects(box, seen) &&
  contains(whole, seen) &&
  !contains(box, seen);

const overhangs = (
  layer: Layer,
  { box, seen, whole }: { box: DOMRect; seen: DOMRect; whole: DOMRect }
): boolean =>
  box === whole &&
  !layer.contents &&
  (layer.bg.a > 0 || layer.casts) &&
  layer.image === null &&
  layer.blur === 0 &&
  !frosted(layer.style.backdropFilter) &&
  intersects(box, seen) &&
  !contains(box, seen);

const halfOver = (
  layer: Layer,
  boxes: { box: DOMRect; seen: DOMRect; whole: DOMRect },
  { carried, text }: { carried: boolean; text: TextBox }
): boolean =>
  crossesFill(layer, boxes) ||
  (text.node !== null && !carried && overhangs(layer, boxes));

const piecesPast = (
  box: DOMRect,
  { bottom, height, left, right, top, width }: DOMRect
): DOMRect[] => {
  const low = Math.max(top, box.bottom);
  const far = Math.max(left, box.right);

  return [
    new DOMRect(left, top, Math.min(right, box.left) - left, height),
    new DOMRect(far, top, right - far, height),
    new DOMRect(left, top, width, Math.min(bottom, box.top) - top),
    new DOMRect(left, low, width, bottom - low),
  ].filter((piece) => piece.height > 0 && piece.width > 0);
};

const castsPast = (
  node: Element,
  { style }: Layer,
  { box, seen }: { box: DOMRect; seen: DOMRect }
): boolean =>
  visibleShadow(style.boxShadow) &&
  piecesPast(box, seen).some((piece) =>
    dropReach(
      dropsOf(style.boxShadow),
      box,
      rectCorners(piece),
      growthOf(node)
    ).some((cap) => cap > 0)
  );

const halfTones = (
  node: Element,
  layer: Layer,
  crossed: boolean,
  boxes: { box: DOMRect; seen: DOMRect; whole: DOMRect }
): readonly Rgba[] => {
  const casts = castsPast(node, layer, boxes)
    ? shadowTones(layer.style.boxShadow)
    : [];

  return [
    ...(crossed ? [layer.bg, ...layer.insets.map(({ color }) => color)] : []),
    ...(casts ?? [BLACK, WHITE]),
  ];
};

const covering = (rects: readonly DOMRect[]): DOMRect => {
  const left = Math.min(...rects.map((rect) => rect.left));
  const top = Math.min(...rects.map((rect) => rect.top));

  return new DOMRect(
    left,
    top,
    Math.max(...rects.map((rect) => rect.right)) - left,
    Math.max(...rects.map((rect) => rect.bottom)) - top
  );
};

const wholeText = ({ node }: TextBox, seen: DOMRect): DOMRect => {
  const rest = [...(node?.parentNode?.childNodes ?? [])].filter(
    (kid): kid is Text =>
      kid !== node && kid.nodeType === 3 && NON_SPACE.test(kid.nodeValue ?? "")
  );

  return covering([
    seen,
    ...rest
      .map((kid) => textRectOf(kid))
      .filter((rect) => rect.width > EDGE && rect.height > EDGE),
  ]);
};

const glassOver = (
  node: Element,
  layer: Layer,
  { box, seen, whole }: { box: DOMRect; seen: DOMRect; whole: DOMRect },
  ctx: RuleContext
): string[] =>
  box !== whole &&
  !layer.contents &&
  intersects(whole, seen) &&
  (frosted(layer.style.backdropFilter) ||
    (layer.blur > 0 && blursOther(node, layer.blur, seen, ctx)))
    ? [BACKDROP_REASON]
    : [];

const skipsText = (
  node: Element,
  layer: Layer,
  { box, seen }: { box: DOMRect; seen: DOMRect },
  chain: readonly Element[],
  ctx: RuleContext
): boolean =>
  layer.image === IMAGE_REASON &&
  !travels(chain, node, ctx) &&
  imageMisses(
    layer.style,
    box,
    seen,
    layer.style.backgroundAttachment.includes("fixed")
      ? viewOf(chain, node, seen, ctx)
      : null,
    tornIn(node, layer, chain, ctx)
  );

const ENTRY = 1;

type Sides = { left: number; right: number };

const ridesAcross = (el: Element, ctx: RuleContext): boolean => {
  const drift = driftOf(el, ctx);

  return roams(drift) && drift.ahead.x !== drift.behind.x;
};

const onPage = (
  box: DOMRect,
  seen: DOMRect,
  node: Element,
  chain: readonly Element[],
  ctx: RuleContext
): DOMRect => {
  const sides = ctx.pass("contrast:page-sides", pageSides);

  if (
    sides === null ||
    (seen.left >= sides.left && seen.right <= sides.right) ||
    box.left > sides.left + EDGE ||
    box.right < sides.right - EDGE
  ) {
    return seen;
  }

  const left = Math.min(Math.max(seen.left, sides.left), sides.right - ENTRY);
  const right = Math.max(Math.min(seen.right, sides.right), left + ENTRY);
  const shows = seen.left < sides.right && seen.right > sides.left;

  return shows ||
    chain.slice(0, chain.indexOf(node)).some((at) => ridesAcross(at, ctx))
    ? new DOMRect(left, seen.top, right - left, seen.height)
    : seen;
};

const paintReasons = (
  node: Element,
  layer: Layer,
  current: () => DOMRect | null,
  {
    chain,
    free,
    text,
  }: { chain: readonly Element[]; free: Free; text: TextBox },
  ctx: RuleContext
):
  | {
      reasons: string[];
      bare: boolean;
      box: DOMRect;
      half?: readonly Rgba[];
      text: DOMRect;
    }
  | false => {
  const shown = current();

  if (shown === null) {
    return false;
  }

  const whole = rectOf(node, ctx);
  const box = fillOf(node, ctx);
  const seen = onPage(
    box,
    box === whole ? shown : wholeText(text, shown),
    node,
    chain,
    ctx
  );

  const carried = layer.scrolls && free === "";
  const crossed = halfOver(layer, { box, seen, whole }, { carried, text });

  if (crossed || (!layer.contents && !carried && !intersects(box, seen))) {
    return {
      bare: true,
      box,
      half: halfTones(node, layer, crossed, { box, seen, whole }),
      reasons: glassOver(node, layer, { box, seen, whole }, ctx),
      text: seen,
    };
  }

  const reasons =
    layer.image === null || skipsText(node, layer, { box, seen }, chain, ctx)
      ? []
      : [layer.image];

  if (
    layer.blur > 0 &&
    !(layer.bg.a >= 1 && contains(box, seen)) &&
    blursOther(node, layer.blur, seen, ctx)
  ) {
    reasons.push(BACKDROP_REASON);
  }

  if (
    (layer.bg.a > 0 || (box !== whole && layer.image !== null)) &&
    !layer.contents &&
    !carried &&
    !contains(box, seen)
  ) {
    reasons.push(COVER_REASON);
  }

  return { bare: false, box, reasons, text: seen };
};

type Spread = "base" | "fails" | "passes" | "mixed";

type Guess = Pick<Maybe, "color" | "front">;

const placeIn = (
  list: readonly Rgba[],
  front: Guess["front"]
): number | null => {
  if (front === null) {
    return 0;
  }

  const at = front === undefined ? -1 : list.indexOf(front);

  return at === -1 ? null : at + 1;
};

const seated = (list: readonly Rgba[], picked: readonly Guess[]): Rgba[] => {
  const out = [...list];
  const loose = picked.filter((item) => placeIn(list, item.front) === null);

  for (const item of picked.toReversed()) {
    const at = placeIn(out, item.front);

    if (at !== null) {
      out.splice(at, 0, item.color);
    }
  }

  return [...out, ...loose.map(({ color }) => color)];
};

const soleFill = ([first, ...rest]: readonly Maybe[]): boolean =>
  first?.only !== undefined && rest.every(({ only }) => only === first.only);

const variantsOf = (walked: Walked): Walked[] => {
  const apply = (picked: readonly Maybe[]): Walked => {
    const size = Math.max(
      walked.fills.length,
      ...picked.map((item) => item.slot + 1)
    );
    const fills = times(size, (index) => {
      const here = picked.filter((item) => !item.above && item.slot === index);

      return [
        ...here
          .filter((item) => item.top !== undefined)
          .map(({ color }) => color)
          .toReversed(),
        ...seated(
          walked.fills[index] ?? NO_COLORS,
          here.filter((item) => item.top === undefined)
        ),
      ];
    });
    const tops = picked.filter((item) => item.above);
    const slots = new Map(
      [...walked.over, ...tops].map(({ color, slot }) => [color, slot])
    );
    const overlays = seated(
      walked.over.map(({ color }) => color),
      tops
    ).map((color) => ({ color, slot: slots.get(color) ?? 0 }));

    return { ...walked, fills, over: overlays };
  };

  const plain = walked.maybe.filter((item) => item.grain !== true);
  const grains = walked.maybe.filter((item) => item.grain === true);
  const singles = plain.map((item) => [item]);
  const sets = soleFill(plain) ? singles : [[], ...singles, plain];

  if (grains.length === 0) {
    return sets.map(apply);
  }

  const below = grains.filter((item) => !item.above);
  const strength =
    1 -
    grains
      .filter((item) => item.above && item.color.r === 0)
      .reduce((left, item) => left * (1 - item.color.a), 1);

  return sets
    .flatMap((picked) =>
      [0, 1].map((tone) =>
        apply([...picked, ...below.filter((item) => item.color.r === tone)])
      )
    )
    .flatMap((variant) =>
      strength === 0
        ? [variant]
        : [false, true].map((apart) => ({
            ...variant,
            grain: { apart, strength },
          }))
    );
};

const MAX_LAYERS = 6;

const subsetsOf = <T>(items: readonly T[]): T[][] =>
  times(2 ** items.length, (mask) =>
    items.filter((_, index) => Math.floor(mask / 2 ** index) % 2 === 1)
  );

const layeredOf = (walked: Walked): Walked[] | null => {
  const layers = walked.maybe.filter((item) => item.top !== undefined);

  if (layers.length === 0) {
    return variantsOf(walked);
  }

  if (layers.length > MAX_LAYERS) {
    return null;
  }

  const rest = walked.maybe.filter((item) => item.top === undefined);

  return subsetsOf(layers).flatMap((picked) =>
    variantsOf({
      ...walked,
      ...variantsOf({ ...walked, maybe: picked }).at(-1),
      maybe: rest,
    }).map((variant) => ({ ...variant, maybe: walked.maybe }))
  );
};

const throughVeil = (
  spread: Spread,
  {
    canvas,
    chain,
    ctx,
    fg,
    walked,
  }: {
    canvas: Canvas;
    chain: Element[];
    ctx: RuleContext;
    fg: Rgba;
    walked: Walked;
  },
  base: { back: Mix; ratio: number }
): { back: Mix; ratio: number } => {
  if (spread !== "fails") {
    return base;
  }

  let best: { back: Mix; ratio: number; text: Mix } | null = null;

  const variants = variantsOf(walked);
  const parts = walked.maybe.every(({ part }) => part === true);

  for (const variant of soleFill(walked.maybe)
    ? variants
    : variants.slice(parts ? 0 : 1, -1)) {
    composeMixes(chain, fg, canvas, ctx, variant);

    const ratio = contrastRatio(TEXT_MIX, BACK_MIX);

    if (best === null || ratio > best.ratio) {
      best = { back: { ...BACK_MIX }, ratio, text: { ...TEXT_MIX } };
    }
  }

  if (best === null) {
    return base;
  }

  Object.assign(TEXT_MIX, best.text);
  Object.assign(BACK_MIX, best.back);

  return { back: best.back, ratio: best.ratio };
};

const spreadOf = (
  chain: Element[],
  fg: Rgba,
  canvas: Canvas,
  walked: Walked,
  need: number,
  ctx: RuleContext
): Spread => {
  if (walked.maybe.length === 0) {
    return "base";
  }

  const texts: Rgba[] = [];
  const backs: Rgba[] = [];
  const variants = layeredOf(walked);

  if (variants === null) {
    return "mixed";
  }

  for (const variant of variants) {
    composeMixes(chain, fg, canvas, ctx, variant);
    texts.push({ ...TEXT_MIX });
    backs.push({ ...BACK_MIX });
  }

  const holds = holdsAll(texts, backs, need);

  if (holds === null) {
    return "mixed";
  }

  return holds ? "passes" : "fails";
};

const EMPTY_WALK: Walked = {
  bare: NO_BARE,
  fills: NO_FILLS,
  hidden: false,
  maybe: NO_MAYBE,
  opaque: false,
  over: NO_OVER,
  reasons: [],
  tints: NO_TINTS,
  wide: false,
};

const withFills = (
  walked: Walked,
  painted: Painted | null | undefined
): Walked | null => {
  if (painted === undefined) {
    return null;
  }

  if (painted === null) {
    return { ...walked, reasons: [...walked.reasons, PSEUDO_REASON] };
  }

  return {
    ...walked,
    fills: painted.under,
    maybe: painted.maybe,
    over: painted.over,
    tints: painted.tints,
  };
};

const hiddenBehind = (painted: Painted | null | undefined): number =>
  painted?.under.findIndex((list) => list.some((color) => color.a >= 1)) ?? -1;

const finish = (
  front: string[] | null,
  back: readonly Back[],
  painted: Painted | null | undefined,
  base: Pick<Walked, "bare" | "dry" | "opaque" | "unfelt" | "wide"> & {
    insets: readonly Maybe[];
  }
): Walked | null => {
  const cut = hiddenBehind(painted);
  const shown = cut === -1 ? back : back.filter((item) => item.at < cut);
  const insets = base.insets.filter((item) => cut === -1 || item.slot < cut);

  return withFills(
    {
      ...EMPTY_WALK,
      bare: base.bare,
      opaque: base.opaque || cut !== -1,
      reasons: [...listed(front), ...shown.map((item) => item.reason)],
      ...(base.unfelt && { unfelt: base.unfelt }),
      ...(base.dry && { dry: base.dry }),
      wide: base.wide,
    },
    painted && { ...painted, maybe: [...painted.maybe, ...insets] }
  );
};

type Records = {
  back: Back[];
  bare: Set<number>;
  chain: readonly Element[];
  ctx: RuleContext;
  dry: Set<number>;
  insets: Maybe[];
};

const PINNED: ReadonlySet<string> = new Set(["fixed", "sticky"]);

const movesInside = (chain: readonly Element[], ctx: RuleContext): boolean =>
  chain.some((node) => {
    const { scrolls, style } = readLayer(node, ctx);

    return scrolls || PINNED.has(style.position);
  });

const record = (
  next: {
    reasons: string[];
    bare: boolean;
    box: DOMRect;
    half?: readonly Rgba[];
    text: DOMRect;
  },
  { layer, node }: { layer: Layer; node: Element },
  at: number,
  { back, bare, chain, ctx, dry, insets }: Records
): void => {
  for (const reason of next.reasons) {
    back.push({ at, reason });
  }

  if (next.bare) {
    bare.add(at);

    insets.push(
      ...(next.half ?? NO_COLORS)
        .filter((color) => color.a > 0)
        .map((color) => ({
          above: false,
          color,
          slot: at,
          top: `${HALF_SLOT}${at}`,
        }))
    );

    return;
  }

  const room =
    layer.insets.length === 0
      ? 0
      : insetRoom(node, layer.style, next.box, next.text);

  const near = layer.insets.filter(({ reach }) => reach > room);

  if (near.length === 0) {
    if (layer.insets.length > 0 && !movesInside(chain.slice(0, at + 1), ctx)) {
      dry.add(at);
    }

    return;
  }

  if (near.length > MAX_INSETS) {
    back.push({ at, reason: INSET_REASON });

    return;
  }

  insets.push(
    ...near.map(({ color }) => ({
      above: false,
      color,
      inset: true as const,
      slot: at,
    }))
  );
};

const UPRIGHT_SIDES: ReadonlySet<string> = new Set(["Bottom", "Top"]);

const RIM_TOUCH = 0.5;

const RIM_SHARE = 0.15;

const runsOnto = (strip: DOMRect, other: DOMRect, by = RIM_TOUCH): boolean =>
  Math.min(strip.right, other.right) - Math.max(strip.left, other.left) > by &&
  Math.min(strip.bottom, other.bottom) - Math.max(strip.top, other.top) > by;

const inkOnto = (strip: DOMRect, ink: DOMRect, size: number): boolean =>
  runsOnto(
    strip,
    ink,
    Math.max(RIM_TOUCH, Math.min(ink.height, size) * RIM_SHARE)
  );

const heldFixed = (from: Element, ctx: RuleContext): boolean => {
  for (let node: Element | null = from; node; node = flatParentOf(node)) {
    if (readLayer(node, ctx).style.position === "fixed") {
      return true;
    }
  }

  return false;
};

const portPast = (
  port: DOMRect | null,
  { layer, node }: { layer: Layer; node: Element },
  free: Free,
  ctx: RuleContext
): DOMRect | null => {
  if (free !== "" || !(port === null ? layer.scrolls : layer.clips)) {
    return port;
  }

  const box = rectOf(node, ctx);

  if (port === null) {
    return box;
  }

  const wide = layer.style.overflowX !== "visible";
  const tall = layer.style.overflowY !== "visible";
  const left = wide ? Math.max(port.left, box.left) : port.left;
  const top = tall ? Math.max(port.top, box.top) : port.top;
  const right = wide ? Math.min(port.right, box.right) : port.right;
  const bottom = tall ? Math.min(port.bottom, box.bottom) : port.bottom;

  return new DOMRect(
    left,
    top,
    Math.max(0, right - left),
    Math.max(0, bottom - top)
  );
};

const stripsOf = (
  { layer, node }: { layer: Layer; node: Element },
  ctx: RuleContext
): { strip: DOMRect; edge: Edge }[] => {
  const box = rectOf(node, ctx);
  const grown = grownBy(node, box);

  return layer.rims.map((edge) => ({
    edge,
    strip: stripOf(box, edge.side, edge.width * grown),
  }));
};

const atStart = (strip: DOMRect, fixed: boolean): DOMRect =>
  fixed
    ? new DOMRect(
        strip.x + WIN.scrollX,
        strip.y + WIN.scrollY,
        strip.width,
        strip.height
      )
    : strip;

const rimsUnder = (
  { layer, node }: { layer: Layer; node: Element },
  at: number,
  {
    current,
    free,
    opaque,
    paint,
    port,
    text,
  }: {
    current: () => DOMRect | null;
    free: Free;
    opaque: boolean;
    paint: Paint;
    port: DOMRect | null;
    text: TextBox;
  },
  ctx: RuleContext
): Maybe[] => {
  const words = text.node?.parentElement ?? null;
  const seen =
    opaque || paint !== "yes" || layer.rims.length === 0 || words === null
      ? null
      : current();

  if (seen === null || words === null) {
    return [];
  }

  const cuts = layer.clips && free === "";
  const fixed = free === "fixed" && !heldFixed(node, ctx);
  const size = leadingNumber(readLayer(words, ctx).style.fontSize);
  const ink = lazy(() => inkRects(words));

  return stripsOf({ layer, node }, ctx).flatMap(
    ({ edge: { side, tones }, strip: drawn }) => {
      const strip = atStart(drawn, fixed);
      const kept =
        cuts &&
        (UPRIGHT_SIDES.has(side)
          ? layer.style.overflowY
          : layer.style.overflowX) !== "visible";

      return !kept &&
        runsOnto(strip, port ?? seen) &&
        (port !== null || ink().some((rect) => inkOnto(strip, rect, size)))
        ? tones.map((color) => ({
            above: false,
            color,
            slot: at,
            top: `${RIM_SLOT}${side}${at}`,
          }))
        : [];
    }
  );
};

const pinnedAway = (
  node: Element,
  layer: Layer,
  { chain, ctx, current }: Roots
): boolean => {
  const seen = layer.image === IMAGE_REASON ? current() : null;
  const view =
    seen !== null &&
    layer.style.backgroundAttachment
      .split(",")
      .every((value) => value.trim() === "fixed")
      ? viewOf(chain, node, seen, ctx)
      : null;

  return (
    seen !== null && view !== null && imageMisses(layer.style, seen, seen, view)
  );
};

type Roots = {
  chain: readonly Element[];
  ctx: RuleContext;
  current: () => DOMRect | null;
};

const rootMisses = (
  node: Element,
  layer: Layer,
  { ctx, current }: Roots
): boolean => {
  const seen = layer.image === IMAGE_REASON ? current() : null;
  const box = seen === null ? null : placeOf(node, ctx);

  return (
    seen !== null &&
    box !== null &&
    imagesSized(layer.style) &&
    imageMisses(layer.style, box, seen)
  );
};

const rootFlat = (layer: Layer, ctx: RuleContext): boolean => {
  const { height, width } = rectOf(DOC.documentElement(document), ctx);
  const { backgroundImage, backgroundSize } = layer.style;

  return (
    (height === 0 || width === 0) &&
    argsOfList(attachedOf(layer.style)).every((value) => value === "scroll") &&
    argsOfList(backgroundSize).every((size) =>
      /^(?:(?:auto|[\d.]+%)(?: (?:auto|[\d.]+%))?|contain|cover)$/u.test(size)
    ) &&
    argsOfList(backgroundImage).every((image) => image.includes("-gradient("))
  );
};

const noteRoot = (
  back: Back[],
  { at, node, opaque }: { at: number; node: Element; opaque: boolean },
  layer: Layer,
  roots: Roots
): void => {
  if (
    !opaque &&
    layer.image !== null &&
    !rootFlat(layer, roots.ctx) &&
    !pinnedAway(node, layer, roots) &&
    !rootMisses(node, layer, roots)
  ) {
    back.push({ at, reason: layer.image });
  }
};

type Floored = { floor: number; opaque: boolean };

const SEEN_THROUGH: Floored = { floor: -1, opaque: false };

const keptBelow = (
  kept: Floored,
  layer: Layer,
  at: number,
  fades: readonly Fade[] = []
): Floored =>
  layer.opacity < 1 || fades.some((fade) => fade.at === at)
    ? SEEN_THROUGH
    : kept;

const VEIL_SLACK = 2 / BYTE;

const veiledElsewhere = (
  chain: readonly Element[],
  ctx: RuleContext
): boolean =>
  ctx
    .pass("contrast:veils", () =>
      openedNow(ctx).filter((el) => veilUnder(el) > VEIL_SLACK)
    )
    .some((el) => !chain.includes(el));

const crossesOpened = (
  el: Element,
  chain: readonly Element[],
  current: () => DOMRect | null,
  ctx: RuleContext
): boolean => {
  if (openedNow(ctx).length < 2) {
    return false;
  }

  const own = chain.find((node) => readLayer(node, ctx).raised);
  const text = own === undefined ? null : current();

  if (own === undefined || text === null) {
    return false;
  }

  const solid = chain
    .slice(0, chain.indexOf(own) + 1)
    .some((node) =>
      solidUnder(
        readLayer(node, ctx),
        rectOf(node, ctx),
        shownIn(chain, node, text, ctx)
      )
    );

  return !solid && crossedBy(el, own, text, ctx);
};

const raisedReason = (
  chain: readonly Element[],
  current: () => DOMRect | null,
  ctx: RuleContext
): string | null => {
  const layers = chain.map((node) => readLayer(node, ctx));
  const top = layers.findIndex((layer) => layer.raised);

  if (top === -1) {
    return null;
  }

  if (layers.slice(top + 1).some((layer) => !clearLayer(layer))) {
    return TOP_REASON;
  }

  const beside = veiledElsewhere(chain, ctx);
  const text =
    beside || layers.some((layer) => layer.veil > VEIL_SLACK)
      ? current()
      : null;
  let left = 1;

  for (const [at, node] of indexed(chain)) {
    const layer = layers[at];

    if (text === null || layer === undefined) {
      return null;
    }

    const box = rectOf(node, ctx);
    const shown = shownIn(chain, node, text, ctx);

    if (solidUnder(layer, box, shown)) {
      left = 0;
    } else if (contains(box, shown)) {
      left *= 1 - layer.bg.a;
    }

    left = 1 - (1 - left) * layer.opacity;

    if (left * layer.veil > VEIL_SLACK) {
      return BEHIND_REASON;
    }

    if (at === top && beside && left > VEIL_SLACK) {
      return BEHIND_REASON;
    }
  }

  return null;
};

const washOf = ({ insets, style }: Layer): Rgba[] | null => {
  const stops = argsOfList(style.backgroundImage).map((layer) =>
    layer === "none" ? [] : stopTones(layer)
  );

  return stops.includes(null) ||
    insets.length > MAX_INSETS ||
    (paintsInset(style.boxShadow) && insetColors(style.boxShadow) === null)
    ? null
    : [
        ...stops.flatMap((tones) => tones ?? []),
        ...insets.map(({ color }) => color),
      ];
};

type Echo = { root: Element; tones: Rgba[] | null };

const echoOf = (
  chain: readonly Element[],
  { from, own }: { from: number; own: boolean },
  {
    bare,
    box,
    painted,
  }: { bare: ReadonlySet<number>; box: DOMRect; painted: Painted },
  ctx: RuleContext
): Echo | null => {
  let echo = TRANSPARENT;
  let tones: Rgba[] | null = [];

  for (const [index, node] of indexed(chain.slice(from))) {
    const layer = readLayer(node, ctx);
    const fills = own && index === 0 ? null : painted.under[from + index];
    const wash = washOf(layer);

    for (const fill of fills ?? NO_COLORS) {
      echo = onto(echo, fill);
    }

    if (!bare.has(from + index)) {
      echo = onto(echo, layer.bg);
    }

    tones = tones === null || wash === null ? null : [...tones, ...wash];

    if (
      (fills ?? NO_COLORS).some(({ a }) => a === 1) ||
      (!layer.contents && solidUnder(layer, fillOf(node, ctx), box))
    ) {
      return null;
    }

    if (!layer.contents && rootsBackdrop(layer.style, node)) {
      return {
        root: node,
        tones:
          tones === null ? null : [echo, ...tones].filter(({ a }) => a > 0),
      };
    }
  }

  return null;
};

const glassTones = (el: Element): Rgba[] | null => {
  const tones: Rgba[] = [];

  for (const pseudo of [null, ...PSEUDOS]) {
    const style = getComputedStyle(el, pseudo);

    if (pseudo === null || !NO_CONTENT.has(style.content)) {
      const fill = parseColor(style.backgroundColor);

      if (
        fill === null ||
        fill.outOfGamut ||
        (pseudo !== null && !wordless(style)) ||
        (glassy(style) && blurOf(style.backdropFilter) === 0) ||
        style.backgroundImage !== "none" ||
        paintsInset(style.boxShadow)
      ) {
        return null;
      }

      if (fill.rgba.a > 0) {
        tones.push(fill.rgba);
      }
    }
  }

  return tones;
};

const repeated = (color: Rgba, count: number): Rgba => ({
  ...color,
  a: 1 - (1 - color.a) ** count,
});

const toneKey = ({ a, b, g, r }: Rgba): string => `${r},${g},${b},${a}`;

const MAX_ECHOES = 6;

type Repeats = {
  count: number;
  depth: number;
  laps: number;
  sheets: readonly Element[];
};

const stacked = (tones: readonly Rgba[], most = Infinity): Rgba[] => {
  const known = new Map<string, { count: number; tone: Rgba }>();

  for (const tone of tones) {
    const key = toneKey(tone);

    known.set(key, { count: (known.get(key)?.count ?? 0) + 1, tone });
  }

  return [...known.values()].map(({ count, tone }) =>
    repeated(tone, Math.min(count, most))
  );
};

const lappedTones = ({ depth, laps, sheets }: Repeats): Rgba[] | null => {
  const tones: Rgba[] = [];

  for (const el of laps === 0 ? [] : sheets) {
    const own = glassTones(el);

    if (own === null) {
      return null;
    }

    tones.push(...own);
  }

  return stacked(tones, depth).map((tone) => repeated(tone, laps));
};

const repeatsOf = (
  tones: readonly Rgba[] | null,
  repeats: Repeats
): readonly Rgba[] => {
  const own = lappedTones(repeats);

  if (tones === null || own === null) {
    return SHADES;
  }

  const known = [
    ...stacked(tones).map((tone) => repeated(tone, repeats.count)),
    ...own,
  ];

  return known.length > MAX_ECHOES ? SHADES : known;
};

const glassBeside = (
  node: Element,
  root: Element,
  box: DOMRect,
  ctx: RuleContext
): Repeats => {
  const sheets = glassesOver(root, box, ctx).filter(
    (el) => !holdsFlat(node, el) && !paintsAbove(el, node)
  );

  const depth = depthOf(sheets, ctx);
  const count = 2 ** depth;

  return { count, depth, laps: count / 2, sheets };
};

type Known = {
  bare: ReadonlySet<number>;
  current: () => DOMRect | null;
  painted: Painted | null | undefined;
};

const paintless = ({ bg, image, insets, look }: Layer): boolean =>
  bg.a === 0 &&
  image === null &&
  insets.length === 0 &&
  (look === null || (look.fills.length === 0 && !look.aside));

const sheetEchoes = (
  chain: readonly Element[],
  { bare, current, painted }: Known,
  ctx: RuleContext
): Maybe[] => {
  const [el] = chain;

  if (el === undefined || !painted) {
    return [];
  }

  return chain.flatMap((root) => {
    const { contents, style } = readLayer(root, ctx);
    const box = !contents && rootsBackdrop(style, root) ? current() : null;
    const sheets = box === null ? [] : sheetsUnder(el, root, box, ctx);
    const slots = new Set(
      sheets.map((sheet) => chain.findIndex((node) => holdsFlat(node, sheet)))
    );

    return [...slots].flatMap((slot) => {
      const echo =
        box === null || slot === -1
          ? null
          : echoOf(
              chain,
              { from: slot, own: false },
              { bare, box, painted },
              ctx
            );

      const depth = depthOf(sheets, ctx);
      const lifted = chain
        .slice(0, slot)
        .every(
          (node) =>
            paintless(readLayer(node, ctx)) ||
            sheets.every((sheet) => paintsAbove(node, sheet))
        );

      if (
        echo === null ||
        (lifted && echo.tones?.length === 0 && depth === 1)
      ) {
        return [];
      }

      return (
        lifted
          ? repeatsOf(echo.tones, {
              count: 2 ** depth - 1,
              depth,
              laps: 2 ** (depth - 1) - 1,
              sheets,
            })
          : SHADES
      ).map((color, index) => ({
        above: false,
        color,
        slot,
        top: `${ECHO_SLOT}sheet:${slot}:${index}`,
      }));
    });
  });
};

const echoesOf = (
  chain: readonly Element[],
  { bare, current, painted }: Known,
  ctx: RuleContext
): Maybe[] => {
  const echoes: Maybe[] = [];

  const add = (node: Element, from: number, own: boolean): void => {
    const box = painted ? current() : null;
    const echo =
      painted && box !== null
        ? echoOf(chain, { from, own }, { bare, box, painted }, ctx)
        : null;

    if (echo === null || box === null) {
      return;
    }

    const beside = glassBeside(node, echo.root, box, ctx);

    if (echo.tones?.length === 0 && beside.sheets.length === 0) {
      return;
    }

    const known =
      node !== echo.root && pseudoGlass(echo.root)
        ? SHADES
        : repeatsOf(echo.tones, beside);

    for (const [index, color] of indexed(known)) {
      echoes.push({
        above: false,
        color,
        slot: from,
        ...(own ? {} : { top: `${ECHO_SLOT}${from}:${index}` }),
      });
    }
  };

  for (const [at, node] of indexed(chain)) {
    const { contents, look, style } = readLayer(node, ctx);

    if (look !== null && pseudoGlass(node)) {
      add(node, at, true);
    }

    if (!contents && glassy(style)) {
      add(node, at + 1, false);
    }
  }

  return echoes;
};

const allEchoes = (
  chain: readonly Element[],
  text: TextBox,
  known: Known,
  ctx: RuleContext
): Maybe[] => [
  ...echoesOf(chain, known, ctx),
  ...(text === SAMPLED ? [] : sheetEchoes(chain, known, ctx)),
];

const sameSpot = (a: DOMRect, b: DOMRect): boolean =>
  a.left === b.left &&
  a.top === b.top &&
  a.width === b.width &&
  a.height === b.height;

const stopOn = (
  at: number,
  layer: Layer,
  seen: DOMRect | null,
  next: DOMRect | null
): Ridden[] =>
  layer.scrolls && seen !== null && next !== null && !sameSpot(seen, next)
    ? [{ at, rect: seen }]
    : [];

const noteMask = (
  unfelt: Set<number>,
  layer: Layer,
  at: number,
  quiet: boolean,
  fades: readonly Fade[] | undefined
): void => {
  if (layer.group === MASK_REASON && quiet && fades?.at(-1)?.at !== at) {
    unfelt.add(at);
  }
};

const walkWith = (
  chain: Element[],
  text: TextBox,
  ctx: RuleContext,
  fades?: Fade[]
): Walked | null => {
  const html = DOC.documentElement(document);
  const propagated = canvasOwner(ctx);
  let reasons: string[] | null = null;
  let opaque = false;
  let floor = -1;
  let wide = false;
  let below: Flow = "none";
  let rect: DOMRect | null | undefined;

  const current = (): DOMRect | null => {
    rect ??= boxOf(text);

    return rect;
  };

  const back: Back[] = [];
  const bare = new Set<number>();
  const unfelt = new Set<number>();
  const dry = new Set<number>();
  const insets: Maybe[] = [];
  const stops: Ridden[] = [];
  const scrollers: Scrollers = { x: null, y: null };
  let free: Free = "";
  let port: DOMRect | null = null;
  let sealed = false;
  let still = false;

  for (const [at, node] of indexed(chain)) {
    const layer = readLayer(node, ctx);
    const paint = paintOf(layer, below);

    below = flowBelow(layer, below);
    free = freed(free, layer.style);

    const grouped = groupReasons(
      node,
      layer,
      reasons,
      current,
      { at, chain, fades, insets, scrollers, sealed, still, text },
      ctx
    );

    still = stuckIn(still, layer, scrollers);
    noteScroller(scrollers, node, layer, free);

    if (grouped === false) {
      return null;
    }

    noteMask(unfelt, layer, at, grouped === reasons, fades);
    reasons = grouped;

    if (layer.clips && free === "") {
      const seen = current();
      const step = seen && throughClip(node, layer, seen, ctx);

      if (step === null) {
        return null;
      }

      stops.push(...stopOn(at, layer, seen, step.rect));

      if (step.hidden) {
        return {
          ...EMPTY_WALK,
          hidden: true,
          opaque,
          reasons: listed(reasons),
          wide,
        };
      }

      ({ rect } = step);
    }

    insets.push(
      ...rimsUnder(
        { layer, node },
        at,
        { current, free, opaque, paint, port, text },
        ctx
      )
    );

    if (paint !== "yes") {
      for (const reason of inlineReason(null, layer, paint, opaque) ?? []) {
        back.push({ at, reason });
      }
    } else if (opaque || node === html || node === propagated) {
      noteRoot(back, { at, node, opaque }, layer, { chain, ctx, current });
    } else {
      wide ||= layer.wide;

      const next = paintReasons(
        node,
        layer,
        current,
        { chain, free, text },
        ctx
      );

      if (next === false) {
        return null;
      }

      record(next, { layer, node }, at, {
        back,
        bare,
        chain,
        ctx,
        dry,
        insets,
      });

      const solid = solidOf(next, layer);

      opaque ||= solid.opaque;
      floor = floor === -1 && solid.floor ? at : floor;
      sealed ||= solid.floor;
    }

    sealed = seals(layer, sealed);
    port = portPast(port, { layer, node }, free, ctx);
    free = freeOf(free, layer.style);

    ({ floor, opaque } = keptBelow({ floor, opaque }, layer, at, fades));
  }

  const painted = pseudoFills(
    chain,
    { current, raw: () => boxOf(text), stops },
    ctx,
    floor
  );

  return finish(
    withRaised(
      reasons,
      raisedReason(chain, () => boxOf(text), ctx)
    ),
    back,
    painted,
    {
      bare,
      dry,
      insets: [
        ...insets,
        ...allEchoes(chain, text, { bare, current, painted }, ctx),
      ],
      opaque,
      unfelt,
      wide,
    }
  );
};

const walkText = (
  chain: Element[],
  textRect: DOMRect,
  ctx: RuleContext
): Walked =>
  walkWith(chain, { node: null, rect: textRect, sized: false }, ctx) ??
  EMPTY_WALK;

const walkChain = (
  chain: Element[],
  textRect: DOMRect,
  ctx: RuleContext
): Walked => {
  const walked = walkText(chain, textRect, ctx);

  return walked.maybe.length > 0
    ? { ...walked, reasons: [...walked.reasons, spreadReason(walked)] }
    : walked;
};

const hasQuery = (node: Node): node is Document | ShadowRoot =>
  "querySelectorAll" in node;

const disabledLabelIds = (root: Document | ShadowRoot): Set<string> => {
  const ids = new Set<string>();

  for (const user of selectIn(root, "[aria-labelledby], [aria-describedby]")) {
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
  for (let node: Element | null = el; node; node = flatParentOf(node)) {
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

const cutAway = (el: Element | null): boolean => {
  if (el === null) {
    return false;
  }

  const find = (): boolean => {
    const style = getComputedStyle(el);

    return (
      clipsAway(style.clipPath) ||
      clippedAway(style) ||
      cutAway(flatParentOf(el))
    );
  };

  return inEpoch() ? indexIn("contrast:cut-away", el, find) : find();
};

const vanished = (el: Element): boolean => {
  let alpha = 1;

  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    alpha *= HELD.get(at) ?? Number(styleOf(at).opacity);

    if (alpha < VANISH) {
      return true;
    }
  }

  return false;
};

const unseen = (el: Element): boolean => {
  const style = styleOf(el);

  if (style.display !== "contents") {
    return (
      isInvisibleWith(el, HELD) ||
      clippedAway(style) ||
      cutAway(flatParentOf(el)) ||
      vanished(el)
    );
  }

  const parent = flatParentOf(el);

  return style.visibility !== "visible" || (parent !== null && unseen(parent));
};

const isSkipped = (el: Element): boolean => {
  if (SKIP_TEXT.has(tagOf(el)) || closestOf(el, "svg")) {
    return true;
  }

  if (isDisabled(el) || unseen(el)) {
    return true;
  }

  return labelsDisabled(el);
};

type Measured = {
  el: Element;
  owner?: Element;
  size: number;
  weight: number;
  axis: number;
  fg: ParsedColor;
  textRect: DOMRect;
  exact?: boolean;
  mapped?: number | undefined;
};

const PHOTOS: ReadonlySet<string> = new Set(["img", "picture", "video"]);

const scrimOnly = (style: CSSStyleDeclaration): boolean =>
  Number(style.opacity) < 1 ||
  (paintTones(style)?.every((tone) => tone.a < 1) ?? false);

const SHIFT_ONLY = /^(?:none|matrix\(1, 0, 0, 1, [^,]+, [^,]+\))$/u;

const RADII = [
  "borderTopLeftRadius",
  "borderTopRightRadius",
  "borderBottomRightRadius",
  "borderBottomLeftRadius",
] as const;

const coverLayer = (style: CSSStyleDeclaration): boolean =>
  style.opacity === "1" &&
  style.visibility === "visible" &&
  style.filter === "none" &&
  style.backdropFilter === "none" &&
  style.mixBlendMode === "normal" &&
  style.clipPath === "none" &&
  (style.maskImage === "" || style.maskImage === "none") &&
  SHIFT_ONLY.test(planeOf(style.transform)) &&
  style.position !== "fixed" &&
  style.position !== "sticky";

const settledLayer = (node: Element): boolean =>
  playingOn(node).every((animation) => animation.playState !== "running");

const CLIP_BOXES: ReadonlySet<string> = new Set(["border-box", "padding-box"]);

const solidBox = (
  node: Element,
  style: CSSStyleDeclaration
): DOMRect | null => {
  const fill = parseColor(style.backgroundColor);
  const opaque =
    (fill !== null && fill.rgba.a >= 1 && style.backgroundImage === "none") ||
    opaqueGradient(style);

  if (
    !opaque ||
    !coverLayer(style) ||
    !argsOfList(style.backgroundClip).every((clip) => CLIP_BOXES.has(clip))
  ) {
    return null;
  }

  const outer = node.getBoundingClientRect();
  const edge = style.backgroundClip.includes("padding-box")
    ? Math.max(
        leadingNumber(style.borderTopWidth),
        leadingNumber(style.borderRightWidth),
        leadingNumber(style.borderBottomWidth),
        leadingNumber(style.borderLeftWidth)
      )
    : 0;

  return new DOMRect(
    outer.left + edge,
    outer.top + edge,
    outer.width - edge * 2,
    outer.height - edge * 2
  );
};

const insideRound = (
  box: DOMRect,
  style: CSSStyleDeclaration,
  text: DOMRect
): boolean => {
  if (!contains(box, text)) {
    return false;
  }

  const round = Math.max(
    ...RADII.map((side) => leadingNumber(style[side]) || 0)
  );
  const corners = [
    new DOMRect(box.left, box.top, round, round),
    new DOMRect(box.right - round, box.top, round, round),
    new DOMRect(box.right - round, box.bottom - round, round, round),
    new DOMRect(box.left, box.bottom - round, round, round),
  ];

  return round === 0 || corners.every((corner) => !intersects(corner, text));
};

const holdsCover = (node: Element, text: DOMRect): boolean => {
  for (let at: Element | null = node; at; at = flatParentOf(at)) {
    const style = getComputedStyle(at);

    if (
      (at !== node && !coverLayer(style)) ||
      !settledLayer(at) ||
      (at !== node &&
        style.overflowX !== "visible" &&
        !contains(at.getBoundingClientRect(), text))
    ) {
      return false;
    }
  }

  return true;
};

type Edges = { bottom: number; left: number; right: number; top: number };

const scrollFrameOf = (el: Element): Element | null => {
  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    if (at === document.documentElement || at === document.body) {
      return null;
    }

    const style = styleAt(at);

    if (
      pinsAt(style) ||
      (SCROLLING.has(style.overflowY) && at.scrollHeight > at.clientHeight) ||
      (SCROLLING.has(style.overflowX) && at.scrollWidth > at.clientWidth)
    ) {
      return at;
    }
  }

  return null;
};

const pageStart = (wide: number, tall: number): number | null => {
  const html = getComputedStyle(document.documentElement);
  const page: Element | null = DOC.body(document);
  const body = page === null ? html : getComputedStyle(page);

  if (wide === 0 && tall === 0) {
    return 0;
  }

  if (
    html.writingMode !== "horizontal-tb" ||
    body.writingMode !== "horizontal-tb" ||
    (wide > 0 && html.direction !== body.direction)
  ) {
    return null;
  }

  return html.direction === "rtl" ? -wide : 0;
};

const coversAlways = (box: Edges, text: DOMRect): boolean => {
  const root = DOC.page(document);
  const view = DOC.view(document);
  const down = WIN.scrollY;
  const tall = Math.max(0, root.scrollHeight - view.clientHeight);
  const wide = Math.max(0, root.scrollWidth - view.clientWidth);
  const start = pageStart(wide, tall);

  if (start === null) {
    return false;
  }

  const right = WIN.scrollX - start;

  return (
    box.top + down <= text.top &&
    box.bottom + down - tall >= text.bottom &&
    box.left + right <= text.left &&
    box.right + right - wide >= text.right
  );
};

const sweptOver = (
  el: Element,
  node: Element,
  box: Edges,
  text: DOMRect
): boolean => {
  const own = scrollFrameOf(el);
  const other = scrollFrameOf(node);

  if (own === other) {
    return true;
  }

  return (
    own !== null &&
    other === null &&
    getComputedStyle(own).position === "fixed" &&
    coversAlways(box, text)
  );
};

const buriedBy = (
  el: Element,
  text: DOMRect,
  node: Element,
  style: CSSStyleDeclaration
): boolean => {
  if (!paintsOver(node, el)) {
    return false;
  }

  const box = solidBox(node, style);

  return (
    box !== null &&
    insideRound(box, style, text) &&
    holdsCover(node, text) &&
    sweptOver(el, node, box, text)
  );
};

const hiddenUnder = (el: Element, text: DOMRect, ctx: RuleContext): boolean => {
  let found: Element | null = null;

  underOthers(
    el,
    text,
    ctx,
    (node, style, shadow, away, spill) => {
      if (
        found === null &&
        !shadow &&
        !away &&
        spill === undefined &&
        buriedBy(el, text, node, style)
      ) {
        found = node;
      }

      return true;
    },
    true,
    true
  );

  if (found === null) {
    return false;
  }

  watchBuried(ctx, found, el);

  return true;
};

const framesPhoto = (node: Element, text: DOMRect, ctx: RuleContext): boolean =>
  flatInside(node, ctx).some(
    (photo) =>
      PHOTOS.has(tagOf(photo)) && contains(photo.getBoundingClientRect(), text)
  );

const coverReason = (
  el: Element,
  text: DOMRect,
  ctx: RuleContext,
  {
    harmless,
    owner,
    rooted,
  }: { harmless: Harmless | null; owner: Element; rooted: boolean }
): string | null => {
  if (hiddenUnder(el, text, ctx)) {
    return null;
  }

  let media = false;
  const covered = underOthers(
    el,
    text,
    ctx,
    (node, style, shadow, away, spill, at) => {
      if (
        !shadow &&
        spill === undefined &&
        !paintsAbove(node, el) &&
        (PHOTOS.has(tagOf(node)) ||
          framesPhoto(node, text, ctx) ||
          canvasBlank(node, style, { el, owner, rect: at ?? text }, ctx) ===
            false)
      ) {
        media = true;

        return true;
      }

      if (
        !shadow &&
        spill === undefined &&
        !paintsAbove(node, el) &&
        scrimOnly(style)
      ) {
        return true;
      }

      return harmless?.(node, style, shadow, away, spill, at) ?? false;
    },
    rooted,
    true
  );

  return media && !covered ? MEDIA_REASON : COVERED_REASON;
};

const wakeOnRide = (ctx: RuleContext, port: Element, el: Element): void => {
  for (
    let at: Element | null = el;
    at !== null && at !== port;
    at = flatParentOf(at)
  ) {
    const drift = driftOf(at, ctx);

    if (roams(drift)) {
      const { ahead, behind } = drift;
      const across = Math.abs(ahead.x - behind.x);
      const down = Math.abs(ahead.y - behind.y);

      wakeInMiddle(ctx, port, el, {
        axis: across >= down ? "x" : "y",
        carrier: at,
      });

      return;
    }
  }
};

const middleOf = ({ height, left, top, width }: DOMRect): DOMRect =>
  new DOMRect(left + width / 2, top + height / 2, 1, 1);

const heldOut = (el: Element, text: DOMRect, ctx: RuleContext): boolean => {
  const stop = reachStop(el, text);

  if (stop === DOC.documentElement(document)) {
    if (!atRest()) {
      wakeAtRest(el, ctx);
    }
  } else if (stop !== null) {
    wakeOnOpen(ctx, stop, el);
  }

  if (stop !== null) {
    wakeOnRide(ctx, stop, el);
  }

  return stop !== null;
};

const waitOut = (el: Element, ctx: RuleContext): void => {
  const words = wordsRect(el);

  if (!heldOut(el, words, ctx)) {
    heldOut(el, middleOf(words), ctx);
  }
};

const ENLARGED_REASON =
  "a transform scales it up to large text, which needs less contrast";

const LENIENT = 0.01;

const UNSCALED = new Set(["contents", "inline", "none"]);

type Scaling = { scale?: unknown; transform?: unknown };

const scaledBy = ({ scale, transform }: Scaling): number | null => {
  const [x = 1, y = x] =
    typeof scale === "string" && scale !== "none"
      ? scale.split(" ").map(Number)
      : [];

  try {
    const { a, b, c, d, is2D } = new DOMMatrixReadOnly(
      typeof transform === "string" ? transform : "none"
    );

    return is2D ? Math.sqrt(Math.abs((a * d - b * c) * x * y)) : null;
  } catch {
    return null;
  }
};

const rescalings = (animation: Animation): ComputedKeyframe[] =>
  stirring(animation) && animation.effect instanceof KeyframeEffect
    ? animation.effect
        .getKeyframes()
        .filter(
          (keys) => keys.transform !== undefined || keys.scale !== undefined
        )
    : [];

const enlargedBy = (el: Element): number => {
  let by = 1;

  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    const style = getComputedStyle(at);

    if (
      (style.transform !== "none" || style.scale !== "none") &&
      !UNSCALED.has(style.display)
    ) {
      const frames = playingOn(at).flatMap(rescalings);
      const sizes = (frames.length === 0 ? [style] : frames).map(scaledBy);

      if (frames.length === 0 && sizes[0] === null) {
        return growthOf(el);
      }

      by *= Math.min(...sizes.map((size) => size ?? 1));
    }
  }

  return by;
};

const sizeReason = (
  { axis, el, size, weight }: Measured,
  ratio: number,
  threshold: Threshold
): string | null => {
  if (ratio < threshold.large) {
    return null;
  }

  if (isSemiboldLarge(size, weight, axis)) {
    return `${weight >= SEMIBOLD_WEIGHT ? "semibold" : "variable-weight"} large text sits between the ${threshold.large}:1 and ${threshold.normal}:1 thresholds`;
  }

  return isLarge(size * enlargedBy(el) + LENIENT, weight)
    ? ENLARGED_REASON
    : null;
};

const verdict = (
  sample: Measured,
  ratio: number,
  data: Data,
  walked: Walked,
  ctx: RuleContext,
  harmless: Harmless | null = null
): Finding | null => {
  const threshold = THRESHOLDS[ctx.target];
  const large = isLarge(sample.size, sample.weight);
  const need = large ? threshold.large : threshold.normal;
  const failsAa =
    ctx.target === "aa" ||
    ratio < (large ? THRESHOLDS.aa.large : THRESHOLDS.aa.normal);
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

  if (heldOut(sample.el, sample.textRect, ctx)) {
    return null;
  }

  const sized = large ? null : sizeReason(sample, ratio, threshold);

  if (sized !== null) {
    return review(sized);
  }

  if (sample.exact !== true && ratio > need - MARGIN) {
    return review(ROUNDING_REASON);
  }

  if (
    (sample.fg.outOfGamut || walked.wide) &&
    !(sample.mapped !== undefined && sample.mapped <= need - MARGIN)
  ) {
    return review(WIDE_REASON);
  }

  const covered =
    harmless === null
      ? textCovered(sample.el, sample.textRect, ctx)
      : underOthers(sample.el, sample.textRect, ctx, harmless, true, true);

  if (!covered) {
    return { ...base, tier: "certain" };
  }

  return coveredReview(sample, ctx, harmless, (reason) =>
    reason === MEDIA_REASON
      ? { ...review(reason), data: { ...data, ratio: "?" } }
      : review(reason)
  );
};

const coveredReview = (
  sample: Measured,
  ctx: RuleContext,
  harmless: Harmless | null,
  review: (reason: string) => Finding
): Finding | null => {
  const reason = coverReason(sample.el, sample.textRect, ctx, {
    harmless,
    owner: sample.owner ?? sample.el,
    rooted: true,
  });

  return reason === null ? null : review(reason);
};

type Sample = {
  first: Text | null;
  from: Element;
  sealed: boolean;
  style: CSSStyleDeclaration;
  size: number;
  fg: ParsedColor;
  unread: boolean;
};

const UNREAD_INK: ParsedColor = { outOfGamut: false, rgba: TRANSPARENT };

const UNREAD_REASON = "the text color could not be parsed";

const privateUse = (text: string): boolean => {
  const code = text.codePointAt(0) ?? 0;

  return (
    code >= PRIVATE_FIRST && code <= PRIVATE_LAST && PRIVATE_USE.test(text)
  );
};

const chosenIn = (el: HTMLSelectElement): string =>
  el.multiple || el.size > 1 || styleOf(el).appearance.includes("base")
    ? ""
    : (el.selectedOptions[0]?.label ?? "");

const valueOf = (el: Element): string => {
  if (el instanceof HTMLSelectElement) {
    return chosenIn(el);
  }

  if (el instanceof HTMLInputElement) {
    return VALUE_TYPES.has(el.type) ? buttonText(el) || el.value : "";
  }

  return el instanceof HTMLTextAreaElement ? el.value : "";
};

const fieldValue = (el: Element): string => {
  const value = valueOf(el);

  return value.trim() === "" || !valueShows(el) ? "" : value;
};

const LINE_ROOM = 1.2;

const LINE_TALL = 1.5;

const typedBox = (el: HTMLInputElement): DOMRect => {
  const whole = el.getBoundingClientRect();
  const style = styleOf(el);
  const zoom = el.offsetWidth === 0 ? 1 : whole.width / el.offsetWidth;
  const [top = 0, right = 0, bottom = 0, left = 0] = SIDES.map(
    (side) =>
      (leadingNumber(style.getPropertyValue(`border-${side}-width`)) +
        leadingNumber(style.getPropertyValue(`padding-${side}`))) *
      zoom
  );
  const width = whole.width - left - right;
  const height = whole.height - top - bottom;

  const size = leadingNumber(style.fontSize) * zoom;

  if (width <= 0 || height < size * LINE_ROOM) {
    return whole;
  }

  const line = el.value.includes("\n")
    ? height
    : Math.min(height, size * LINE_TALL);

  return typedSpan(
    el,
    el.value,
    style,
    new DOMRect(
      whole.left + left,
      whole.top + top + (height - line) / 2,
      width,
      line
    ),
    zoom
  );
};

const ownBox = (el: Element): DOMRect => {
  if (el instanceof HTMLSelectElement) {
    return pickedBox(el, chosenIn(el));
  }

  return el instanceof HTMLInputElement
    ? typedBox(el)
    : el.getBoundingClientRect();
};

const ONE_CHARACTER = /^.$/su;

const LABELED_CONTROL =
  'button[aria-label], a[aria-label], [role="button"][aria-label], [role="link"][aria-label]';

const labelGlyph = (el: Element, text: string): boolean => {
  const glyph = text.trim();

  if (!ONE_CHARACTER.test(glyph)) {
    return false;
  }

  const control = closestOf(el, LABELED_CONTROL);
  const label = control === null ? "" : (attrOf(control, "aria-label") ?? "");

  return (
    label.trim() !== "" &&
    !label.toLowerCase().includes(glyph.toLowerCase()) &&
    control?.textContent.trim() === glyph
  );
};

const DEFAULT_SLOT = 'slot:not([name]), slot[name=""]';

const flatOf = (
  el: Element,
  first: Text | null,
  ctx: RuleContext
): { from: Element; sealed: boolean } | null => {
  if (first === null || first.parentNode !== el) {
    return { from: el, sealed: false };
  }

  const root = el.shadowRoot ?? ctx.shadowRootOf(el);

  if (root === null) {
    return { from: el, sealed: isTrackedHost(el) };
  }

  const slot =
    first.assignedSlot ??
    (root.mode === "open" || root.slotAssignment === "manual"
      ? null
      : root.querySelector(DEFAULT_SLOT));

  return slot === null ? null : { from: slot, sealed: false };
};

const offSlot = (slot: Element): boolean => {
  const holder = flatParentOf(slot);

  return (
    unseen(slot) ||
    isDisabled(slot) ||
    (holder !== null && isDisabled(holder)) ||
    labelsDisabled(slot)
  );
};

const sampleOf = (el: Element, ctx: RuleContext): Sample | null => {
  if (SKIP_TEXT.has(tagOf(el))) {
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
    privateUse(text) ||
    !HUMAN_TEXT.test(text) ||
    labelGlyph(el, text)
  ) {
    return null;
  }

  const flat = flatOf(el, first, ctx);

  if (flat === null || (flat.from !== el && offSlot(flat.from))) {
    return null;
  }

  const style = styleOf(flat.from);
  const size = leadingNumber(style.fontSize) * zoomOf(el);
  const fg = parseColor(style.webkitTextFillColor || style.color);

  if (!(size > 0)) {
    return null;
  }

  return {
    fg: fg ?? UNREAD_INK,
    first,
    from: flat.from,
    sealed: flat.sealed,
    size,
    style,
    unread: fg === null,
  };
};

const weightOf = (style: CSSStyleDeclaration): number =>
  Math.trunc(Number(style.fontWeight)) || NORMAL_WEIGHT;

const axisOf = (style: CSSStyleDeclaration): number =>
  Math.max(
    0,
    ...[...style.fontVariationSettings.matchAll(WEIGHT_AXIS)].map(
      (match) => Number(match.groups?.value) || 0
    )
  );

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

const iconFont = ({ first, style }: Sample): boolean => drawsIcon(first, style);

const outcomeOf = (
  spread: Spread,
  ratio: number,
  need: number,
  sample: Sample,
  exact: boolean
): "pass" | "review" | "fail" => {
  if (spread === "passes" || Number.isNaN(ratio) || iconFont(sample)) {
    return "pass";
  }

  if (spread === "mixed") {
    return "review";
  }

  return ratio >= (exact ? need : need + MARGIN) ? "pass" : "fail";
};

const reasonOf = (
  sample: Sample,
  walked: Walked,
  canvas: Canvas,
  ctx: RuleContext,
  sealed = false
): string | null => {
  if (sample.unread || sealed) {
    return sample.unread ? UNREAD_REASON : SEALED_REASON;
  }

  return (
    textReason(sample.from, sample.style, sample.fg.rgba.a, ctx) ??
    walked.reasons[0] ??
    (!walked.opaque && canvas.unknown ? SCHEME_REASON : null) ??
    (!walked.opaque && canvas.sheer && walked.tints.length > 0
      ? BLEND_REASON
      : null)
  );
};

const inkless = (sample: Sample): boolean =>
  !sample.unread &&
  sample.fg.rgba.a === 0 &&
  !textClipped(sample.style) &&
  !visibleShadow(sample.style.textShadow) &&
  !stroked(sample.style);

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

  const groups = ANGLE.exec(raw)?.groups;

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
  let last = Number.NEGATIVE_INFINITY;

  for (const [index, stop] of indexed(parsed)) {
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

const paddingBox = (node: Element): DOMRect | null => {
  const rect = node.getBoundingClientRect();
  const style = getComputedStyle(node);

  if (style.display !== "inline") {
    return new DOMRect(
      rect.left + node.clientLeft,
      rect.top + node.clientTop,
      node.clientWidth,
      node.clientHeight
    );
  }

  const left = leadingNumber(style.borderLeftWidth);
  const top = leadingNumber(style.borderTopWidth);

  return node.getClientRects().length === 1
    ? new DOMRect(
        rect.left + left,
        rect.top + top,
        rect.width - left - leadingNumber(style.borderRightWidth),
        rect.height - top - leadingNumber(style.borderBottomWidth)
      )
    : null;
};

const gradientRange = (
  place: DOMRect | null,
  angle: number,
  text: DOMRect
): [number, number] => {
  if (place === null) {
    return [0, 1];
  }

  const { height, left, top, width } = place;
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
    style.backgroundBlendMode !== "normal" ||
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

const onCanvas = (node: Element, ctx: RuleContext): boolean =>
  node === DOC.documentElement(document) || node === canvasOwner(ctx);

const placeOf = (node: Element, ctx: RuleContext): DOMRect | null => {
  const html = DOC.documentElement(document);

  if (node !== html && node !== canvasOwner(ctx)) {
    return rectOf(node, ctx);
  }

  return flatEdges(readLayer(html, ctx).style, true) &&
    (node === html || flatEdges(readLayer(node, ctx).style, false))
    ? rectOf(html, ctx)
    : null;
};

type RampLaid = { place: DOMRect | null; text: DOMRect };

const rampRests = (
  chain: readonly Element[],
  node: Element,
  ctx: RuleContext
): boolean => {
  const above = chain.slice(0, chain.indexOf(node));
  const at = above.findIndex((item) => pinsAt(readLayer(item, ctx).style));
  const pin = above[at];

  return (
    onCanvas(node, ctx) &&
    pin !== undefined &&
    readLayer(pin, ctx).style.position === "fixed" &&
    !above.slice(0, at).some((item) => readLayer(item, ctx).scrolls) &&
    !chain.slice(at + 1).some((item) => holdsFixed(readLayer(item, ctx).style))
  );
};

const LINE_SLACK = 0.25;

const CUT: ReadonlySet<string> = new Set([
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

const SCROLLED = /^(?:auto|scroll)$/u;

const cutBy = (rect: DOMRect, box: DOMRect, at: Element): DOMRect => {
  const { overflowX, overflowY } = getComputedStyle(at);
  const slidesX = SCROLLED.test(overflowX) && at.scrollWidth > at.clientWidth;
  const slidesY = SCROLLED.test(overflowY) && at.scrollHeight > at.clientHeight;
  const x = overflowX === "visible" ? rect : box;
  const y = overflowY === "visible" ? rect : box;
  const cut = clipTo(rect, new DOMRect(x.left, y.top, x.width, y.height));

  return new DOMRect(
    slidesX ? box.left : cut.left,
    slidesY ? box.top : cut.top,
    slidesX ? box.width : cut.width,
    slidesY ? box.height : cut.height
  );
};

const cutsAt = (style: CSSStyleDeclaration): boolean =>
  (style.overflowX !== "visible" || style.overflowY !== "visible") &&
  CUT.has(style.display) &&
  (style.overflowClipMargin === undefined ||
    leadingNumber(style.overflowClipMargin) === 0);

const shownIn = (
  chain: readonly Element[],
  node: Element,
  text: DOMRect,
  ctx: RuleContext
): DOMRect => {
  let free: Free = "";
  let rect = text;

  for (const at of chain) {
    const { style } = readLayer(at, ctx);

    free = freed(free, style);

    if (free === "" && cutsAt(style) && at !== DOC.body(document)) {
      rect = cutBy(rect, rectOf(at, ctx), at);
    }

    if (at === node) {
      break;
    }

    free = freeOf(free, style);
  }

  return rect;
};

const runsBack = (
  style: CSSStyleDeclaration
): { across: boolean; down: boolean } => {
  const turned =
    style.writingMode !== "horizontal-tb" || style.flexWrap === "wrap-reverse";

  return {
    across:
      turned ||
      style.direction === "rtl" ||
      style.flexDirection === "row-reverse",
    down: turned || style.flexDirection === "column-reverse",
  };
};

const carriedSpan = (
  [near, far]: readonly [number, number],
  [start, end]: readonly [number, number],
  { back, at, room }: { back: boolean; at: number; room: number }
): [number, number] =>
  back
    ? [start, end]
    : [Math.max(start, near - (room - at)), Math.min(end, far + at)];

const slidWithin = (
  rect: DOMRect,
  at: Element,
  style: CSSStyleDeclaration,
  box: DOMRect
): DOMRect => {
  const { across, down } = runsBack(style);
  const [left, right] = SCROLLED.test(style.overflowX)
    ? carriedSpan([rect.left, rect.right], [box.left, box.right], {
        at: at.scrollLeft,
        back: across,
        room: at.scrollWidth - at.clientWidth,
      })
    : [rect.left, rect.right];
  const [top, bottom] = SCROLLED.test(style.overflowY)
    ? carriedSpan([rect.top, rect.bottom], [box.top, box.bottom], {
        at: at.scrollTop,
        back: down,
        room: at.scrollHeight - at.clientHeight,
      })
    : [rect.top, rect.bottom];

  return new DOMRect(
    left,
    top,
    Math.max(0, right - left),
    Math.max(0, bottom - top)
  );
};

const sweptText = (
  chain: readonly Element[],
  node: Element,
  text: DOMRect,
  ctx: RuleContext
): DOMRect => {
  const root = DOC.documentElement(document);
  let free: Free = "";
  let rect = text;

  for (const at of chain) {
    const { scrolls, style } = readLayer(at, ctx);

    free = freed(free, style);

    if (scrolls && free === "" && at !== root && !viewportFlow(at)) {
      rect = slidWithin(rect, at, style, rectOf(at, ctx));
    }

    if (at === node) {
      break;
    }

    free = freeOf(free, style);
  }

  return rect;
};

const rampPlace = (
  chain: readonly Element[],
  node: Element,
  text: DOMRect,
  ctx: RuleContext
): RampLaid => {
  const lost: RampLaid = { place: null, text };
  const attached = attachedOf(readLayer(node, ctx).style);
  const place = onCanvas(node, ctx) ? placeOf(node, ctx) : paddingBox(node);
  const rests = rampRests(chain, node, ctx);

  if (attached === "scroll" && !pinnedUnder(chain, node, ctx)) {
    return { place, text: sweptText(chain, node, text, ctx) };
  }

  if (attached === "fixed") {
    const view = viewOf(chain, node, text, ctx);

    if (view === null) {
      return lost;
    }

    const page = new DOMRect(0, 0, view.width, view.height);
    const [left, right] = view.x;
    const [top, bottom] = view.y;

    return {
      place: page,
      text: rests ? text : new DOMRect(left, top, right - left, bottom - top),
    };
  }

  const page =
    place === null ? null : new DOMRect(0, 0, place.width, place.height);

  return attached === "scroll" && rests && page !== null && contains(page, text)
    ? { place: page, text }
    : lost;
};

const leaves = (
  chain: readonly Element[],
  node: Element,
  text: DOMRect,
  ctx: RuleContext
): boolean => {
  const [first] = chain;

  if (
    first === undefined ||
    node === DOC.documentElement(document) ||
    node === canvasOwner(ctx)
  ) {
    return false;
  }

  const box = rectOf(node, ctx);
  const slack =
    leadingNumber(readLayer(first, ctx).style.fontSize) * LINE_SLACK;
  const shown = shownIn(chain, node, text, ctx);

  return (
    shown.width > 0 &&
    shown.height > 0 &&
    (shown.left < box.left - 1 ||
      shown.right > box.right + 1 ||
      shown.top < box.top - slack ||
      shown.bottom > box.bottom + slack)
  );
};

type Cleared = { backs: readonly Rgba[]; lid: Element | null };

const boundsOf = (tones: readonly Rgba[]): Rgba[] =>
  [Math.min, Math.max].map((pick) => ({
    a: 1,
    b: pick(...tones.map((tone) => tone.b)),
    g: pick(...tones.map((tone) => tone.g)),
    r: pick(...tones.map((tone) => tone.r)),
  }));

const gradientClears = (
  el: Element,
  sample: Sample,
  chain: readonly Element[],
  need: number,
  ctx: RuleContext
): Cleared | null => {
  if (sample.fg.rgba.a < 1 || sample.fg.outOfGamut) {
    return null;
  }

  for (const node of chain) {
    const layer = readLayer(node, ctx);

    if (layer.opacity !== 1 || layer.group !== null) {
      return null;
    }

    if (layer.image !== null) {
      const gradient =
        layer.image === IMAGE_REASON && steady(node, ctx)
          ? plainGradientNode(node)
          : null;

      if (gradient === null) {
        return null;
      }

      const area = onCanvas(node, ctx) ? DOC.documentElement(document) : node;
      const text = textExtent(el);

      if (
        leaves(chain, node, text, ctx) ||
        chain.some((item) => readLayer(item, ctx).opacity !== 1) ||
        (area !== node && !contains(rectOf(area, ctx), text))
      ) {
        return null;
      }

      const laid = rampPlace(chain, node, text, ctx);
      const [from, to] = gradientRange(laid.place, gradient.angle, laid.text);
      const points = [
        ...times(
          GRADIENT_STEPS + 1,
          (step) => from + ((to - from) * step) / GRADIENT_STEPS
        ),
        ...gradient.stops
          .map((stop) => stop.at)
          .filter((at) => at > from && at < to),
      ];

      const tones = points.map((t) => colorAt(gradient.stops, t));

      return tones.every((tone) => contrastRatio(sample.fg.rgba, tone) >= need)
        ? { backs: boundsOf(tones), lid: node }
        : null;
    }

    if (layer.bg.a > 0) {
      return null;
    }
  }

  return null;
};

type Shadow = { color: Rgba; x: number; y: number; blur: number };

const shadowsOf = (raw: string): Shadow[] | null => {
  const shadows: Shadow[] = [];

  for (const part of raw.split(SHADOW_SPLIT)) {
    const colors = part.match(COLOR_TOKEN) ?? [];
    const parsed = colors.length === 1 ? parseColor(colors[0] ?? "") : null;
    const lengths = (
      part.replace(COLOR_TOKEN, "").match(SHADOW_LENGTH) ?? []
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

type Cast = { color: Rgba; alpha: number };

type Shade = { coats: readonly Cast[]; thin: boolean };

const MAX_COATS = 6;

const coatedOf = (back: Rgba, shade: Shade): Rgba[] => {
  let tones = [back];

  for (const coat of shade.coats.toReversed()) {
    tones = tones.flatMap((tone) => [
      tone,
      mixRgba(tone, coat.color, coat.alpha),
    ]);
  }

  return tones;
};

const shadedEnds = (back: Rgba, shade: Shade): [Rgba, Rgba] => {
  const tones = coatedOf(back, shade);
  const floor = {
    a: 1,
    b: Math.min(...tones.map((tone) => tone.b)),
    g: Math.min(...tones.map((tone) => tone.g)),
    r: Math.min(...tones.map((tone) => tone.r)),
  };
  let ceiling = back;

  for (const tone of tones) {
    if (luminance(tone) > luminance(ceiling)) {
      ceiling = tone;
    }
  }

  return [floor, ceiling];
};

const flatShade = (color: Rgba, alpha: number): Shade => ({
  coats: [{ alpha, color }],
  thin: false,
});

const inkedOver = (fg: Rgba, tone: Rgba): Rgba =>
  fg.a < 1 ? mixRgba(tone, fg, fg.a) : fg;

const shadedBest = (fg: Rgba, back: Rgba, shade: Shade): number => {
  const ends = shadedEnds(back, shade);

  return Math.max(
    ...ends.flatMap((end) =>
      ends.map((tone) => contrastRatio(inkedOver(fg, tone), end))
    )
  );
};

const shadedWorst = (fg: Rgba, back: Rgba, shade: Shade): number => {
  const [floor, ceiling] = shadedEnds(back, shade);
  const inks = [inkedOver(fg, floor), inkedOver(fg, ceiling)];
  const tones = inks.map(luminance);

  return Math.max(...tones) >= luminance(floor) &&
    Math.min(...tones) <= luminance(ceiling)
    ? 1
    : Math.min(
        ...inks.flatMap((ink) => [
          contrastRatio(ink, floor),
          contrastRatio(ink, ceiling),
        ])
      );
};

const rimsGlyphs = (back: Rgba, shade: Shade, need: number): boolean =>
  shade.thin &&
  coatedOf(back, shade).some((tone) => contrastRatio(tone, back) >= need);

const isHalo = (shadow: Shadow): boolean =>
  Math.abs(shadow.x) <= HALO_OFFSET &&
  Math.abs(shadow.y) <= HALO_OFFSET &&
  shadow.blur > 0 &&
  shadow.blur <= HALO_BLUR &&
  shadow.color.a === 1;

const haloReach = (
  sample: Sample,
  shadows: readonly Shadow[]
): number | null => {
  if (Number(sample.style.fontWeight) < REGULAR) {
    return null;
  }

  const stem = sample.size * HALO_STEM;
  const gap = shadows.reduce(
    (left, shadow) => left * (1 - erf((stem * Math.SQRT2) / shadow.blur) / 2),
    1
  );

  return 1 - gap;
};

const haloClears = (
  fg: Rgba,
  back: Rgba,
  shadow: Rgba,
  reach: number,
  need: number
): boolean =>
  shadedWorst(fg, mixRgba(back, shadow, reach), flatShade(shadow, 1)) >= need;

const GLOW_BLUR = 2;

const OUTLINE_BLUR = 0.15;

const glowClears = (
  fg: Rgba,
  back: Rgba,
  shadow: Rgba,
  shadows: readonly Shadow[],
  need: number
): boolean => {
  const halo = mixRgba(back, shadow, shadow.a);
  const lighter = luminance(fg) > luminance(back);

  return (
    shadows.every(
      (item) =>
        Math.abs(item.x) <= HALO_OFFSET &&
        Math.abs(item.y) <= HALO_OFFSET &&
        item.blur <= GLOW_BLUR
    ) &&
    luminance(halo) > luminance(back) === lighter &&
    contrastRatio(inkedOver(fg, back), back) >= need &&
    contrastRatio(halo, back) >= need
  );
};

type Setting = { back: Rgba; ink: Rgba; tone: (color: Rgba) => Rgba };

const asWritten = (color: Rgba): Rgba => color;

const oneShadow = (
  sample: Sample,
  ctx: RuleContext,
  tone: Setting["tone"] = asWritten
): { shadows: Shadow[]; first: Shadow | null; shade: Shade } | null => {
  const { style } = sample;

  if (
    textClipped(style) ||
    (stroked(style) && !haloStroke(style)) ||
    (usesLinePseudos(ctx) && linePseudoColors(sample.from, style))
  ) {
    return null;
  }

  const cast =
    castBy(style) === "none" || shadowsClipped(sample.from, style, ctx)
      ? []
      : shadowsOf(castBy(style));
  const halo = strokeHalo(style);
  const shadows =
    cast === null || halo === null
      ? null
      : [...cast, ...halo].map((shadow) => ({
          ...shadow,
          color: tone(shadow.color),
        }));
  const [first] = shadows ?? [];

  return shadows === null || first === undefined || shadows.length > MAX_COATS
    ? null
    : {
        first: shadows.every(
          (shadow) => toCss(shadow.color) === toCss(first.color)
        )
          ? first
          : null,
        shade: {
          coats: shadows.map((shadow) => ({
            alpha: shadow.color.a,
            color: shadow.color,
          })),
          thin: shadows.some((item) => item.blur <= sample.size * OUTLINE_BLUR),
        },
        shadows,
      };
};

const shadowClears = (
  sample: Sample,
  { back, ink: fg, tone }: Setting,
  need: number,
  ctx: RuleContext
): boolean => {
  const one = oneShadow(sample, ctx, tone);

  if (one === null) {
    return false;
  }

  const { first, shade, shadows } = one;

  if (shadedWorst(fg, back, shade) >= need) {
    return true;
  }

  if (first === null) {
    return false;
  }

  if (glowClears(fg, back, first.color, shadows, need)) {
    return true;
  }

  const reach = shadows.every(isHalo) ? haloReach(sample, shadows) : null;

  if (reach !== null && haloClears(fg, back, first.color, reach, need)) {
    return true;
  }

  const peak = glowBeside(
    sample.from,
    sample.style,
    shadows.map(({ blur, color, x, y }) => ({ alpha: color.a, blur, x, y })),
    ctx
  );

  return (
    peak !== null && shadedWorst(fg, back, flatShade(first.color, peak)) >= need
  );
};

const BLACK: Rgba = { a: 1, b: 0, g: 0, r: 0 };

const SHADES: readonly Rgba[] = [BLACK, WHITE];

const SAMPLED: TextBox = { node: null, rect: null, sized: false };

const CONTROLS: ReadonlySet<string> = new Set([
  "button",
  "input",
  "meter",
  "progress",
  "select",
  "textarea",
]);

const smears = (
  node: Element,
  { filter }: CSSStyleDeclaration,
  ctx: RuleContext
): boolean =>
  BLUR_ONLY.test(filter) &&
  node.childElementCount === 0 &&
  readLayer(node, ctx).look === null;

const pseudosKnown = (node: Element, ctx: RuleContext): boolean =>
  !mayHavePseudos(node, ctx) ||
  pseudoFree(node) ||
  (readLayer(node, ctx).look?.aside !== true &&
    PSEUDOS.every((pseudo) => {
      const style = getComputedStyle(node, pseudo);

      return (
        NO_CONTENT.has(style.content) ||
        (wordless(style) &&
          (BLUR_ONLY.test(style.filter) || inertFilter(style.filter)) &&
          !outlines(style))
      );
    }) &&
    !Element.prototype.getAnimations
      .call(node, { subtree: true })
      .some(
        (animation) =>
          animation.effect instanceof KeyframeEffect &&
          animation.effect.target === node &&
          animation.effect.pseudoElement !== null &&
          stirring(animation)
      ));

const flatShape = (
  node: Element,
  style: CSSStyleDeclaration,
  ctx: RuleContext
): boolean =>
  plainPaint(node, style) &&
  (style.filter === "none" || smears(node, style, ctx)) &&
  !outlines(style) &&
  style.borderImageSource === "none" &&
  pseudosKnown(node, ctx);

const fillCoats = (
  node: Element,
  style: CSSStyleDeclaration,
  box: DOMRect,
  ctx: RuleContext
): Choice[] | null => {
  const bg = parseColor(style.backgroundColor);
  const smeared = style.filter !== "none";
  const tops =
    onlyBlurs(style.backdropFilter) &&
    flatShape(node, style, ctx) &&
    !CONTROLS.has(tagOf(node)) &&
    !hasOwnText(node)
      ? topCoats(node, style, smeared ? rectOf(node, ctx) : box, ctx)
      : null;
  const borders = SIDES.filter(
    (side) => leadingNumber(style.getPropertyValue(`border-${side}-width`)) > 0
  ).map((side) => parseColor(style.getPropertyValue(`border-${side}-color`)));

  if (
    bg === null ||
    bg.outOfGamut ||
    tops === null ||
    borders.some((color) => color === null || color.outOfGamut)
  ) {
    return null;
  }

  return [
    [bg.rgba],
    ...tops,
    borders.flatMap((color) => (color ? [color.rgba] : [])),
  ]
    .map((coat) =>
      coat
        .filter((color) => color.a > 0)
        .map((color) => fadeBy(color, Number(style.opacity)))
    )
    .filter((coat) => coat.length > 0);
};

const shadowCoats = (
  node: Element,
  style: CSSStyleDeclaration,
  ctx: RuleContext
): Choice[] | null => {
  if (
    !flatShape(node, style, ctx) ||
    (mayHavePseudos(node, ctx) && pseudoHalos(node).length > 0)
  ) {
    return null;
  }

  const coats: Choice[] = [];

  for (const part of style.boxShadow.split(SHADOW_SPLIT)) {
    const [token, ...more] = part.match(COLOR_TOKEN) ?? [];
    const color = token === undefined ? null : parseColor(token);

    if (color === null || color.outOfGamut || more.length > 0) {
      return null;
    }

    if (color.rgba.a > 0) {
      coats.push([fadeBy(color.rgba, Number(style.opacity))]);
    }
  }

  return coats;
};

const plainUp = (node: Element, host: Element): boolean => {
  for (
    let at = flatParentOf(node);
    at && !holdsFlat(at, host);
    at = flatParentOf(at)
  ) {
    const style = getComputedStyle(at);

    if (!plainPaint(at, style) || style.filter !== "none") {
      return false;
    }
  }

  return true;
};

const corner =
  (pick: (a: number, b: number) => number) =>
  (one: Rgba, two: Rgba): Rgba => ({
    a: 1,
    b: pick(one.b, two.b),
    g: pick(one.g, two.g),
    r: pick(one.r, two.r),
  });

const lower = corner(Math.min);

const upper = corner(Math.max);

type Choice = readonly Rgba[];

const CHANNELS = ["r", "g", "b"] as const;

const spanned = (bases: readonly Rgba[], coats: readonly Choice[]): Rgba[] => {
  const lo = { ...WHITE };
  const hi: Rgba = { a: 1, b: 0, g: 0, r: 0 };

  for (const channel of CHANNELS) {
    const spans = coats.map((coat) => ({
      a: Math.max(...coat.map((tone) => tone.a)),
      high: Math.max(...coat.map((tone) => tone[channel])),
      low: Math.min(...coat.map((tone) => tone[channel])),
    }));

    lo[channel] = Math.min(...bases.map((base) => base[channel]));
    hi[channel] = Math.max(...bases.map((base) => base[channel]));

    for (const { a, low } of spans.toSorted((x, y) => y.low - x.low)) {
      lo[channel] += Math.min(0, low - lo[channel]) * a;
    }

    for (const { a, high } of spans.toSorted((x, y) => x.high - y.high)) {
      hi[channel] += Math.max(0, high - hi[channel]) * a;
    }
  }

  return [lo, hi];
};

const lidded = (
  node: Element,
  rest: readonly Element[],
  { box, fg }: { box: DOMRect; fg: Rgba },
  ctx: RuleContext
): readonly Rgba[] => {
  const at = rest.findIndex((item) => {
    const layer = readLayer(item, ctx);
    const painted = paintedBox(fillOf(item, ctx), layer.style);

    return (
      layer.bg.a > 0 &&
      layer.style.clipPath === "none" &&
      painted !== null &&
      contains(painted, box)
    );
  });
  const lid = rest[at];
  const inner = rest.slice(0, at + 1);
  const walked =
    lid === undefined ||
    inner
      .slice(0, -1)
      .some((item) => rootsBackdrop(readLayer(item, ctx).style, item)) ||
    rest.slice(at).some((item) => {
      const layer = readLayer(item, ctx);

      return layer.opacity < 1 || layer.group !== null;
    })
      ? null
      : walkWith(inner, SAMPLED, ctx);

  if (
    lid === undefined ||
    walked === null ||
    walked.hidden ||
    walked.reasons.length > 0 ||
    sweptUnder(node, box, ctx) ||
    underOthers(
      node,
      box,
      ctx,
      (painter) => paintsBelow(painter, lid) || paintsAbove(painter, node),
      false,
      false,
      true
    )
  ) {
    return SHADES;
  }

  const bases = variantsOf(walked).flatMap((variant) =>
    SHADES.map((shade) => {
      composeMixes(
        inner,
        fg,
        { color: shade, dark: false, sheer: false, unknown: false },
        ctx,
        variant
      );

      return { ...BACK_MIX };
    })
  );

  return spanned(bases, []);
};

const repeatedIn = (
  {
    box,
    glass,
    rest,
  }: { box: DOMRect; glass: Element; rest: readonly Element[] },
  { bare, fills, maybe, over: veils }: Walked,
  coats: readonly Choice[],
  ctx: RuleContext
): readonly Choice[] => {
  const layers = rest.map((node) => readLayer(node, ctx));
  const end = rest.findIndex((node, index) => {
    const layer = layers[index];

    return (
      layer !== undefined && !layer.contents && rootsBackdrop(layer.style, node)
    );
  });
  const inside = layers.slice(0, end + 1);

  if (
    end === -1 ||
    inside.some(({ bg }, index) => bg.a >= 1 && !bare.has(index))
  ) {
    return [];
  }

  const washes = inside.map(washOf);
  const root = rest[end];

  if (washes.includes(null) || root === undefined || pseudoGlass(root)) {
    return [SHADES];
  }

  const { count, depth, sheets } = glassBeside(glass, root, box, ctx);
  const own = lappedTones({ count, depth, laps: count - 1, sheets });

  return own === null
    ? [SHADES]
    : [
        ...[
          ...inside.map(({ bg }) => [bg]),
          ...washes.flatMap((wash) => wash ?? []).map((tone) => [tone]),
          ...fills
            .slice(0, end + 1)
            .flat()
            .map((fill) => [fill]),
          ...[...maybe, ...veils].map(({ color }) => [color]),
          ...coats,
        ]
          .map((coat) =>
            coat
              .filter((tone) => tone.a > 0)
              .map((tone) => repeated(tone, 2 * count - 1))
          )
          .filter((coat) => coat.length > 0),
        ...own.map((tone) => [tone]),
      ];
};

const readable = (
  walked: Walked | null,
  { unknown }: Canvas
): walked is Walked =>
  walked !== null &&
  !walked.hidden &&
  walked.reasons.length === 0 &&
  (walked.opaque || !unknown);

const basesOf = (
  chain: Element[],
  walked: Walked,
  { canvas, fg }: { canvas: Canvas; fg: Rgba },
  ctx: RuleContext
): Rgba[] =>
  variantsOf(walked).map((variant) => {
    composeMixes(chain, fg, canvas, ctx, variant);

    return { ...BACK_MIX };
  });

const shadesIn = (
  { at, node }: { at: number; node: Element },
  box: DOMRect,
  fg: Rgba,
  ctx: RuleContext
): readonly Rgba[] => {
  const rest = CHAIN.slice(at + 1);
  const canvas = canvasColor(ctx);

  SAMPLED.rect = box;

  const walked = walkWith(rest, SAMPLED, ctx);
  const coats: Choice[] = [];

  if (
    !readable(walked, canvas) ||
    sweptUnder(node, box, ctx) ||
    underOthers(
      node,
      box,
      ctx,
      (painter, style, shadow) => {
        const own = shadow
          ? shadowCoats(painter, style, ctx)
          : fillCoats(painter, style, box, ctx);

        coats.push(...(own ?? []));

        return own !== null && plainUp(painter, node) && resting(painter, node);
      },
      false,
      false,
      true
    )
  ) {
    return lidded(node, rest, { box, fg }, ctx);
  }

  const bases = basesOf(rest, walked, { canvas, fg }, ctx);
  const faded = rest.findLastIndex((item) => readLayer(item, ctx).opacity < 1);

  for (const [index, item] of indexed(rest.slice(0, faded + 1))) {
    const { bg, opacity } = readLayer(item, ctx);
    const outer = opacity < 1 ? rest.slice(index + 1) : [];
    const beyond = outer.length > 0 ? walkWith(outer, SAMPLED, ctx) : null;

    if (opacity < 1 && !readable(beyond, canvas)) {
      return lidded(node, rest, { box, fg }, ctx);
    }

    coats.push([bg]);

    if (beyond !== null) {
      bases.push(...basesOf(outer, beyond, { canvas, fg }, ctx));
    }
  }

  const [lo = WHITE, hi = WHITE] = spanned(bases, coats);
  const [floor = lo, roof = hi] = lidded(node, rest, { box, fg }, ctx);

  return spanned(
    [upper(lo, floor), lower(hi, roof)],
    repeatedIn({ box, glass: node, rest }, walked, coats, ctx)
  );
};

const rimmed = (shades: readonly Rgba[], weight: number): readonly Rgba[] => {
  const [lo, hi] = shades;

  return lo === undefined || hi === undefined || weight === 0
    ? shades
    : [
        {
          a: 1,
          b: lo.b * (1 - weight),
          g: lo.g * (1 - weight),
          r: lo.r * (1 - weight),
        },
        {
          a: 1,
          b: hi.b + (1 - hi.b) * weight,
          g: hi.g + (1 - hi.g) * weight,
          r: hi.r + (1 - hi.r) * weight,
        },
      ];
};

const sampledBy = (
  at: number,
  fg: Rgba,
  text: DOMRect,
  ctx: RuleContext
): readonly Rgba[] => {
  const node = CHAIN[at];
  const blur = node ? blurOf(readLayer(node, ctx).style.backdropFilter) : 0;

  if (node === undefined || blur === 0) {
    return SHADES;
  }

  const wide = shadesIn(
    { at, node },
    blurBox(node, blur, text, { ctx, rim: RIM }),
    fg,
    ctx
  );

  if (wide !== SHADES) {
    return wide;
  }

  const host = rectOf(node, ctx);

  return rimmed(
    shadesIn({ at, node }, blurBox(node, blur, text, { ctx, rim: 0 }), fg, ctx),
    rimWeight(blur, [
      text.left - host.left,
      text.top - host.top,
      host.right - text.right,
      host.bottom - text.bottom,
    ])
  );
};

const hasBackdrop = (node: Element, ctx: RuleContext): boolean => {
  const { backdropFilter } = readLayer(node, ctx).style;

  return backdropFilter !== "" && backdropFilter !== "none";
};

const flatEdges = (style: CSSStyleDeclaration, margin: boolean): boolean =>
  SIDES.every(
    (side) =>
      leadingNumber(style.getPropertyValue(`padding-${side}`)) === 0 &&
      leadingNumber(style.getPropertyValue(`border-${side}-width`)) === 0 &&
      (!margin || leadingNumber(style.getPropertyValue(`margin-${side}`)) === 0)
  );

const newHulls = (): Map<string, Rgba[] | null> => new Map();

const hullAt = (
  style: CSSStyleDeclaration,
  box: DOMRect | null,
  text: DOMRect,
  ctx: RuleContext,
  line: Line = null
): Rgba[] | null =>
  keptHull(style, { box, line, text }, ctx.pass("contrast:hulls", newHulls));

const seatOf = (
  node: Element,
  box: DOMRect | null,
  style: CSSStyleDeclaration
): { box: DOMRect | null; line: Line } => {
  if (box === null || style.display !== "inline" || !unturned(node)) {
    return { box, line: null };
  }

  if (node.getClientRects().length <= 1) {
    return { box, line: "only" };
  }

  const [first, second] = tornOf(node, style, true)?.parts ?? [];

  return first !== undefined &&
    second !== undefined &&
    second.top >= first.bottom - 1
    ? { box: first, line: "first" }
    : { box, line: null };
};

const runOf = (
  node: Element,
  seat: DOMRect | null,
  text: DOMRect,
  style: CSSStyleDeclaration
): { box: DOMRect | null; text: DOMRect } => {
  const { backgroundImage, writingMode } = style;

  if (
    seat === null ||
    style.display !== "inline" ||
    !backgroundImage.includes("gradient(") ||
    style.getPropertyValue("box-decoration-break") === "clone" ||
    style.getPropertyValue("-webkit-box-decoration-break") === "clone"
  ) {
    return { box: seat, text };
  }

  const parts = [...node.getClientRects()];

  if (parts.length <= 1) {
    return { box: seat, text };
  }

  if (backgroundImage.includes("url(") || writingMode !== "horizontal-tb") {
    return { box: null, text };
  }

  let width = 0;

  for (const part of parts) {
    width += part.width;
  }

  return {
    box: new DOMRect(seat.left, seat.top, width, seat.height),
    text: new DOMRect(seat.left, text.top, width, text.height),
  };
};

const NOTHING: Rgba = { a: 0, b: 0, g: 0, r: 0 };

const laysUnder = (
  chain: readonly Element[],
  node: Element,
  ctx: RuleContext
): boolean => {
  let below: Flow = "none";

  for (const at of chain) {
    const layer = readLayer(at, ctx);

    if (at === node) {
      return paintOf(layer, below) !== "no";
    }

    below = flowBelow(layer, below);
  }

  return true;
};

const hullOf = (
  chain: readonly Element[],
  node: Element,
  text: DOMRect,
  ctx: RuleContext
): Rgba[] | null => {
  if (!laysUnder(chain, node, ctx)) {
    return [NOTHING];
  }

  const { style } = readLayer(node, ctx);
  const { box, line } = seatOf(
    node,
    pinnedUnder(chain, node, ctx) || !steady(node, ctx)
      ? null
      : placeOf(node, ctx),
    style
  );
  const run = runOf(node, box, sweptText(chain, node, text, ctx), style);
  const hull = hullAt(style, run.box, run.text, ctx, line);

  return hull !== null && leaves(chain, node, text, ctx)
    ? [...hull, NOTHING]
    : hull;
};

type Over = { backs: readonly Rgba[]; floor: Element; text: DOMRect };

const overAt = (walked: Walked, text: DOMRect, ctx: RuleContext): number => {
  const at = CHAIN.findIndex(
    (node) =>
      hasBackdrop(node, ctx) ||
      (readLayer(node, ctx).image === IMAGE_REASON &&
        hullOf(CHAIN, node, text, ctx) === null)
  );
  const floor = CHAIN[at];

  return floor !== undefined &&
    !hasBackdrop(floor, ctx) &&
    (walked.over.length > 0 || walked.maybe.some((item) => item.above))
    ? -1
    : at;
};

type Mixes = {
  backs: Rgba[];
  texts: Rgba[];
  floor: Element;
  text: DOMRect;
  plain: boolean;
};

const opacityAbove = (at: number, ctx: RuleContext): number | null => {
  let left = 1;

  for (const node of CHAIN.slice(at + 1)) {
    const { group, opacity } = readLayer(node, ctx);

    if (group !== null) {
      return null;
    }

    left *= opacity;
  }

  return left;
};

const fadedOver = (
  { backs, texts }: { backs: Rgba[]; texts: Rgba[] },
  shades: readonly Rgba[],
  opacity: number
): { backs: Rgba[]; texts: Rgba[] } => ({
  backs: backs.flatMap((back) =>
    shades.map((shade) => mixRgba(shade, back, opacity))
  ),
  texts: texts.flatMap((text) =>
    shades.map((shade) => mixRgba(shade, text, opacity))
  ),
});

const mixesUnder = (
  el: Element,
  sample: Sample,
  walked: Walked,
  ctx: RuleContext
): Mixes | null => {
  const text = shown(el, TEXT_BOX);

  if (text === null || sample.fg.rgba.a < 1) {
    return null;
  }

  const at = overAt(walked, text, ctx);
  const floor = CHAIN[at];

  const opacity = opacityAbove(at, ctx);

  if (floor === undefined || opacity === null) {
    return null;
  }

  const top = CHAIN.slice(0, hasBackdrop(floor, ctx) ? at + 1 : at);
  const inner = walkWith(top, TEXT_BOX, ctx);
  const images = top.flatMap((node, index) =>
    readLayer(node, ctx).image === IMAGE_REASON ? [index] : []
  );
  const [image = -1] = images;
  const node = top[image];
  const colors = node === undefined ? [null] : hullOf(top, node, text, ctx);

  if (
    inner === null ||
    inner.hidden ||
    colors === null ||
    images.length > 1 ||
    !inner.reasons.every(
      (item) => item === BACKDROP_REASON || item === IMAGE_REASON
    )
  ) {
    return null;
  }

  const shades = hasBackdrop(floor, ctx)
    ? sampledBy(at, sample.fg.rgba, text, ctx)
    : SHADES;
  const mixes = mixesOver(
    top,
    sample.fg.rgba,
    inner,
    { colors, image, shades },
    ctx
  );
  const { backs, texts } =
    opacity < 1 ? fadedOver(mixes, shades, opacity) : mixes;

  return {
    backs,
    floor,
    plain: images.length === 0 && hasBackdrop(floor, ctx) && opacity === 1,
    text,
    texts,
  };
};

const overOf = ({ backs, floor, text }: Mixes): Over => {
  const sorted = backs.toSorted((a, b) => luminance(a) - luminance(b));

  return { backs: [sorted[0] ?? WHITE, sorted.at(-1) ?? WHITE], floor, text };
};

const fieldWords = (el: Element): string | null => {
  if (el instanceof HTMLTextAreaElement) {
    return "";
  }

  return el instanceof HTMLInputElement || el instanceof HTMLSelectElement
    ? fieldValue(el)
    : null;
};

const windowOf = (chain: readonly Element[], ctx: RuleContext): Edges => {
  let free: Free = "";
  let slidesX = false;
  let slidesY = false;
  let { bottom, left, right, top } = {
    bottom: Number.POSITIVE_INFINITY,
    left: Number.NEGATIVE_INFINITY,
    right: Number.POSITIVE_INFINITY,
    top: Number.NEGATIVE_INFINITY,
  };

  for (const at of chain) {
    const { style } = readLayer(at, ctx);

    free = freed(free, style);

    if (free === "" && cutsAt(style) && at !== DOC.body(document)) {
      const box = rectOf(at, ctx);

      slidesX ||=
        SCROLLED.test(style.overflowX) && at.scrollWidth > at.clientWidth;

      slidesY ||=
        SCROLLED.test(style.overflowY) && at.scrollHeight > at.clientHeight;

      if (style.overflowX !== "visible" && !slidesX) {
        left = Math.max(left, box.left);
        right = Math.min(right, box.right);
      }

      if (style.overflowY !== "visible" && !slidesY) {
        top = Math.max(top, box.top);
        bottom = Math.min(bottom, box.bottom);
      }
    }

    free = freeOf(free, style);
  }

  return { bottom, left, right, top };
};

const uncut = (
  el: Element,
  found: Finding | null,
  chain: readonly Element[],
  ctx: RuleContext
): Finding | null => {
  if (found?.tier !== "certain" || HIDDEN.over.length === 0) {
    return found;
  }

  const ink = inkUnder(el, HIDDEN.over, {
    field: fieldWords(el),
    port: windowOf(chain, ctx),
  });

  if (ink === "gone") {
    return null;
  }

  return ink === "bare"
    ? found
    : { ...found, reason: COVERED_REASON, tier: "review" };
};

const failsOverAny = (
  el: Element,
  sample: Sample,
  need: number,
  { backs, floor, text, texts }: Mixes,
  { ctx, walked }: { ctx: RuleContext; walked: Walked }
): Finding | null => {
  let best = 0;
  let pair: [Rgba, Rgba] = [sample.fg.rgba, WHITE];

  for (const ink of texts) {
    for (const back of backs) {
      const ratio = contrastRatio(ink, back);

      if (ratio > best) {
        best = ratio;
        pair = [ink, back];
      }
    }
  }

  const shape = shapeOf(need, sample);
  const authored = sample.style.webkitTextFillColor || sample.style.color;
  const [ink, back] = pair;

  HIDDEN.by = false;
  HIDDEN.over = [];

  const found = verdict(
    {
      el: sample.from,
      owner: el,
      fg: sample.fg,
      size: sample.size,
      axis: axisOf(sample.style),
      textRect: text,
      weight: shape.weight,
    },
    best,
    {
      ...shape,
      bg: toCss(back),
      fg: toCss(ink),
      ratio: Math.floor(best * CENTS) / CENTS,
      space: spaceOf(authored),
      ...authoredData(sample, authored, need === THRESHOLDS[ctx.target].large),
    },
    walked,
    ctx,
    othersHold(
      {
        base: () => back,
        el,
        fails: true,
        fg: sample.fg.rgba,
        floor,
        inner: floorOf(CHAIN, text, ctx).inner,
        need,
        text,
        whole: true,
      },
      ctx
    )
  );

  return HIDDEN.by ? null : uncut(el, found, CHAIN, ctx);
};

const mixesOver = (
  top: Element[],
  fg: Rgba,
  inner: Walked,
  {
    colors,
    image,
    shades,
  }: {
    colors: readonly (Rgba | null)[];
    image: number;
    shades: readonly Rgba[];
  },
  ctx: RuleContext
): { backs: Rgba[]; texts: Rgba[] } => {
  const texts: Rgba[] = [];
  const backs: Rgba[] = [];

  for (const variant of variantsOf(inner)) {
    for (const color of colors) {
      const fills = top.map((_, index) => {
        const list = variant.fills[index] ?? NO_COLORS;

        return index === image && color !== null ? [...list, color] : list;
      });

      for (const shade of shades) {
        composeMixes(
          top,
          fg,
          { color: shade, dark: false, sheer: false, unknown: false },
          ctx,
          {
            ...variant,
            fills,
          }
        );

        texts.push({ ...TEXT_MIX });
        backs.push({ ...BACK_MIX });
      }
    }
  }

  return { backs, texts };
};

const shadowKnown = (walked: Walked, canvas: Canvas): boolean =>
  walked.reasons.length === 0 && (walked.opaque || !canvas.unknown);

const nativeClears = (
  sample: Sample,
  walked: Walked,
  ctx: RuleContext
): boolean => {
  const at = CHAIN.findIndex(
    (node) => readLayer(node, ctx).image === NATIVE_REASON
  );
  const control = CHAIN[at];

  if (
    control === undefined ||
    walked.reasons.length !== 1 ||
    walked.maybe.length > 0 ||
    walked.over.length > 0 ||
    walked.tints.length > 0 ||
    walked.fills.some((list) => list.length > 0)
  ) {
    return false;
  }

  const layer = readLayer(control, ctx);
  const own = parseColor(
    defaultLook(control, layer.style.colorScheme).color
  )?.rgba;

  return (
    layer.opacity === 1 &&
    layer.group === null &&
    layer.blur === 0 &&
    own !== undefined &&
    toCss(own) === toCss(sample.fg.rgba) &&
    CHAIN.slice(0, at).every((node) => {
      const item = readLayer(node, ctx);

      return item.bg.a === 0 && plainLayer(item);
    })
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
): Cleared | null => {
  const chain = CHAIN;

  if (reason === IMAGE_REASON) {
    return textReason(sample.from, sample.style, sample.fg.rgba.a, ctx) ===
      null &&
      walked.reasons.every((item) => item === IMAGE_REASON) &&
      walked.fills.every((list) => list.length === 0)
      ? gradientClears(el, sample, chain, need, ctx)
      : null;
  }

  if (reason === REVEAL_REASON) {
    const sides = new Set<boolean>();
    const backs: Rgba[] = [];
    const holds =
      walked.reasons.every((item) => item === REVEAL_REASON) &&
      [false, true].every((shown) =>
        variantsOf(walked).every((variant) => {
          composeMixes(
            chain,
            sample.fg.rgba,
            canvas,
            ctx,
            variant,
            false,
            shown
          );

          backs.push({ ...BACK_MIX });
          sides.add(luminance(BACK_MIX) > luminance(TEXT_MIX));

          return contrastRatio(TEXT_MIX, BACK_MIX) >= need;
        })
      ) &&
      sides.size === 1;

    return holds ? { backs: boundsOf(backs), lid: null } : null;
  }

  if (reason === NATIVE_REASON) {
    return nativeClears(sample, walked, ctx) ? { backs: [], lid: null } : null;
  }

  return reason === SHADOW_REASON &&
    shadowKnown(walked, canvas) &&
    variantsOf(walked).every((variant) => {
      const setting = settingOf(sample.fg.rgba, canvas, ctx, variant);

      return setting !== null && shadowClears(sample, setting, need, ctx);
    })
    ? { backs: [], lid: null }
    : null;
};

const settingOf = (
  fg: Rgba,
  canvas: Canvas,
  ctx: RuleContext,
  variant: Layers
): Setting | null => {
  const [low, high] = [BLACK, WHITE].map((color) => {
    composeMixes(CHAIN, color, canvas, ctx, variant);

    return { ...TEXT_MIX };
  });

  composeMixes(CHAIN, fg, canvas, ctx, variant);

  const back = { ...BACK_MIX };

  const tone = (color: Rgba): Rgba => {
    const at = (channel: (typeof CHANNELS)[number]): number => {
      const from = low?.[channel] ?? 0;

      return from + color[channel] * ((high?.[channel] ?? 1) - from);
    };

    return { a: color.a, b: at("b"), g: at("g"), r: at("r") };
  };

  const ink = tone(fg);
  const drawn = inkedOver(ink, back);

  return CHANNELS.every(
    (channel) => Math.abs(drawn[channel] - TEXT_MIX[channel]) <= 1 / BYTE
  )
    ? { back, ink, tone }
    : null;
};

const shadowFails = (
  { canvas, ctx, need, sample, walked }: Judged,
  bound: Fills | null
): number | null => {
  if (bound === null && !shadowKnown(walked, canvas)) {
    return null;
  }

  let best = 0;

  for (const variant of bound === null
    ? variantsOf(walked)
    : [{ ...walked, fills: bound }]) {
    const setting = settingOf(sample.fg.rgba, canvas, ctx, variant);
    const shade =
      setting && (oneShadow(sample, ctx, setting.tone)?.shade ?? null);

    if (
      setting === null ||
      shade === null ||
      rimsGlyphs(setting.back, shade, need)
    ) {
      return null;
    }

    best = Math.max(best, shadedBest(setting.ink, setting.back, shade));
  }

  return best < need ? best : null;
};

const DISABLED_CLASS: Readonly<RegExp> = /(?:^|[-_])(?:disabled|inactive)$/iu;

const INACTIVE_CLASS: Readonly<RegExp> = /inactive$/iu;

const STATED =
  '[aria-expanded="false"], [aria-selected="false"], [aria-pressed="false"]';

const NOT_DISABLED = ':not(:disabled, [aria-disabled="true" i])';

const waitsInRow = (at: Element): boolean =>
  attrOf(at, "role")?.trim().toLowerCase() === "tab" &&
  getComputedStyle(at).cursor === "pointer";

const statedOff = (node: Element): boolean => {
  let at: Element | null = node;

  for (let depth = 0; at && depth < DISABLED_DEPTH; depth += 1) {
    if (
      at instanceof HTMLElement &&
      matchesOf(at, STATED) &&
      matchesOf(at, NOT_DISABLED) &&
      (at.tabIndex >= 0 || waitsInRow(at))
    ) {
      return true;
    }

    at = namedParentOf(at);
  }

  return false;
};

const DISABLED_ATTRIBUTE = ':disabled, [disabled]:not([disabled="false" i])';

const DISABLED_MARK: string = [
  DISABLED_ATTRIBUTE,
  '[data-disabled]:not([data-disabled="false" i])',
].join(", ");

const DISABLED_DEPTH = 8;

const PAGE_TAGS: ReadonlySet<string> = new Set(["body", "html"]);

const DISABLED_REASON =
  "the text looks disabled, and inactive components are exempt";

const followed = (node: Element): boolean => {
  if (
    !(node instanceof HTMLAnchorElement) ||
    !matchesOf(node, "a[href]") ||
    node.tabIndex < 0
  ) {
    return false;
  }

  const { cursor, pointerEvents } = getComputedStyle(node);

  return pointerEvents !== "none" && !hasSuffix(cursor, "not-allowed");
};

const FEATURE_OFF =
  /^(?:.*[-_])?(?:animation|hover|lightbox|magnify|zoom)[-_]disabled$|^swiper-(?:navigation|pagination)-disabled$/iu;

const TEXT_CONTROLS = 'a, button, input, select, textarea, [role~="button" i]';

const turnsOffFeature = (
  token: string,
  node: Element,
  el: Element
): boolean => {
  if (!FEATURE_OFF.test(token)) {
    return false;
  }

  const control = flatClosestOf(el, TEXT_CONTROLS);

  return control === null || !holdsFlat(node, control) || followed(control);
};

const disabledAt = (el: Element): Element | null => {
  let mark: string = DISABLED_MARK;
  let node: Element | null = el;

  for (
    let depth = 0;
    node && depth < DISABLED_DEPTH && !PAGE_TAGS.has(tagOf(node));
    depth += 1
  ) {
    for (const token of (attrOf(node, "class") ?? "").split(SPACES)) {
      if (
        DISABLED_CLASS.test(token) &&
        !(INACTIVE_CLASS.test(token) && statedOff(node)) &&
        !turnsOffFeature(token, node, el)
      ) {
        return node;
      }
    }

    if (matchesOf(node, mark)) {
      return node;
    }

    if (followed(node)) {
      mark = DISABLED_ATTRIBUTE;
    }

    node = namedParentOf(node);
  }

  return null;
};

const TAKES_PRESS =
  'a[href], button, input, label, select, summary, textarea, [tabindex]:not([tabindex^="-"])';

const takesPress = (el: Element): boolean =>
  matchesOf(el, TAKES_PRESS) || WIDGET_ROLES.has(roleOf(el));

const offHost = (el: Element): Element | null => {
  const off = disabledAt(el);

  for (
    let at: Element | null = off === null ? null : el;
    at !== null && at !== off;
    at = namedParentOf(at)
  ) {
    if (takesPress(at)) {
      return at;
    }
  }

  return off;
};

const looksDisabled = (el: Element): boolean =>
  disabledAt(el) !== null || looksOff(el, HELD);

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

    if (parseColor(authored) !== null) {
      data.authored = authored.trim();
    }
  }

  return data;
};

const sealsBelow = (
  node: Element,
  text: DOMRect,
  ctx: RuleContext
): boolean => {
  const layer = readLayer(node, ctx);
  const painted = paintedBox(fillOf(node, ctx), layer.style);

  return (
    layer.bg.a >= 1 &&
    layer.style.clipPath === "none" &&
    layer.style.visibility === "visible" &&
    painted !== null &&
    contains(painted, text)
  );
};

const showsBelow = (
  colors: readonly Rgba[],
  chain: readonly Element[],
  { at, text }: { at: number; text: DOMRect },
  ctx: RuleContext
): boolean => {
  const opaque = colors.every((color) => color.a >= 1);
  let covered = false;
  let sunk = false;

  for (const [index, item] of indexed(chain)) {
    if (index >= at) {
      const layer = readLayer(item, ctx);

      if (index > at && layer.image !== null && !covered) {
        return true;
      }

      sunk ||= Number(layer.style.zIndex) < 0;

      covered ||=
        (index === at && opaque) || (!sunk && sealsBelow(item, text, ctx));

      covered &&= layer.opacity === 1;
    }
  }

  return false;
};

type Layered = { at: number; color: Rgba };

const hullJudged = (
  combos: readonly (readonly Layered[])[],
  shadow: Shade | null,
  {
    canvas,
    chain,
    ctx,
    need,
    sample,
    variants,
  }: Omit<Judged, "walked"> & {
    chain: Element[];
    variants: readonly Walked[];
  }
): "passes" | Fills | null => {
  const [walked = EMPTY_WALK] = variants;
  const texts: Rgba[] = [];
  const backs: Rgba[] = [];
  let best: { ratio: number; fills: Fills } | null = null;
  let worst = walked;
  let low = Number.POSITIVE_INFINITY;
  let shaded = true;

  for (const [variant, combo] of variants.flatMap((item) =>
    combos.map((picks) => [item, picks] as const)
  )) {
    const fills = chain.map((_, index) => {
      const list = variant.fills[index] ?? NO_COLORS;
      const extra = combo.filter((pick) => pick.at === index);

      return extra.length === 0
        ? list
        : [...list, ...extra.map((pick) => pick.color)];
    });

    composeMixes(chain, sample.fg.rgba, canvas, ctx, { ...variant, fills });

    const ratio = contrastRatio(TEXT_MIX, BACK_MIX);

    texts.push({ ...TEXT_MIX });
    backs.push({ ...BACK_MIX });

    if (shadow !== null) {
      backs.push(...shadedEnds(BACK_MIX, shadow));

      shaded &&=
        shadedBest(TEXT_MIX, BACK_MIX, shadow) < need &&
        !rimsGlyphs(BACK_MIX, shadow, need);
    }

    if (variant === walked && (best === null || ratio > best.ratio)) {
      best = { fills, ratio };
    }

    if (ratio < low) {
      low = ratio;
      worst = { ...variant, fills };
    }
  }

  const holds = holdsAll(texts, backs, need);

  if (holds === true) {
    composeMixes(chain, sample.fg.rgba, canvas, ctx, worst);

    return "passes";
  }

  return holds === false && best !== null && shaded ? best.fills : null;
};

const MAX_COMBOS = 1200;

const combosOf = (
  hulls: readonly { at: number; colors: readonly Rgba[] }[]
): Layered[][] | null => {
  let combos: Layered[][] = [[]];

  for (const { at, colors } of hulls) {
    combos = combos.flatMap((combo) =>
      colors.map((color) => [...combo, { at, color }])
    );

    if (combos.length > MAX_COMBOS) {
      return null;
    }
  }

  return combos;
};

const stackable = (
  chain: readonly Element[],
  at: number,
  ctx: RuleContext
): boolean =>
  chain.every((node, index) => {
    const { image, style } = readLayer(node, ctx);

    return (
      !hasBackdrop(node, ctx) &&
      (index < at ||
        image === null ||
        argsOfList(style.backgroundImage).every((layer) =>
          hasPrefix(layer, "url(")
        ))
    );
  });

const imageHulls = (
  chain: readonly Element[],
  text: DOMRect,
  ctx: RuleContext
): { at: number; colors: Rgba[] }[] | null => {
  const hulls: { at: number; colors: Rgba[] }[] = [];

  for (const [at, node] of indexed(chain)) {
    if (
      readLayer(node, ctx).image === IMAGE_REASON &&
      laysUnder(chain, node, ctx)
    ) {
      const colors = hullOf(chain, node, text, ctx);

      if (colors === null) {
        return null;
      }

      hulls.push({
        at: node === canvasOwner(ctx) ? chain.length - 1 : at,
        colors,
      });

      if (!showsBelow(colors, chain, { at, text }, ctx)) {
        return hulls;
      }

      if (!stackable(chain, at, ctx)) {
        return null;
      }
    }
  }

  return null;
};

const sealsHull = (
  combos: readonly (readonly Layered[])[],
  chain: readonly Element[],
  ctx: RuleContext
): boolean =>
  combos.every((combo) => combo.every((pick) => pick.color.a >= 1)) &&
  chain.every((item) => {
    const layer = readLayer(item, ctx);

    return layer.opacity === 1 && layer.group === null;
  });

const boundable = (
  sample: Sample,
  { canvas, walked }: { canvas: Canvas; walked: Walked },
  ctx: RuleContext
): boolean => {
  const reason = textReason(sample.from, sample.style, sample.fg.rgba.a, ctx);

  return (
    walked.maybe.every((item) => item.grain !== true) &&
    walked.reasons.every((item) => item === IMAGE_REASON) &&
    (reason === null || reason === SHADOW_REASON) &&
    (walked.opaque || !canvas.unknown)
  );
};

type Bound = "passes" | Fills | null;

const kindOfBound = (bound: Bound): string | null =>
  bound === null || bound === "passes" ? bound : "fails";

const everyVariant = (
  walked: Walked,
  judge: (variant: Walked) => Bound
): Bound => {
  const [first = null, ...rest] = (layeredOf(walked) ?? []).map(judge);

  return rest.every((bound) => kindOfBound(bound) === kindOfBound(first))
    ? first
    : null;
};

const grayLens = (
  chain: readonly Element[],
  at: number,
  filter: string,
  ctx: RuleContext
): boolean =>
  lensKeeps(filter, [
    ...SHADES,
    ...chain.slice(at + 1).map((node) => readLayer(node, ctx).bg),
  ]) &&
  chain.slice(at + 1).every((node) => readLayer(node, ctx).image === null);

const lensesClear = (chain: readonly Element[], ctx: RuleContext): boolean =>
  chain.every((node, at) => {
    const { contents, style } = readLayer(node, ctx);

    return (
      contents ||
      onlyBlurs(style.backdropFilter) ||
      grayLens(chain, at, style.backdropFilter, ctx)
    );
  });

const lonelyShade = (sample: Sample, ctx: RuleContext): Shade | null =>
  sample.fg.rgba.a >= 1 ? (oneShadow(sample, ctx)?.shade ?? null) : null;

const hullBound = (
  el: Element,
  chain: Element[],
  sample: Sample,
  walked: Walked,
  canvas: Canvas,
  need: number,
  ctx: RuleContext
): "passes" | "sealed" | Fills | null => {
  const textRect = shown(el, TEXT_BOX);
  const reason = textReason(sample.from, sample.style, sample.fg.rgba.a, ctx);
  const shaded = reason === SHADOW_REASON;
  const hulls = textRect === null ? null : imageHulls(chain, textRect, ctx);
  const combos = hulls === null ? null : combosOf(hulls);

  if (
    combos === null ||
    !lensesClear(chain, ctx) ||
    (shaded && !unfaded(ctx)) ||
    !boundable(sample, { canvas, walked }, ctx)
  ) {
    return null;
  }

  const shadow = shaded ? lonelyShade(sample, ctx) : null;

  if (hulls === null || (shaded && shadow === null)) {
    return null;
  }

  const judge = (variants: readonly Walked[]): Bound =>
    variants.length === 0 || variants.length * combos.length > MAX_COMBOS
      ? null
      : hullJudged(combos, shadow, {
          canvas,
          chain,
          ctx,
          need,
          sample,
          variants,
        });

  const judged = allIn(walked.maybe, ECHO_SLOT)
    ? everyVariant(walked, (variant) => judge([variant]))
    : judge(layeredOf(walked) ?? []);

  return judged === "passes" &&
    sealsHull(combos, chain.slice(hulls[0]?.at ?? 0), ctx)
    ? "sealed"
    : judged;
};

const hullLayers = (
  chain: readonly Element[],
  rect: DOMRect,
  walked: Walked,
  ctx: RuleContext
): Layers[] | null => {
  const hulls = imageHulls(chain, rect, ctx);
  const combos = hulls === null ? null : combosOf(hulls);

  return (
    combos?.map((combo) => ({
      ...walked,
      fills: chain.map((_, index) => [
        ...(walked.fills[index] ?? NO_COLORS),
        ...combo.filter((pick) => pick.at === index).map((pick) => pick.color),
      ]),
    })) ?? null
  );
};

const unknownReview = (
  reason: string,
  need: number,
  sample: Sample
): Finding => ({
  data: {
    ...shapeOf(need, sample),
    color: sample.unread
      ? sample.style.webkitTextFillColor || sample.style.color
      : toCss(sample.fg.rgba),
    ratio: "?",
  },
  reason,
  rule: RULE_ID,
  tier: "review",
});

type Judged = {
  canvas: Canvas;
  ctx: RuleContext;
  need: number;
  sample: Sample;
  walked: Walked;
};

const overUnder = (
  el: Element,
  sample: Sample,
  need: number,
  { backs, floor, text }: Over,
  ctx: RuleContext
): Finding | null => {
  for (const back of backs) {
    const harmless = othersHold(
      {
        base: () => back,
        el,
        fails: false,
        fg: sample.fg.rgba,
        floor,
        inner: floorOf(CHAIN, text, ctx).inner,
        need,
        text,
        whole: true,
      },
      ctx
    );

    if (underOthers(sample.from, text, ctx, harmless, false, true)) {
      const reason = coverReason(sample.from, text, ctx, {
        harmless,
        owner: el,
        rooted: false,
      });

      return reason === null ? null : unknownReview(reason, need, sample);
    }
  }

  return null;
};

const HIGHEST = 22;

const NEARLY_WHITE = 0.94;

const stands = (fg: Rgba, tone: Rgba, need: number): boolean =>
  contrastRatio(inkedOver(fg, tone), tone) >= need;

const lightens = (fg: Rgba, tone: Rgba): boolean =>
  luminance(inkedOver(fg, tone)) > luminance(tone);

const dropsBy = ({ filter }: CSSStyleDeclaration): string[] =>
  DROP_ONLY.test(filter)
    ? [...filter.matchAll(DROPS)].map((match) => match.groups?.args ?? "")
    : [];

const castsBy = (style: CSSStyleDeclaration): string =>
  [castBy(style), ...dropsBy(style)]
    .filter((part) => part !== "none")
    .join(",") || "none";

const castsOf = (sample: Sample): Rgba[] | null =>
  castsBy(sample.style) === "none"
    ? []
    : (shadowsOf(castsBy(sample.style))
        ?.filter(({ color }) => color.a > 0)
        .map(({ color }) => ({ ...color, a: 1 })) ?? null);

const castHolds = (sample: Sample, back: Rgba, need: number): boolean => {
  const fg = sample.fg.rgba;

  return (
    castsOf(sample)?.every(
      (cast) =>
        stands(fg, cast, need) && lightens(fg, cast) === lightens(fg, back)
    ) ?? false
  );
};

const unfaded = (ctx: RuleContext): boolean =>
  CHAIN.every((node) => readLayer(node, ctx).opacity === 1);

const castHoldsAnywhere = (
  sample: Sample,
  need: number,
  ctx: RuleContext
): boolean => {
  const fg = sample.fg.rgba;
  const overDark = stands(fg, BLACK, need);

  return (
    unfaded(ctx) &&
    overDark !== stands(fg, WHITE, need) &&
    (castsOf(sample)?.every(
      (cast) =>
        stands(fg, cast, need) &&
        (overDark || Math.min(cast.r, cast.g, cast.b) >= NEARLY_WHITE)
    ) ??
      false)
  );
};

const shadedPass = (
  el: Element,
  sample: Sample,
  need: number,
  ctx: RuleContext
): Finding | null => {
  const back = { ...BACK_MIX };
  const found = passUnder(
    el,
    sample,
    CHAIN,
    castHolds(sample, back, need) ? need : HIGHEST,
    ctx,
    () => back
  );

  return found && unknownReview(found.reason ?? COVERED_REASON, need, sample);
};

const clearedPass = (
  el: Element,
  sample: Sample,
  need: number,
  { backs, lid }: Cleared,
  ctx: RuleContext
): Finding | null => {
  for (const back of backs) {
    const found = passUnder(el, sample, CHAIN, need, ctx, () => back, lid);

    if (found !== null) {
      return found;
    }
  }

  return null;
};

const paintedUnder = (el: Element, ctx: RuleContext): boolean => {
  const text = shown(el, TEXT_BOX);

  return (
    text === null ||
    underOthers(
      el,
      text,
      ctx,
      (painter) => paintsAbove(painter, el),
      false,
      true,
      true,
      true
    )
  );
};

const shadeOnly = (
  reason: string | null,
  el: Element,
  { canvas, ctx, walked }: Judged
): boolean =>
  reason === SHADOW_REASON &&
  shadowKnown(walked, canvas) &&
  !paintedUnder(el, ctx);

const earlyOutcome = (
  reason: string | null,
  bound: "passes" | Fills | null,
  el: Element,
  text: TextBox,
  judged: Judged
): Finding | null | undefined => {
  const { canvas, ctx, need, sample, walked } = judged;

  if (bound === "passes") {
    return null;
  }

  if (reason === null || bound !== null) {
    return undefined;
  }

  if (reason === UNREAD_REASON) {
    return unknownReview(reason, need, sample);
  }

  if (iconFont(sample) || shown(el, text) === null) {
    return null;
  }

  const cleared = clearedBy(reason, el, sample, walked, canvas, need, ctx);

  if (cleared !== null) {
    return reason === SHADOW_REASON
      ? shadedPass(el, sample, need, ctx)
      : clearedPass(el, sample, need, cleared, ctx);
  }

  LAST.shaded = shadeOnly(reason, el, judged);

  const mixes =
    (reason === IMAGE_REASON || reason === BACKDROP_REASON) &&
    textReason(sample.from, sample.style, sample.fg.rgba.a, ctx) === null
      ? mixesUnder(el, sample, walked, ctx)
      : null;
  const holds = mixes && holdsAll(mixes.texts, mixes.backs, need);

  if (mixes && holds === true) {
    return overUnder(el, sample, need, overOf(mixes), ctx);
  }

  return mixes &&
    holds === false &&
    mixes.plain &&
    reason === BACKDROP_REASON &&
    !looksDisabled(sample.from)
    ? failsOverAny(el, sample, need, mixes, { ctx, walked })
    : unknownReview(reason, need, sample);
};

type Proven = { dry: boolean; unfelt: boolean };

const NOT_PROVEN: Proven = { dry: false, unfelt: false };

const provenAt = ({ dry, unfelt }: Walked, at: number): Proven => ({
  dry: dry?.has(at) === true,
  unfelt: unfelt?.has(at) === true,
});

const seeThrough = (
  layer: Layer,
  { dry, unfelt }: Proven = NOT_PROVEN
): boolean =>
  layer.opacity === 1 &&
  (layer.group === null || unfelt) &&
  layer.image === null &&
  layer.blur === 0 &&
  (layer.insets.length === 0 || dry) &&
  !layer.wide;

const flatLayer = (layer: Layer, proven?: Proven): boolean =>
  seeThrough(layer, proven) && (layer.bg.a === 0 || layer.bg.a === 1);

const plainLayer = (layer: Layer): boolean =>
  flatLayer(layer) &&
  (layer.look === null || (layer.look.fills.length === 0 && !layer.look.aside));

const isByte = (color: Rgba): boolean =>
  color.a === 1 &&
  [color.r, color.g, color.b].every(
    (channel) => Math.abs(channel * BYTE - Math.round(channel * BYTE)) < EPSILON
  );

const abovePaint = (
  chain: readonly Element[],
  { ctx, walked }: Judged
): readonly Element[] | null => {
  let below: Flow = "none";

  for (const [at, node] of indexed(chain)) {
    const layer = readLayer(node, ctx);

    if (
      layer.bg.a === 1 &&
      flatLayer(layer, provenAt(walked, at)) &&
      paintOf(layer, below) === "yes" &&
      !walked.bare.has(at)
    ) {
      return chain.slice(at + 1).every((behind, step) => {
        const { group, opacity } = readLayer(behind, ctx);

        return (
          opacity === 1 &&
          (group === null || walked.unfelt?.has(at + 1 + step) === true)
        );
      })
        ? chain.slice(0, at + 1)
        : null;
    }

    below = flowBelow(layer, below);
  }

  return chain;
};

const unlayered = (
  drawn: readonly Element[],
  { fills, maybe, over: overlays, tints }: Walked
): boolean =>
  overlays.length === 0 &&
  tints.length === 0 &&
  maybe.length === 0 &&
  fills.slice(0, drawn.length).every((list) => list.length === 0);

const addsNothing = ({ color, top }: Maybe): boolean =>
  hasPrefix(top ?? "", HALF_SLOT) &&
  color.a === 1 &&
  (["r", "g", "b"] as const).every(
    (channel) => Math.abs(color[channel] - BACK_MIX[channel]) < EPSILON
  );

const isExact = (
  drawn: readonly Element[],
  { ctx, sample, walked }: Judged
): boolean =>
  isByte(sample.fg.rgba) &&
  isByte(BACK_MIX) &&
  unlayered(drawn, {
    ...walked,
    maybe: walked.maybe.filter((item) => !addsNothing(item)),
  }) &&
  drawn.every((node, at) =>
    flatLayer(readLayer(node, ctx), provenAt(walked, at))
  );

const BLEND_ERROR = 1.9;

const edgeOf = (back: Rgba, slack: number, pick: 1 | -1): Rgba => {
  const at = (channel: number): number =>
    Math.min(
      BYTE,
      Math.max(
        0,
        pick > 0
          ? Math.floor(channel * BYTE + slack)
          : Math.ceil(channel * BYTE - slack)
      )
    ) / BYTE;

  return { a: 1, b: at(back.b), g: at(back.g), r: at(back.r) };
};

const banded = (
  chain: Element[],
  drawn: readonly Element[],
  { canvas, ctx, need, sample, walked }: Judged
): boolean => {
  const layers = drawn.map((node) => readLayer(node, ctx));
  const slack =
    BLEND_ERROR * layers.filter(({ bg }) => bg.a > 0 && bg.a < 1).length;

  if (
    slack === 0 ||
    !isByte(sample.fg.rgba) ||
    !unlayered(drawn, walked) ||
    !layers.every((layer, at) => seeThrough(layer, provenAt(walked, at)))
  ) {
    return false;
  }

  const kept = [{ ...TEXT_MIX }, { ...BACK_MIX }] as const;

  composeMixes(chain, sample.fg.rgba, canvas, ctx, walked, false, false, true);

  const ratios = ([1, -1] as const).map((pick) =>
    contrastRatio(sample.fg.rgba, edgeOf(BACK_MIX, slack, pick))
  );

  Object.assign(TEXT_MIX, kept[0]);
  Object.assign(BACK_MIX, kept[1]);

  return (
    ratios.every((ratio) => ratio >= need) ||
    ratios.every((ratio) => ratio < need)
  );
};

const addsUp = (
  drawn: readonly Element[],
  { ctx, need, walked }: Judged
): boolean =>
  unlayered(drawn, walked) &&
  drawn.every((node, at) =>
    seeThrough({ ...readLayer(node, ctx), opacity: 1 }, provenAt(walked, at))
  ) &&
  contrastRatio(TEXT_MIX, BACK_MIX) >= need;

const exactOf = (
  chain: Element[],
  judged: Judged,
  { bound, mapped }: { bound: Fills | null; mapped: number | undefined }
): boolean => {
  const drawn =
    bound === null && mapped === undefined ? abovePaint(chain, judged) : null;

  return (
    drawn !== null &&
    (isExact(drawn, judged) ||
      addsUp(drawn, judged) ||
      banded(chain, drawn, judged))
  );
};

const needOf = (sample: Sample, ctx: RuleContext): number => {
  const threshold = THRESHOLDS[ctx.target];

  return largeAt(sample.size, sample.style)
    ? threshold.large
    : threshold.normal;
};

const leavesFill = (
  node: Element,
  from: Element,
  ctx: RuleContext
): boolean => {
  const fill = fillOf(node, ctx);

  return fill !== rectOf(node, ctx) && !contains(fill, rectOf(from, ctx));
};

const crossesRim = (
  chain: readonly Element[],
  { fg, from }: Sample,
  need: number,
  ctx: RuleContext
): boolean => {
  const words = lazy(() => textRects(from));
  let loose = false;

  return chain.some((node) => {
    const layer = readLayer(node, ctx);
    const slid = loose;

    loose ||= layer.scrolls || PINNED.has(layer.style.position);

    return (
      layer.rims.some(({ tones }) =>
        tones.some((tone) => tone.a < 1 || contrastRatio(fg.rgba, tone) < need)
      ) &&
      (slid ||
        stripsOf({ layer, node }, ctx).some(({ strip }) =>
          words().some((rect) => runsOnto(strip, rect))
        ))
    );
  });
};

const passesEverywhere = (
  chain: readonly Element[],
  sample: Sample,
  ctx: RuleContext
): boolean => {
  if (sample.unread) {
    return false;
  }

  const { fg } = sample;
  const canvas = canvasColor(ctx);

  if (
    fg.rgba.a < 1 ||
    fg.outOfGamut ||
    canvas.unknown ||
    textReason(sample.from, sample.style, fg.rgba.a, ctx) !== null
  ) {
    return false;
  }

  const need = needOf(sample, ctx);
  const backs: Rgba[] = [canvas.color];

  for (const node of chain) {
    const layer = readLayer(node, ctx);

    if (
      layer.veil > 0 ||
      !plainLayer(layer) ||
      (layer.notched && leavesFill(node, sample.from, ctx)) ||
      (layer.casts &&
        textRects(sample.from).some(
          (rect) => !contains(rectOf(node, ctx), rect)
        ))
    ) {
      return false;
    }

    if (layer.bg.a === 1) {
      backs.push(layer.bg);
    }
  }

  return (
    backs.every((back) => contrastRatio(fg.rgba, back) >= need) &&
    !crossesRim(chain, sample, need, ctx)
  );
};

const earlyWith = (
  reason: string | null,
  bound: "passes" | Fills | null,
  el: Element,
  text: TextBox,
  judged: Judged
): { early: Finding | null | undefined; shade: number | null } => {
  const blended =
    reason === SEALED_REASON ? undefined : blendedOutcome(el, CHAIN, judged);

  if (blended !== undefined) {
    return { early: blended, shade: null };
  }

  const shade =
    reason === SHADOW_REASON
      ? shadowFails(judged, bound === "passes" ? null : bound)
      : null;

  return {
    early:
      shade === null
        ? earlyOutcome(reason, bound, el, text, judged)
        : undefined,
    shade,
  };
};

const ratiosOf = (
  { canvas, ctx, sample, walked }: Judged,
  fills: Fills,
  shade: number | null
): { mapped: number | undefined; ratio: number } => {
  const ratioWith = (fg: Rgba, gamut: boolean): number => {
    composeMixes(CHAIN, fg, canvas, ctx, { ...walked, fills }, gamut);

    return contrastRatio(TEXT_MIX, BACK_MIX);
  };

  const mapped =
    sample.fg.outOfGamut || walked.wide
      ? ratioWith(sample.fg.mapped ?? sample.fg.rgba, true)
      : undefined;

  return {
    mapped,
    ratio: Math.max(ratioWith(sample.fg.rgba, false), shade ?? 0),
  };
};

const clears = (fg: Rgba, back: Rgba, need: number): boolean =>
  contrastRatio(fg.a < 1 ? onto(fg, back) : fg, back) >= need;

const BLUR_STEPS = [0, 0.25, 0.5, 0.75, 1];

const unmasked = (style: CSSStyleDeclaration): boolean =>
  style.maskImage === "" || style.maskImage === "none";

const flatPaint = (node: Element, style: CSSStyleDeclaration): boolean =>
  !MEDIA_TAGS.has(tagOf(node)) &&
  (style.filter === "none" || BLUR_ONLY.test(style.filter)) &&
  style.mixBlendMode === "normal";

const plainPaint = (node: Element, style: CSSStyleDeclaration): boolean =>
  flatPaint(node, style) && unmasked(style);

const anchorOf = (node: Element): Element | null => {
  for (let at: Element | null = node; at; at = flatParentOf(at)) {
    const style = styleAt(at);

    if (
      pinsAt(style) ||
      style.overflowX !== "visible" ||
      style.overflowY !== "visible"
    ) {
      return at;
    }
  }

  return null;
};

const maskedPaint = (
  node: Element,
  style: CSSStyleDeclaration,
  { el, text }: { el: Element; text: DOMRect },
  ctx: RuleContext
): boolean =>
  flatPaint(node, style) &&
  anchorOf(node) === anchorOf(el) &&
  maskIsInert(style, rectOf(node, ctx), text, { x: null, y: null });

const peakOf = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: { el: Element; text: DOMRect },
  ctx: RuleContext
): number | null => {
  if (plainPaint(node, style) || maskedPaint(node, style, judge, ctx)) {
    return 1;
  }

  return flatPaint(node, style) ? maskPeak(style) : null;
};

const fillTops = (
  node: Element,
  fill: Fill,
  text: DOMRect,
  placed: boolean
): Rgba[] | null => {
  if (fill.mode !== "normal") {
    return null;
  }

  if (fill.pulse !== null) {
    return fill.pulse(text, false)?.flat() ?? null;
  }

  return fill.color === null
    ? gradientHull(
        getComputedStyle(node, fill.after ? "::after" : "::before"),
        placed && fill.rect.width < FAR ? fill.rect : null,
        text
      )
    : [fill.color];
};

const mixesOwn = (style: CSSStyleDeclaration): boolean =>
  argsOfList(style.backgroundBlendMode).some((mode) => mode !== "normal");

const topCoats = (
  node: Element,
  style: CSSStyleDeclaration,
  text: DOMRect,
  ctx: RuleContext
): Choice[] | null => {
  if (mixesOwn(style) || hasFrame(style)) {
    return null;
  }

  const own =
    style.backgroundImage === "none"
      ? [TRANSPARENT]
      : hullAt(style, steady(node, ctx) ? rectOf(node, ctx) : null, text, ctx);
  const { look } = readLayer(node, ctx);

  if (look?.fills.some((fill) => fill.sticks) === true) {
    return null;
  }

  if (own === null) {
    return null;
  }

  const coats: Choice[] = [own];

  for (const fill of look?.fills ?? []) {
    const more = intersects(fill.rect, text)
      ? fillTops(node, fill, text, steady(node, ctx))
      : [];

    if (more === null) {
      return null;
    }

    coats.push(...(fill.pulse === null ? [more] : more.map((top) => [top])));
  }

  return coats;
};

const topsOf = (
  node: Element,
  style: CSSStyleDeclaration,
  text: DOMRect,
  ctx: RuleContext
): Rgba[] | null => topCoats(node, style, text, ctx)?.flat() ?? null;

type Judge = {
  el: Element;
  whole: boolean;
  base: () => Rgba;
  fails: boolean;
  fg: Rgba;
  floor: Element | null;
  group?: Element | null;
  need: number;
  text: DOMRect;
  lid?: Element | null;
  inner?: Inner | null;
  buried?: boolean;
  pile?: Pile;
};

type Kind = "box" | "shadow" | "spill";

type Part = { alpha: number; high: Rgba; low: Rgba };

type Sheet = {
  above: boolean;
  fade: number;
  parts: readonly Part[];
  several: boolean;
  swings: boolean;
};

type Laid = { clear: number; high: Rgba; low: Rgba; parts: Part[] };

type Sight = { back: Rgba; ink: Rgba };

type Cloak = {
  covers: readonly Rgba[];
  from: Rgba | null;
  inks: readonly Rgba[] | null;
  slack: number;
  unsure: boolean;
  views: readonly Sight[] | null;
  whole: boolean;
};

type PaneTones = () => readonly Rgba[] | null;

type Pile = {
  backs: Laid;
  cloak?: Cloak;
  fade: number;
  lenses: Map<Element, string>;
  lids: Laid;
  panes: Map<Element, Map<Kind, PaneTones>>;
  seen: Map<Element, Set<Kind>>;
  sheets: number;
};

const fadeBy = (color: Rgba, alpha: number): Rgba => ({
  ...color,
  a: color.a * alpha,
});

const touches = (
  node: Element,
  style: CSSStyleDeclaration,
  text: DOMRect,
  ctx: RuleContext
): boolean => {
  if (conjures(node, style)) {
    return true;
  }

  if (
    mayHavePseudos(node, ctx) &&
    PSEUDOS.some((pseudo) => {
      const { content } = getComputedStyle(node, pseudo);

      return content !== "none" && content !== "normal";
    })
  ) {
    return true;
  }

  const rect = rectOf(node, ctx);

  return (
    intersects(rect, text) &&
    (MEDIA_TAGS.has(tagOf(node)) ||
      !imageMisses(style, rect, text, null, tornOf(node, style, false)))
  );
};

const shownThrough = (
  node: Element,
  el: Element,
  ctx: RuleContext
): { opacity: number; sheer: boolean } => {
  let opacity = 1;
  let sheer = false;

  for (
    let at: Element | null = node;
    at !== null && !holdsFlat(at, el);
    at = flatParentOf(at)
  ) {
    const layer = readLayer(at, ctx);

    opacity *= layer.opacity;

    sheer ||=
      layer.group !== null &&
      !(layer.group === MASK_REASON && maskCuts(layer.style, rectOf(at, ctx)));
  }

  return { opacity, sheer };
};

const foreMeets = (node: Element, el: Element, ctx: RuleContext): boolean =>
  (readLayer(node, ctx).look?.fills ?? []).some(
    ({ rect }) => rect.width < FAR && inkOver(el, rect)
  ) ||
  pseudoReach(node).some((rect) => inkOver(el, rect)) ||
  PSEUDOS.some((pseudo) =>
    visibleShadow(getComputedStyle(node, pseudo).boxShadow)
  );

const foreVeils = (
  node: Element,
  { el, text }: Judge,
  ctx: RuleContext
): boolean => {
  const { aside, coat, swings } = foreOf(node, text, ctx);

  return (
    (coat === null ||
      coat.flat().some(({ a }) => a > 0 && (a < 1 || swings))) &&
    (aside || swings || !inkOver(el, text) || foreMeets(node, el, ctx))
  );
};

const THICK_EDGE = 8;

const sheerEdges = (
  node: Element,
  style: CSSStyleDeclaration,
  text: DOMRect
): boolean =>
  SIDES.some(
    (side) =>
      leadingNumber(style.getPropertyValue(`border-${side}-width`)) >=
        THICK_EDGE &&
      (parseColor(style.getPropertyValue(`border-${side}-color`))?.rgba.a ??
        1) %
        1 >
        0
  ) && edgesOver(node, style, text)?.length !== 0;

const blendsOver = (node: Element, el: Element): boolean => {
  for (
    let at: Element | null = node;
    at !== null && !holdsFlat(at, el);
    at = flatParentOf(at)
  ) {
    if (getComputedStyle(at).mixBlendMode !== "normal") {
      return true;
    }
  }

  return false;
};

const paintsImageOver = (
  node: Element,
  style: CSSStyleDeclaration,
  text: DOMRect,
  ctx: RuleContext
): boolean =>
  style.backgroundImage !== "none" &&
  !imageMisses(
    style,
    rectOf(node, ctx),
    text,
    null,
    tornOf(node, style, false)
  );

const veils = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  { away, ctx }: { away: boolean; ctx: RuleContext }
): boolean => {
  const { el, text } = judge;

  if (!paintsAbove(node, el)) {
    return false;
  }

  const { opacity, sheer } = shownThrough(node, el, ctx);
  const { alpha: peak, swings } = showOf(node, el, ctx);
  const fill = parseColor(style.backgroundColor)?.rgba.a ?? Number.NaN;
  const mixed = blendsOver(node, el);
  const solid = fill * opacity >= 1 && !sheer && !swings && !mixed;
  const seen = Math.max(opacity, peak);
  const drawn = !away && paintsImageOver(node, style, text, ctx);

  return (
    !solid &&
    seen > 0 &&
    (fill !== 0 ||
      drawn ||
      frameFills(style) ||
      (!away &&
        (sheerEdges(node, style, text) ||
          canvasInked(node, style, text, ctx) ||
          filmed(node, style, { el, faded: seen < 1 || mixed, text }, ctx))) ||
      conjures(node, style) ||
      (!away && foreVeils(node, judge, ctx)))
  );
};

const faint = (node: Element, { base, el, fg, need }: Judge): boolean => {
  let alpha = 1;
  let at: Element | null = node;

  for (; at !== null && !holdsFlat(at, el); at = flatParentOf(at)) {
    const style = getComputedStyle(at);

    if (hasPrefix(style.mixBlendMode, "plus-")) {
      return false;
    }

    alpha *= Number(style.opacity);
  }

  if (at === null || alpha >= 1 || fg.a < 1) {
    return false;
  }

  const backs = SHADES.map((shade) => onto(fadeBy(shade, alpha), base()));

  return (
    backs.every((back) => clears(fg, back, need)) &&
    new Set(backs.map((back) => luminance(back) > luminance(fg))).size === 1
  );
};

const failsBeside = (
  node: Element,
  { buried, fails, floor, text }: Judge
): boolean | null => {
  if (!fails) {
    return null;
  }

  if (buried === true && floor !== null && sunkUnder(node, floor)) {
    return true;
  }

  if (inkOver(node, text)) {
    return false;
  }

  return floor !== null && paintsBelow(node, floor) ? true : null;
};

const newSunk = (): Map<Element, boolean> => new Map();

const sunkUnder = (node: Element, floor: Element): boolean => {
  if (holdsFlat(floor, node)) {
    return false;
  }

  const known = indexIn("contrast:sunk", floor, newSunk);
  let below = known.get(node);

  if (below === undefined) {
    below = paintsBelow(node, floor);
    known.set(node, below);
  }

  return below;
};

type Fallen = { caps: readonly number[] | null; soft: boolean };

const SOFT_BLUR = 24;

const oneShade = (tones: readonly Rgba[]): boolean =>
  tones.length > 0 &&
  tones.every((tone) =>
    CHANNELS.every((channel) => tone[channel] === tones[0]?.[channel])
  );

const inStep = (
  texts: readonly Rgba[],
  backs: readonly Rgba[],
  need: number
): boolean | null => {
  const held = new Set(
    texts
      .slice(1)
      .map((_, at) =>
        holdsAll(texts.slice(at, at + 2), backs.slice(at, at + 2), need)
      )
  );
  const [first = null] = held;

  return held.size === 1 ? first : null;
};

const shadowHolds = (
  node: Element,
  judge: Judge,
  tones: Tones,
  alpha: number,
  { caps = null, soft = false }: Partial<Fallen> = {}
): boolean => {
  const { el, fails, fg, floor, need } = judge;
  const above = paintsAbove(node, el);

  if (
    !fails &&
    !above &&
    ((floor !== null && sunkUnder(node, floor)) ||
      !paintsBetween(node, el, floor))
  ) {
    return true;
  }

  if (tones === null) {
    return false;
  }

  const shade = (back: Rgba, step: number): Rgba => {
    let shaded = back;

    for (const [at, tone] of indexed(tones)) {
      shaded = onto(fadeBy(tone, alpha * step * (caps?.[at] ?? 1)), shaded);
    }

    return shaded;
  };

  const base = judge.base();
  const ink = fg.a < 1 ? onto(fg, base) : fg;
  const backs = BLUR_STEPS.map((step) => shade(base, step));
  const texts = above
    ? BLUR_STEPS.map((step) => shade(ink, step))
    : backs.map((back) => (fg.a < 1 ? onto(fg, back) : fg));
  const apart = holdsAll(texts, backs, need);
  const holds =
    apart === null &&
    above &&
    soft &&
    oneShade(tones.filter((tone) => tone.a > 0))
      ? inStep(texts, backs, need)
      : apart;

  return fails ? holds === false : holds === true;
};

const holdsUnder = (
  { base: baseOf, fg, need }: Judge,
  bg: Rgba,
  tops: readonly Rgba[],
  { alpha, blur }: { alpha: number; blur: boolean }
): boolean | null => {
  const base = baseOf();
  const beneath = onto(fadeBy(bg, alpha), base);
  const steps = blur ? BLUR_STEPS : [1];
  const backs = tops.flatMap((top) =>
    steps.map((step) => mixRgba(base, onto(fadeBy(top, alpha), beneath), step))
  );

  return holdsAll(
    backs.map((back) => (fg.a < 1 ? onto(fg, back) : fg)),
    backs,
    need
  );
};

const underLid = (node: Element, { lid }: Judge): boolean =>
  lid !== undefined && lid !== null && paintsBelow(node, lid);

const unreadHolds = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  {
    away,
    clear,
    ctx,
    text,
  }: { away: boolean; clear: boolean; ctx: RuleContext; text: DOMRect }
): boolean => {
  const apart = !away && !touches(node, style, text, ctx);
  const behind = veiledHolds(node, judge, ctx);

  if (judge.fails) {
    return (clear && apart) || behind === false;
  }

  return apart || behind === true || faint(node, judge);
};

const veilsOver = (
  node: Element,
  text: DOMRect,
  ctx: RuleContext
): Rgba[] | null => {
  const tops: Rgba[] = [];
  let sunk = false;

  for (const at of CHAIN) {
    if (holdsFlat(at, node)) {
      break;
    }

    const layer = readLayer(at, ctx);
    const above = sunkUnder(node, at);

    if (above && sunk) {
      return null;
    }

    sunk ||= !above;

    if (above) {
      if (
        layer.opacity !== 1 ||
        layer.group !== null ||
        layer.image !== null ||
        layer.insets.length > 0 ||
        layer.wide ||
        (layer.bg.a > 0 && !contains(fillOf(at, ctx), text)) ||
        !BACKDROP_PLAIN.has(
          layer.style.backdropFilter.replace(BLUR_ONLY, "blur")
        )
      ) {
        return null;
      }

      tops.push(layer.bg);
    }
  }

  return tops.some((top) => top.a > 0) ? tops.toReversed() : null;
};

const BACKDROP_PLAIN = new Set(["none", "blur"]);

const veiledHolds = (
  node: Element,
  { fg, need, text }: Judge,
  ctx: RuleContext
): boolean | null => {
  const tops = veilsOver(node, text, ctx);

  if (tops === null || fg.a < 1) {
    return null;
  }

  const backs = SHADES.map((shade) => {
    let seen = shade;

    for (const top of tops) {
      seen = onto(top, seen);
    }

    return seen;
  });
  const sides = new Set(backs.map((back) => luminance(back) > luminance(fg)));

  if (sides.size !== 1) {
    return null;
  }

  const holds = backs.map((back) => clears(fg, back, need));

  if (holds.every(Boolean)) {
    return true;
  }

  return holds.some(Boolean) ? null : false;
};

type Pane = { bg: Rgba; opacity: number };

const seenThrough = (
  steps: readonly Pane[],
  from: number,
  back: Rgba,
  ink: Rgba | null
): Rgba => {
  const render = (at: number, beneath: Rgba): Rgba => {
    const step = steps[at];

    if (step === undefined) {
      return ink === null ? beneath : onto(ink, beneath);
    }

    const inner = render(at - 1, at <= from ? onto(step.bg, beneath) : beneath);

    return step.opacity === 1 ? inner : mixRgba(beneath, inner, step.opacity);
  };

  return render(steps.length - 1, back);
};

const failsOver = (
  { fg, floor, need }: Judge,
  backs: readonly Rgba[],
  ctx: RuleContext
): boolean => {
  const steps: Pane[] = [];

  for (const node of CHAIN) {
    if (node === floor) {
      break;
    }

    const layer = readLayer(node, ctx);

    if (
      !flatLayer({ ...layer, bg: TRANSPARENT, opacity: 1 }) ||
      (layer.look?.fills.length ?? 0) > 0
    ) {
      return false;
    }

    steps.push({ bg: layer.bg, opacity: layer.opacity });
  }

  return backs.every((back) =>
    times(steps.length + 1, (index) => index).every((index) => {
      const from = index - 1;

      return (
        contrastRatio(
          seenThrough(steps, from, back, fg),
          seenThrough(steps, from, back, null)
        ) < need
      );
    })
  );
};

const solidUp = (node: Element, el: Element): boolean => {
  for (let at: Element | null = node; at && !holdsFlat(at, el);) {
    const style = getComputedStyle(at);

    if (
      style.opacity !== "1" ||
      style.filter !== "none" ||
      !plainPaint(at, style)
    ) {
      return false;
    }

    at = flatParentOf(at);
  }

  return true;
};

const solidFails = (
  node: Element,
  judge: Judge,
  { alpha, bg, tops }: { alpha: number; bg: Rgba; tops: readonly Rgba[] },
  ctx: RuleContext
): boolean =>
  bg.a * alpha >= 1 &&
  !paintsAbove(node, judge.el) &&
  solidUp(node, judge.el) &&
  failsOver(
    judge,
    tops.map((top) => onto(fadeBy(top, alpha), bg)),
    ctx
  );

const edgesOver = (
  node: Element,
  style: CSSStyleDeclaration,
  text: DOMRect
): Rgba[] | null => {
  if (frameFills(style)) {
    return null;
  }

  const box = node.getBoundingClientRect();
  const [top = 0, right = 0, bottom = 0, left = 0] = SIDES.map((side) =>
    leadingNumber(style.getPropertyValue(`border-${side}-width`))
  );

  if (
    text.top >= box.top + top &&
    text.bottom <= box.bottom - bottom &&
    text.left >= box.left + left &&
    text.right <= box.right - right
  ) {
    return [];
  }

  const colors: Rgba[] = [];

  for (const side of SIDES) {
    const color = parseColor(style.getPropertyValue(`border-${side}-color`));

    if (style.getPropertyValue(`border-${side}-style`) === "none") {
      continue;
    }

    if (color === null || color.outOfGamut) {
      return null;
    }

    colors.push(color.rgba);
  }

  return colors;
};

const veilHolds = (
  node: Element,
  style: CSSStyleDeclaration,
  { base, el, fg, need, text }: Judge
): boolean => {
  const bg = parseColor(style.backgroundColor);
  const edges = edgesOver(node, style, text);

  if (
    bg === null ||
    bg.outOfGamut ||
    edges === null ||
    style.backgroundImage !== "none" ||
    (style.backdropFilter ?? "none") !== "none"
  ) {
    return false;
  }

  let alpha = 1;

  for (
    let at: Element | null = node;
    at !== null && at !== el;
    at = flatParentOf(at)
  ) {
    const own = at === node ? style : getComputedStyle(at);

    if (!plainPaint(at, own) || own.filter !== "none") {
      return false;
    }

    alpha *= Number(own.opacity);
  }

  const back = base();
  const ink = fg.a < 1 ? onto(fg, back) : fg;
  const fill = (color: Rgba): Rgba => onto(fadeBy(bg.rgba, alpha), color);

  return [null, ...edges].every((edge) => {
    const veil = (color: Rgba): Rgba =>
      edge === null ? fill(color) : onto(fadeBy(edge, alpha), fill(color));

    return clears(veil(ink), veil(back), need);
  });
};

const aboveHolds = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  { away, ctx }: { away: boolean; ctx: RuleContext }
): boolean =>
  tagOf(node) === "svg" && paintsAbove(node, judge.el)
    ? strokedHolds(node, style, judge, judge.text, ctx)
    : !veils(node, style, judge, { away, ctx }) ||
      (node !== judge.el &&
        holdsFlat(judge.el, node) &&
        veilHolds(node, style, judge));

const inkRange = (color: Rgba, ink: SvgInk): Rgba[] => {
  const reach = 1 - ink.keep;
  const low = { ...color };
  const high = { ...color };

  for (const tone of ink.tones) {
    for (const channel of CHANNELS) {
      const shift = reach * (tone[channel] - color[channel]);

      low[channel] = Math.min(low[channel], color[channel] + shift);
      high[channel] = Math.max(high[channel], color[channel] + shift);
    }
  }

  return [low, high];
};

const svgHolds = (
  node: Element,
  style: CSSStyleDeclaration,
  { base: baseOf, fg, need }: Judge,
  region: DOMRect | null,
  budget: Budget
): boolean | null => {
  const ink = svgInk(node, style, region, budget);

  if (ink === null) {
    return null;
  }

  const corners = inkRange(baseOf(), ink);

  return holdsAll(
    corners.map((back) => (fg.a < 1 ? onto(fg, back) : fg)),
    corners,
    need
  );
};

const budgetOf = (ctx: RuleContext): Budget => {
  const budget = ctx.pass("contrast:svg-budget", svgBudget);
  const era = eraOf(ctx);

  if (budget.era !== era) {
    budget.boxes.clear();
    budget.era = era;
  }

  return budget;
};

const strokedHolds = (
  node: Element,
  style: CSSStyleDeclaration,
  { base: baseOf, el, fails, fg, need }: Judge,
  region: DOMRect | null,
  ctx: RuleContext
): boolean => {
  const reach = region && movedReach(node, el, region);

  if (region !== null && reach === null) {
    return false;
  }

  const ink = svgInk(node, style, reach, budgetOf(ctx));

  if (
    ink === null ||
    partsStir(node, reach, { ctx, inked: ink.tones.length > 0 })
  ) {
    return false;
  }

  if (ink.tones.length === 0) {
    return true;
  }

  const back = baseOf();
  const held = holdsAll(
    inkRange(fg.a < 1 ? onto(fg, back) : fg, ink),
    inkRange(back, ink),
    need
  );

  return held !== null && held !== fails;
};

const svgMisses = (
  node: Element,
  el: Element,
  rect: DOMRect,
  ctx: RuleContext
): boolean => {
  const reach = movedReach(node, el, rect);

  return (
    reach !== null &&
    svgInk(node, getComputedStyle(node), reach, budgetOf(ctx))?.tones.length ===
      0 &&
    !partsStir(node, reach, { ctx, inked: false })
  );
};

const offFill = (
  node: Element,
  judge: Judge,
  { away, ctx }: { away: boolean; ctx: RuleContext }
): boolean => {
  const { el, floor, whole } = judge;

  return (
    (floor !== null && sunkUnder(node, floor)) ||
    underLid(node, judge) ||
    (whole &&
      !away &&
      MEDIA_TAGS.has(tagOf(node)) &&
      !inkOver(el, rectOf(node, ctx))) ||
    !paintsBetween(node, el, floor)
  );
};

const blurReach = (
  from: Element | null,
  el: Element,
  text: DOMRect
): DOMRect => {
  let by = 0;

  for (
    let at = from;
    at !== null && !holdsFlat(at, el);
    at = flatParentOf(at)
  ) {
    by += filterSpill(getComputedStyle(at).filter).by;
  }

  return by === 0
    ? text
    : new DOMRect(
        text.left - by,
        text.top - by,
        text.width + by * 2,
        text.height + by * 2
      );
};

const shadowReach = (svg: Element, el: Element, text: DOMRect): DOMRect =>
  blurReach(flatParentOf(svg), el, text);

const steadyIn = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  { ctx, region }: { ctx: RuleContext; region: DOMRect }
): boolean => {
  const reach = movedReach(node, judge.el, region);

  if (reach === null || partsStir(node, reach, { ctx, inked: true })) {
    return false;
  }

  const held =
    reach === region
      ? !judge.fails
      : svgHolds(node, style, judge, reach, budgetOf(ctx));

  return held !== null && held !== judge.fails;
};

const drawnHolds = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  { away, ctx }: { away: boolean; ctx: RuleContext }
): boolean => {
  const region = away ? null : shadowReach(node, judge.el, judge.text);

  if (paintsAbove(node, judge.el)) {
    return strokedHolds(node, style, judge, region, ctx);
  }

  const drawn = svgHolds(node, style, judge, region, budgetOf(ctx));

  if (drawn === null || drawn === judge.fails) {
    return false;
  }

  if (
    region === null ||
    steadyIn(node, style, judge, { ctx, region }) ||
    svgMisses(node, judge.el, region, ctx)
  ) {
    return true;
  }

  const anywhere = svgHolds(node, style, judge, null, budgetOf(ctx));

  return anywhere !== null && anywhere !== judge.fails;
};

const foreHazes = (node: Element, text: DOMRect): boolean =>
  PSEUDOS.some((pseudo) => {
    const style = getComputedStyle(node, pseudo);
    const { position } = style;

    return (
      filterSpill(style.filter).by > 0 &&
      (position === "absolute" || position === "fixed") &&
      paintTones(style)?.length !== 0 &&
      !leavesHost(node, style, pseudo) &&
      intersects(reachOfPseudo(node, position, style), text)
    );
  });

const fillHolds = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  { ctx, away, murky }: { ctx: RuleContext; away: boolean; murky: boolean }
): boolean => {
  const { el, fails } = judge;
  const text = away ? rectOf(node, ctx) : judge.text;

  if (!fails && offFill(node, judge, { away, ctx })) {
    return aboveHolds(node, style, judge, { away, ctx });
  }

  if (mayHavePseudos(node, ctx) && foreHazes(node, text)) {
    return false;
  }

  if (!murky && drawnHolds(node, style, judge, { away, ctx })) {
    return true;
  }

  const bg = parseColor(style.backgroundColor);
  const peak = peakOf(node, style, { el, text }, ctx);
  const tops =
    peak === null
      ? null
      : topsOf(node, style, away ? text : blurReach(node, el, text), ctx);

  if (bg === null || bg.outOfGamut || tops === null) {
    return unreadHolds(node, style, judge, {
      away,
      clear: bg?.rgba.a === 0,
      ctx,
      text,
    });
  }

  const alpha = Number(style.opacity) * (peak ?? 1);
  const holds = murky
    ? null
    : holdsUnder(judge, bg.rgba, tops, {
        alpha,
        blur: style.filter !== "none" || peak !== 1,
      });

  if (!fails) {
    return holds === true || faint(node, judge);
  }

  return [bg.rgba, ...tops].every((color) => color.a * alpha < 1)
    ? holds === false
    : solidFails(node, judge, { alpha, bg: bg.rgba, tops }, ctx);
};

const endsOver = (base: Rgba, tones: readonly Rgba[]): [Rgba, Rgba] => {
  const backs = [base, ...tones.map((tone) => onto(tone, base))];
  const low = { ...base };
  const high = { ...base };

  for (const back of backs) {
    low.r = Math.min(low.r, back.r);
    low.g = Math.min(low.g, back.g);
    low.b = Math.min(low.b, back.b);
    high.r = Math.max(high.r, back.r);
    high.g = Math.max(high.g, back.g);
    high.b = Math.max(high.b, back.b);
  }

  return [low, high];
};

const spillRange = (judge: Judge, tones: readonly Rgba[]): boolean | null => {
  const { fg, need } = judge;
  const corners = endsOver(judge.base(), tones);

  return holdsAll(
    corners.map((back) => (fg.a < 1 ? onto(fg, back) : fg)),
    corners,
    need
  );
};

const spillHolds = (node: Element, judge: Judge, tones: Tones): boolean => {
  const { el, fails, floor } = judge;

  if (!castsOver(node, el)) {
    return true;
  }

  const below =
    floor !== null && (sunkUnder(node, floor) || paintsBelow(node, floor));

  if (
    !fails &&
    (below ||
      underLid(node, judge) ||
      (!paintsAbove(node, el) && !paintsBetween(node, el, floor)))
  ) {
    return true;
  }

  if (tones === null) {
    return !fails && !paintsAbove(node, el) && faint(node, judge);
  }

  if (paintsAbove(node, el)) {
    return oneShade(tones) && shadowHolds(node, judge, tones, 1);
  }

  const holds = spillRange(judge, tones);

  return fails ? holds === false : holds === true;
};

const HIDDEN: { by: boolean; over: DOMRect[] } = { by: false, over: [] };

const GLYPH_SPILL = 0.25;

const MOVING_PAINT =
  /^(?:background(?:Clip|Color|Image)|clipPath|filter|height|opacity|rotate|scale|transform|translate|visibility|width)/u;

const keepsPaint = (
  node: Element,
  judge: Judge,
  box: DOMRect,
  ctx: RuleContext
): boolean => {
  for (let at: Element | null = node; at; at = flatParentOf(at)) {
    if (holdsFlat(at, judge.el)) {
      return true;
    }

    const step = readLayer(at, ctx);

    if (
      step.opacity !== 1 ||
      (step.group !== null && !castsOnly(step)) ||
      step.style.clipPath !== "none" ||
      pinsAt(step.style) ||
      (step.clips && !contains(rectOf(at, ctx), box)) ||
      animatesForever(at, MOVING_PAINT)
    ) {
      return false;
    }
  }

  return false;
};

const holdsWhole = (outer: DOMRect, inner: DOMRect): boolean =>
  outer.left <= inner.left &&
  outer.top <= inner.top &&
  outer.right >= inner.right &&
  outer.bottom >= inner.bottom;

const hides = (node: Element, judge: Judge, ctx: RuleContext): boolean => {
  const layer = readLayer(node, ctx);
  const { text } = judge;
  const spill = text.height * GLYPH_SPILL;
  const room = new DOMRect(
    text.left - spill,
    text.top - spill,
    text.width + spill * 2,
    text.height + spill * 2
  );

  if (layer.bg.a < 1 || !holdsWhole(fillOf(node, ctx), room)) {
    return false;
  }

  const box = paintedBox(fillOf(node, ctx), layer.style);

  return (
    layer.style.visibility === "visible" &&
    box !== null &&
    holdsWhole(box, room) &&
    uprightIn(node, ctx) &&
    paintsOver(node, judge.el) &&
    keepsPaint(node, judge, box, ctx)
  );
};

const insideHider = (
  node: Element,
  judge: Judge,
  ctx: RuleContext
): boolean => {
  for (let at: Element | null = node; at; at = flatParentOf(at)) {
    if (holdsFlat(at, judge.el)) {
      return false;
    }

    const { style } = readLayer(at, ctx);

    if (style.position === "fixed") {
      return false;
    }

    if (
      at !== node &&
      style.position !== "static" &&
      style.zIndex !== "auto" &&
      style.overflowX !== "visible" &&
      style.overflowY !== "visible" &&
      hides(at, judge, ctx)
    ) {
      return true;
    }
  }

  return false;
};

const hidesAlways = (
  node: Element,
  judge: Judge,
  ctx: RuleContext
): boolean => {
  const { text } = judge;
  const spill = text.height * GLYPH_SPILL;
  const box = paintedBox(fillOf(node, ctx), readLayer(node, ctx).style);

  return (
    box !== null &&
    sweptOver(
      judge.el,
      node,
      box,
      new DOMRect(
        text.left - spill,
        text.top - spill,
        text.width + spill * 2,
        text.height + spill * 2
      )
    )
  );
};

const allOrNothing = (color: string): boolean => {
  const alpha = parseColor(color)?.rgba.a;

  return alpha === 0 || alpha === 1;
};

const opaquePaint = ({ bg, style }: Layer): boolean =>
  (bg.a === 1 || opaqueGradient(style)) &&
  (paintsNoImage(style) || !style.backgroundClip.includes(","));

const solidPaint = (style: CSSStyleDeclaration): boolean =>
  !hasFrame(style) &&
  style.mixBlendMode === "normal" &&
  (style.filter === "none" || DROP_ONLY.test(style.filter)) &&
  style.backdropFilter === "none" &&
  (!outlines(style) || allOrNothing(style.outlineColor));

const pinnedChain = (el: Element): boolean =>
  indexIn("contrast:pinned-chain", el, () => {
    for (let at: Element | null = el; at; at = flatParentOf(at)) {
      if (pinsAt(styleAt(at))) {
        return true;
      }
    }

    return false;
  });

const plainScreen = (node: Element, el: Element): boolean =>
  !hasOwnText(node) && !pinnedChain(el);

type Blend = (b: number, s: number) => number;

type Coat = readonly (readonly Rgba[])[];

const NORMAL: Blend = (_base, top) => top;

const softTop = (b: number): number =>
  b <= 0.25 ? ((16 * b - 12) * b + 4) * b : Math.sqrt(b);

const softLight: Blend = (b, s) =>
  s <= 0.5 ? b - (1 - 2 * s) * b * (1 - b) : b + (2 * s - 1) * (softTop(b) - b);

const SEPARABLE: Readonly<Record<string, Blend>> = {
  darken: Math.min,
  exclusion: (b, s) => b + s - 2 * b * s,
  "hard-light": (b, s) => (s <= 0.5 ? 2 * b * s : 1 - 2 * (1 - b) * (1 - s)),
  lighten: Math.max,
  multiply: (b, s) => b * s,
  normal: NORMAL,
  overlay: (b, s) => (b <= 0.5 ? 2 * b * s : 1 - 2 * (1 - b) * (1 - s)),
  screen: (b, s) => b + s - b * s,
  "soft-light": softLight,
};

const tonesOf = (layer: string): Rgba[] | null => {
  const trimmed = layer.trim();

  if (trimmed === "none") {
    return [];
  }

  return GRADIENT_CALL.test(trimmed)
    ? stopTones(trimmed)
    : toneSamples(trimmed);
};

const BARE_BOX = /^(?:0px|none)$/u;

const NO_CONTENT: ReadonlySet<string> = new Set(["none", "normal"]);

const PLAIN_LINES: ReadonlySet<string> = new Set([
  "dashed",
  "dotted",
  "double",
  "solid",
]);

type Reach = { alpha: number; isolated: boolean; pinned: boolean };

const pseudoFree = (node: Element): boolean =>
  isSpared(node) ||
  indexIn("contrast:pseudo-free", node, () =>
    ["::before", "::after"].every((pseudo) =>
      NO_CONTENT.has(getComputedStyle(node, pseudo).content)
    )
  );

const cleanBox = (node: Element, style: CSSStyleDeclaration): boolean =>
  !MEDIA_TAGS.has(tagOf(node)) &&
  !hasOwnText(node) &&
  BARE_BOX.test(style.boxShadow) &&
  !outlines(style) &&
  pseudoFree(node);

const bareBox = (node: Element, style: CSSStyleDeclaration): boolean =>
  !glassy(style) && cleanBox(node, style);

const barePainter = (
  node: Element,
  style: CSSStyleDeclaration,
  soft = false
): boolean =>
  bareBox(node, style) &&
  (style.filter === "none" || (soft && BLUR_ONLY.test(style.filter)));

const borderTones = (style: CSSStyleDeclaration): Rgba[] | null => {
  const tones: Rgba[] = [];

  if (hasFrame(style)) {
    return null;
  }

  if (style.borderWidth === "0px") {
    return tones;
  }

  for (const side of SIDES) {
    const width = style.getPropertyValue(`border-${side}-width`);
    const line = style.getPropertyValue(`border-${side}-style`);
    const color = parseColor(style.getPropertyValue(`border-${side}-color`));

    if (width !== "0px" && line !== "none" && line !== "hidden") {
      if (!PLAIN_LINES.has(line) || color === null) {
        return null;
      }

      tones.push(...tonesIn(color));
    }
  }

  return tones;
};

const paintCoat = (style: CSSStyleDeclaration): Rgba[][] | null => {
  const bg = parseColor(style.backgroundColor);
  const borders = borderTones(style);

  if (bg === null || borders === null || mixesOwn(style)) {
    return null;
  }

  const coat: Rgba[][] = [borders];

  for (const layer of argsOfList(style.backgroundImage)) {
    const found = tonesOf(layer);

    if (found === null) {
      return null;
    }

    coat.unshift(found);
  }

  coat.unshift(bg.rgba.a > 0 ? tonesIn(bg) : []);

  return coat.every((tones) => tones.length === 0) ? null : coat;
};

const paintTones = (style: CSSStyleDeclaration): Rgba[] | null =>
  paintCoat(style)?.flat() ?? null;

const glowCoat = (
  node: Element,
  style: CSSStyleDeclaration,
  fore = false
): Rgba[][] | null =>
  fore || barePainter(node, style, true) ? paintCoat(style) : null;

const keepsColor = (filter: string): boolean =>
  inertFilter(filter) || filterDrops(filter) !== null;

const MAX_HELD = 400;

const newHeld = (): Map<Element, Element[] | null> => new Map();

const drawsPseudo = (el: Element): boolean =>
  !pseudoFree(el) &&
  PSEUDOS.some((name) => {
    const style = getComputedStyle(el, name);

    return (
      !NO_CONTENT.has(style.content) && (!wordless(style) || paintsBox(style))
    );
  });

const paintersIn = (shell: Element, ctx: RuleContext): Element[] | null => {
  const shells = ctx.pass("contrast:shells", newHeld);
  let held = shells.get(shell);

  if (held === undefined) {
    const kids = flatInside(shell, ctx);

    held =
      kids.length > MAX_HELD || kids.some(drawsPseudo)
        ? null
        : kids.filter(
            (kid) =>
              MEDIA_TAGS.has(tagOf(kid)) ||
              tagOf(kid) === "svg" ||
              paintsBox(getComputedStyle(kid))
          );

    shells.set(shell, held);
  }

  return held;
};

const holdsPaint = (shell: Element, text: DOMRect, ctx: RuleContext): boolean =>
  paintersIn(shell, ctx)?.some((kid) => intersects(rectOf(kid, ctx), text)) ??
  true;

const emptyBox = (
  node: Element,
  style: CSSStyleDeclaration,
  text: DOMRect,
  ctx: RuleContext
): boolean =>
  node.namespaceURI !== SVG_NS &&
  keepsColor(style.filter) &&
  style.backgroundImage === "none" &&
  parseColor(style.backgroundColor)?.rgba.a === 0 &&
  borderTones(style)?.length === 0 &&
  cleanBox(node, style) &&
  !holdsPaint(node, text, ctx);

const emptyShell = (
  node: Element,
  style: CSSStyleDeclaration,
  text: DOMRect,
  ctx: RuleContext
): boolean =>
  style.filter !== "none" && !glassy(style) && emptyBox(node, style, text, ctx);

const reachOf = (
  node: Element,
  style: CSSStyleDeclaration,
  el: Element
): Reach | null => {
  const reach: Reach = { alpha: 1, isolated: false, pinned: false };
  let at: Element | null = node;

  for (; at !== null && !holdsFlat(at, el); at = flatParentOf(at)) {
    const step = at === node ? style : styleAt(at);

    if (
      at !== node &&
      (step.mixBlendMode !== "normal" || !keepsColor(step.filter))
    ) {
      return null;
    }

    reach.isolated ||= at !== node && isolates(at);
    reach.pinned ||= pinsAt(step);
    reach.alpha *= Number(step.opacity);
  }

  reach.isolated ||= style.mixBlendMode !== "normal" && groupedOver(at);

  return at === null ? null : reach;
};

const pileRange = (
  beneath: number,
  coat: Coat,
  channel: (typeof CHANNELS)[number],
  alpha: number
): [number, number] => {
  let low = beneath;
  let floor = beneath;
  let high = beneath;
  let roof = beneath;

  for (const tones of coat) {
    const from = { high, low, roof, floor };

    for (const tone of tones) {
      const strength = alpha * tone.a;
      const dark = from.low + strength * (tone[channel] - from.floor);
      const light = from.high + strength * (tone[channel] - from.roof);

      if (strength > 0 && dark < low) {
        low = dark;
        floor = from.floor + tone.a * (tone[channel] - from.floor);
      }

      if (strength > 0 && light > high) {
        high = light;
        roof = from.roof + tone.a * (tone[channel] - from.roof);
      }
    }
  }

  return [low, high];
};

const blendRange = (
  beneath: number,
  tones: readonly Rgba[],
  channel: (typeof CHANNELS)[number],
  { alpha, mode }: { alpha: number; mode: Blend }
): [number, number] => {
  let low = beneath;
  let high = beneath;

  for (const tone of tones) {
    const strength = alpha * tone.a;

    if (strength > 0) {
      const value =
        beneath + strength * (mode(beneath, tone[channel]) - beneath);

      low = Math.min(low, value);
      high = Math.max(high, value);
    }
  }

  return [low, high];
};

const toneRange = (
  beneath: Rgba,
  coat: Coat,
  modes: readonly Blend[],
  alpha: number
): [Rgba, Rgba] => {
  const low = { ...beneath };
  const high = { ...beneath };
  const tones = modes.every((mode) => mode === NORMAL) ? [] : piled(coat);

  for (const channel of CHANNELS) {
    for (const mode of modes) {
      const [dark, light] =
        mode === NORMAL
          ? pileRange(beneath[channel], coat, channel, alpha)
          : blendRange(beneath[channel], tones, channel, { alpha, mode });

      low[channel] = Math.min(low[channel], dark);
      high[channel] = Math.max(high[channel], light);
    }
  }

  return [low, high];
};

const beyond = (tone: Rgba): boolean =>
  CHANNELS.some((channel) => tone[channel] < 0 || tone[channel] > 1);

const anyBeyond = (coat: Coat): boolean =>
  coat.some((tones) => tones.some(beyond));

const toneHolds = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge
): boolean | null => {
  const mode = SEPARABLE[style.mixBlendMode];
  const base = judge.base();
  const tones =
    mode === undefined || !barePainter(node, style, true)
      ? null
      : paintCoat(style);
  const reach = tones === null ? null : reachOf(node, style, judge.el);
  const above = paintsAbove(node, judge.el);

  if (
    mode === undefined ||
    tones === null ||
    reach === null ||
    base.a < 1 ||
    judge.fg.a < 1 ||
    (above && reach.pinned) ||
    (mode !== NORMAL && anyBeyond(tones))
  ) {
    return null;
  }

  const modes = reach.isolated ? [mode, NORMAL] : [mode];
  const backs = toneRange(base, tones, modes, reach.alpha);
  const texts = above
    ? toneRange(onto(judge.fg, base), tones, modes, reach.alpha)
    : backs.map((back) => onto(judge.fg, back));
  const holds = holdsAll(texts, backs, judge.need);

  return judge.fails ? holds === false : holds === true;
};

const veilTones = (
  node: Element,
  style: CSSStyleDeclaration,
  { text }: Judge,
  { away, ctx }: { away: boolean; ctx: RuleContext }
): Coat => {
  if (!barePainter(node, style, true)) {
    return [SHADES];
  }

  const coat = paintCoat(style);

  if (style.filter !== "none") {
    return coat ?? [SHADES];
  }

  const tops = away || coat === null ? null : topsOf(node, style, text, ctx);
  const bg = parseColor(style.backgroundColor);
  const borders = borderTones(style);

  return tops === null || bg === null || borders === null
    ? (coat ?? [SHADES])
    : [tonesIn(bg), tops, insideRims(node, style, text, ctx) ? [] : borders];
};

const resting = (node: Element, el: Element): boolean => {
  for (
    let at: Element | null = node;
    at !== null && !holdsFlat(at, el);
    at = flatParentOf(at)
  ) {
    if (playingOn(at).some(stirring)) {
      return false;
    }
  }

  return true;
};

const sheerHolds = (
  node: Element,
  style: CSSStyleDeclaration,
  { base: baseOf, el, fails, fg, need }: Judge,
  tones: Coat
): boolean => {
  const mode = SEPARABLE[style.mixBlendMode];
  const reach =
    mode !== undefined && (style.backdropFilter ?? "none") === "none"
      ? reachOf(node, style, el)
      : null;
  const base = baseOf();

  if (
    mode === undefined ||
    reach === null ||
    base.a < 1 ||
    (mode !== NORMAL && anyBeyond(tones)) ||
    !resting(node, el)
  ) {
    return false;
  }

  const modes = reach.isolated ? [mode, NORMAL] : [mode];
  const holds = holdsAll(
    toneRange(onto(fg, base), tones, modes, reach.alpha),
    toneRange(base, tones, modes, reach.alpha),
    need
  );

  return fails
    ? holds === false &&
        tones.every((layer) => layer.every((tone) => tone.a * reach.alpha < 1))
    : holds === true;
};

const rimsHold = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge
): boolean =>
  (style.backgroundClip === "border-box" && paintsNoImage(style)) ||
  BORDER_SIDES.every(
    (side) =>
      style.getPropertyValue(`border-${side.toLowerCase()}-style`) === "none" ||
      allOrNothing(style[`border${side}Color`])
  ) ||
  sheerHolds(node, style, judge, [borderTones(style) ?? SHADES]);

const screensOver = (
  node: Element,
  judge: Judge,
  ctx: RuleContext
): boolean => {
  const layer = readLayer(node, ctx);
  const box = paintedBox(fillOf(node, ctx), layer.style);

  if (
    !opaquePaint(layer) ||
    layer.style.visibility !== "visible" ||
    box === null ||
    !plainScreen(node, judge.el) ||
    !solidPaint(layer.style) ||
    !rimsHold(node, layer.style, judge) ||
    !uprightIn(node, ctx) ||
    !paintsOver(node, judge.el) ||
    !keepsPaint(node, judge, box, ctx)
  ) {
    return false;
  }

  if (sweptOver(judge.el, node, box, judge.text)) {
    HIDDEN.over.push(box);
  }

  return true;
};

const CLIPPING = new Set(["clip", "hidden"]);

const screenedBy = (node: Element, judge: Judge, ctx: RuleContext): boolean => {
  for (let at: Element | null = node; at; at = flatParentOf(at)) {
    if (holdsFlat(at, judge.el)) {
      return false;
    }

    const { style } = readLayer(at, ctx);

    if (style.position === "absolute" || style.position === "fixed") {
      return false;
    }

    const above = flatParentOf(at);

    if (above === null || holdsFlat(above, judge.el)) {
      return false;
    }

    const host = readLayer(above, ctx).style;

    if (
      CLIPPING.has(host.overflowX) &&
      CLIPPING.has(host.overflowY) &&
      screensOver(above, judge, ctx)
    ) {
      return true;
    }
  }

  return false;
};

const tints = (layer: Layer): boolean =>
  layer.opacity !== 1 ||
  (layer.bg.a < 1 &&
    (layer.bg.a > 0 ||
      (layer.style.backgroundImage !== "none" &&
        !opaqueGradient(layer.style))));

const liesUnder = (node: Element, at: Element): boolean =>
  holdsFlat(at, node) ? buriedUnder(node, at) : sunkUnder(node, at);

const insetsAt = (
  node: Element,
  style: CSSStyleDeclaration,
  text: DOMRect,
  ctx: RuleContext
): Rgba[][] => {
  const box = rectOf(node, ctx);

  if (!style.boxShadow.includes("inset") || !intersects(box, text)) {
    return [];
  }

  const colors = insetColors(castOf(node, style.boxShadow), curved(style));

  if (colors === null) {
    return [[...SHADES]];
  }

  const loose = !uprightIn(node, ctx) || node.getClientRects().length !== 1;
  const room = loose ? 0 : insetRoom(node, style, box, text);
  const near = colors.filter(({ reach }) => loose || reach > room);

  return near.length > MAX_INSETS
    ? [[...SHADES]]
    : near.map(({ color }) => [color]);
};

const tintsOver = (node: Element, judge: Judge, ctx: RuleContext): Layer[] => {
  const layers: Layer[] = [];
  let reach = 0;
  let washed = Number.POSITIVE_INFINITY;

  for (
    let at: Element | null = inkParent(judge.el);
    at !== null &&
    at !== judge.floor &&
    (!holdsFlat(at, node) || buriedUnder(node, at));
    at = flatParentOf(at)
  ) {
    const layer = readLayer(at, ctx);

    if (
      layer.insets.length > 0 &&
      insetsAt(at, layer.style, judge.text, ctx).length > 0
    ) {
      washed = Math.min(washed, layers.length);
    }

    layers.push(layer);

    if (liesUnder(node, at)) {
      reach = layers.length;
    }
  }

  const laid = layers.slice(0, reach);

  return washed < reach || laid.some(tints) ? laid : [];
};

const evenTint = (layer: Layer): boolean =>
  layer.group === null &&
  layer.image === null &&
  layer.blur === 0 &&
  layer.insets.length === 0 &&
  (layer.look === null || layer.look.fills.length === 0);

const fadeThrough = (laid: readonly Layer[]): number | null => {
  let fade = 1;
  let bare = true;

  for (const layer of laid) {
    if (!evenTint(layer)) {
      return null;
    }

    bare &&= layer.bg.a === 0;

    if (layer.opacity !== 1) {
      if (!bare) {
        return null;
      }

      fade *= layer.opacity;
    }
  }

  return fade;
};

const flatFill = (node: Element, style: CSSStyleDeclaration): Rgba | null => {
  const fill = parseColor(style.backgroundColor);

  return fill === null ||
    fill.outOfGamut ||
    hasFrame(style) ||
    style.backgroundImage !== "none" ||
    style.opacity !== "1" ||
    style.filter !== "none" ||
    style.mixBlendMode !== "normal" ||
    MEDIA.has(tagOf(node))
    ? null
    : fill.rgba;
};

const HULL_SLACK = 0.02;

const through = (laid: readonly Layer[], from: Rgba): Rgba => {
  let seen = from;

  for (const layer of laid.toReversed()) {
    seen = onto(layer.bg, seen);
  }

  return seen;
};

const bareTones = (node: Element, style: CSSStyleDeclaration): Rgba[] | null =>
  style.mixBlendMode === "normal" && barePainter(node, style)
    ? paintTones(style)
    : null;

const hullUnder = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  laid: readonly Layer[]
): [Rgba, Rgba] | null => {
  const base = judge.base();
  const tones = bareTones(node, style);
  const reach = tones === null ? null : reachOf(node, style, judge.el);

  if (tones === null || reach === null || base.a < 1) {
    return null;
  }

  const [dark, light] = SHADES.map((shade) => through(laid, shade));
  const low = { ...base };
  const high = { ...base };
  let clear = 1;

  for (const tone of tones) {
    clear *= 1 - Math.min(1, reach.alpha * tone.a);
  }

  for (const channel of CHANNELS) {
    const span = (light?.[channel] ?? 0) - (dark?.[channel] ?? 0);
    const beneath =
      span > 0 ? (base[channel] - (dark?.[channel] ?? 0)) / span : 0;

    if (beneath < -HULL_SLACK || beneath > 1 + HULL_SLACK) {
      return null;
    }

    const shifts = tones.map((tone) => tone[channel] - beneath);

    low[channel] += span * (1 - clear) * Math.min(0, ...shifts);
    high[channel] += span * (1 - clear) * Math.max(0, ...shifts);
  }

  return [low, high];
};

const calm = (layer: Layer): boolean =>
  layer.opacity === 1 &&
  layer.group === null &&
  ((layer.style.backdropFilter ?? "none") === "none" || layer.blur > 0);

const pushedAway = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  laid: readonly Layer[]
): boolean => {
  const base = judge.base();
  const tones = bareTones(node, style);

  if (tones === null || base.a < 1 || judge.fg.a < 1 || !laid.every(calm)) {
    return false;
  }

  const end = luminance(judge.fg) > luminance(base) ? 0 : 1;

  return tones.every((tone) =>
    CHANNELS.every((channel) => tone[channel] === end)
  );
};

type Tinted = "apart" | "bare" | "blank" | "faded" | "held" | "murky";

const UNTINTED: ReadonlySet<Tinted> = new Set(["apart", "blank", "faded"]);

const underTint = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  { ctx, plain }: { ctx: RuleContext; plain: boolean }
): Tinted => {
  const sunk = judge.floor !== null && sunkUnder(node, judge.floor);
  const paints = !sunk && (MEDIA.has(tagOf(node)) || paintsBox(style));
  const laid = paints ? tintsOver(node, judge, ctx) : [];

  if (laid.length === 0) {
    return paints ? "bare" : "blank";
  }

  const behind = veiledHolds(node, judge, ctx);

  if (behind !== null && behind !== judge.fails) {
    return "held";
  }

  if (plain && !judge.fails && pushedAway(node, style, judge, laid)) {
    return "apart";
  }

  const fade = plain && !judge.fails ? fadeThrough(laid) : null;

  if (fade === null) {
    return "murky";
  }

  const ink = fadeBy(judge.fg, fade);
  const fill = flatFill(node, style);
  const flat =
    fill === null
      ? null
      : (fill.a < 1 ? SHADES : [fill]).map((shade) =>
          through(laid, fill.a < 1 ? onto(fill, shade) : shade)
        );
  const holds = [flat, hullUnder(node, style, judge, laid)].some(
    (backs) =>
      backs !== null &&
      holdsAll(
        backs.map((back) => (ink.a < 1 ? onto(ink, back) : ink)),
        backs,
        judge.need
      ) === true
  );

  return holds ? "faded" : "murky";
};

const reachOnLid = (node: Element, ctx: RuleContext): DOMRect[] | null => {
  const { boxShadow, filter, outlineStyle, overflow } = readLayer(
    node,
    ctx
  ).style;
  const box = fillOf(node, ctx);

  if (overflow !== "visible" && !hasOwnText(node)) {
    return [box];
  }

  if (
    boxShadow !== "none" ||
    outlineStyle !== "none" ||
    !inertFilter(filter) ||
    (mayHavePseudos(node, ctx) && pseudoReach(node).length > 0)
  ) {
    return null;
  }

  return [
    box,
    ...inkRects(node).map((rect) => {
      const spill = rect.height * GLYPH_SPILL;

      return new DOMRect(
        rect.left - spill,
        rect.top - spill,
        rect.width + spill * 2,
        rect.height + spill * 2
      );
    }),
  ];
};

const onLid = (node: Element, judge: Judge, ctx: RuleContext): boolean => {
  const reach = reachOnLid(node, ctx);

  if (reach === null) {
    return false;
  }

  let free = freeOf("", readLayer(node, ctx).style);

  for (
    let at = flatParentOf(node);
    at !== null && !holdsFlat(at, judge.el);
    at = flatParentOf(at)
  ) {
    const { style } = readLayer(at, ctx);
    const held = freed(free, style);
    const lid = held === "" ? paintedBox(fillOf(at, ctx), style) : null;

    free = freeOf(held, style);

    if (
      lid !== null &&
      reach.every((rect) => contains(lid, rect)) &&
      screensOver(at, judge, ctx)
    ) {
      return true;
    }
  }

  return false;
};

const screened = (
  node: Element,
  judge: Judge,
  { ctx, plain }: { ctx: RuleContext; plain: boolean }
): boolean =>
  (plain && (screensOver(node, judge, ctx) || onLid(node, judge, ctx))) ||
  screenedBy(node, judge, ctx);

type Beside = {
  laps?: number;
  at: DOMRect | undefined;
  away: boolean;
  ctx: RuleContext;
  murky: boolean;
  shadow: boolean;
  spill: Parameters<Harmless>[4];
};

type Shaded = Fallen & { tones: (Rgba[] | null)[] };

const HAIR_REACH = 1.5;

const HAIR_ALPHA = 0.5;

const hairsOut = (
  caps: number[] | null,
  drops: Readonly<ReturnType<typeof dropsOf>>,
  tones: readonly Rgba[] | null | undefined
): number[] | null =>
  caps === null || !tones
    ? caps
    : caps.map((cap, at) => {
        const drop = drops[at];
        const tone = tones[at];

        return drop !== undefined &&
          tone !== undefined &&
          tone.a < HAIR_ALPHA &&
          Math.max(Math.abs(drop.x), Math.abs(drop.y)) +
            drop.blur +
            drop.spread <=
            HAIR_REACH
          ? 0
          : cap;
      });

const shadedBy = (
  node: Element,
  style: CSSStyleDeclaration,
  { at, el, text }: { at: DOMRect | undefined; el: Element; text: DOMRect },
  ctx: RuleContext
): Shaded => {
  const outer = (["rgba", "mapped"] as const).map((wide) =>
    shadowTones(style.boxShadow, wide)
  );
  const drops = dropsOf(style.boxShadow);
  const caps = hairsOut(
    capsFor(node, style, { at, el, text }, ctx)(drops),
    drops,
    outer[0]
  );
  const inner = insetsAt(node, style, text, ctx).flat();

  return {
    caps:
      caps === null || inner.length === 0
        ? caps
        : [...caps, ...inner.map(() => 1)],
    soft:
      inner.length === 0 &&
      drops.every(
        ({ blur }, index) => blur >= SOFT_BLUR || outer[0]?.[index]?.a === 0
      ),
    tones: outer.map((tones) => tones && [...tones, ...inner]),
  };
};

const lineMisses = (
  node: Element,
  { el, text }: Judge,
  ctx: RuleContext
): boolean => {
  if (!(node instanceof SVGGeometryElement)) {
    return false;
  }

  let svg: SVGElement = node;

  while (svg.ownerSVGElement !== null) {
    svg = svg.ownerSVGElement;
  }

  return svgMisses(svg, el, shadowReach(svg, el, text), ctx);
};

const besideHolds = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  { at, away, ctx, murky, shadow, spill }: Beside
): boolean => {
  const plain = !shadow && spill === undefined;

  if (murky && !plain) {
    return false;
  }

  if (
    plain &&
    !murky &&
    ((!away && toneHolds(node, style, judge) === true) ||
      sheerHolds(
        node,
        style,
        judge,
        veilTones(node, style, judge, { away, ctx })
      ))
  ) {
    return true;
  }

  const beside = failsBeside(node, judge);

  if (beside !== null) {
    return beside;
  }

  if (!(away || shadow) && lineMisses(node, judge, ctx)) {
    return true;
  }

  if (spill !== undefined) {
    return spillHolds(node, judge, spill);
  }

  if (!shadow) {
    return fillHolds(node, style, judge, { away, ctx, murky });
  }

  const { tones, ...cast } = shadedBy(
    node,
    style,
    { at, el: judge.el, text: judge.text },
    ctx
  );
  const halo = haloCoat(node, judge.text, ctx);
  const alpha = Number(style.opacity);

  return (
    halo !== null &&
    tones.every((tone) => shadowHolds(node, judge, tone, alpha, cast)) &&
    (halo.length === 0 || shadowHolds(node, judge, halo.flat(), alpha))
  );
};

const ringed = (
  node: Element,
  style: CSSStyleDeclaration,
  text: DOMRect,
  ctx: RuleContext
): boolean => {
  const rect = rectOf(node, ctx);
  const inner = leadingNumber(style.outlineOffset) || 0;
  const outer = inner + leadingNumber(style.outlineWidth);
  const nears = (by: number): boolean =>
    text.left < rect.right + by &&
    text.right > rect.left - by &&
    text.top < rect.bottom + by &&
    text.bottom > rect.top - by;
  const within =
    style.display !== "inline" &&
    text.left >= rect.left - inner &&
    text.right <= rect.right + inner &&
    text.top >= rect.top - inner &&
    text.bottom <= rect.bottom + inner;

  return nears(outer) && !within;
};

const rimOf = (style: CSSStyleDeclaration, side: string): number =>
  style.getPropertyValue(`border-${side}-style`) === "none" ||
  style.getPropertyValue(`border-${side}-style`) === "hidden" ||
  parseColor(style.getPropertyValue(`border-${side}-color`))?.rgba.a === 0
    ? 0
    : leadingNumber(style.getPropertyValue(`border-${side}-width`));

const piecesOf = (
  node: Element,
  style: CSSStyleDeclaration,
  ctx: RuleContext
): DOMRect[] =>
  style.display === "inline"
    ? [...node.getClientRects()]
    : [swollen(node, rectOf(node, ctx))];

const lettersOnly = (node: Element, style: CSSStyleDeclaration): boolean =>
  textClipped(style) &&
  node.childElementCount === 0 &&
  SIDES.every((side) => rimOf(style, side) === 0);

const clearOf = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  ctx: RuleContext
): boolean =>
  inkOver(judge.el, judge.text) &&
  !(
    lettersOnly(node, style) ? inkRects(node) : piecesOf(node, style, ctx)
  ).some((piece) => inkOver(judge.el, piece)) &&
  !(
    drawsPseudo(node) &&
    pseudoReach(node).some((rect) => inkOver(judge.el, rect))
  );

const mixesPlainly = (node: Element, el: Element): boolean => {
  for (
    let at: Element | null = node;
    at && !holdsFlat(at, el);
    at = flatParentOf(at)
  ) {
    const { filter, mixBlendMode } = getComputedStyle(at);

    if (filter !== "none" || mixBlendMode !== "normal") {
      return false;
    }
  }

  return true;
};

const hazeHolds = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  ctx: RuleContext
): boolean => {
  const { el, fails, fg, need, text } = judge;

  if (
    !mayHavePseudos(node, ctx) ||
    outlines(style) ||
    visibleShadow(style.boxShadow) ||
    [...textRects(node), ...piecesOf(node, style, ctx)].some((piece) =>
      inkOver(el, piece)
    ) ||
    !mixesPlainly(node, el)
  ) {
    return false;
  }

  const tones = hazeOver(node, text);

  if (tones === null) {
    return false;
  }

  const backs = endsOver(judge.base(), tones);
  const inks = backs.flatMap((back) =>
    endsOver(fg.a < 1 ? onto(fg, back) : fg, tones)
  );
  const holds = holdsAll(inks, backs, need);

  return fails ? holds === false : holds === true;
};

const boxOnly = (
  node: Element,
  style: CSSStyleDeclaration,
  ctx: RuleContext
): boolean =>
  !outlines(style) &&
  style.filter === "none" &&
  !(
    mayHavePseudos(node, ctx) &&
    PSEUDOS.some((pseudo) => {
      const { content } = getComputedStyle(node, pseudo);

      return content !== "none" && content !== "normal";
    })
  );

const RUNS = /^inline(?:-|$)/u;

const inRun = (style: CSSStyleDeclaration): boolean =>
  style.display === "inline" && style.position === "static";

const onLine = (style: CSSStyleDeclaration): boolean =>
  RUNS.test(style.display) &&
  style.position === "static" &&
  style.float === "none" &&
  !lifted(style);

const lineHost = (from: Element | null): Element | null => {
  let at = from;

  while (at !== null && inRun(getComputedStyle(at))) {
    at = at.parentElement;
  }

  return at;
};

const sameLines = (
  node: Element,
  style: CSSStyleDeclaration,
  el: Element
): boolean => {
  const lines = onLine(style) ? lineHost(node.parentElement) : null;

  return (
    lines !== null && inRun(getComputedStyle(el)) && lines === lineHost(el)
  );
};

const runApart = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  { ctx, plain, still }: { ctx: RuleContext; plain: boolean; still: boolean }
): true | null =>
  plain &&
  still &&
  sameLines(node, style, judge.el) &&
  boxOnly(node, style, ctx) &&
  clearOf(node, style, judge, ctx)
    ? true
    : null;

const edged = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  { ctx, still }: { ctx: RuleContext; still: boolean }
): boolean => {
  const { text } = judge;

  if (judge.floor !== null && sunkUnder(node, judge.floor)) {
    return false;
  }

  const [top = 0, right = 0, bottom = 0, left = 0] = SIDES.map((side) =>
    rimOf(style, side)
  );
  const inked = lazy(() => still && inkOver(judge.el, text));
  const strips = piecesOf(node, style, ctx).flatMap((box) => [
    ...topRims(node, style, box, top),
    new DOMRect(box.right - right, box.top, right, box.height),
    new DOMRect(box.left, box.bottom - bottom, box.width, bottom),
    new DOMRect(box.left, box.top, left, box.height),
  ]);

  return (
    strips.some(
      (strip) =>
        strip.width > 0 &&
        strip.height > 0 &&
        intersects(strip, text) &&
        (!inked() || inkOver(judge.el, strip))
    ) && !paintsAbove(node, judge.el)
  );
};

const rimHolds = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  ctx: RuleContext
): boolean => {
  const behind = veiledHolds(node, judge, ctx);

  return (
    (behind !== null && behind !== judge.fails) ||
    toneHolds(node, style, judge) === true
  );
};

const drawnBeside = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  {
    ctx,
    shadow,
    spill,
    still,
  }: {
    ctx: RuleContext;
    shadow: boolean;
    spill: Parameters<Harmless>[4];
    still: boolean;
  }
): boolean | null => {
  if (isGauge(node) || drawnNatively(node, style)) {
    return false;
  }

  if (!shadow) {
    return edged(node, style, judge, { ctx, still }) &&
      !rimHolds(node, style, judge, ctx)
      ? false
      : null;
  }

  if (!outlines(style) || focusRing(node)) {
    return null;
  }

  if (spill !== undefined) {
    return false;
  }

  const sunk =
    style.position !== "static" &&
    judge.floor !== null &&
    sunkUnder(node, judge.floor);

  if (!sunk && ringed(node, style, judge.text, ctx)) {
    return false;
  }

  return visibleShadow(style.boxShadow) || halosAt(node, ctx).length > 0
    ? null
    : true;
};

const underGroup = (node: Element, judge: Judge): boolean =>
  judge.group !== null &&
  judge.group !== undefined &&
  holdsFlat(judge.group, node) &&
  !paintsAbove(node, judge.el);

const floored = (node: Element, judge: Judge): boolean =>
  judge.floor !== null &&
  sunkUnder(node, judge.floor) &&
  !paintsAbove(node, judge.el);

const pinnedOver = (floor: Element | null, node: Element): boolean => {
  for (
    let at = floor;
    at !== null && !holdsFlat(at, node);
    at = flatParentOf(at)
  ) {
    const { position } = styleAt(at);

    if (position === "fixed" || position === "sticky") {
      return true;
    }
  }

  return false;
};

const underFloor = (node: Element, judge: Judge, plain: boolean): boolean =>
  !(plain && tagOf(node) === "svg") &&
  floored(node, judge) &&
  (!judge.fails || pinnedOver(judge.floor, node));

const behindHider = (
  node: Element,
  judge: Judge,
  plain: boolean,
  ctx: RuleContext
): boolean => {
  if (insideHider(node, judge, ctx)) {
    return true;
  }

  if (judge.fails && plain && hides(node, judge, ctx)) {
    HIDDEN.by ||= hidesAlways(node, judge, ctx);

    return true;
  }

  return false;
};

const weighs = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  { tint, ...beside }: Omit<Beside, "murky"> & { tint: Tinted }
): boolean => {
  const murky = tint === "murky";
  const { at, away, shadow } = beside;
  const holds =
    tint === "held" || besideHolds(node, style, judge, { ...beside, murky });

  return (
    holds &&
    (tint === "apart" ||
      tint === "held" ||
      away ||
      (tint === "blank" && !shadow && pseudoFree(node)) ||
      pileHolds(
        node,
        style,
        at === undefined ? judge : { ...judge, pile: newPile() },
        { ...beside, murky }
      ))
  );
};

const OPEN = 1e6;

type Lane = { from: number; to: number };

type Berth = {
  across: boolean;
  port: [number, number];
  spans: readonly Lane[];
  text: DOMRect;
};

type Berthed = { berth: Berth | null; loops: boolean; track: Element };

type Way = Berth & { loops: boolean; spots: DOMRect[]; track: Element };

const newWays = (): Map<Element, Berthed[]> => new Map();

const wordsOf = (el: Element): Text | null =>
  [...el.childNodes].find(
    (node): node is Text =>
      node instanceof Text && (node.nodeValue ?? "").trim() !== ""
  ) ?? null;

const spotIn = (
  { ahead, behind }: Path,
  text: DOMRect,
  clips: readonly Element[]
): Berth | null => {
  const across = Math.abs(ahead.x - behind.x) >= Math.abs(ahead.y - behind.y);
  const drop = across ? ahead.y - behind.y : ahead.x - behind.x;
  const [low, high] = portOf(
    clips,
    new DOMRect(-OPEN, -OPEN, 2 * OPEN, 2 * OPEN),
    across
  );
  const at = across ? text.left : text.top;
  const size = across ? text.width : text.height;
  const piece =
    size > high - low ? Math.min(text.width, text.height, high - low) : size;
  const shifts = across ? [behind.x, ahead.x] : [behind.y, ahead.y];
  const middle = (low + high - piece) / 2;

  if (
    Math.abs(drop) > EDGE ||
    low === -OPEN ||
    high === OPEN ||
    middle < at + Math.min(...shifts) ||
    middle > at + Math.max(...shifts) + size - piece
  ) {
    return null;
  }

  return {
    across,
    port: [low, high],
    spans: [{ from: middle, to: middle + piece }],
    text,
  };
};

const roomIn = (el: Element, across: boolean): number => {
  const style = getComputedStyle(el);

  return SCROLLING.has(across ? style.overflowX : style.overflowY)
    ? Math.max(
        0,
        across
          ? el.scrollWidth - el.clientWidth
          : el.scrollHeight - el.clientHeight
      )
    : 0;
};

const shiftsIn = (
  scroller: Element,
  range: number,
  across: boolean
): [number, number] => {
  if (!across) {
    return [scroller.scrollTop - range, scroller.scrollTop];
  }

  return getComputedStyle(scroller).direction === "rtl"
    ? [scroller.scrollLeft, scroller.scrollLeft + range]
    : [scroller.scrollLeft - range, scroller.scrollLeft];
};

const flowsBack = (scroller: Element, across: boolean): boolean => {
  const { display, flexDirection, scrollSnapType, writingMode } =
    getComputedStyle(scroller);
  const snapped = across ? /\b(?:x|inline|both)\b/u : /\b(?:y|block|both)\b/u;

  return (
    writingMode !== "horizontal-tb" ||
    (display.includes("flex") && hasSuffix(flexDirection, "reverse")) ||
    (scrollSnapType.includes("mandatory") && snapped.test(scrollSnapType)) ||
    !upright(scroller)
  );
};

const LINE = 1.5;

const laidIn = (text: DOMRect, { from, to }: Lane, across: boolean): DOMRect =>
  across
    ? new DOMRect(from, text.top, to - from, text.height)
    : new DOMRect(text.left, from, text.width, to - from);

const scrolledSpot = (
  scroller: Element,
  text: DOMRect,
  line: number,
  clips: readonly Element[]
): (Berth & { next: DOMRect }) | null => {
  const [x, y] = [roomIn(scroller, true), roomIn(scroller, false)];
  const across = x > EDGE;

  if (across === y > EDGE || flowsBack(scroller, across)) {
    return null;
  }

  const port = portOf(clips, scroller.getBoundingClientRect(), across);
  const [low, high] = port;
  const { from: at, to: end } = spanOf(text, across);
  const long = end - at > high - low + EDGE;
  const size = long ? Math.min(line, high - low) : end - at;
  const [back, ahead] = shiftsIn(scroller, across ? x : y, across);
  const spans = (long ? [at, end - size] : [at]).map((start) => {
    const from = Math.min(
      Math.max((low + high - size) / 2, start + back),
      start + ahead
    );

    return { from, to: from + size };
  });
  const [span] = spans;

  if (
    span === undefined ||
    spans.some(({ from, to }) => from < low - EDGE || to > high + EDGE)
  ) {
    return null;
  }

  return {
    across,
    next: laidIn(text, long ? { from: low, to: high } : span, across),
    port,
    spans,
    text,
  };
};

const loopBerth = (
  el: Element,
  track: Element,
  drift: Parameters<typeof streamOf>[0],
  clips: readonly Element[],
  ctx: RuleContext
): Berth | null => {
  const text = textExtent(el);
  const words = { node: wordsOf(el), rect: text, sized: true };
  const root = clips.find((at) => {
    const { overflowX, overflowY } = getComputedStyle(at);

    return CLIPPING.has(overflowX) || CLIPPING.has(overflowY);
  });

  return root === undefined || !upright(track)
    ? null
    : spotIn(streamOf(drift, words, root, ctx), text, clips);
};

const berthsFrom = (el: Element, ctx: RuleContext): Berthed[] => {
  const chain: Element[] = [];
  const stages: Berthed[] = [];
  const doc = el.ownerDocument;
  const [html, body] = [DOC.documentElement(doc), DOC.body(doc)];

  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    chain.push(at);
  }

  const line = leadingNumber(getComputedStyle(el).fontSize) * LINE;
  let text: DOMRect | null = null;

  for (const [index, track] of indexed(chain)) {
    const drift = driftOf(track, ctx);
    const clips = chain.slice(index + 1);

    if (drift === "lost") {
      return stages;
    }

    if (roams(drift)) {
      return stages.length > 0
        ? stages
        : [
            {
              berth: loopBerth(el, track, drift, clips, ctx),
              loops: true,
              track,
            },
          ];
    }

    if (track === body || track === html || pinsAt(getComputedStyle(track))) {
      return stages;
    }

    if (roomIn(track, true) + roomIn(track, false) > EDGE) {
      const berth = scrolledSpot(track, text ?? textExtent(el), line, clips);

      stages.push({ berth, loops: false, track });

      if (berth === null) {
        return stages;
      }

      text = berth.next;
    }
  }

  return stages;
};

const wayFrom = (stages: readonly Berthed[], rect: DOMRect): Way | null => {
  const berths = stages.flatMap(({ berth, loops, track }) =>
    berth === null ? [] : [{ ...berth, loops, track }]
  );
  const main = berths.findLast((berth) => hugs(berth, rect)) ?? berths.at(-1);

  if (main === undefined || berths.length < stages.length) {
    return null;
  }

  const { across, text } = main;
  const cross = berths.findLast((berth) => berth.across !== across)?.spans ?? [
    spanOf(text, !across),
  ];

  return {
    ...main,
    spots: main.spans.flatMap((span) =>
      cross.map((side) => laidIn(laidIn(text, span, across), side, !across))
    ),
  };
};

const wayAround = (
  el: Element,
  node: Element,
  rect: DOMRect,
  ctx: RuleContext
): Way | null => {
  const ways = ctx.slice("contrast:ways", newWays);
  let stages = ways.get(el);

  if (stages === undefined) {
    stages = berthsFrom(el, ctx);
    ways.set(el, stages);
  }

  return wayFrom(
    stages.filter(({ track }) => !holdsFlat(track, node)),
    rect
  );
};

const wayOf = (el: Element, node: Element, ctx: RuleContext): Way | null =>
  holdsFlat(node, el) ? null : wayAround(el, node, rectOf(node, ctx), ctx);

const leftBehind = (node: Element, judge: Judge, ctx: RuleContext): boolean => {
  const way = wayOf(judge.el, node, ctx);

  if (
    way === null ||
    !atEdge(way, rectOf(node, ctx)) ||
    !paintsAbove(node, judge.el)
  ) {
    return false;
  }

  for (
    let at: Element | null = node;
    at !== null && !holdsFlat(at, judge.el);
    at = flatParentOf(at)
  ) {
    if (pinsAt(styleAt(at))) {
      return false;
    }
  }

  return resting(node, judge.el);
};

const filterAround = (node: Element, el: Element): string | null => {
  const filters: string[] = [];

  for (
    let at: Element | null = node;
    at !== null && !holdsFlat(at, el);
    at = flatParentOf(at)
  ) {
    const { filter } = getComputedStyle(at);

    if (!inertFilter(filter)) {
      filters.push(filter);
    }
  }

  return filters.length === 1 ? (filters[0] ?? null) : null;
};

const reachingSpill = (
  node: Element,
  style: CSSStyleDeclaration,
  cast: Parameters<Harmless>[4],
  place: { at: DOMRect | undefined; el: Element; text: DOMRect },
  ctx: RuleContext
): Parameters<Harmless>[4] => {
  if (
    !cast ||
    cast.length === 0 ||
    (node.namespaceURI === SVG_NS && tagOf(node) !== "svg") ||
    outlines(style) ||
    visibleShadow(style.boxShadow) ||
    visibleShadow(style.textShadow) ||
    node.scrollWidth > node.clientWidth ||
    intersects(rectOf(node, ctx), place.text)
  ) {
    return cast;
  }

  const drops = filterDrops(filterAround(node, place.el) ?? "none");
  const caps =
    drops?.length === cast.length
      ? capsFor(node, style, place, ctx)(drops)
      : null;

  return caps === null
    ? cast
    : castFaded(cast, caps).filter((tone) => tone.a > 0);
};

const castsWithText = (
  node: Element,
  { el, floor }: Pick<Judge, "el" | "floor">,
  ctx: RuleContext
): boolean => {
  if (floor === null) {
    return false;
  }

  for (let at: Element | null = node; at; at = flatParentOf(at)) {
    const layer = readLayer(at, ctx);

    if (
      !inertFilter(layer.style.filter) &&
      !(holdsFlat(at, el) && holdsFlat(at, floor) && dropTones(layer) !== null)
    ) {
      return false;
    }
  }

  return true;
};

const endsUnder = (
  node: Element,
  judge: Judge,
  ctx: RuleContext
): DOMRect | null => {
  const way = wayOf(judge.el, node, ctx);

  return way !== null && !way.loops && paintsAbove(node, judge.el)
    ? (way.spots.find((spot) => intersects(rectOf(node, ctx), spot)) ?? null)
    : null;
};

const outOfPicture = (
  node: Element,
  judge: Judge,
  { ctx, plain, still }: { ctx: RuleContext; plain: boolean; still: boolean }
): boolean =>
  underFloor(node, judge, plain) ||
  behindHider(node, judge, plain, ctx) ||
  (plain && still && leftBehind(node, judge, ctx));

const judgeFor = (
  node: Element,
  whole: Judge,
  at: DOMRect | undefined
): Judge => {
  const placed = at === undefined ? whole : { ...whole, text: at };

  return placed.inner && holdsFlat(placed.inner.scope, node)
    ? { ...placed, buried: true, floor: placed.inner.floor }
    : placed;
};

const glassesPast = (
  node: Element,
  { el, text }: Judge,
  ctx: RuleContext
): number => {
  let count = 0;

  for (
    let root = rootAbove(node);
    root !== null;
    root = rootAbove(flatParentOf(root))
  ) {
    count += glassesOver(root, text, ctx).filter(
      (sheet) =>
        sheet !== node &&
        !holdsFlat(sheet, node) &&
        (holdsFlat(sheet, el)
          ? !paintsAbove(node, el)
          : paintsAbove(sheet, node) && !paintsAbove(sheet, el))
    ).length;
  }

  return count;
};

const glassTwice = (
  node: Element,
  style: CSSStyleDeclaration,
  { el }: Judge
): boolean => {
  const group = groupAbove(node);

  return (
    group !== null &&
    !holdsFlat(group, el) &&
    underRoot(glassy(style) ? flatParentOf(node) : node) !== null
  );
};

const lapsOf = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  { ctx, plain }: { ctx: RuleContext; plain: boolean }
): number | null => {
  if (plain && (glassy(style) || pseudoGlass(node))) {
    return glassTwice(node, style, judge) ? null : 1;
  }

  return !plain || (flatFill(node, style)?.a ?? 0) < 1
    ? 2 ** glassesPast(node, judge, ctx)
    : 1;
};

const besideLens = (
  lens: Element,
  judge: Judge,
  ctx: RuleContext
): readonly Rgba[] | null => {
  const above = paintsAbove(lens, judge.el);
  const laid = above ? [] : tintsOver(lens, judge, ctx);
  const others = [...(judge.pile?.panes ?? [])].flatMap(([node, kinds]) =>
    node === lens ? [] : [...kinds.values()].map((pane) => pane())
  );

  return others.includes(null)
    ? null
    : [
        ...(above ? [judge.fg] : []),
        ...laid.map(({ bg }) => bg),
        ...others.flatMap((tones) => tones ?? []),
      ];
};

const viewsOf = (judge: Judge, ctx: RuleContext): readonly Rgba[] =>
  (cloakOver(judge, ctx).views ?? []).flatMap(({ back, ink }) => [back, ink]);

const lensesKeep = (judge: Judge, ctx: RuleContext): boolean =>
  judge.base().a >= 1 &&
  [...(judge.pile?.lenses ?? [])].every(([lens, filter]) => {
    const tones = besideLens(lens, judge, ctx);

    return (
      tones !== null &&
      lensKeeps(filter, [judge.base(), ...tones, ...viewsOf(judge, ctx)])
    );
  });

const relitBy = (
  node: Element,
  { backdropFilter }: CSSStyleDeclaration,
  judge: Judge,
  ctx: RuleContext
): Judge | null => {
  const { fails, pile } = judge;
  const base = judge.base();

  if (
    pile?.lenses.size !== 1 ||
    !pile.lenses.has(node) ||
    base.a < 1 ||
    besideLens(node, judge, ctx)?.length !== 0 ||
    viewsOf(judge, ctx).length > 0
  ) {
    return null;
  }

  const bent = lensed(backdropFilter, base);

  if (bent === null || (fails && !nearly(bent, base))) {
    return null;
  }

  return { ...judge, base: () => bent };
};

const underLenses = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  { tint, ...beside }: Omit<Beside, "murky"> & { tint: Tinted }
): Judge | null => {
  const { ctx } = beside;
  const placed = { ...judge, pile: judge.pile ?? newPile() };
  const { lenses, panes } = placed.pile;
  const kind = kindOf({ ...beside, murky: false });

  if (kind === "box" && tint !== "held" && !onlyBlurs(style.backdropFilter)) {
    lenses.set(node, style.backdropFilter);
  }

  const kinds = panes.get(node) ?? new Map<Kind, PaneTones>();

  kinds.set(kind, () =>
    tint === "apart" || tint === "held"
      ? null
      : (coatFor(
          node,
          style,
          judge,
          beside,
          kind === "box" ? foreOf(node, judge.text, ctx).coat : NO_FORE.coat
        )?.flat() ?? null)
  );

  panes.set(node, kinds);

  return lenses.size === 0 || lensesKeep(placed, ctx)
    ? judge
    : relitBy(node, style, placed, ctx);
};

const evenUnder = (
  lens: Element,
  { backdropFilter }: CSSStyleDeclaration,
  judge: Judge,
  ctx: RuleContext
): boolean => {
  const blur = reachBlur(backdropFilter);

  if (blur === 0 || paintsAbove(lens, judge.el)) {
    return true;
  }

  const box = blurBox(lens, blur, judge.text, { ctx, rim: 0 });

  for (
    let at: Element | null = flatParentOf(lens);
    at !== null && !contains(rectOf(at, ctx), box);
    at = flatParentOf(at)
  ) {
    const { bg, contents, image } = readLayer(at, ctx);

    if (!contents && (bg.a > 0 || image !== null)) {
      return false;
    }
  }

  const harmless: Harmless = (node, _style, shadow, away) =>
    away ||
    node === judge.el ||
    paintsAbove(node, lens) ||
    (!shadow && contains(fillOf(node, ctx), box));

  return !mightBeCovered(lens, box, ctx, [], harmless, true);
};

const throughGlass = (
  node: Element,
  style: CSSStyleDeclaration,
  given: Judge,
  beside: Omit<Beside, "murky"> & { tint: Tinted }
): Judge | null => {
  const { away, ctx, shadow, spill, tint } = beside;
  const plain = !shadow && spill === undefined && tint !== "held";
  const judge = away ? given : underLenses(node, style, given, beside);

  return judge === null ||
    (plain && !away && !evenUnder(node, style, judge, ctx))
    ? null
    : judge;
};

const groundTone = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  ctx: RuleContext
): Rgba | null => {
  const box = paintedBox(fillOf(node, ctx), style);
  const fill = flatFill(node, style);

  return fill?.a === 1 &&
    box !== null &&
    solidStep(style) &&
    !RADII.some((side) => style[side].includes("%")) &&
    insideRound(box, style, judge.text) &&
    !paintsAbove(node, judge.el) &&
    holdsCover(node, judge.text) &&
    CHAIN.every(
      (item) =>
        paintless(readLayer(item, ctx)) ||
        onCanvas(item, ctx) ||
        (holdsFlat(item, node) && paintsBefore(item, node)) ||
        paintsAbove(node, item)
    ) &&
    tintsOver(node, judge, ctx).length === 0
    ? fill
    : null;
};

const noteGround = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  {
    ctx,
    plain,
    still,
    tint,
  }: { ctx: RuleContext; plain: boolean; still: boolean; tint: Tinted }
): true => {
  if (judge.fails && tint !== "apart") {
    const tone = plain && still ? groundTone(node, style, judge, ctx) : null;

    if (tone === null) {
      LAST.strays.add(node);
    } else if (LAST.ground === null || paintsAbove(node, LAST.ground.node)) {
      LAST.ground = { node, tone };
    }
  }

  return true;
};

const heldBeside = (
  node: Element,
  style: CSSStyleDeclaration,
  given: Judge,
  { at, away, ctx, shadow, spill }: Omit<Beside, "murky">
): boolean => {
  const plain = !shadow && spill === undefined;
  const still = at === undefined;
  const known =
    drawnBeside(node, style, given, { ctx, shadow, spill, still }) ??
    runApart(node, style, given, { ctx, plain, still });

  if (known !== null) {
    return known;
  }

  if (outOfPicture(node, given, { ctx, plain, still })) {
    return true;
  }

  const clear = plain && still && clearOf(node, style, given, ctx);
  const tint = clear ? "apart" : underTint(node, style, given, { ctx, plain });

  if (tint !== "held" && screened(node, given, { ctx, plain })) {
    return true;
  }

  const judge = clear
    ? given
    : throughGlass(node, style, given, { at, away, ctx, shadow, spill, tint });

  if (judge === null) {
    return false;
  }

  const counts = tint !== "apart" && tint !== "held";
  const laps = counts ? lapsOf(node, style, judge, { ctx, plain }) : 1;

  if (laps === null) {
    return false;
  }

  const held = weighs(node, style, judge, {
    laps,
    at,
    away,
    ctx,
    shadow,
    spill,
    tint,
  });

  LAST.tinted ||= held && judge.fails && !UNTINTED.has(tint);

  return held && noteGround(node, style, judge, { ctx, plain, still, tint });
};

const clearGlass = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  ctx: RuleContext
): boolean =>
  glassy(style) &&
  onlyBlurs(style.backdropFilter) &&
  emptyBox(node, style, judge.text, ctx);

const nothingBeside = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  ctx: RuleContext
): boolean =>
  emptyShell(node, style, judge.text, ctx) ||
  hazeHolds(node, style, judge, ctx);

const holdsBeside = (whole: Judge, ctx: RuleContext): Harmless => {
  const holds: Harmless = (node, style, shadow, away, cast, at) => {
    const judge = judgeFor(node, whole, at);

    if (underGroup(node, judge)) {
      return false;
    }

    if (cast !== undefined && castsWithText(node, judge, ctx)) {
      return true;
    }

    const spill = shadow
      ? cast
      : reachingSpill(
          node,
          style,
          cast,
          { at, el: judge.el, text: judge.text },
          ctx
        );
    const plain = !shadow && spill === undefined;

    if (
      spill?.length === 0 ||
      (plain && nothingBeside(node, style, judge, ctx))
    ) {
      return true;
    }

    if (plain && clearGlass(node, style, judge, ctx)) {
      return (
        away ||
        floored(node, judge) ||
        (!glassTwice(node, style, judge) && evenUnder(node, style, judge, ctx))
      );
    }

    const stop =
      away && plain && at === undefined ? endsUnder(node, judge, ctx) : null;

    return stop === null
      ? heldBeside(node, style, judge, { at, away, ctx, shadow, spill })
      : holds(node, style, shadow, false, cast, stop);
  };

  return holds;
};

const noted =
  (holds: Harmless): Harmless =>
  (node, ...rest) => {
    const held = holds(node, ...rest);

    if (!held) {
      LAST.blocker = node;
    }

    return held;
  };

const grownBy = (node: Element, { height, width }: DOMRect): number =>
  node instanceof HTMLElement && node.offsetWidth > 0 && node.offsetHeight > 0
    ? Math.max(1, width / node.offsetWidth, height / node.offsetHeight)
    : 1;

const insideRims = (
  node: Element,
  style: CSSStyleDeclaration,
  text: DOMRect,
  ctx: RuleContext
): boolean => {
  const level = uprightIn(node, ctx) || steadyBox(node);
  const frame = level ? null : frameOf(node);
  const box = level ? rectOf(node, ctx) : frame;
  const corners = rectCorners(text);
  const points = frame === null ? corners : intoFrame(frame, corners);
  const rect = rectOf(node, ctx);
  const [x, y] = level ? [rect.x, rect.y] : [0, 0];
  const grown = level ? grownBy(node, rect) : 1;
  const [top = 0, right = 0, bottom = 0, left = 0] = SIDES.map(
    (side) => rimOf(style, side) * grown
  );

  return (
    box !== null &&
    points !== null &&
    node.getClientRects().length === 1 &&
    points.every(
      ([px, py]) =>
        px >= x + left &&
        px <= x + box.width - right &&
        py >= y + top &&
        py <= y + box.height - bottom
    )
  );
};

const endless = (animation: Animation): boolean =>
  stirring(animation) &&
  (scrubbed(animation) || !Number.isFinite(leftOf(animation)));

const newLoops = (): Map<Element, Animation[]> => new Map();

const loopsOf = (el: Element, ctx: RuleContext): readonly Animation[] => {
  const known = ctx.slice("contrast:loops", newLoops);
  let loops = known.get(el);

  if (loops === undefined) {
    loops = playingOn(el).filter(endless);

    known.set(el, loops);
  }

  return loops;
};

const SWAYS: ReadonlySet<string> = new Set([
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

const fadesOrMoves = ({ effect }: Animation): boolean =>
  effect instanceof KeyframeEffect &&
  effect
    .getKeyframes()
    .every((keys) => Object.keys(keys).every((key) => SWAYS.has(key)));

const fadesOrCasts = ({ effect }: Animation): boolean =>
  effect instanceof KeyframeEffect &&
  effect
    .getKeyframes()
    .every((keys) =>
      Object.keys(keys).every((key) => key === "boxShadow" || SWAYS.has(key))
    );

const fades = ({ effect }: Animation): boolean =>
  !(effect instanceof KeyframeEffect) ||
  effect.getKeyframes().some((keys) => keys.opacity !== undefined);

const peakAt = (opacity: number, loops: readonly Animation[]): number =>
  Math.max(
    opacity,
    ...loops
      .filter(fades)
      .flatMap(({ effect }) =>
        effect instanceof KeyframeEffect ? (valuesOf(effect) ?? 1) : 1
      )
  );

type Show = {
  alpha: number;
  plain: boolean;
  soft: boolean;
  swings: boolean;
  tinted: boolean;
};

const newShows = (): Map<Element, Show> => new Map();

const SOFT_ONLY = /^(?:(?:blur|drop-shadow)\((?:[^()]|\([^()]*\))*\)\s*)+$/u;

const showAt = (at: Element, ctx: RuleContext): Show => {
  const known = ctx.slice("contrast:shows", newShows);
  let show = known.get(at);

  if (show === undefined) {
    const style = getComputedStyle(at);
    const loops = loopsOf(at, ctx);

    show = {
      alpha: peakAt(Number(style.opacity), loops),
      plain:
        style.mixBlendMode === "normal" &&
        (style.filter === "none" || BLUR_ONLY.test(style.filter)) &&
        loops.every(fadesOrCasts),
      soft:
        style.mixBlendMode === "normal" &&
        (style.filter === "none" || SOFT_ONLY.test(style.filter)) &&
        loops.every(fadesOrCasts),
      swings: loops.some((loop) => fades(loop) || !fadesOrMoves(loop)),
      tinted: !loops.every(fadesOrCasts),
    };

    known.set(at, show);
  }

  return show;
};

const showOf = (node: Element, el: Element, ctx: RuleContext): Show => {
  const show: Show = {
    alpha: 1,
    plain: true,
    soft: true,
    swings: false,
    tinted: false,
  };

  for (
    let at: Element | null = node;
    at !== null && !holdsFlat(at, el);
    at = flatParentOf(at)
  ) {
    const step = showAt(at, ctx);

    show.alpha *= step.alpha;
    show.plain &&= step.plain;
    show.soft &&= step.soft;
    show.swings ||= step.swings;
    show.tinted ||= step.tinted;
  }

  return show;
};

const alphaIn = (tones: readonly Rgba[]): number =>
  Math.max(0, ...tones.map(({ a }) => a));

type Ground = {
  bg: ReturnType<typeof parseColor>;
  borders: Rgba[] | null;
  glass: boolean;
  paints: boolean;
};

const newGrounds = (): Map<Element, Ground> => new Map();

const groundAt = (
  node: Element,
  style: CSSStyleDeclaration,
  ctx: RuleContext
): Ground => {
  const known = ctx.slice("contrast:grounds", newGrounds);
  let ground = known.get(node);

  if (ground === undefined) {
    ground = {
      bg: parseColor(style.backgroundColor),
      borders: borderTones(style),
      glass: frosted(style.backdropFilter),
      paints: paintsBox(style),
    };

    known.set(node, ground);
  }

  return ground;
};

const boxCoat = (
  node: Element,
  style: CSSStyleDeclaration,
  text: DOMRect,
  ctx: RuleContext
): Coat | null => {
  const { bg, borders, glass, paints } = groundAt(node, style, ctx);

  if (MEDIA_TAGS.has(tagOf(node)) || glass || inkOver(node, text)) {
    return null;
  }

  if (!paints || !touches(node, style, text, ctx)) {
    return [];
  }

  const tops =
    (style.filter === "none" ? topsOf(node, style, text, ctx) : null) ??
    paintCoat(style)?.slice(1, -1).flat() ??
    null;

  return bg === null || borders === null || tops === null
    ? null
    : [
        tonesIn(bg),
        tops,
        ...(style.filter === "none" && insideRims(node, style, text, ctx)
          ? []
          : [borders]),
      ];
};

const newForeLoops = (): Map<Element, ReadonlyMap<string, Animation[]>> =>
  new Map();

const foreLoops = (
  node: Element,
  ctx: RuleContext
): ReadonlyMap<string, Animation[]> => {
  const known = ctx.slice("contrast:fore-loops", newForeLoops);
  let loops = known.get(node);

  if (loops === undefined) {
    const found = new Map<string, Animation[]>();

    for (const animation of Element.prototype.getAnimations.call(node, {
      subtree: true,
    })) {
      const { effect } = animation;

      if (
        effect instanceof KeyframeEffect &&
        effect.target === node &&
        effect.pseudoElement !== null &&
        (fades(animation) || !fadesOrMoves(animation)) &&
        endless(animation) &&
        !leavesHost(
          node,
          getComputedStyle(node, effect.pseudoElement),
          effect.pseudoElement === "::after" ? "::after" : "::before"
        )
      ) {
        found.set(effect.pseudoElement, [
          ...(found.get(effect.pseudoElement) ?? []),
          animation,
        ]);
      }
    }

    loops = found;
    known.set(node, loops);
  }

  return loops;
};

type Fore = { aside: boolean; coat: Coat | null; swings: boolean };

const NO_FORE: Fore = { aside: false, coat: [], swings: false };

const showsBeside = (style: CSSStyleDeclaration): boolean =>
  !NO_CONTENT.has(style.content) &&
  style.display !== "none" &&
  style.position !== "absolute" &&
  style.position !== "fixed" &&
  style.visibility === "visible" &&
  !collapsed(style) &&
  (paintsBox(style) || (drawsContent(style) && !arriving(style)));

const standsOver = (
  node: Element,
  pseudo: (typeof PSEUDOS)[number],
  text: DOMRect
): boolean => {
  const style = getComputedStyle(node, pseudo);

  return (
    showsBeside(style) &&
    besideRects(node, pseudo, style, true).some((rect) =>
      intersects(rect, text)
    )
  );
};

const paintsNear = (node: Element, text: DOMRect): boolean =>
  PSEUDOS.some((pseudo) => standsOver(node, pseudo, text)) ||
  pseudoHalos(node).some((halo) =>
    haloBounds(halo).some((rect) => intersects(rect, text))
  );

const fillTones = ({ color, style }: Fill): readonly Rgba[] | null => {
  if (color !== null) {
    return [color];
  }

  const tones = style === null ? null : paintTones(style);

  return (
    tones?.map((tone) => fadeBy(tone, Number(style?.opacity ?? 1))) ?? null
  );
};

const sheetAt = (fill: Fill, text: DOMRect): readonly Rgba[] | null => {
  if (!intersects(fill.rect, text)) {
    return [];
  }

  if (fill.pulse !== null) {
    return fill.pulse(text, false)?.flat() ?? null;
  }

  const tones = fillTones(fill);

  return tones === null || fill.mode === "normal"
    ? tones
    : SHADES.map((shade) => fadeBy(shade, alphaIn(tones)));
};

const liesBare = (
  node: Element,
  { after, style }: Fill,
  el: Element,
  ctx: RuleContext
): boolean => {
  if (style === null || foreAbove(node, { last: after, style }, el)) {
    return false;
  }

  for (
    let at: Element | null = el;
    at !== null && !(holdsFlat(at, node) && isolates(at));
    at = flatParentOf(at)
  ) {
    const layer = readLayer(at, ctx);

    if (!evenTint(layer) || layer.bg.a > 0 || layer.opacity !== 1) {
      return false;
    }
  }

  return true;
};

const sinksFore = (
  node: Element,
  style: CSSStyleDeclaration,
  { el, text }: Judge,
  ctx: RuleContext
): boolean => {
  const { look } = readLayer(node, ctx);
  const met = (look?.fills ?? []).filter(({ rect }) => intersects(rect, text));

  return (
    met.length > 0 &&
    look?.aside !== true &&
    !groundAt(node, style, ctx).paints &&
    foreLoops(node, ctx).size === 0 &&
    met.every((fill) => liesBare(node, fill, el, ctx))
  );
};

const foreOf = (node: Element, text: DOMRect, ctx: RuleContext): Fore => {
  if (!mayHavePseudos(node, ctx) || pseudoFree(node)) {
    return NO_FORE;
  }

  const { look } = readLayer(node, ctx);
  const coat: (readonly Rgba[])[] = [];
  const loops = foreLoops(node, ctx);

  if (foreHazes(node, text)) {
    return { aside: false, coat: null, swings: loops.size > 0 };
  }

  for (const [name, animations] of loops) {
    const style = getComputedStyle(node, name);
    const peak = peakAt(Number(style.opacity), animations);
    const tones = animations.every(fadesOrMoves) ? paintTones(style) : null;

    coat.push((tones ?? SHADES).map((tone) => fadeBy(tone, peak)));
  }

  for (const fill of look?.fills ?? []) {
    const sheet = sheetAt(fill, text);

    if (sheet === null) {
      return { aside: false, coat: null, swings: loops.size > 0 };
    }

    if (sheet.length > 0) {
      coat.push(sheet);
    }
  }

  const near =
    look?.aside === true
      ? PSEUDOS.filter(
          (pseudo) => !loops.has(pseudo) && standsOver(node, pseudo, text)
        )
      : [];

  for (const pseudo of near) {
    const style = getComputedStyle(node, pseudo);
    const tones = drawsContent(style) ? SHADES : paintTones(style);

    if (tones === null || style.mixBlendMode !== "normal") {
      return { aside: false, coat: null, swings: loops.size > 0 };
    }

    coat.push(tones.map((tone) => fadeBy(tone, Number(style.opacity))));
  }

  return { aside: near.length > 0, coat, swings: loops.size > 0 };
};

const newHalos = (): Map<Element, Halo[]> => new Map();

const halosAt = (node: Element, ctx: RuleContext): readonly Halo[] => {
  const known = ctx.slice("contrast:halos", newHalos);
  let halos = known.get(node);

  if (halos === undefined) {
    halos = mayHavePseudos(node, ctx) ? pseudoHalos(node) : [];
    known.set(node, halos);
  }

  return halos;
};

const haloCoat = (
  node: Element,
  text: DOMRect,
  ctx: RuleContext
): Coat | null => {
  const sheets = halosAt(node, ctx).map((halo) => haloSheets(halo, [text]));

  return sheets.every((sheet) => sheet !== null) ? sheets.flat() : null;
};

const castCoat = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  { at, ctx }: Pick<Beside, "at" | "ctx">
): Coat | null => {
  const { el, text } = judge;
  const moving = pulsesOf(style, keysIn(loopsOf(node, ctx)));
  const capsOf = capsFor(node, style, { at, el, text }, ctx);
  const sheets = peaksOf(
    moving.length > 0 ? moving : stillPulse(style),
    moving.length > 0
      ? capsOf
      : (drops) => hairsOut(capsOf(drops), drops, shadowTones(style.boxShadow))
  );
  const inner = insetsAt(node, style, text, ctx);

  if (moving.length > 0) {
    return [...(sheets ?? [SHADES]), ...inner];
  }

  return (
    sheets && [
      ...sheets.filter((tones) => tones.some(({ a }) => a > 0)),
      ...inner,
    ]
  );
};

const coatFor = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  { at, ctx, shadow, spill }: Omit<Beside, "away" | "murky">,
  fore: Coat | null
): Coat | null => {
  if (spill !== undefined) {
    return spill === null ? null : [spill];
  }

  if (!shadow && tagOf(node) === "svg") {
    const ink = svgInk(node, style, judge.text, budgetOf(ctx));

    return ink === null || fore === null
      ? null
      : [
          ink.tones.map((tone) => ({
            ...tone,
            a: Math.min(1, (1 - ink.keep) / Number(style.opacity)),
          })),
          ...fore,
        ];
  }

  if (!shadow) {
    const box = boxCoat(node, style, judge.text, ctx);

    return box === null || fore === null ? null : [...box, ...fore];
  }

  const cast = castCoat(node, style, judge, { at, ctx });
  const halo = haloCoat(node, judge.text, ctx);

  return cast === null || halo === null ? null : [...cast, ...halo];
};

const kindOf = ({ shadow, spill }: Beside): Kind => {
  if (spill !== undefined) {
    return "spill";
  }

  return shadow ? "shadow" : "box";
};

const outOfSight = (
  node: Element,
  judge: Judge,
  above: boolean,
  spill: Beside["spill"]
): boolean =>
  (spill !== undefined && !castsOver(node, judge.el)) ||
  (!above &&
    ((judge.floor !== null &&
      (sunkUnder(node, judge.floor) || paintsBelow(node, judge.floor))) ||
      underLid(node, judge) ||
      !paintsBetween(node, judge.el, judge.floor)));

const partOf = (alpha: number, tones: readonly Rgba[]): Part => {
  const low = { a: 1, b: 1, g: 1, r: 1 };
  const high = { a: 1, b: 0, g: 0, r: 0 };

  for (const channel of CHANNELS) {
    for (const tone of tones) {
      low[channel] = Math.min(low[channel], tone[channel]);
      high[channel] = Math.max(high[channel], tone[channel]);
    }
  }

  return { alpha, high, low };
};

const seenIn = (coat: Coat): Rgba[][] =>
  coat
    .map((tones) => tones.filter(({ a }) => a > 0))
    .filter((tones) => tones.length > 0);

const hasSeveral = (
  node: Element,
  style: CSSStyleDeclaration,
  { ctx, shadow }: Beside,
  coat: Coat | null
): boolean =>
  (coat?.length ?? 0) > (!shadow && groundAt(node, style, ctx).paints ? 0 : 1);

const laidBy = (coat: Coat | null, show: Show, solid: boolean): Rgba[][] =>
  seenIn(coat === null || (show.tinted && !solid) ? [SHADES] : coat);

const clearIn = ({ plain, soft }: Show, solid: boolean): boolean =>
  solid ? soft : plain;

const sheetFrom = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  beside: Beside,
  { above, laid }: { above: boolean; laid: readonly Layer[] }
): Sheet | null => {
  const { ctx, laps = 1, spill } = beside;
  const show = showOf(node, judge.el, ctx);
  const fore =
    kindOf(beside) === "box" ? foreOf(node, judge.text, ctx) : NO_FORE;
  const coat = coatFor(node, style, judge, beside, fore.coat);
  const solid = spill !== undefined && spill !== null;

  if (coat === null && show.alpha >= 1) {
    return null;
  }

  const strength = solid ? 1 : show.alpha;
  const layers = laidBy(coat, show, solid);

  if (layers.length === 0 || strength === 0) {
    return null;
  }

  const fade = fadeThrough(laid);
  const known = coat !== null && clearIn(show, solid) && fade !== null;

  return {
    above,
    fade: fade ?? laid.reduce((left, layer) => left * layer.opacity, 1),
    parts: layers.map((tones) =>
      partOf(
        1 - (1 - strength * alphaIn(tones)) ** laps,
        known ? tones.map((tone) => through(laid, { ...tone, a: 1 })) : SHADES
      )
    ),
    several:
      fore.aside ||
      hasSeveral(node, style, beside, beside.shadow ? coat : fore.coat),
    swings: ((show.swings || fore.swings) && !solid) || laps > 1,
  };
};

const sheetOf = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  beside: Beside
): Sheet | null => {
  const { ctx, spill } = beside;
  const atop = paintsAbove(node, judge.el);
  const sunk =
    atop &&
    kindOf(beside) === "box" &&
    mayHavePseudos(node, ctx) &&
    sinksFore(node, style, judge, ctx);

  if (!sunk && outOfSight(node, judge, atop, spill)) {
    return null;
  }

  return sheetFrom(node, style, judge, beside, {
    above: atop && !sunk,
    laid: atop ? [] : tintsOver(node, judge, ctx),
  });
};

const newLaid = (): Laid => ({
  clear: 1,
  high: { a: 1, b: 0, g: 0, r: 0 },
  low: { a: 1, b: 1, g: 1, r: 1 },
  parts: [],
});

const newPile = (): Pile => ({
  backs: newLaid(),
  fade: 1,
  lenses: new Map(),
  lids: newLaid(),
  panes: new Map(),
  seen: new Map(),
  sheets: 0,
});

const mixIn = (laid: Laid, parts: readonly Part[]): void => {
  for (const part of parts) {
    laid.parts.push(part);
    laid.clear *= 1 - part.alpha;

    for (const channel of CHANNELS) {
      laid.low[channel] = Math.min(laid.low[channel], part.low[channel]);
      laid.high[channel] = Math.max(laid.high[channel], part.high[channel]);
    }
  }
};

const mixedOver = (
  [dark, light]: readonly [Rgba, Rgba],
  { clear, high, low }: Laid
): [Rgba, Rgba] => {
  const from = { ...dark };
  const to = { ...light };

  for (const channel of CHANNELS) {
    from[channel] += (1 - clear) * Math.min(0, low[channel] - from[channel]);
    to[channel] += (1 - clear) * Math.max(0, high[channel] - to[channel]);
  }

  return [from, to];
};

const pulledTo = (
  from: Rgba,
  parts: readonly Part[],
  end: "high" | "low"
): Rgba => {
  const seen = { ...from };
  const way = end === "low" ? -1 : 1;

  for (const channel of CHANNELS) {
    const pulls = parts
      .map((part) => ({ alpha: part.alpha, tone: part[end][channel] }))
      .toSorted((one, other) => way * (one.tone - other.tone));

    for (const { alpha, tone } of pulls) {
      if (way * (tone - seen[channel]) > 0) {
        seen[channel] += alpha * (tone - seen[channel]);
      }
    }
  }

  return seen;
};

const stackedOver = (
  [dark, light]: readonly [Rgba, Rgba],
  { parts }: Laid
): [Rgba, Rgba] => [
  pulledTo(dark, parts, "low"),
  pulledTo(light, parts, "high"),
];

const heldBy = (
  spread: typeof mixedOver,
  base: Rgba,
  fg: Rgba,
  { backs, fade, lids }: Pile,
  need: number
): boolean | null => {
  const beneath = spread([base, base], backs);
  const ink = fadeBy(fg, fade);

  return holdsAll(
    spread([onto(ink, beneath[0]), onto(ink, beneath[1])], lids),
    spread(beneath, lids),
    need
  );
};

const coveredBy = (ink: Rgba, colors: readonly Rgba[]): Rgba => {
  let seen = ink;

  for (const color of colors.toReversed()) {
    seen = onto(color, seen);
  }

  return seen;
};

const SAME_TONE = 0.004;

const nearly = (one: Rgba, other: Rgba): boolean =>
  CHANNELS.every(
    (channel) => Math.abs(one[channel] - other[channel]) <= SAME_TONE
  );

const composedAs = (
  chain: Element[],
  fg: Rgba,
  walked: Walked,
  ctx: RuleContext
): Sight[] => {
  const text = { ...TEXT_MIX };
  const back = { ...BACK_MIX };
  const canvas = canvasColor(ctx);
  const views = (layeredOf(walked) ?? []).map((variant) => {
    const view = compose(chain, fg, canvas, ctx, variant);

    return { back: view.bg, ink: view.fg };
  });

  Object.assign(TEXT_MIX, text);
  Object.assign(BACK_MIX, back);

  return views;
};

const inksOver = (
  fg: Rgba,
  fade: number,
  { maybe, over: overlays }: Walked
): Rgba[] => {
  const unsure = maybe.filter(({ above }) => above).map(({ color }) => color);
  const ink = { ...fg, a: 1 };

  return [[], ...unsure.map((color) => [color]), unsure].map((extra) => ({
    ...coveredBy(ink, [...overlays.map(({ color }) => color), ...extra]),
    a: fade * fg.a,
  }));
};

const coversOver = ({ maybe, over: overlays }: Walked): Rgba[] =>
  [...overlays, ...maybe.filter(({ above }) => above)].map(
    ({ color }) => color
  );

const coverStrength = (
  { maybe, tints: laid }: Walked,
  covers: readonly Rgba[]
): number =>
  laid.some(({ slot }) => slot === null) ||
  maybe.some(({ above, grain }) => above && grain === true)
    ? 1
    : 1 - covers.reduce((left, { a }) => left * (1 - a), 1);

const cloakOver = (
  { base: baseOf, fg, text }: Judge,
  ctx: RuleContext
): Cloak => {
  const chain = [...CHAIN];
  const walked = walkText(chain, text, ctx);
  const last = chain.findLastIndex(
    (node) => readLayer(node, ctx).opacity !== 1
  );
  const covers = coversOver(walked);
  const slack = coverStrength(walked, covers);
  const unsure = walked.maybe.length > 0;

  if (last === -1 && slack === 0 && !unsure) {
    return {
      covers,
      from: null,
      inks: null,
      slack,
      unsure,
      views: null,
      whole: true,
    };
  }

  const base = baseOf();
  const fade = fadeThrough(
    chain.slice(0, last + 1).map((node) => readLayer(node, ctx))
  );
  const inks =
    fade === null || walked.tints.some(({ slot }) => slot === null)
      ? null
      : inksOver(fg, fade, walked);
  const exact = composedAs(chain, fg, walked, ctx);

  return exact.some(({ back }) => nearly(back, base))
    ? {
        covers,
        from: slack >= 1 || fade === null ? null : fg,
        inks,
        slack,
        unsure,
        views: exact,
        whole: last === -1,
      }
    : {
        covers,
        from: null,
        inks,
        slack,
        unsure,
        views: (inks ?? []).map((ink) => ({
          back: base,
          ink: onto(ink, base),
        })),
        whole: false,
      };
};

type ShadeSpan = readonly [low: Rgba, high: Rgba];

const pulledBy = (
  [dark, light]: ShadeSpan,
  parts: readonly Part[],
  { covers, slack }: Pick<Cloak, "covers" | "slack">
): ShadeSpan => {
  const seen = parts.map(({ alpha, high, low }) => {
    const part = { alpha, high: { ...high }, low: { ...low } };

    for (const channel of CHANNELS) {
      const tones = covers.map((cover) => cover[channel]);

      part.low[channel] +=
        slack * Math.min(0, Math.min(...tones, 1) - low[channel]);

      part.high[channel] +=
        slack * Math.max(0, Math.max(...tones, 0) - high[channel]);
    }

    return part;
  });

  return [pulledTo(dark, seen, "low"), pulledTo(light, seen, "high")];
};

const shiftedBy = (
  span: ShadeSpan,
  parts: readonly Part[],
  from: Rgba | null,
  { covers, slack, whole }: Pick<Cloak, "covers" | "slack" | "whole">
): ShadeSpan => {
  const low = { ...span[0] };
  const high = { ...span[1] };
  const pulled =
    whole && from !== null ? pulledBy(span, parts, { covers, slack }) : null;

  for (const channel of CHANNELS) {
    const least =
      from === null ? 0 : Math.min(low[channel], from[channel]) - slack;
    const most =
      from === null ? 1 : Math.max(high[channel], from[channel]) + slack;

    for (const part of parts) {
      low[channel] -= part.alpha * Math.max(0, most - part.low[channel]);
      high[channel] += part.alpha * Math.max(0, part.high[channel] - least);
    }

    low[channel] = Math.max(0, low[channel], pulled?.[0][channel] ?? 0);
    high[channel] = Math.min(1, high[channel], pulled?.[1][channel] ?? 1);
  }

  return [low, high];
};

const seenOver = (
  ink: Rgba,
  back: Rgba,
  span: ShadeSpan,
  share: number
): ShadeSpan => {
  const low = { ...ink };
  const high = { ...ink };

  for (const channel of CHANNELS) {
    low[channel] += share * (span[0][channel] - back[channel]);
    high[channel] += share * (span[1][channel] - back[channel]);
  }

  return [low, high];
};

const cloakHolds = (judge: Judge, pile: Pile, ctx: RuleContext): boolean => {
  pile.cloak ??= cloakOver(judge, ctx);

  const { cloak } = pile;
  const { from, inks, unsure, views } = cloak;

  if (views === null || (judge.fails && !unsure)) {
    return true;
  }

  const { backs, lids } = pile;
  const thin = inks === null ? 1 : Math.max(...inks.map(({ a }) => 1 - a));

  return (
    views.length > 0 &&
    views.every(({ back, ink }) => {
      const own = from && back;
      const bottom = shiftedBy([back, back], backs.parts, own, cloak);
      const words =
        inks === null
          ? shiftedBy([ink, ink], backs.parts, from, cloak)
          : seenOver(ink, back, bottom, thin);

      return (
        holdsAll(
          [...shiftedBy(words, lids.parts, from, cloak)],
          [...shiftedBy(bottom, lids.parts, own, cloak)],
          judge.need
        ) === !judge.fails
      );
    })
  );
};

const RANGED: { back: Rgba | null; ink: Rgba | null; ratio: number } = {
  back: null,
  ink: null,
  ratio: 0,
};

const noteRange = (inks: readonly Rgba[], backs: readonly Rgba[]): void => {
  for (const [at, back] of indexed(backs)) {
    const ink = inks[at] ?? back;
    const ratio = contrastRatio(ink, back);

    if (RANGED.back === null || ratio > RANGED.ratio) {
      RANGED.back = back;
      RANGED.ink = ink;
      RANGED.ratio = ratio;
    }
  }
};

const notePile = (
  spread: typeof mixedOver,
  base: Rgba,
  { fg, need }: Judge,
  { backs, fade, lids }: Pile
): void => {
  const beneath = spread([base, base], backs);
  const ink = fadeBy(fg, fade);
  const seen = spread(beneath, lids);
  const inks = spread([onto(ink, beneath[0]), onto(ink, beneath[1])], lids);

  if (seen.every((back, at) => contrastRatio(inks[at] ?? back, back) < need)) {
    noteRange(inks, seen);
  }
};

const pileHolds = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  beside: Beside
): boolean => {
  const { fails, fg, need, pile } = judge;

  if (pile === undefined) {
    return true;
  }

  const base = judge.base();
  const kind = kindOf(beside);
  const known = pile.seen.get(node);

  if (base.a < 1 || known?.has(kind) === true) {
    return true;
  }

  const sheet = sheetOf(node, style, judge, beside);

  if (sheet === null) {
    return true;
  }

  pile.seen.set(node, (known ?? new Set<Kind>()).add(kind));
  pile.sheets += 1;
  pile.fade = Math.min(pile.fade, sheet.fade);
  mixIn(sheet.above ? pile.lids : pile.backs, sheet.parts);

  if (!cloakHolds(judge, pile, beside.ctx)) {
    return false;
  }

  const plain = pile.sheets === 1 && !sheet.swings && !sheet.several;
  const spread = [mixedOver, stackedOver].find(
    (way) => heldBy(way, base, fg, pile, need) === !fails
  );

  if (fails && (plain || spread !== undefined)) {
    notePile(spread ?? mixedOver, base, judge, pile);
  }

  return plain || spread !== undefined;
};

const steadyTo = (from: Element, a: Element, b: Element): boolean => {
  for (
    let at: Element | null = from;
    at !== null && !(holdsFlat(at, a) && holdsFlat(at, b));
    at = flatParentOf(at)
  ) {
    const style = styleAt(at);

    if (
      pinsAt(style) ||
      SCROLLING.has(style.overflowX) ||
      SCROLLING.has(style.overflowY)
    ) {
      return false;
    }
  }

  return true;
};

const rangedOf = (found: Finding | null): Finding | null =>
  found?.tier !== "certain" ||
  RANGED.back === null ||
  typeof found.data?.ratio !== "number"
    ? found
    : {
        ...found,
        data: {
          ...found.data,
          bg: toCss(RANGED.back),
          ...(RANGED.ink === null ? {} : { fg: toCss(RANGED.ink) }),
          ratio: Math.floor(RANGED.ratio * CENTS) / CENTS,
        },
      };

const rangeHolds = (
  node: Element,
  style: CSSStyleDeclaration,
  judge: Judge,
  levels: Levels
): boolean => {
  const reach = reachOf(node, style, judge.el);
  const base = judge.base();

  if (reach === null || base.a < 1 || paintsAbove(node, judge.el)) {
    return false;
  }

  const backs = [
    [levels.low, levels.under],
    [levels.high, levels.over],
  ].map(([black = [], white = []]) => {
    const back = { ...base };

    for (const [at, channel] of indexed(CHANNELS)) {
      const floor = base[channel];
      const seen =
        ((black[at] ?? 0) * (1 - floor) + (white[at] ?? BYTE) * floor) / BYTE;

      back[channel] = floor + (seen - floor) * reach.alpha;
    }

    return back;
  });
  const inks = backs.map((back) =>
    judge.fg.a < 1 ? onto(judge.fg, back) : judge.fg
  );
  const held = holdsAll(inks, backs, judge.need);

  if (judge.fails && held === false) {
    noteRange(inks, backs);
  }

  return judge.fails ? held === false : held === true;
};

const SWEPT_MEDIA: ReadonlySet<string> = new Set([...PHOTOS, "canvas"]);

const barePseudos = (node: Element, ctx: RuleContext): boolean =>
  !mayHavePseudos(node, ctx) ||
  PSEUDOS.every((name) => {
    const style = getComputedStyle(node, name);

    return (
      NO_CONTENT.has(style.content) ||
      style.display === "none" ||
      (wordless(style) &&
        !paintsBox(style) &&
        !outlines(style) &&
        style.animationName === "none")
    );
  });

const othersHold = (whole: Judge, ctx: RuleContext): Harmless => {
  const beside = noted(holdsBeside({ ...whole, pile: newPile() }, ctx));

  return (node, style, shadow, away, spill, at) => {
    const rect = at ?? whole.text;
    const drawn =
      shadow || spill !== undefined
        ? null
        : canvasBlank(node, style, { el: whole.el, rect }, ctx);

    if (drawn === true) {
      return true;
    }

    const range =
      drawn === null &&
      node instanceof HTMLCanvasElement &&
      !shadow &&
      !away &&
      spill === undefined &&
      at === undefined &&
      [node, whole.el].every((from) => steadyTo(from, node, whole.el))
        ? turnedRange(node, rect, whole.el, ctx)
        : null;

    if (range !== null) {
      return range !== "sampling" && rangeHolds(node, style, whole, range);
    }

    if (
      at !== undefined &&
      SWEPT_MEDIA.has(tagOf(node)) &&
      !intersects(rectOf(node, ctx), whole.text) &&
      !paintsAbove(node, whole.el)
    ) {
      return (
        underLid(node, whole) ||
        (!underGroup(node, whole) && underFloor(node, whole, true))
      );
    }

    return beside(node, style, shadow, away, spill, at);
  };
};

const SAME_BOX = 0.5;

const textShape = (
  owner: Element | null,
  text: DOMRect,
  ctx: RuleContext
): Point[] => {
  const frame =
    owner === null || uprightIn(owner, ctx) ? null : textFrame(owner);
  const corners = frame === null ? null : cornersOf(frame);
  const xs = corners?.map(([x]) => x) ?? [];
  const ys = corners?.map(([, y]) => y) ?? [];

  return corners !== null &&
    Math.abs(Math.min(...xs) - text.left) <= SAME_BOX &&
    Math.abs(Math.max(...xs) - text.right) <= SAME_BOX &&
    Math.abs(Math.min(...ys) - text.top) <= SAME_BOX &&
    Math.abs(Math.max(...ys) - text.bottom) <= SAME_BOX
    ? corners
    : rectCorners(text);
};

type CapsOf = (drops: readonly Drop[]) => number[] | null;

const NO_CAPS: CapsOf = () => null;

const capsFor = (
  node: Element,
  style: CSSStyleDeclaration,
  { at, el, text }: { at: DOMRect | undefined; el: Element; text: DOMRect },
  ctx: RuleContext
): CapsOf => {
  if (style.content !== "normal") {
    return NO_CAPS;
  }

  const box = rectOf(node, ctx);
  const grown = growthOf(node);
  const shape = textShape(at === undefined ? el : null, text, ctx);

  if (box.width === 0 && box.height === 0) {
    return (drops) => {
      const caps = dropReach(drops, box, shape, grown);

      return caps.every((cap) => cap === 0) ? caps : null;
    };
  }

  if (node.getClientRects().length !== 1) {
    return NO_CAPS;
  }

  if (uprightIn(node, ctx)) {
    return (drops) => dropReach(drops, box, shape, grown);
  }

  const frame = frameOf(node);
  const local = frame === null ? null : intoFrame(frame, shape);

  if (frame === null || local === null) {
    return NO_CAPS;
  }

  const flat = new DOMRect(0, 0, frame.width, frame.height);

  return (drops) => dropReach(drops, flat, local);
};

const MAX_CASTERS = 200;

const spreadOut = (kid: Element): boolean => {
  const style = getComputedStyle(kid);

  return (
    kid.localName.includes("-") ||
    visibleShadow(style.textShadow) ||
    !inertFilter(style.filter) ||
    style.borderImageSource !== "none" ||
    (tagOf(kid) === "svg" && style.overflowX === "visible")
  );
};

const casterBox = (node: Element, ctx: RuleContext): DOMRect | null => {
  const kids = flatInside(node, ctx);

  if (kids.length > MAX_CASTERS || kids.some(spreadOut)) {
    return null;
  }

  const range = DOC.createRange(document);

  range.selectNodeContents(node);

  return boxAround([
    rectOf(node, ctx),
    range.getBoundingClientRect(),
    ...[node, ...kids].flatMap((kid) => [
      ...flareOf(kid),
      ...(mayHavePseudos(kid, ctx) ? pseudoReach(kid) : []),
    ]),
  ]);
};

const capsOfAll = (node: Element, text: DOMRect, ctx: RuleContext): CapsOf => {
  const box = casterBox(node, ctx);

  return box === null || intersects(box, text)
    ? (drops) => drops.map(() => 1)
    : (drops) => dropReach(drops, box, rectCorners(text), growthOf(node));
};

const castFaded = (
  tones: readonly Rgba[],
  caps: readonly (number | undefined)[]
): Rgba[] => {
  let grown = 1;

  return tones.map((tone, index) => {
    const cast = fadeBy(tone, Math.min(1, (caps[index] ?? 1) * grown));

    grown *= 1 + tone.a;

    return cast;
  });
};

const castBeside =
  (el: Element, ctx: RuleContext) =>
  (
    node: Element,
    style: CSSStyleDeclaration,
    text: DOMRect
  ): Rgba[][] | null => {
    const { tones } = filterSpill(style.filter);
    const drops = filterDrops(style.filter);

    const capsOf: CapsOf =
      node.childElementCount > 0 && tagOf(node) !== "svg"
        ? capsOfAll(node, text, ctx)
        : capsFor(node, style, { at: undefined, el, text }, ctx);

    const caps =
      tones === null || drops === null || drops.length !== tones.length
        ? null
        : capsOf(drops);

    return caps === null || tones === null
      ? null
      : castFaded(tones, caps)
          .filter((tone) => tone.a > 0)
          .map((tone) => [tone]);
  };

type Inner = { floor: Element; scope: Element };

const NO_FLOOR = { floor: null, group: null, inner: null };

const solidFill = (fill: Fill, context: boolean, text: DOMRect): boolean =>
  fill.style !== null &&
  !fill.masked &&
  fill.mark === null &&
  !fill.pinned &&
  (fill.z === null || fill.z >= 0 || context) &&
  fill.style.clipPath === "none" &&
  fill.style.visibility === "visible" &&
  fill.color !== null &&
  fill.color.a >= 1 &&
  contains(fill.rect, text);

type Floor = { at: number; group: Element | null };

const NO_GROUP: Floor = { at: -1, group: null };

const pseudoFloor = (
  chain: readonly Element[],
  at: number,
  text: DOMRect,
  ctx: RuleContext
): Floor => {
  const node = chain[at];
  const layer = node === undefined ? null : readLayer(node, ctx);

  if (
    layer === null ||
    layer.style.clipPath !== "none" ||
    layer.style.visibility !== "visible"
  ) {
    return NO_GROUP;
  }

  const solid = (layer.look?.fills ?? []).filter((fill) =>
    solidFill(fill, layer.look?.context ?? false, text)
  );

  if (solid.some((fill) => fill.mode === "normal")) {
    return { at, group: null };
  }

  const [blended] = solid;

  if (solid.length !== 1 || blended === undefined) {
    return NO_GROUP;
  }

  const steps = chain.map((step) => {
    const { look, style } = readLayer(step, ctx);

    return { look, node: step, style };
  });
  const group = blendsAlone(blended, steps, at);

  return group === -1 ? NO_GROUP : { at: group, group: chain[group] ?? null };
};

const floorAt = (
  chain: readonly Element[],
  own: number,
  text: DOMRect,
  ctx: RuleContext
): Floor => {
  let best: Floor = { at: own === -1 ? chain.length : own, group: null };

  for (let at = 0; at < best.at; at += 1) {
    const found = pseudoFloor(chain, at, text, ctx);

    if (found.at !== -1 && found.at < best.at) {
      best = found;
    }
  }

  return best.at === chain.length ? NO_GROUP : best;
};

const floorOf = (
  chain: readonly Element[],
  text: DOMRect,
  ctx: RuleContext
): { floor: Element | null; group: Element | null; inner: Inner | null } => {
  let below: Flow = "none";

  const own = chain.findIndex((node) => {
    const layer = readLayer(node, ctx);
    const paint = paintOf(layer, below);

    below = flowBelow(layer, below);

    if (
      paint !== "yes" ||
      layer.style.clipPath !== "none" ||
      layer.style.visibility !== "visible"
    ) {
      return false;
    }

    const rect = fillOf(node, ctx);
    const painted = paintedBox(rect, layer.style);

    return (
      (layer.bg.a >= 1 ||
        (new Set(argsOfList(layer.style.backgroundClip)).size === 1 &&
          !textClipped(layer.style) &&
          opaqueGradient(layer.style))) &&
      painted !== null &&
      (contains(painted, text) ||
        paintsAcross(rect, layer.style, text, grownBy(node, rect)))
    );
  });
  const { at, group } = floorAt(chain, own, text, ctx);
  const floor = chain[at];

  if (floor === undefined) {
    return NO_FLOOR;
  }

  const scope = chain.slice(at).find((node) => {
    const layer = readLayer(node, ctx);

    return layer.opacity !== 1 || (layer.group !== null && !castsOnly(layer));
  });

  if (scope === undefined) {
    return { floor, group, inner: null };
  }

  return scope === floor
    ? NO_FLOOR
    : { floor: null, group, inner: { floor, scope } };
};

const linesAside = (
  node: Element,
  style: CSSStyleDeclaration,
  el: Element,
  text: DOMRect,
  ctx: RuleContext
): boolean => {
  if (
    node.namespaceURI === SVG_NS ||
    style.filter !== "none" ||
    glassy(style) ||
    paintsBox(style) ||
    outlines(style) ||
    MEDIA_TAGS.has(tagOf(node)) ||
    isGauge(node) ||
    hasOwnText(node) ||
    !mayHavePseudos(node, ctx)
  ) {
    return false;
  }

  const drawn = paintedPseudos(node);
  const reach = pseudoReach(node);

  return (
    drawn.length > 0 &&
    drawn.every(
      (pseudo) =>
        pseudo.animationName === "none" &&
        pseudo.position === "absolute" &&
        !outlines(pseudo)
    ) &&
    drawn.length === reach.length &&
    reach.every((rect) => !intersects(rect, text)) &&
    resting(node, el)
  );
};

const underOwnFloor = (
  el: Element,
  text: DOMRect,
  chain: readonly Element[],
  ctx: RuleContext
): Harmless => {
  const { floor } = floorOf(chain, text, ctx);

  return (node, style, shadow, away, spill, at) =>
    (!shadow &&
      !away &&
      spill === undefined &&
      at === undefined &&
      linesAside(node, style, el, text, ctx)) ||
    (spill !== undefined && castsWithText(node, { el, floor }, ctx)) ||
    (floor !== null &&
      sunkUnder(node, floor) &&
      !paintsAbove(node, el) &&
      barePseudos(node, ctx));
};

const floorsIn = (
  chain: readonly Element[],
  at: number,
  solid: (node: Element) => boolean,
  ctx: RuleContext
): { floor: Element | null; inner: Inner | null } => {
  const thins = (node: Element, index: number): boolean =>
    readLayer(node, ctx).opacity !== 1 || FADE.has(index);

  const last = chain.findLastIndex(thins);
  const first = chain.findIndex(
    (node, index) => index >= at && thins(node, index)
  );
  const floor = chain[at];
  const scope = chain[first];

  if (floor === undefined || last < at || scope === undefined) {
    return { floor: floor ?? null, inner: null };
  }

  return {
    floor: chain.find((node, index) => index > last && solid(node)) ?? null,
    inner: scope === floor ? null : { floor, scope },
  };
};

const othersAt = (
  el: Element,
  sample: Sample,
  chain: readonly Element[],
  {
    base,
    lid,
    need,
    text,
    whole,
  }: {
    base: () => Rgba;
    lid: Element | null;
    need: number;
    text: DOMRect;
    whole: boolean;
  },
  ctx: RuleContext
): Harmless | null => {
  const solid = (node: Element): boolean => {
    const layer = readLayer(node, ctx);

    return (
      layer.bg.a >= 1 &&
      ((layer.clips && fillOf(node, ctx) === rectOf(node, ctx)) ||
        contains(fillOf(node, ctx), text))
    );
  };

  const own = chain.findIndex(solid);
  const { at, group } = floorAt(chain, own, text, ctx);
  const { floor, inner } = floorsIn(chain, at, solid, ctx);
  const harmless = othersHold(
    {
      base,
      el,
      fails: false,
      fg: sample.fg.rgba,
      floor,
      group,
      inner,
      lid,
      need,
      text,
      whole,
    },
    ctx
  );

  return underOthers(sample.from, text, ctx, harmless, false, true)
    ? harmless
    : null;
};

const clippedAcross = (
  { left, right }: DOMRect,
  chain: readonly Element[],
  ctx: RuleContext
): [from: number, to: number] => {
  let from = left;
  let to = right;
  let slid = 0;

  for (const node of chain) {
    const layer = readLayer(node, ctx);

    if (layer.clips) {
      if (
        SCROLLING.has(layer.style.overflowX) &&
        node.scrollWidth > node.clientWidth
      ) {
        break;
      }

      const box = rectOf(node, ctx);
      const width = node instanceof HTMLElement ? node.offsetWidth : box.width;
      const scale = Math.abs(box.width - width) < 1 ? 1 : box.width / width;

      slid += node.scrollLeft * scale;

      from = Math.max(from, box.left - slid);
      to = Math.min(to, box.right - slid);
    }
  }

  return [from, to];
};

const wordsBox = (
  el: Element,
  chain: readonly Element[],
  ctx: RuleContext
): DOMRect => {
  const box = rectOf(el, ctx);
  const text =
    el.scrollWidth > el.clientWidth + EDGE &&
    readLayer(el, ctx).style.overflowX === "visible"
      ? shown(el, TEXT_BOX)
      : null;

  if (text === null) {
    return box;
  }

  const [left, right] = clippedAcross(text, chain, ctx);
  const from = Math.min(box.left, left);

  return new DOMRect(
    from,
    box.top,
    Math.max(box.right, right) - from,
    box.height
  );
};

const passUnder = (
  el: Element,
  sample: Sample,
  chain: readonly Element[],
  need: number,
  ctx: RuleContext,
  base: () => Rgba,
  lid: Element | null = null
): Finding | null => {
  if (
    othersAt(
      el,
      sample,
      chain,
      { base, lid, need, text: wordsBox(el, chain, ctx), whole: false },
      ctx
    ) === null ||
    iconFont(sample)
  ) {
    return null;
  }

  const text = shown(el, TEXT_BOX);
  const harmless =
    text === null
      ? null
      : othersAt(
          el,
          sample,
          chain,
          { base, lid, need, text, whole: true },
          ctx
        );

  const reason =
    text === null || harmless === null
      ? null
      : coverReason(sample.from, text, ctx, {
          harmless,
          owner: el,
          rooted: false,
        });

  LAST.passed ||= reason === null;

  return reason === null ? null : unknownReview(reason, need, sample);
};

const boundPass = (
  el: Element,
  sample: Sample,
  need: number,
  sealed: boolean,
  ctx: RuleContext
): Finding | null => {
  const back = { ...BACK_MIX };
  const lid = sealed
    ? (CHAIN.find((node) => readLayer(node, ctx).image === IMAGE_REASON) ??
      null)
    : null;

  return passUnder(el, sample, CHAIN, need, ctx, () => back, lid);
};

const unveiled = (el: Element, ctx: RuleContext): Sample | null => {
  const sample = sampleOf(el, ctx);

  return sample === null || veiled(el, ctx) ? null : sample;
};

const blendTone = (mode: Blend, back: Rgba, top: Rgba): Rgba => ({
  a: 1,
  b: mode(back.b, top.b),
  g: mode(back.g, top.g),
  r: mode(back.r, top.r),
});

const blendsOnItsOwn = (
  chain: readonly Element[],
  { sample, walked }: Judged,
  ctx: RuleContext
): boolean => {
  const own = readLayer(sample.from, ctx);

  return (
    own.group === BLEND_REASON &&
    own.opacity === 1 &&
    own.bg.a === 0 &&
    own.blur === 0 &&
    own.insets.length === 0 &&
    !own.wide &&
    (own.look === null || own.look.fills.length === 0) &&
    chain.every(
      (node) => node === sample.from || plainLayer(readLayer(node, ctx))
    ) &&
    walked.reasons.every((item) => item === BLEND_REASON) &&
    walked.maybe.length === 0 &&
    walked.over.length === 0 &&
    walked.tints.length === 0 &&
    walked.fills.every((list) => list.length === 0)
  );
};

const ownBlend = (chain: readonly Element[], judged: Judged): Blend | null => {
  const { canvas, ctx, sample, walked } = judged;
  const mode = SEPARABLE[sample.style.mixBlendMode];

  return mode === undefined ||
    mode === NORMAL ||
    sample.unread ||
    sample.fg.rgba.a < 1 ||
    sample.fg.outOfGamut ||
    textClipped(sample.style) ||
    (usesLinePseudos(ctx) && linePseudoColors(sample.from, sample.style)) ||
    (!walked.opaque && (canvas.unknown || canvas.sheer)) ||
    !blendsOnItsOwn(chain, judged, ctx) ||
    chain.some((node) => glassy(readLayer(node, ctx).style))
    ? null
    : mode;
};

const blendedOutcome = (
  el: Element,
  chain: Element[],
  judged: Judged
): Finding | null | undefined => {
  const { canvas, ctx, need, sample, walked } = judged;
  const mode = ownBlend(chain, judged);
  const fg = sample.fg.rgba;

  if (mode === null) {
    return undefined;
  }

  const plain =
    !visibleShadow(castBy(sample.style)) && !stroked(sample.style)
      ? { coats: [], thin: false }
      : (oneShadow(sample, ctx)?.shade ?? null);

  if (plain === null || (fg.a < 1 && plain.coats.length > 0)) {
    return undefined;
  }

  composeMixes(chain, fg, canvas, ctx, walked);

  const back = { ...BACK_MIX };

  if (back.a < 1) {
    return undefined;
  }

  const looks = [
    { ink: fg, shade: plain },
    {
      ink: blendTone(mode, back, fg),
      shade: {
        ...plain,
        coats: plain.coats.map((coat) => ({
          ...coat,
          color: blendTone(mode, back, coat.color),
        })),
      },
    },
  ];

  if (
    looks.every(
      ({ ink, shade }) => shadedWorst(ink, back, shade) >= need + MARGIN
    )
  ) {
    return passUnder(el, sample, chain, need, ctx, () => back);
  }

  const bests = looks.map(({ ink, shade }) => shadedBest(ink, back, shade));

  if (
    bests.some((best) => best >= need) ||
    looks.some(({ shade }) => rimsGlyphs(back, shade, need))
  ) {
    return undefined;
  }

  const ratio = Math.max(...bests);
  const top = looks[bests.indexOf(ratio)]?.ink ?? fg;

  Object.assign(TEXT_MIX, top);

  return failed(
    el,
    sample,
    { back, exact: false, mapped: undefined, need, ratio, walked },
    ctx
  );
};

const hulled = (reason: string | null, walked: Walked): boolean =>
  reason === IMAGE_REASON ||
  (reason === SHADOW_REASON && walked.reasons[0] === IMAGE_REASON);

type Failed = {
  back: Rgba;
  ink?: Rgba | undefined;
  exact: boolean;
  mapped: number | undefined;
  need: number;
  ratio: number;
  walked: Walked;
};

const failed = (
  el: Element,
  sample: Sample,
  { back, exact, ink, mapped, need, ratio, walked }: Failed,
  ctx: RuleContext
): Finding | null => {
  const chain = CHAIN;
  const textRect = shown(el, TEXT_BOX);

  if (textRect === null) {
    return null;
  }

  const shape = shapeOf(need, sample);
  const authored = sample.style.webkitTextFillColor || sample.style.color;
  const data: Data = {
    ...shape,
    bg: toCss(BACK_MIX),
    fg: toCss(TEXT_MIX),
    ratio: Math.floor(ratio * CENTS) / CENTS,
    space: spaceOf(authored),
    ...authoredData(sample, authored, need === THRESHOLDS[ctx.target].large),
  };

  if (looksDisabled(sample.from)) {
    return { data, reason: DISABLED_REASON, rule: RULE_ID, tier: "review" };
  }

  HIDDEN.by = false;
  HIDDEN.over = [];

  const found = verdict(
    {
      el: sample.from,
      owner: el,
      exact,
      fg: sample.fg,
      mapped,
      size: sample.size,
      axis: axisOf(sample.style),
      textRect,
      weight: shape.weight,
    },
    ratio,
    data,
    walked,
    ctx,
    othersHold(
      {
        base: () => back,
        el,
        fails: true,
        fg: ink ?? sample.fg.rgba,
        ...floorOf(chain, textRect, ctx),
        need,
        text: textRect,
        whole: true,
      },
      ctx
    )
  );

  return HIDDEN.by ? null : uncut(el, found, chain, ctx);
};

const FADE_STEPS = 16;

const heldAt = (
  fade: Fade,
  share: number,
  { canvas, ctx, need, sample, walked }: Judged
): boolean | null => {
  FADE.set(fade.at, share);
  composeMixes(CHAIN, sample.fg.rgba, canvas, ctx, walked);

  return TEXT_MIX.a >= 1 - EPSILON && BACK_MIX.a >= 1 - EPSILON
    ? holdsAll([{ ...TEXT_MIX }], [{ ...BACK_MIX }], need - MARGIN)
    : null;
};

const failsUnfaded = (fade: Fade, judged: Judged): boolean =>
  heldAt(fade, 1, judged) === false;

const asTeaser = (
  found: Finding | null,
  fade: Fade,
  judged: Judged
): Finding | null => {
  if (found?.tier !== "certain") {
    return found;
  }

  const reason = fade.end() ? SCROLL_END_REASON : MASK_REASON;

  return (reason === SCROLL_END_REASON || fade.folds()) &&
    !failsUnfaded(fade, judged)
    ? { ...found, reason, tier: "review" }
    : found;
};

const inkBox = (el: Element): DOMRect => {
  const rects = inkRects(el);
  const left = Math.min(...rects.map((rect) => rect.left));
  const top = Math.min(...rects.map((rect) => rect.top));

  return rects.length === 0
    ? el.getBoundingClientRect()
    : new DOMRect(
        left,
        top,
        Math.max(...rects.map((rect) => rect.right)) - left,
        Math.max(...rects.map((rect) => rect.bottom)) - top
      );
};

const fadedOutcome = (
  el: Element,
  { canvas, ctx, need, sample, walked }: Judged,
  sealed: boolean
): Finding | null | undefined => {
  const [fade] = FADES;

  if (FADES.some(({ blanks, hi }) => hi <= 0 && blanks(inkBox(el)))) {
    return null;
  }

  if (FADES.some(({ hi }) => hi <= 0)) {
    return unknownReview(MASK_REASON, need, sample);
  }

  if (
    fade === undefined ||
    FADES.length > 1 ||
    sealed ||
    reasonOf(sample, walked, canvas, ctx) !== null ||
    walked.maybe.length > 0 ||
    walked.tints.length > 0 ||
    walked.wide ||
    sample.fg.outOfGamut
  ) {
    return undefined;
  }

  const texts: Rgba[] = [];
  const backs: Rgba[] = [];

  for (let step = 0; step <= FADE_STEPS; step += 1) {
    FADE.set(fade.at, fade.lo + ((fade.hi - fade.lo) * step) / FADE_STEPS);
    composeMixes(CHAIN, sample.fg.rgba, canvas, ctx, walked);

    if (TEXT_MIX.a < 1 - EPSILON || BACK_MIX.a < 1 - EPSILON) {
      return undefined;
    }

    texts.push({ ...TEXT_MIX });
    backs.push({ ...BACK_MIX });
  }

  const pieces = times(FADE_STEPS, (step) => [
    texts.slice(step, step + 2),
    backs.slice(step, step + 2),
  ]);

  const seenAs = (index: number): Sample => ({
    ...sample,
    fg: { ...sample.fg, rgba: texts[index] ?? sample.fg.rgba },
  });

  if (
    pieces.every(
      ([ink, paper]) => holdsAll(ink ?? [], paper ?? [], need + MARGIN) === true
    )
  ) {
    for (const index of [0, FADE_STEPS]) {
      const back = backs[index] ?? BACK_MIX;

      FADE.set(fade.at, fade.lo + ((fade.hi - fade.lo) * index) / FADE_STEPS);

      const found = passUnder(el, seenAs(index), CHAIN, need, ctx, () => back);

      if (found !== null) {
        return found;
      }
    }

    return null;
  }

  if (
    !pieces.every(
      ([ink, paper]) =>
        holdsAll(ink ?? [], paper ?? [], need - MARGIN) === false
    )
  ) {
    return unknownReview(MASK_REASON, need, sample);
  }

  const ratios = texts.map((ink, index) =>
    contrastRatio(ink, backs[index] ?? BACK_MIX)
  );
  const best = ratios.indexOf(Math.max(...ratios));

  FADE.set(fade.at, fade.lo + ((fade.hi - fade.lo) * best) / FADE_STEPS);
  composeMixes(CHAIN, sample.fg.rgba, canvas, ctx, walked);

  const found = failed(
    el,
    sample,
    {
      back: { ...BACK_MIX },
      ink: texts[best],
      exact: false,
      mapped: undefined,
      need,
      ratio: ratios[best] ?? 0,
      walked,
    },
    ctx
  );

  return asTeaser(found, fade, { canvas, ctx, need, sample, walked });
};

const maskedOutcome = (
  el: Element,
  judged: Judged,
  sealed: boolean
): Finding | null | undefined => {
  if (FADES.length === 0) {
    return undefined;
  }

  const found = fadedOutcome(el, judged, sealed);
  const ready = FADES.find((fade) => fade.ready);

  if (found === undefined || ready === undefined) {
    return found;
  }

  const sure =
    found === null
      ? heldAt(ready, ready.least(), judged) === true
      : found.tier === "certain" && failsUnfaded(ready, judged);

  return sure ? found : unknownReview(MASK_REASON, judged.need, judged.sample);
};

type Held = {
  bottom: number;
  dx: number;
  dy: number;
  left: number;
  right: number;
  top: number;
};

type Tie = "apart" | "fixed" | "joined" | "loose";

type Sunk = "clear" | "hidden" | "under";

const FREE: Held = {
  bottom: Infinity,
  dx: 0,
  dy: 0,
  left: -Infinity,
  right: Infinity,
  top: -Infinity,
};

const viewportBox = (node: Element): boolean => {
  const html = DOC.documentElement(document);

  if (node === html) {
    return true;
  }

  const root = getComputedStyle(html);

  return (
    node === DOC.body(document) &&
    root.overflowX === "visible" &&
    root.overflowY === "visible"
  );
};

const heldIn = (
  held: Held,
  node: Element,
  style: CSSStyleDeclaration,
  box: DOMRect
): Held => {
  const open = viewportBox(node) || !canClip(node, style);
  const across = !open && style.overflowX !== "visible";
  const down = !open && style.overflowY !== "visible";

  return {
    bottom: down ? Math.min(held.bottom, box.bottom + held.dy) : held.bottom,
    dx: held.dx + node.scrollLeft,
    dy: held.dy + node.scrollTop,
    left: across ? Math.max(held.left, box.left + held.dx) : held.left,
    right: across ? Math.min(held.right, box.right + held.dx) : held.right,
    top: down ? Math.max(held.top, box.top + held.dy) : held.top,
  };
};

const restMeets = (box: DOMRect, held: Held, extent: DOMRect): boolean => {
  const left = Math.max(held.left, box.left + held.dx);
  const top = Math.max(held.top, box.top + held.dy);
  const right = Math.min(held.right, box.right + held.dx);
  const bottom = Math.min(held.bottom, box.bottom + held.dy);

  return (
    right > left &&
    bottom > top &&
    intersects(new DOMRect(left, top, right - left, bottom - top), extent)
  );
};

const startOf = (position: string, flow: Held, held: Held): Held => {
  if (position === "fixed") {
    return FREE;
  }

  return position === "absolute" ? held : flow;
};

const restsUnder = (
  owner: Element,
  extent: DOMRect,
  ctx: RuleContext
): boolean => {
  const chain: Element[] = [];
  let flow = FREE;
  let held = FREE;

  for (let node: Element | null = owner; node; node = flatParentOf(node)) {
    chain.unshift(node);
  }

  for (const node of chain) {
    const { style } = readLayer(node, ctx);

    if (style.position === "sticky" || holdsFixed(style)) {
      return true;
    }

    if (style.display !== "contents") {
      const box = rectOf(node, ctx);

      flow = startOf(style.position, flow, held);

      if (node === owner) {
        return restMeets(box, flow, extent);
      }

      flow = heldIn(flow, node, style, box);
      held = style.position !== "static" || viewportBox(node) ? flow : held;
    }
  }

  return true;
};

const paintsOwnBox = (owner: Element, ctx: RuleContext): boolean => {
  const layer = readLayer(owner, ctx);

  return (
    layer.style.display !== "contents" &&
    layer.style.visibility === "visible" &&
    (layer.bg.a > 0 ||
      layer.image !== null ||
      visibleShadow(layer.style.boxShadow) ||
      !paintsNoImage(layer.style))
  );
};

const adrift = (node: Element, style: CSSStyleDeclaration): boolean =>
  node.scrollTop !== 0 ||
  node.scrollLeft !== 0 ||
  (SCROLLING.has(style.overflowY) && node.scrollHeight > node.clientHeight) ||
  (SCROLLING.has(style.overflowX) && node.scrollWidth > node.clientWidth);

const driftsOut = (owner: Element, ctx: RuleContext): boolean => {
  for (let node: Element | null = owner; node; node = flatParentOf(node)) {
    const { style } = readLayer(node, ctx);

    if (holdsAbsolute(style)) {
      return false;
    }

    if (!viewportBox(node) && adrift(node, style)) {
      return true;
    }
  }

  return false;
};

const tieOf = (owner: Element, from: Element, ctx: RuleContext): Tie => {
  let fixed = false;
  let loose = false;

  for (
    let node: Element | null = from;
    node && node !== owner;
    node = flatParentOf(node)
  ) {
    const { position } = readLayer(node, ctx).style;

    if (
      position === "sticky" ||
      adrift(node, readLayer(node, ctx).style) ||
      (fixed && holdsFixed(readLayer(node, ctx).style))
    ) {
      return "apart";
    }

    fixed ||= position === "fixed";
    loose = position === "absolute" || (loose && position === "static");
  }

  if (fixed) {
    return "fixed";
  }

  if (!loose || readLayer(owner, ctx).style.position !== "static") {
    return "joined";
  }

  return driftsOut(owner, ctx) ? "apart" : "loose";
};

const underBox = (
  owner: Element,
  extent: DOMRect,
  ctx: RuleContext
): boolean => {
  const rect = rectOf(owner, ctx);

  return (
    intersects(rect, extent) ||
    castBands(
      owner,
      readLayer(owner, ctx).style,
      rect,
      readLayer(owner, ctx).style.boxShadow
    ).some((band) => intersects(band, extent))
  );
};

const meetsSunk = (
  owner: Element,
  from: Element,
  ctx: RuleContext
): boolean => {
  const tie = tieOf(owner, from, ctx);
  const extent = textExtent(from);

  if (tie === "apart") {
    return true;
  }

  return tie === "fixed"
    ? restsUnder(owner, extent, ctx)
    : underBox(owner, extent, ctx);
};

const hidesSunk = (
  owner: Element,
  from: Element,
  ctx: RuleContext
): boolean => {
  const { bg, style } = readLayer(owner, ctx);
  const rect = fillOf(owner, ctx);
  const ink = unposedUp(from, readLayer(from, ctx).style) ? inkRects(from) : [];

  return (
    bg.a === 1 &&
    style.display !== "contents" &&
    style.visibility === "visible" &&
    style.backgroundClip === "border-box" &&
    style.borderRadius === "0px" &&
    steadyBox(owner) &&
    tieOf(owner, from, ctx) === "joined" &&
    (ink.length === 0 ? [textExtent(from)] : ink).every((line) =>
      encloses(rect, line)
    )
  );
};

const sunkOf = (from: Element, ctx: RuleContext): Sunk => {
  if (sunkBelow(from, (owner) => hidesSunk(owner, from, ctx))) {
    return "hidden";
  }

  return sunkBelow(
    from,
    (owner) => paintsOwnBox(owner, ctx) && meetsSunk(owner, from, ctx)
  )
    ? "under"
    : "clear";
};

const passesWhole = (
  sunk: Sunk,
  sealed: boolean,
  chain: Element[],
  sample: Sample,
  ctx: RuleContext
): boolean =>
  sunk === "clear" &&
  !sealed &&
  passesEverywhere(chain, sample, ctx) &&
  !sheeted(sample.from, chain, [sample.from.getBoundingClientRect()], ctx);

const DRIVEN = '[style*="translate"], [style*="matrix"]';

const PICTURES = "img, video, canvas";

const SHOWN = { opacityProperty: true, visibilityProperty: true } as const;

const SLID_DOWN = /^matrix\([\d.]+, 0, 0, [\d.]+, 0, (?<by>-?[\d.]+)\)$/u;

const FLAT_SHIFT = /translateZ\(0(?:px)?\)/gu;

const LOWERED = /^0px (?<by>-?[\d.]+)px$/u;

const slidBy = (layer: Element): number => {
  const { transform, translate } = getComputedStyle(layer);
  const shift =
    transform === "none" ? "0" : SLID_DOWN.exec(transform)?.groups?.by;

  return shift === undefined
    ? 0
    : Number(shift) + Number(LOWERED.exec(translate)?.groups?.by ?? 0);
};

const BY_WHOLE = /translate(?![^;]*\bvar\()[^;]*\b100%/u;

const parked = (layer: Element): boolean =>
  layer instanceof HTMLElement &&
  BY_WHOLE.test(attrOf(layer, "style") ?? "") &&
  Math.abs(Math.abs(slidBy(layer)) - layer.offsetHeight) <= 1;

type Stage = {
  frame: Element;
  layer: Element;
  pictures: readonly Element[];
};

const NOTABLE = 0.25;

const spansPort = (part: DOMRect, port: DOMRect, least: number): boolean =>
  part.width >= port.width * least - 1 &&
  part.height >= port.height * least - 1;

const stageOf = (layer: Element, ctx: RuleContext): Stage | null => {
  if (slidBy(layer) === 0) {
    return null;
  }

  let frame = flatParentOf(layer);

  while (frame !== null && !cutsAt(readLayer(frame, ctx).style)) {
    frame = flatParentOf(frame);
  }

  if (
    frame === null ||
    viewportFlow(frame) ||
    SCROLLED.test(readLayer(frame, ctx).style.overflowY)
  ) {
    return null;
  }

  const box = rectOf(layer, ctx);
  const port = rectOf(frame, ctx);
  const open = box.top > port.top + 1 || box.bottom < port.bottom - 1;
  const spans =
    box.left <= port.left + 1 &&
    box.right >= port.right - 1 &&
    box.height >= port.height - 1;

  if (!open || !spans || port.height <= 0 || !checkVisibilityOf(layer, SHOWN)) {
    return null;
  }

  const least = parked(layer) ? 1 : NOTABLE;
  const pictures =
    matchesOf(layer, PICTURES) || readLayer(layer, ctx).image !== null
      ? [layer]
      : flatInside(layer, ctx).filter(
          (part) =>
            matchesOf(part, PICTURES) &&
            checkVisibilityOf(part, SHOWN) &&
            spansPort(rectOf(part, ctx), port, least)
        );

  return pictures.length === 0 ? null : { frame, layer, pictures };
};

const drivenLayers = (ctx: RuleContext): readonly Element[] =>
  foundAcross("contrast:driven", DOC.documentElement(document), ctx, (root) =>
    selectIn(root, DRIVEN)
  );

const stagesOf = (ctx: RuleContext): readonly Stage[] =>
  ctx.slice("contrast:stages", () =>
    drivenLayers(ctx).flatMap((layer) => stageOf(layer, ctx) ?? [])
  );

const drivenAway = (panel: Element): boolean =>
  /translate|matrix/u.test(
    (attrOf(panel, "style") ?? "").replace(FLAT_SHIFT, "")
  );

const passesBy = (
  picture: Element,
  text: DOMRect,
  ctx: RuleContext
): boolean => {
  const { left, right } = rectOf(picture, ctx);

  return left < text.right && right > text.left;
};

const flooredOver = (
  layer: Element,
  el: Element,
  text: DOMRect,
  ctx: RuleContext
): boolean => {
  const host = boxParentOf(layer);

  return (
    host !== null &&
    flatKids(host, ctx).some(
      (item) =>
        item !== layer &&
        !holdsFlat(item, el) &&
        sealsBelow(item, text, ctx) &&
        solidStep(readLayer(item, ctx).style) &&
        !drivenAway(item) &&
        paintsBelow(layer, item) &&
        paintsBelow(item, el)
    )
  );
};

const missedBy = (
  box: DOMRect,
  { overflowX, overflowY }: CSSStyleDeclaration,
  text: DOMRect
): boolean =>
  (overflowX !== "visible" &&
    (text.right <= box.left || text.left >= box.right)) ||
  (overflowY !== "visible" &&
    (text.bottom <= box.top || text.top >= box.bottom));

const cutOffFrom = (
  frame: Element,
  el: Element,
  text: DOMRect,
  ctx: RuleContext,
  trusts: (clip: Element) => boolean = () => true
): boolean => {
  let escape = escapeOf(readLayer(frame, ctx).style);
  let missed = false;

  for (
    let at = flatParentOf(frame);
    at !== null && !holdsFlat(at, el);
    at = flatParentOf(at)
  ) {
    const { style } = readLayer(at, ctx);

    if (drivenAway(at) || style.animationName !== "none") {
      missed = false;
    } else if (holdsFree(escape, style)) {
      missed ||=
        cutsAt(style) && missedBy(rectOf(at, ctx), style, text) && trusts(at);
    }

    if (holdsFree(escape, style)) {
      escape = escapeOf(style);
    }
  }

  return missed;
};

const besideStage = (
  el: Element,
  chain: readonly Element[],
  ctx: RuleContext
): boolean => {
  const text = el.getBoundingClientRect();
  const words = textExtent(el);

  return stagesOf(ctx).some(({ frame, layer, pictures }) => {
    const port = rectOf(frame, ctx);

    if (
      holdsFlat(el, layer) ||
      holdsFlat(layer, el) ||
      text.right <= port.left ||
      text.left >= port.right ||
      text.bottom <= port.top ||
      text.top >= port.bottom ||
      contains(rectOf(layer, ctx), text) ||
      !pictures.some((picture) => passesBy(picture, words, ctx)) ||
      cutOffFrom(frame, el, text, ctx) ||
      flooredOver(layer, el, text, ctx)
    ) {
      return false;
    }

    const root = chain.findIndex((node) => holdsFlat(node, layer));

    if (chain.slice(0, root).some((node) => sealsBelow(node, words, ctx))) {
      return false;
    }

    LAST.rovers = [layer];

    return true;
  });
};

const movedOutcome = (
  el: Element,
  chain: Element[],
  judged: { need: number; sample: Sample; sealed: boolean },
  ctx: RuleContext
): Finding | null | undefined => {
  if (crossesOpened(el, chain, () => boxOf(TEXT_BOX), ctx)) {
    return shown(el, TEXT_BOX) === null
      ? null
      : unknownReview(CROSSED_REASON, judged.need, judged.sample);
  }

  liftOut(chain, ctx);

  const moved = motionOutcome(el, chain, judged, ctx);

  if (moved !== undefined || !besideStage(el, chain, ctx)) {
    return moved;
  }

  LAST.scrolled = true;

  return unknownReview(MEDIA_REASON, judged.need, judged.sample);
};

const whileShown = (
  el: Element,
  found: Finding | null,
  ctx: RuleContext
): Finding | null => {
  if (found === null || walkWith(CHAIN, TEXT_BOX, ctx)?.hidden !== true) {
    return found;
  }

  waitOut(el, ctx);

  return null;
};

const cutsAway = (
  node: Element,
  style: CSSStyleDeclaration,
  el: Element
): boolean => {
  if (style.clipPath === "none" || style.display === "inline") {
    return false;
  }

  const words = wordsRect(el);
  const clip = clipBounds(style.clipPath, node.getBoundingClientRect());

  return (
    words.width > 0 &&
    clip !== null &&
    !intersects(clip, words) &&
    upright(node)
  );
};

const outOfClip = (
  el: Element,
  chain: readonly Element[],
  ctx: RuleContext
): boolean => {
  for (const node of chain) {
    const layer = readLayer(node, ctx);

    if (cutsAway(node, layer.style, el)) {
      return true;
    }

    if (layer.scrolls || pinsAt(layer.style)) {
      return false;
    }
  }

  return false;
};

const paintsNoText = (
  el: Element,
  sample: Sample,
  chain: readonly Element[],
  ctx: RuleContext
): boolean => inkless(sample) || cutAway(el) || outOfClip(el, chain, ctx);

const checkSample = (
  el: Element,
  sample: Sample,
  ctx: RuleContext
): Finding | null => {
  const text = TEXT_BOX;
  const chain = CHAIN;

  text.node = sample.first;
  text.rect = sample.first === null ? ownBox(el) : null;
  chain.length = 0;

  const sealed = chainInto(chain, sample.from, ctx) || sample.sealed;

  readLayer(sample.from, ctx, sample.style);

  if (paintsNoText(el, sample, chain, ctx)) {
    return null;
  }

  const need = needOf(sample, ctx);

  const moved = movedOutcome(el, chain, { need, sample, sealed }, ctx);

  if (moved !== undefined) {
    return moved;
  }

  const sunk = sunkOf(sample.from, ctx);

  if (sunk === "hidden") {
    return null;
  }

  if (passesWhole(sunk, sealed, chain, sample, ctx)) {
    let base: Rgba | null = null;

    const found = passUnder(el, sample, chain, need, ctx, () => {
      if (base === null) {
        composeMixes(chain, sample.fg.rgba, canvasColor(ctx), ctx);
        base = { ...BACK_MIX };
      }

      return base;
    });

    return whileShown(el, found, ctx);
  }

  FADES.length = 0;

  const faded = walkWith(chain, text, ctx, FADES);

  if (faded === null) {
    return null;
  }

  if (faded.hidden) {
    waitOut(el, ctx);

    return null;
  }

  if (sunk === "under") {
    return unknownReview(COVERED_REASON, need, sample);
  }

  const canvas = canvasColor(ctx);
  const masked = maskedOutcome(
    el,
    { canvas, ctx, need, sample, walked: faded },
    sealed
  );

  if (masked !== undefined) {
    return masked;
  }

  FADE.clear();

  const walked =
    FADES.length === 0
      ? faded
      : { ...faded, reasons: [MASK_REASON, ...faded.reasons] };
  const reason = reasonOf(sample, walked, canvas, ctx, sealed);
  const bound = hulled(reason, walked)
    ? hullBound(el, chain, sample, walked, canvas, need, ctx)
    : null;

  if (bound === "passes" || bound === "sealed") {
    return boundPass(el, sample, need, bound === "sealed", ctx);
  }

  const judged: Judged = { canvas, ctx, need, sample, walked };
  const { early, shade } = earlyWith(reason, bound, el, text, judged);

  if (early !== undefined) {
    return early;
  }

  const fills = bound ?? walked.fills;
  const spread = spreadOf(
    chain,
    sample.fg.rgba,
    canvas,
    { ...walked, fills },
    need,
    ctx
  );

  const { mapped, ratio } = ratiosOf(judged, fills, shade);
  const back = { ...BACK_MIX };

  const exact = exactOf(chain, judged, { bound, mapped });
  const bestThrough = (): { back: Mix; ratio: number } =>
    throughVeil(
      spread,
      { canvas, chain, ctx, fg: sample.fg.rgba, walked: { ...walked, fills } },
      { back, ratio }
    );
  const painted = soleFill(walked.maybe) ? bestThrough().ratio : ratio;
  const outcome = outcomeOf(spread, painted, need, sample, exact);

  if (outcome !== "fail") {
    return outcome === "pass"
      ? passUnder(el, sample, chain, need, ctx, () => back)
      : unknownReview(spreadReason(walked), need, sample);
  }

  return failed(
    el,
    sample,
    { ...bestThrough(), exact, mapped, need, walked },
    ctx
  );
};

const checkWith = (el: Element, ctx: RuleContext): Finding | null => {
  const found = unveiled(el, ctx);

  if (!found) {
    return null;
  }

  const inks = INK.color === null ? inksOf(el, found, ctx) : null;

  if (INK.color === null) {
    LAST.plain = inks === null;
  }

  if (inks === "lost") {
    return unknownReview(CLIPPED_REASON, needOf(found, ctx), found);
  }

  return inks === null
    ? checkSample(el, inkedSample(found), ctx)
    : inkOutcome(el, found, inks, ctx);
};

const HELD = new Map<Element, number>();

const INK: { at: Element | null; color: Rgba | null } = {
  at: null,
  color: null,
};

const MAX_INKS = 64;

const INK_KEY = 10_000;

type Inks = { at: Element; colors: Rgba[] };

const shadowless = (style: CSSStyleDeclaration): boolean =>
  castBy(style) === "none" ||
  (shadowsOf(castBy(style))?.every((shadow) => shadow.color.a === 0) ?? false);

const stillPaint = (node: Element, style: CSSStyleDeclaration): boolean =>
  style.animationName === "none" && (node.getAnimations?.().length ?? 0) === 0;

const IN_FLOW: ReadonlySet<string> = new Set(["static", "relative"]);

const lifted = (style: CSSStyleDeclaration): boolean =>
  !IN_FLOW.has(style.position) ||
  (style.position === "relative" && appleEngine()) ||
  [style.transform, style.translate, style.rotate, style.scale].some(
    (value) => value !== "" && value !== "none"
  ) ||
  (style.willChange !== "" && style.willChange !== "auto");

type Owner = { at: Element; path: Element[] };

const clippedAbove = (from: Element): boolean => {
  for (let at = flatParentOf(from); at !== null; at = flatParentOf(at)) {
    if (textClipped(getComputedStyle(at))) {
      return true;
    }
  }

  return false;
};

const clipOwner = (from: Element, ctx: RuleContext): Owner | null | "lost" => {
  const path: Element[] = [];
  let node: Element | null = from;

  while (node !== null) {
    const layer = readLayer(node, ctx);

    if (textClipped(layer.style)) {
      return { at: node, path: [...path, node] };
    }

    if (lifted(layer.style)) {
      return clippedAbove(node) ? "lost" : null;
    }

    if (
      layer.bg.a > 0 ||
      layer.image !== null ||
      layer.group !== null ||
      layer.opacity < 1 ||
      layer.insets.length > 0 ||
      !paintsNoImage(layer.style)
    ) {
      return null;
    }

    path.push(node);
    node = flatParentOf(node);
  }

  return null;
};

const inkKey = ({ a, b, g, r }: Rgba): string =>
  [r, g, b, a].map((channel) => Math.round(channel * INK_KEY)).join(",");

const inkable = (sample: Sample): boolean =>
  !sample.unread &&
  sample.fg.rgba.a === 0 &&
  !stroked(sample.style) &&
  shadowless(sample.style);

const gradientsOnly = (
  node: Element,
  style: CSSStyleDeclaration,
  ctx: RuleContext
): boolean =>
  (stillPaint(node, style) || slidIn(node, ctx)) &&
  argsOfList(style.backgroundImage).every(
    (layer) => layer === "none" || GRADIENT_CALL.test(layer)
  );

const ZERO_AT: ReadonlySet<string> = new Set([
  "0% 0%",
  "0px 0px",
  "0% 0px",
  "0px 0%",
]);

const placedIn = (
  rect: DOMRect,
  style: CSSStyleDeclaration
): DOMRect | null => {
  const origins = new Set(argsOfList(style.backgroundOrigin));
  const [origin = "padding-box"] = origins;

  return origins.size <= 1 &&
    argsOfList(style.backgroundPosition).every((at) => ZERO_AT.has(at)) &&
    argsOfList(style.backgroundSize).every(
      (size) => size === "auto" || size === "auto auto"
    )
    ? boxIn(rect, style, origin)
    : null;
};

const inksOf = (
  el: Element,
  sample: Sample,
  ctx: RuleContext
): Inks | null | "lost" => {
  if (!inkable(sample)) {
    return null;
  }

  const owner = clipOwner(sample.from, ctx);

  if (owner === "lost") {
    return owner;
  }

  const own = owner === null ? null : readLayer(owner.at, ctx).style;
  const back = own === null ? null : parseColor(own.backgroundColor);

  if (
    owner === null ||
    own === null ||
    back === null ||
    back.outOfGamut ||
    !gradientsOnly(owner.at, own, ctx)
  ) {
    return null;
  }

  const text = sample.first === null ? ownBox(el) : textRectOf(sample.first);
  const placed =
    owner.at.getClientRects().length === 1 &&
    steady(owner.at, ctx) &&
    !travels(owner.path, owner.at, ctx)
      ? placedIn(rectOf(owner.at, ctx), own)
      : null;
  const box = placed !== null && contains(placed, text) ? placed : null;
  const hull = hullAt(own, box, text, ctx);
  const colors = new Map(
    (hull ?? []).map((color) => {
      const ink = back.rgba.a > 0 ? onto(color, back.rgba) : color;

      return [inkKey(ink), ink] as const;
    })
  );

  return hull === null || colors.size === 0 || colors.size > MAX_INKS
    ? null
    : {
        at: owner.at,
        colors: [...colors.values()].toSorted(
          (a, b) => luminance(a) - luminance(b)
        ),
      };
};

const inkRun = (
  el: Element,
  at: Element,
  color: Rgba,
  ctx: RuleContext
): Finding | null => {
  INK.at = at;
  INK.color = color;

  try {
    return checkWith(el, ctx);
  } finally {
    INK.at = null;
    INK.color = null;
  }
};

const inkedSample = (found: Sample): Sample =>
  INK.color === null
    ? found
    : { ...found, fg: { outOfGamut: false, rgba: INK.color } };

const ratioOf = (found: Finding): number => Number(found.data?.ratio ?? 0);

const inkOutcome = (
  el: Element,
  sample: Sample,
  { at, colors }: Inks,
  ctx: RuleContext
): Finding | null => {
  const order = [colors[0], colors.at(-1), ...colors.slice(1, -1)];
  let passes = false;
  let mildest: Finding | null = null;

  for (const color of order) {
    const found = color === undefined ? null : inkRun(el, at, color, ctx);

    if (found !== null && found.tier !== "certain") {
      return found;
    }

    passes ||= found === null;

    if (
      found !== null &&
      (mildest === null || ratioOf(found) > ratioOf(mildest))
    ) {
      mildest = found;
    }

    if (passes && mildest !== null) {
      return unknownReview(GRADIENT_INK_REASON, needOf(sample, ctx), {
        ...sample,
        fg: { outOfGamut: false, rgba: color ?? sample.fg.rgba },
      });
    }
  }

  return mildest;
};

const TRANSIENT: ReadonlySet<string> = new Set([MOVING_REASON, REVEAL_REASON]);

type Kept = {
  found: Finding | null;
  ink?: string | undefined;
  ride?: string | null;
  target: string;
};

type Seat = { node: Element; tone: Rgba };

const LAST: {
  blocker: Element | null;
  ground: Seat | null;
  held: boolean;
  painted: boolean;
  passed: boolean;
  plain: boolean;
  rovers: readonly Element[];
  scrolled: boolean;
  seen: WeakMap<RuleContext, WeakMap<Element, Kept>>;
  shaded: boolean;
  slides: boolean;
  strays: Set<Element>;
  tinted: boolean;
  unlaid: Element | null;
} = {
  blocker: null,
  ground: null,
  held: false,
  painted: false,
  passed: false,
  plain: false,
  rovers: [],
  scrolled: false,
  seen: new WeakMap<RuleContext, WeakMap<Element, Kept>>(),
  slides: false,
  strays: new Set(),
  tinted: false,
  shaded: false,
  unlaid: null,
};

const keptOf = (ctx: RuleContext): WeakMap<Element, Kept> => {
  let kept = LAST.seen.get(ctx);

  if (kept === undefined) {
    kept = new WeakMap();
    LAST.seen.set(ctx, kept);
  }

  return kept;
};

const rideAlong = (el: Element, ctx: RuleContext): string | null => {
  const { color, fontSize, fontWeight } = getComputedStyle(el);
  const look: unknown[] = [el.textContent, color, fontSize, fontWeight];
  let rides = false;

  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    const { backgroundColor, backgroundImage, opacity } = getComputedStyle(at);

    rides ||= roams(driftOf(at, ctx));
    look.push(backgroundColor, backgroundImage, opacity);

    if (rides && parseColor(backgroundColor)?.rgba.a === 1) {
      break;
    }
  }

  return rides ? JSON.stringify(look) : null;
};

const SLIVER = 2;

const coreOf = ({ height, left, top, width }: DOMRect): DOMRect =>
  new DOMRect(
    left + SLIVER,
    top + SLIVER,
    Math.max(0, width - SLIVER * 2),
    Math.max(0, height - SLIVER * 2)
  );

const carriedOff = (el: Element, ctx: RuleContext): Finding | null => {
  const kept = keptOf(ctx).get(el);

  return kept?.ride !== undefined &&
    kept.ride !== null &&
    kept.target === ctx.target &&
    !isSkipped(el) &&
    outOfReach(el, coreOf(wordsRect(el))) &&
    kept.ride === rideAlong(el, ctx)
    ? kept.found
    : null;
};

const remember = (
  el: Element,
  ctx: RuleContext,
  found: Finding | null
): Finding | null => {
  const kept = keptOf(ctx);
  const carried = found === null ? carriedOff(el, ctx) : null;

  if (carried !== null) {
    return carried;
  }

  if (LAST.held || TRANSIENT.has(found?.reason ?? "")) {
    if (found !== null && !kept.has(el)) {
      keepIn(kept, el, { found, target: ctx.target });
    }

    return found;
  }

  if (found === null && !LAST.painted) {
    dropFrom(kept, el);
  } else {
    keepIn(kept, el, {
      found,
      ink: found?.tier === "certain" ? getComputedStyle(el).color : undefined,
      ride: found?.tier === "certain" ? rideAlong(el, ctx) : null,
      target: ctx.target,
    });
  }

  return found;
};

const rangeOutcome = (
  el: Element,
  states: readonly State[],
  { need, sample }: { need: number; sample: Sample },
  ctx: RuleContext
): Finding | null => {
  const found = states.map((state) => {
    for (const [target, value] of state) {
      HELD.set(target, value);
    }

    try {
      return checkWith(el, ctx);
    } finally {
      HELD.clear();
    }
  });
  const top = found.at(-1) ?? null;
  const passes = found.some((item) => item === null);
  const fails = found.some((item) => item?.tier === "certain");

  if (passes && fails) {
    return unknownReview(RANGE_REASON, need, sample);
  }

  if (found.every((item) => item?.tier === "certain")) {
    return top;
  }

  return top?.tier === "review"
    ? top
    : (found.find((item) => item?.tier === "review") ?? null);
};

type Faded = {
  at: number;
  changed: boolean;
  high: number;
  low: number;
  since: number | null;
  value: string;
};

type Swing = { high: number; low: number; node: Element };

type ScriptFade = "quiet" | "fading" | Swing;

const FADING = new WeakMap<RuleContext, WeakMap<Element, Faded>>();

const SCRIPT_QUIET_MS = 1000;

const FIRST_QUIET_MS = 250;

const SCRIPT_BUDGET_MS = 5000;

const fadedOf = (ctx: RuleContext): WeakMap<Element, Faded> => {
  let faded = FADING.get(ctx);

  if (faded === undefined) {
    faded = new WeakMap();
    FADING.set(ctx, faded);
  }

  return faded;
};

const fadingNode = (
  chain: readonly Element[],
  faded: WeakMap<Element, Faded>,
  ctx: RuleContext
): Element | undefined => {
  const tracked = chain.filter((at) => scripted(at, ctx));

  return (
    tracked.find((at) => Number(getComputedStyle(at).opacity) < 1) ??
    tracked.toSorted(
      (a, b) => (faded.get(b)?.at ?? 0) - (faded.get(a)?.at ?? 0)
    )[0]
  );
};

const swingOf = (
  node: Element,
  last: Faded | undefined,
  value: string,
  ctx: RuleContext
): { high: number; low: number } => {
  const known = [last?.since === null ? undefined : last, swungIn(ctx, node)];
  const now = Number(value);

  return {
    high: Math.max(now, ...known.map((seen) => seen?.high ?? now)),
    low: Math.min(now, ...known.map((seen) => seen?.low ?? now)),
  };
};

const fading = (
  el: Element,
  chain: readonly Element[],
  ctx: RuleContext
): ScriptFade => {
  const faded = fadedOf(ctx);
  const node = fadingNode(chain, faded, ctx);

  if (node === undefined) {
    return "quiet";
  }

  const driver = driverOf(node, ctx) ?? node;
  const value = getComputedStyle(node).opacity;
  const last = faded.get(node);
  const active = last !== undefined && last.since !== null;
  const swing = swingOf(node, last, value, ctx);
  const restyled = active ? restyledAt(ctx, node) : null;
  const now = performance.now();

  if (active && restyled === null) {
    faded.set(node, { ...swing, at: now, changed: true, since: now, value });
    watchRestyle(ctx, node, value, driver);
    recheckLater(ctx, SCRIPT_QUIET_MS, el);

    return "fading";
  }

  if (
    last === undefined ||
    last.value !== value ||
    (restyled !== null && restyled > last.at)
  ) {
    const since = last?.since ?? now;
    const changed = last !== undefined;

    faded.set(node, { ...swing, at: now, changed, since, value });
    watchRestyle(ctx, node, value, driver);

    if (now - since >= SCRIPT_BUDGET_MS) {
      recheckQuietly(ctx, SCRIPT_QUIET_MS, el);

      return { ...swing, node };
    }

    recheckLater(ctx, changed ? SCRIPT_QUIET_MS : FIRST_QUIET_MS, el);

    return "fading";
  }

  const quiet = now - last.at;
  const needed = last.changed ? SCRIPT_QUIET_MS : FIRST_QUIET_MS;

  if (quiet < needed) {
    watchRestyle(ctx, node, value, driver);

    if (last.since !== null && now - last.since >= SCRIPT_BUDGET_MS) {
      recheckQuietly(ctx, needed - quiet, el);

      return { ...swing, node };
    }

    recheckLater(ctx, needed - quiet, el);

    return "fading";
  }

  last.since = null;
  unwatchRestyle(ctx, node);

  return "quiet";
};

const keptOr = (
  el: Element,
  found: Finding | null,
  ctx: RuleContext
): Finding | null => {
  LAST.held = true;

  const kept = keptOf(ctx).get(el);

  return kept?.target === ctx.target ? kept.found : found;
};

const strengthOf = (el: Element, ctx: RuleContext): number => {
  let strength = 1;

  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    strength *= readLayer(at, ctx).opacity;
  }

  return strength;
};

const waitingOr = (
  el: Element,
  found: Finding | null,
  sample: Sample,
  ctx: RuleContext
): Finding | null => {
  const last = keptOr(el, found, ctx);
  const back = parseColor(String(last?.data?.bg ?? ""));
  const { rgba } = sample.fg;
  const ink = { ...rgba, a: rgba.a * strengthOf(el, ctx) };

  return last?.tier === "certain" &&
    back !== null &&
    keptOf(ctx).get(el)?.ink !== sample.style.color &&
    contrastRatio(onto(ink, back.rgba), back.rgba) >= needOf(sample, ctx)
    ? found
    : last;
};

const UPROOTED = new WeakSet<Element>();

const looseOr = (
  el: Element,
  found: Finding | null,
  ctx: RuleContext
): Finding | null => {
  const kept = keptOr(el, found, ctx);

  return UPROOTED.has(el) ? found : kept;
};

const EARLY_WAIT_MS = 50;

const bareTo = (
  el: Element,
  { first }: Sample,
  chain: readonly Element[],
  nodes: readonly Element[],
  ctx: RuleContext
): boolean => {
  if (nodes.length === 0) {
    return false;
  }

  const text = first === null ? ownBox(el) : textRectOf(first);
  const { floor } = floorOf(chain, text, ctx);
  const depth = floor === null ? chain.length : chain.indexOf(floor);

  return nodes.some((node) => chain.indexOf(node) <= depth);
};

const underHost = (host: Element, style: CSSStyleDeclaration): boolean =>
  hasPrefix(style.zIndex, "-") && !holdsSunk(host);

type Slides = { x: boolean; y: boolean };

const slidesPast = (el: Element, free: string, host: Element): Slides => {
  let x = free === "fixed";
  let y = x;

  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    const { overflowX, overflowY, position } = styleAt(at);

    if (position === "fixed") {
      return { x: x && free !== "fixed", y: y && free !== "fixed" };
    }

    if (at === host && free !== "fixed") {
      break;
    }

    x ||=
      position === "sticky" ||
      (SCROLLING.has(overflowX) && at.scrollWidth > at.clientWidth);

    y ||=
      position === "sticky" ||
      (SCROLLING.has(overflowY) && at.scrollHeight > at.clientHeight);
  }

  return { x, y };
};

const meetsReach = (
  el: Element,
  host: Element,
  style: CSSStyleDeclaration,
  text: DOMRect
): boolean => {
  const free = style.position;

  if (free !== "absolute" && free !== "fixed") {
    return true;
  }

  const box = reachOfPseudo(host, free, style);

  if (intersects(box, text)) {
    return true;
  }

  const past = slidesPast(el, free, host);

  return (
    (past.x || (box.left < text.right && box.right > text.left)) &&
    (past.y || (box.top < text.bottom && box.bottom > text.top)) &&
    (past.x || past.y)
  );
};

const pulsesOver = (
  el: Element,
  { first }: Sample,
  { el: host, pseudo }: Side,
  chain: readonly Element[],
  ctx: RuleContext
): boolean => {
  const side = pseudo === "::after" ? "::after" : "::before";
  const style = getComputedStyle(host, pseudo);

  if (NO_CONTENT.has(style.content) || style.display === "none") {
    return false;
  }

  const text = first === null ? ownBox(el) : textRectOf(first);

  if (
    leavesHost(host, style, side) ||
    !meetsReach(el, host, style, text) ||
    staysAside(host, getComputedStyle(host), style, side)
  ) {
    return false;
  }

  const { floor } = floorOf(chain, text, ctx);
  const at = chain.indexOf(host) + Number(underHost(host, style));

  return (
    floor === null ||
    at <= chain.indexOf(floor) ||
    foreAbove(host, { last: side === "::after", style }, el)
  );
};

const GONE = 0.05;

const swingOutcome = (
  el: Element,
  { high, low, node }: Swing,
  judged: { need: number; sample: Sample; sealed: boolean },
  ctx: RuleContext
): Finding | null => {
  const states = [low, high]
    .filter((opacity) => opacity > GONE)
    .map((opacity): State => new Map([[node, opacity]]));
  const found =
    judged.sealed || states.length === 0
      ? undefined
      : rangeOutcome(el, states, judged, ctx);

  return found === undefined || found?.tier === "review"
    ? unknownReview(REVEAL_REASON, judged.need, judged.sample)
    : found;
};

const motionOutcome = (
  el: Element,
  chain: readonly Element[],
  judged: { need: number; sample: Sample; sealed: boolean },
  ctx: RuleContext
): Finding | null | undefined => {
  const motion = motionIn(chain, ctx);
  const { kind, states } = motion;

  if (
    kind === "moving" ||
    bareTo(el, judged.sample, chain, motion.grounds, ctx) ||
    motion.fores.some((side) => pulsesOver(el, judged.sample, side, chain, ctx))
  ) {
    return unknownReview(MOVING_REASON, judged.need, judged.sample);
  }

  if (kind === "early") {
    recheckLater(ctx, EARLY_WAIT_MS, el);

    return keptOr(el, null, ctx);
  }

  LAST.scrolled ||= motion.scrolled;
  LAST.slides ||= bareTo(el, judged.sample, chain, motion.slides, ctx);

  const quiet = kind === "still" && states.length === 0;
  const fade = quiet && HELD.size === 0 ? fading(el, chain, ctx) : "quiet";

  if (typeof fade === "object") {
    return swingOutcome(el, fade, judged, ctx);
  }

  if (kind === "settling" || fade === "fading") {
    return keptOr(el, null, ctx);
  }

  if (quiet || HELD.size > 0) {
    return undefined;
  }

  return judged.sealed
    ? unknownReview(SEALED_REASON, judged.need, judged.sample)
    : rangeOutcome(el, states, judged, ctx);
};

const FADE_SHARES = [0, 0.5, 1];

const dimmestOf = (at: Element, opacity: number, ctx: RuleContext): number => {
  const last = fadedOf(ctx).get(at);

  if (last === undefined || last.since === null) {
    return opacity;
  }

  return last.low > GONE ? last.low : last.high;
};

const failsFaded = (
  el: Element,
  found: Finding | null,
  ctx: RuleContext
): Finding | null => {
  if (found?.reason !== REVEAL_REASON) {
    return found;
  }

  const faded: [Element, number][] = [];

  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    if (scripted(at, ctx)) {
      faded.push([at, Number(getComputedStyle(at).opacity)]);
    }
  }

  if (faded.length === 0) {
    return found;
  }

  const last = { ...LAST };
  const waits = faded.some(
    ([at, opacity]) =>
      opacity <= POSED &&
      offPlace(at) &&
      shiftOf(at) === "shifted" &&
      driverOf(at, ctx) !== null
  );
  let full: Finding | null = null;

  try {
    if (waits) {
      for (const [at] of faded) {
        HELD.set(at, 1);
      }

      if (checkWith(el, ctx) === null && !LAST.held) {
        return null;
      }
    }

    for (const [at, opacity] of faded) {
      HELD.set(at, dimmestOf(at, opacity, ctx));
    }

    if (looksOff(el, HELD)) {
      full = checkWith(el, ctx);

      return full?.tier === "certain" ? found : full;
    }

    for (const share of FADE_SHARES) {
      for (const [at, opacity] of faded) {
        HELD.set(at, opacity + (1 - opacity) * share);
      }

      full = checkWith(el, ctx);

      if (full?.tier !== "certain" || LAST.tinted) {
        return found;
      }
    }
  } finally {
    HELD.clear();
    Object.assign(LAST, last);
  }

  return full;
};

const throughFade = (
  el: Element,
  found: Finding | null,
  again: () => Finding | null,
  ctx: RuleContext
): Finding | null => {
  if (found?.reason !== REVEAL_REASON) {
    return found;
  }

  const faded: [Element, number][] = [];

  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    if (scripted(at, ctx)) {
      faded.push([at, Number(getComputedStyle(at).opacity)]);
    }
  }

  const last = { ...LAST };

  try {
    const looks = FADE_SHARES.map((share) => {
      for (const [at, opacity] of faded) {
        HELD.set(at, opacity + (1 - opacity) * share);
      }

      return again();
    });
    const [now = null] = looks;

    return looks.every((look) => look?.tier === now?.tier) &&
      now?.tier !== "review"
      ? now
      : found;
  } finally {
    HELD.clear();
    Object.assign(LAST, last);
  }
};

const REPLAYABLE: ReadonlySet<string> = new Set([
  FRAME_REASON,
  RIM_REASON,
  IMAGE_REASON,
  INSET_REASON,
  BACKDROP_REASON,
  BLEND_REASON,
  FILTER_REASON,
  MASK_REASON,
  COVER_REASON,
  INLINE_REASON,
  PSEUDO_REASON,
  MEDIA_REASON,
  COVERED_REASON,
  SHADOW_REASON,
]);

const REPLAY_CONTROLS = "button, select, input, textarea, meter, progress";

const drawnNatively = (el: Element, style: CSSStyleDeclaration): boolean =>
  style.appearance !== "none" &&
  matchesOf(el, REPLAY_CONTROLS) &&
  lookOf(style) === defaultLook(el, style.colorScheme).look;

const undecided = (found: Finding): boolean =>
  found.tier === "review" &&
  REPLAYABLE.has(found.reason ?? "") &&
  (found.data?.ratio === "?" || found.reason === COVERED_REASON);

const approximate = (found: Finding): boolean =>
  LAST.tinted && found.tier === "certain";

const slidden = (found: Finding | null): Finding | null =>
  LAST.slides && found !== null && undecided(found)
    ? { ...found, reason: MOVING_REASON }
    : found;

const grounded = (
  el: Element,
  found: Finding | null,
  ctx: RuleContext
): Finding | null => {
  const { ground, strays } = LAST;
  const sample = sampleOf(el, ctx);

  if (
    found?.tier !== "certain" ||
    ground === null ||
    sample === null ||
    sample.fg.rgba.a < 1 ||
    !unfaded(ctx) ||
    [...strays].some((node) => !paintsAbove(ground.node, node))
  ) {
    return found;
  }

  const ink = sample.fg.rgba;
  const need = needOf(sample, ctx);
  const cast = visibleShadow(castBy(sample.style));
  const shade = cast ? oneShadow(sample, ctx)?.shade : null;
  const ratio =
    shade === null || shade === undefined
      ? contrastRatio(ink, ground.tone)
      : shadedBest(ink, ground.tone, shade);

  if (
    shade === undefined ||
    ratio >= need ||
    (shade !== null && rimsGlyphs(ground.tone, shade, need))
  ) {
    return unknownReview(cast ? SHADOW_REASON : COVER_REASON, need, sample);
  }

  return {
    ...found,
    data: {
      ...found.data,
      bg: toCss(ground.tone),
      ratio: Math.floor(ratio * CENTS) / CENTS,
    },
  };
};

type Course = { rect: DOMRect; rider: Element | null };

const RIDE_KEYS: ReadonlySet<string> = new Set([
  "composite",
  "computedOffset",
  "easing",
  "offset",
  "transform",
  "translate",
]);

const goesStraight = (el: Element, ctx: RuleContext): boolean => {
  const drift = driftOf(el, ctx);
  const moves = playingOn(el);

  return (
    roams(drift) &&
    drift.ahead.y === drift.behind.y &&
    moves.length === 1 &&
    moves.every(({ effect }) => {
      const frames =
        effect instanceof KeyframeEffect ? effect.getKeyframes() : [];

      return (
        frames.length === 2 &&
        frames.every((frame) =>
          Object.keys(frame).every((key) => RIDE_KEYS.has(key))
        )
      );
    })
  );
};

const paintsAsIs = (el: Element, ctx: RuleContext): boolean =>
  chainOf(el, ctx).every((node) => {
    const { style } = readLayer(node, ctx);

    return (
      unmasked(style) &&
      style.mixBlendMode === "normal" &&
      inertFilter(style.filter)
    );
  });

const laneOver = (
  el: Element,
  ground: Element,
  ctx: RuleContext
): Course | null => {
  const words = wordsRect(el);
  const from = inkParent(el);
  let low = words.left;
  let high = words.right;
  let rider: Element | null = null;

  for (
    let at: Element | null = from;
    at !== null && !holdsFlat(at, ground);
    at = flatParentOf(at)
  ) {
    const style = styleAt(at);

    if (style.position === "absolute" || style.position === "fixed") {
      return null;
    }

    if (at !== el && CLIPPING.has(style.overflowX)) {
      const port = at.getBoundingClientRect();

      low = Math.max(low, port.left);
      high = Math.min(high, port.right);
    }

    if (ridesAcross(at, ctx)) {
      if (rider !== null || !goesStraight(at, ctx)) {
        return null;
      }

      rider = at;
      low = Number.NEGATIVE_INFINITY;
      high = Number.POSITIVE_INFINITY;
    } else if (!settledLayer(at)) {
      return null;
    }
  }

  const whole =
    from === el && rider === null && low <= words.left && high >= words.right;

  return Number.isFinite(low) && Number.isFinite(high) && high > low && !whole
    ? { rect: new DOMRect(low, words.top, high - low, words.height), rider }
    : null;
};

const plainGround = (
  el: Element,
  ground: Element,
  ctx: RuleContext
): boolean => {
  let context = flatParentOf(ground);

  while (context !== null && !isolates(context)) {
    context = flatParentOf(context);
  }

  return (
    steady(ground, ctx) &&
    (context === null || !flowsInline(context)) &&
    !startsOwn(el)
  );
};

const loopersIn = (strip: Element, ctx: RuleContext): readonly Element[] => {
  const memo = ctx.slice(
    "contrast:loopers",
    () => new Map<Element, readonly Element[]>()
  );
  const known =
    memo.get(strip) ??
    Element.prototype.getAnimations
      .call(strip, { subtree: true })
      .flatMap(({ effect }) =>
        effect instanceof KeyframeEffect &&
        effect.target !== null &&
        longRun(effect.getComputedTiming())
          ? [effect.target]
          : []
      );

  memo.set(strip, known);

  return known;
};

const movesAlone = (
  el: Element,
  ground: Element,
  rider: Element | null,
  ctx: RuleContext
): boolean => {
  let strip = flatParentOf(el);

  while (strip !== null && !holdsFlat(strip, ground)) {
    strip = flatParentOf(strip);
  }

  return (
    strip !== null && loopersIn(strip, ctx).every((target) => target === rider)
  );
};

const clearOnGround = (
  el: Element,
  sample: Sample,
  ground: Element,
  ctx: RuleContext
): boolean => {
  const lane = laneOver(el, ground, ctx);

  if (
    lane === null ||
    !plainGround(el, ground, ctx) ||
    !paintsAsIs(el, ctx) ||
    !movesAlone(el, ground, lane.rider, ctx) ||
    ![el, ground].every((from) => steadyTo(from, ground, el))
  ) {
    return false;
  }

  const { rect, rider } = lane;
  const fg = sample.fg.rgba;
  const need = needOf(sample, ctx);
  const judge: Judge = {
    base: () => BACK_MIX,
    el,
    fails: false,
    fg,
    floor: ground,
    inner: null,
    need,
    text: rect,
    whole: true,
  };
  const tone = groundTone(ground, getComputedStyle(ground), judge, ctx);

  if (tone === null || contrastRatio(fg, tone) < need) {
    return false;
  }

  const holds = othersHold({ ...judge, base: () => tone }, ctx);
  const harmless: typeof holds = (node, ...rest) =>
    (sample.from === el || !paintsAbove(node, el)) && holds(node, ...rest);

  return (
    !underOthers(sample.from, wordsRect(el), ctx, harmless, false, true) &&
    (rider === null ||
      !underOthers(
        sample.from,
        rect,
        ctx,
        (node, ...rest) => holdsFlat(rider, node) || harmless(node, ...rest),
        false,
        true
      ))
  );
};

const onGround = (
  el: Element,
  found: Finding | null,
  ctx: RuleContext
): Finding | null => {
  const { blocker } = LAST;
  const sample = sampleOf(el, ctx);

  if (
    found?.reason !== COVERED_REASON ||
    blocker === null ||
    sample === null ||
    sample.unread ||
    sample.fg.rgba.a < 1 ||
    !unfaded(ctx) ||
    visibleShadow(castBy(sample.style)) ||
    !clearOnGround(el, sample, blocker, ctx)
  ) {
    return found;
  }

  LAST.painted = true;

  return null;
};

const castDecides = (sample: Sample, ctx: RuleContext): boolean =>
  visibleShadow(castsBy(sample.style)) &&
  (LAST.shaded || !castHoldsAnywhere(sample, needOf(sample, ctx), ctx));

const replayable = (
  el: Element,
  found: Finding | null,
  ctx: RuleContext
): Sample | null => {
  if (
    LAST.held ||
    LAST.scrolled ||
    LAST.slides ||
    !LAST.plain ||
    found === null ||
    !(undecided(found) || approximate(found))
  ) {
    return null;
  }

  const sample = sampleOf(el, ctx);

  if (
    sample === null ||
    sample.unread ||
    sample.sealed ||
    sample.from !== el ||
    sample.first?.parentNode !== el ||
    textClipped(sample.style) ||
    castDecides(sample, ctx)
  ) {
    return null;
  }

  return found.data?.ratio !== "?" ||
    found.data.color === undefined ||
    found.data.color === toCss(sample.fg.rgba)
    ? sample
    : null;
};

const paintedData = (
  sample: Sample,
  { back, ink, seen }: Spot,
  need: number,
  ctx: RuleContext
): Data => {
  const authored = sample.style.webkitTextFillColor || sample.style.color;

  return {
    ...shapeOf(need, sample),
    bg: toCss(back),
    fg: toCss(ink),
    ratio: Math.floor(seen * CENTS) / CENTS,
    space: spaceOf(authored),
    ...authoredData(sample, authored, need === THRESHOLDS[ctx.target].large),
  };
};

const spotted = (
  el: Element,
  sample: Sample,
  spot: Spot,
  ctx: RuleContext
): Finding => {
  const need = needOf(sample, ctx);
  const reason = spot.seen < need ? SPOT_REASON : ROUNDING_REASON;

  return {
    data: paintedData(sample, spot, need, ctx),
    reason: looksDisabled(sample.from) ? DISABLED_REASON : reason,
    rule: RULE_ID,
    tier: "review",
  };
};

const wordsRect = (el: Element): DOMRect => {
  const box = el.getBoundingClientRect();
  const words = inkBox(el);
  const from = Math.max(words.top, box.top);
  const to = Math.min(words.bottom, box.bottom);

  return to > from
    ? new DOMRect(words.left, from, words.width, to - from)
    : words;
};

const replayFailed = (
  el: Element,
  sample: Sample,
  outcome: Outcome,
  ctx: RuleContext
): Finding | null => {
  const { best, clear } = outcome;
  const need = needOf(sample, ctx);
  const shape = shapeOf(need, sample);
  const data = paintedData(sample, outcome, need, ctx);

  if (looksDisabled(sample.from)) {
    return { data, reason: DISABLED_REASON, rule: RULE_ID, tier: "review" };
  }

  return verdict(
    {
      el,
      exact: false,
      fg: sample.fg,
      size: sample.size,
      axis: axisOf(sample.style),
      mapped: best,
      textRect: wordsRect(el),
      weight: shape.weight,
    },
    best,
    data,
    EMPTY_WALK,
    ctx,
    (node) => !paintsAbove(node, el) || clear.includes(node)
  );
};

const ROUNDED = 0.01;

const knownColors = (
  found: Finding | null,
  painted: Finding | null,
  { best, guessed, worst }: Outcome
): Finding | null => {
  const ratio = Number(found?.data?.ratio);

  return guessed &&
    found?.data !== undefined &&
    painted?.tier === "certain" &&
    ratio >= worst - ROUNDED &&
    ratio <= best + ROUNDED
    ? { ...painted, data: found.data }
    : painted;
};

const failsBare = (found: Finding | null, need: number): boolean =>
  found?.reason === COVERED_REASON &&
  typeof found.data?.ratio === "number" &&
  found.data.ratio < need;

const mostlyBare = ({ letters }: Outcome): boolean => {
  const bare = letters.filter((letter) => letter.bare).length;

  return bare > 0 && bare * 2 >= letters.length;
};

const nookedLetter = (
  found: Finding | null,
  { guessed, letters }: Outcome,
  { rgba }: Sample["fg"],
  need: number
): Witness | null => {
  const bare = letters
    .filter((letter) => letter.bare)
    .toSorted((a, b) => b.best - a.best);

  return found?.reason === PSEUDO_REASON &&
    !guessed &&
    bare.length * 2 >= letters.length &&
    bare.every(
      ({ best, ink }) =>
        best < need &&
        CHANNELS.every(
          (channel) => Math.abs(ink[channel] - rgba[channel]) <= ROUNDS
        )
    )
    ? (bare[0] ?? null)
    : null;
};

const veiledFailure = (
  el: Element,
  sample: Sample,
  found: Finding | null,
  outcome: Outcome,
  ctx: RuleContext
): Finding | null => {
  const need = needOf(sample, ctx);
  const letter = nookedLetter(found, outcome, sample.fg, need);

  if (letter !== null) {
    return replayFailed(el, sample, { ...outcome, ...letter }, ctx);
  }

  if (
    found === null ||
    !failsBare(found, need) ||
    !(outcome.worst > 1 || mostlyBare(outcome))
  ) {
    return found;
  }

  const { reason: _reason, ...bare } = found;

  return {
    ...bare,
    ...(outcome.guessed
      ? {}
      : { data: paintedData(sample, outcome, need, ctx) }),
    tier: "certain",
  };
};

const SNUG = 1.15;

const refined = (
  found: Finding,
  outcome: Outcome,
  { data, need }: { data: () => Data; need: number },
  measure: () => Finding | null
): Finding => {
  const { best, loose, seen, worst } = outcome;

  if (worst >= need) {
    return { ...found, reason: COVERED_REASON, tier: "review" };
  }

  const exact = best < need ? measure() : null;

  if (exact?.tier === "certain") {
    return exact;
  }

  const stated = Number(found.data?.ratio);
  const near = stated >= worst - ROUNDED && stated <= best + ROUNDED;

  return loose || seen >= need || (near && (best < need || best > worst * SNUG))
    ? found
    : { ...found, data: data() };
};

const nudged = ({ a, b, g, r }: Rgba, by: number): Rgba => ({
  a,
  b: Math.min(1, Math.max(0, b + by)),
  g: Math.min(1, Math.max(0, g + by)),
  r: Math.min(1, Math.max(0, r + by)),
});

const ratioWithin = ({ back, ink }: Spot, by: number): number => {
  const step = luminance(ink) < luminance(back) ? by : -by;

  return contrastRatio(nudged(ink, -step), nudged(back, step));
};

const ROUNDS = TOLERANCE / BYTE;

const roundsTo = (spot: Spot, need: number): boolean =>
  ratioWithin(spot, ROUNDS) >= need;

const roundsBelow = (spot: Spot, need: number): boolean =>
  ratioWithin(spot, -ROUNDS) < need;

const uncovered = (
  el: Element,
  sample: Sample,
  found: Finding | null,
  outcome: Outcome,
  ctx: RuleContext
): Finding | null => {
  const need = needOf(sample, ctx);

  if (
    found?.reason !== COVERED_REASON ||
    outcome.loose ||
    outcome.veiled ||
    !Number.isFinite(outcome.best) ||
    outcome.seen >= need ||
    !roundsTo(outcome, need)
  ) {
    return found;
  }

  const painted = replayFailed(el, sample, outcome, ctx);

  return painted?.tier === "review" ? painted : found;
};

const weakest = (outcome: Outcome, need: number): Witness | null => {
  if (outcome.waits || outcome.loose || outcome.veiled) {
    return null;
  }

  let found: Witness | null = null;

  for (const letter of outcome.letters) {
    if (letter.best < need && (found === null || letter.best < found.best)) {
      found = letter;
    }
  }

  return found;
};

const ARRIVE_MS = 3000;

const ARRIVING = new WeakMap<Element, number>();

const READING = new WeakMap<Element, number>();

const STIRRED = new WeakMap<Element, number>();

const GLEAMED = new WeakMap<Node, number>();

const GREETED = new WeakMap<Node, number>();

const GLEAM_MS = 200;

const COVERING: ReadonlySet<string> = new Set([
  COVER_REASON,
  COVERED_REASON,
  MEDIA_REASON,
]);

const late = (el: Element, ctx: RuleContext, starts = ARRIVING): boolean => {
  const now = performance.now();
  const since = starts.get(el) ?? now;
  const left = ARRIVE_MS - (now - since);

  starts.set(el, since);

  if (left > 0) {
    recheckLater(ctx, left, el);
  }

  return left <= 0;
};

const sameTone = (a: Rgba, b: Rgba): boolean =>
  (["b", "g", "r"] as const).every(
    (channel) => Math.round(a[channel] * BYTE) === Math.round(b[channel] * BYTE)
  );

const onOwnFill = (
  el: Element,
  sample: Sample,
  outcome: Outcome,
  ctx: RuleContext
): boolean => {
  if (!outcome.even || outcome.veiled || sample.fg.rgba.a < 1) {
    return false;
  }

  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    const { bg, wide } = readLayer(at, ctx);

    if (bg.a === 1) {
      return !wide && sameTone(bg, outcome.back);
    }
  }

  const canvas = canvasColor(ctx);

  return (
    !canvas.unknown && !canvas.dark && sameTone(canvas.color, outcome.back)
  );
};

const mixed = (
  el: Element,
  {
    found,
    outcome,
    sample,
  }: { found: Finding | null; outcome: Outcome; sample: Sample },
  ctx: RuleContext
): Finding | null => {
  const need = needOf(sample, ctx);
  const letter = weakest(outcome, need);

  if (letter !== null) {
    return replayFailed(el, sample, { ...outcome, ...letter }, ctx);
  }

  if (outcome.waits) {
    return waitingOr(el, late(el, ctx) ? found : null, sample, ctx);
  }

  if (outcome.loose) {
    return looseOr(el, found, ctx);
  }

  if (outcome.seen >= need && onOwnFill(el, sample, outcome, ctx)) {
    LAST.painted = true;

    return null;
  }

  const { spot } = outcome;
  const clear =
    found !== null &&
    spot !== null &&
    spot.seen >= need &&
    !roundsBelow(spot, need);

  return spot === null || outcome.seen < need || clear
    ? uncovered(el, sample, found, outcome, ctx)
    : spotted(el, sample, spot, ctx);
};

const waitsWith = (
  el: Element,
  found: Finding | null,
  { waits }: Outcome,
  ctx: RuleContext
): Finding | null =>
  waits && found !== null && !approximate(found)
    ? keptOr(el, late(el, ctx) ? found : null, ctx)
    : found;

const castUnseen = (
  sample: Sample,
  { worst }: Outcome,
  need: number
): boolean => visibleShadow(castsBy(sample.style)) && worst < need;

const ownFailure = (
  el: Element,
  sample: Sample,
  found: Finding | null,
  outcome: Outcome,
  ctx: RuleContext
): Finding | null => {
  if (
    found === null ||
    outcome.waits ||
    outcome.loose ||
    !failsBare(found, needOf(sample, ctx)) ||
    !onOwnFill(el, sample, outcome, ctx)
  ) {
    return null;
  }

  const { reason: _reason, ...bare } = found;

  return { ...bare, tier: "certain" };
};

const unlaidOf = (found: Finding): Finding => ({
  ...found,
  reason: LAZY_REASON,
  tier: "review",
});

const untilReady = (
  found: Finding | null,
  outcome: "asleep" | "pending" | "unrested"
): Finding | null => {
  const rough = found !== null && approximate(found);

  if (outcome === "pending") {
    return rough ? found : null;
  }

  return rough && outcome === "asleep" ? unlaidOf(found) : found;
};

const replayed = (
  el: Element,
  found: Finding | null,
  ctx: RuleContext
): Finding | null => {
  const sample = replayable(el, found, ctx);

  if (sample === null) {
    return found;
  }

  const canvas = canvasColor(ctx);
  const outcome = replayOf(
    {
      canvas: canvas.unknown || canvas.dark ? null : canvas.color,
      cast: castBeside(el, ctx),
      coat: glowCoat,
      el,
      ink: sample.fg.rgba,
      native: drawnNatively,
      need: needOf(sample, ctx),
      vivid: sample.fg.outOfGamut ? (sample.fg.mapped ?? sample.fg.rgba) : null,
    },
    ctx
  );

  if (outcome === null) {
    return found;
  }

  if (typeof outcome === "string") {
    return waitingOr(el, untilReady(found, outcome), sample, ctx);
  }

  if (!outcome.waits) {
    ARRIVING.delete(el);
  }

  const need = needOf(sample, ctx);

  if (castUnseen(sample, outcome, need)) {
    return (
      ownFailure(el, sample, found, outcome, ctx) ??
      waitsWith(el, found, outcome, ctx)
    );
  }

  if (found !== null && approximate(found)) {
    return refined(
      found,
      outcome,
      { data: () => paintedData(sample, outcome, need, ctx), need },
      () =>
        outcome.loose
          ? null
          : knownColors(found, replayFailed(el, sample, outcome, ctx), outcome)
    );
  }

  if (outcome.worst >= need) {
    LAST.painted = true;

    return outcome.loose ? looseOr(el, null, ctx) : null;
  }

  if (outcome.best >= need) {
    return mixed(el, { found, outcome, sample }, ctx);
  }

  if (outcome.loose) {
    return looseOr(el, found, ctx);
  }

  return outcome.veiled
    ? veiledFailure(el, sample, found, outcome, ctx)
    : knownColors(found, replayFailed(el, sample, outcome, ctx), outcome);
};

const sunkTones = (textShadow: string, back: Rgba): Rgba[] | null => {
  const tones: Rgba[] = [];
  let shade = back;

  for (const part of textShadow.split(SHADOW_SPLIT).toReversed()) {
    if (SUNK_SHADOW.test(part)) {
      const color = parseColor(part.match(COLOR_TOKEN)?.[0] ?? "");

      if (color === null || color.outOfGamut) {
        return null;
      }

      shade = onto(color.rgba, shade);
      tones.push(shade);
    }
  }

  return tones;
};

const edgesChecked = (
  el: Element,
  found: Finding | null,
  ctx: RuleContext
): Finding | null => {
  if (found?.tier !== "certain") {
    return found;
  }

  const style = sampleOf(el, ctx)?.style ?? styleOf(el);

  if (castBy(style) === style.textShadow) {
    return found;
  }

  const back = parseColor(String(found.data?.bg))?.rgba;
  const ink = parseColor(style.webkitTextFillColor || style.color);
  const tones =
    back === undefined || ink === null || ink.outOfGamut
      ? null
      : sunkTones(style.textShadow, back);

  if (back !== undefined && ink !== null && tones !== null) {
    const faded = toCss(ink.rgba) !== found.data?.fg;
    const own = contrastRatio(ink.rgba, back);
    const helps = tones
      .flatMap((tone) => [lower(ink.rgba, tone), upper(ink.rgba, tone)])
      .map((edge) => contrastRatio(edge, back))
      .some(
        (ratio) =>
          ratio > own && (faded || ratio >= Number(found.data?.need ?? 0))
      );

    if (!helps) {
      return found;
    }
  }

  return { ...found, reason: SHADOW_REASON, tier: "review" };
};

const FIRST_WAIT_MS = 8000;

const PLAY_WAIT_MS = 12_000;

const SWAP_WAIT_MS = 3000;

type Standing = {
  cancel: (() => void) | null;
  crossed: number;
  paused: boolean;
  resumed: boolean;
  since: number | null;
  state: "failed" | "open" | "passed" | "unsure";
  waited: number;
};

const UNJUDGED: Standing = {
  cancel: null,
  crossed: Number.NEGATIVE_INFINITY,
  paused: false,
  resumed: false,
  since: null,
  state: "open",
  waited: 0,
};

const JUDGED = new WeakMap<RuleContext, WeakMap<Element, Standing>>();

const judgedOf = (ctx: RuleContext): WeakMap<Element, Standing> => {
  let judged = JUDGED.get(ctx);

  if (judged === undefined) {
    judged = new WeakMap();
    JUDGED.set(ctx, judged);
  }

  return judged;
};

const WAITING = new WeakMap<
  RuleContext,
  WeakMap<Animation, WeakMap<Element, true>>
>();

const recheckAfter = (
  { last }: Passage,
  el: Element,
  ctx: RuleContext
): void => {
  const waiting = WAITING.get(ctx) ?? new WeakMap();
  const els = waiting.get(last) ?? new WeakMap<Element, true>();

  WAITING.set(ctx, waiting);
  waiting.set(last, els);

  if (els.has(el)) {
    return;
  }

  els.set(el, true);

  const ref = new WeakRef(el);

  const done = (): void => {
    const at = ref.deref();

    last.removeEventListener("finish", done);
    last.removeEventListener("cancel", done);

    if (at !== undefined) {
      els.delete(at);
      recheckQuietly(ctx, 0, at);
    }
  };

  last.addEventListener("finish", done);
  last.addEventListener("cancel", done);
};

const isDrawn = ({ drawing }: Passage): boolean => drawing;

const stateOf = (found: Finding | null): Standing["state"] => {
  if (found === null) {
    return "passed";
  }

  return found.tier === "certain" ? "failed" : "unsure";
};

const settled = (
  el: Element,
  found: Finding | null,
  passages: readonly Passage[],
  ctx: RuleContext
): Finding | null => {
  const now = performance.now();
  const before = judgedOf(ctx).get(el) ?? UNJUDGED;

  before.cancel?.();

  judgedOf(ctx).set(el, {
    cancel: null,
    crossed: passages.some(isDrawn) ? now : before.crossed,
    paused: false,
    resumed: false,
    since: null,
    state: stateOf(found),
    waited: before.waited + now - (before.since ?? now),
  });

  return found;
};

const holdOf = (
  el: Element,
  passages: readonly Passage[],
  { crossed, paused, since, state }: Standing & { since: number },
  ctx: RuleContext
): number => {
  const runs = passages.some((passage) => passage.runs);

  if (state === "unsure") {
    return 0;
  }

  if (state === "open") {
    return passages.some(
      (passage) => passage.runs && passage.left <= FIRST_WAIT_MS
    )
      ? since + FIRST_WAIT_MS
      : 0;
  }

  if (runs) {
    return since + PLAY_WAIT_MS;
  }

  if (paused) {
    return since + FIRST_WAIT_MS;
  }

  if (state === "failed") {
    return since + SWAP_WAIT_MS;
  }

  return Math.min(
    since + PLAY_WAIT_MS,
    Math.max(crossed, drawnOver(el, ctx) ? since : crossed) + SWAP_WAIT_MS
  );
};

const sameFailure = (
  data: Finding["data"],
  { data: next, reason }: Finding,
  runs: boolean
): boolean =>
  reason === MASK_REASON && runs
    ? next?.color !== undefined &&
      next.color === data?.fg &&
      next.need === data.need
    : reason !== SHADOW_REASON &&
      next?.fg !== undefined &&
      next.fg === data?.fg &&
      next.bg === data.bg &&
      (next.need ?? data.need) === data.need;

const stillFails = (
  el: Element,
  next: Finding,
  runs: boolean,
  ctx: RuleContext
): Finding | null => {
  const kept = keptOf(ctx).get(el);
  const found = kept?.target === ctx.target ? kept.found : null;

  return found?.tier === "certain" &&
    !UPROOTED.has(el) &&
    sameFailure(found.data, next, runs) &&
    !paintedUnder(el, ctx)
    ? found
    : null;
};

type Waiting = Standing & { since: number };

const waitingFrom = (
  before: Standing,
  living: readonly Passage[],
  now: number
): Waiting => {
  const runs = living.some((passage) => passage.runs);
  const resumes =
    runs && before.paused && before.since !== null && !before.resumed;

  return {
    cancel: null,
    crossed: living.some(isDrawn) ? now : before.crossed,
    paused: living.length > 0 && !runs,
    resumed: resumes || before.resumed,
    since: resumes ? now : (before.since ?? now),
    state: before.state,
    waited: before.waited,
  };
};

const outwaited = (
  el: Element,
  found: Finding,
  passages: readonly Passage[],
  ctx: RuleContext
): Finding | null => {
  const now = performance.now();
  const before = judgedOf(ctx).get(el) ?? UNJUDGED;
  const living = passages.filter(({ lives }) => lives);
  const standing = waitingFrom(before, living, now);
  const fails =
    standing.state === "failed"
      ? stillFails(
          el,
          found,
          living.some((passage) => passage.runs),
          ctx
        )
      : null;
  const left =
    standing.state === "failed" && fails === null
      ? 0
      : holdOf(el, living, standing, ctx) - now;

  before.cancel?.();

  if (left <= 0) {
    const mayResume =
      standing.paused && !standing.resumed && standing.state === "passed";

    judgedOf(ctx).set(
      el,
      mayResume
        ? standing
        : {
            ...standing,
            since: null,
            state: "unsure",
            waited: standing.waited + now - standing.since,
          }
    );

    return found;
  }

  judgedOf(ctx).set(el, {
    ...standing,
    cancel: recheckIn(ctx, left, el, standing.waited < PLAY_WAIT_MS),
  });

  LAST.held = true;

  return fails;
};

const passing = (el: Element, ctx: RuleContext): boolean => {
  if (stirs()) {
    return !late(el, ctx, STIRRED);
  }

  const quiet = quietIn();
  const now = performance.now();
  const since = STIRRED.get(el) ?? now;

  if (
    quiet === 0 ||
    judgedOf(ctx).get(el)?.state !== "passed" ||
    now - since > ARRIVE_MS
  ) {
    return false;
  }

  STIRRED.set(el, since);
  recheckLater(ctx, quiet, el);

  return true;
};

const sheenOver = (
  el: Element,
  found: Finding,
  ctx: RuleContext
): Element | undefined =>
  found.reason === IMAGE_REASON || found.reason === PSEUDO_REASON
    ? CHAIN.find(
        (node) =>
          mayHavePseudos(node, ctx) &&
          glidesOver(node, ctx) &&
          pseudoReach(node).some((rect) => inkOver(el, rect))
      )
    : undefined;

const GLEAMS = new WeakMap<RuleContext, WeakMap<Element, () => void>>();

const gleamsOf = (ctx: RuleContext): WeakMap<Element, () => void> => {
  let known = GLEAMS.get(ctx);

  if (known === undefined) {
    known = new WeakMap();
    GLEAMS.set(ctx, known);
  }

  return known;
};

const unwatched = (el: Element, ctx: RuleContext): void => {
  gleamsOf(ctx).get(el)?.();
  gleamsOf(ctx).delete(el);
};

const outlasted = (starts: WeakMap<Node, number>, at: Node): boolean => {
  const now = performance.now();
  const since = starts.get(at) ?? now;

  starts.set(at, since);

  return now - since >= ARRIVE_MS;
};

const gleams = (el: Element, found: Finding, ctx: RuleContext): boolean => {
  const state = judgedOf(ctx).get(el)?.state ?? "open";
  const passed = state === "passed";
  const host =
    passed || state === "open" ? sheenOver(el, found, ctx) : undefined;

  unwatched(el, ctx);

  if (host === undefined) {
    GLEAMED.delete(el);

    return false;
  }

  if (
    passed
      ? outlasted(GLEAMED, el)
      : outlasted(GREETED, host.parentNode ?? host)
  ) {
    return false;
  }

  gleamsOf(ctx).set(el, recheckIn(ctx, GLEAM_MS, el, true));

  return true;
};

const unready = (el: Element, found: Finding, ctx: RuleContext): boolean => {
  const { waits, wake } = budgetOf(ctx);

  if (
    waits ||
    (maySnow(ctx) &&
      (found.reason === COVERED_REASON || found.reason === MEDIA_REASON))
  ) {
    return true;
  }

  if (wake !== null && whenRead(wake) && !late(el, ctx, READING)) {
    return true;
  }

  return COVERING.has(found.reason ?? "")
    ? passing(el, ctx)
    : gleams(el, found, ctx);
};

const DOUBT_MS = 1500;

const DOUBT_BUDGET_MS = 4000;

type Doubt = {
  cancel: (() => void) | null;
  since: number | null;
  words: string | null;
};

type Doubts = { from: number; last: number; texts: WeakMap<Element, Doubt> };

const DOUBTS = new WeakMap<RuleContext, Doubts>();

const doubtsOf = (ctx: RuleContext): Doubts => {
  let known = DOUBTS.get(ctx);

  if (known === undefined) {
    known = { from: 0, last: Number.NEGATIVE_INFINITY, texts: new WeakMap() };
    DOUBTS.set(ctx, known);
  }

  return known;
};

const mayHold = (doubts: Doubts, now: number): boolean => {
  if (now - doubts.last > DOUBT_MS * 2) {
    doubts.from = now;
  }

  doubts.last = now;

  return now - doubts.from < DOUBT_BUDGET_MS;
};

const undoubted = (
  el: Element,
  found: Finding | null,
  ctx: RuleContext
): void => {
  const { texts } = doubtsOf(ctx);

  texts.get(el)?.cancel?.();

  if (found === null) {
    texts.set(el, { cancel: null, since: null, words: el.textContent });
  } else {
    texts.delete(el);
  }
};

const doubted = (el: Element, found: Finding, ctx: RuleContext): boolean => {
  const doubts = doubtsOf(ctx);
  const doubt = doubts.texts.get(el);

  if (
    doubt?.words !== el.textContent ||
    judgedOf(ctx).get(el)?.state !== "passed" ||
    (found.reason !== COVER_REASON && found.reason !== COVERED_REASON)
  ) {
    return false;
  }

  const now = performance.now();

  doubt.since ??= now;
  doubt.cancel?.();
  doubt.cancel = null;

  const left = doubt.since + DOUBT_MS - now;

  if (left <= 0 || !mayHold(doubts, now)) {
    return false;
  }

  doubt.cancel = recheckIn(ctx, left, el, true);

  return true;
};

const calmed = (
  el: Element,
  found: Finding | null,
  ctx: RuleContext
): Finding | null => {
  const passages = passagesOver(el, ctx);

  for (const passage of passages) {
    if (passage.lives) {
      recheckAfter(passage, el, ctx);
    }
  }

  if (LAST.held) {
    return found;
  }

  if (found?.tier !== "review") {
    undoubted(el, found, ctx);
    GLEAMED.delete(el);
    unwatched(el, ctx);
  }

  if (found?.tier === "review") {
    if (unready(el, found, ctx)) {
      return keptOr(el, null, ctx);
    }

    if (doubted(el, found, ctx)) {
      LAST.held = true;

      return null;
    }
  }

  return found?.tier === "review" && REPLAYABLE.has(found.reason ?? "")
    ? outwaited(el, found, passages, ctx)
    : settled(el, found, passages, ctx);
};

const PRESSABLE =
  'a[href], button, summary, label, [role="button"], [role="link"]';

const MAX_SLEEPERS = 200;

const ASLEEP = 0.05;

const HIGHLIGHT = 8;

const WAKE_MS = 3000;

type Coated = { bg: Rgba | null; node: Element; rect: DOMRect };

type Sleeper = {
  layers: () => readonly Coated[];
  node: Element;
  rect: DOMRect;
  waking: boolean;
};

type Waking = { opacity: number; since: number };

const WOKEN = new WeakMap<Element, Waking>();

const sleeps = (node: Element, opacity: number): boolean => {
  if (opacity <= ASLEEP) {
    WOKEN.set(node, { opacity, since: Number.POSITIVE_INFINITY });

    return true;
  }

  const last = WOKEN.get(node);

  if (last === undefined || opacity >= 1) {
    WOKEN.delete(node);

    return false;
  }

  if (last.opacity !== opacity) {
    WOKEN.set(node, { opacity, since: performance.now() });

    return true;
  }

  return performance.now() - last.since < WAKE_MS;
};

const slideOf = (
  node: Element,
  ctx: RuleContext
): { x: number; y: number } | null => {
  const { a, b, c, d, e, f, is2D } = new DOMMatrixReadOnly(
    getComputedStyle(node).transform
  );
  const { height, width } = rectOf(node, ctx);
  const onlyMoved = is2D && a === 1 && b === 0 && c === 0 && d === 1;

  return onlyMoved &&
    (e !== 0 || f !== 0) &&
    Math.abs(e) < width - EDGE &&
    Math.abs(f) < height - EDGE
    ? { x: e, y: f }
    : null;
};

const landedBox = (
  { height, left, top, width }: DOMRect,
  { x, y }: { x: number; y: number }
): DOMRect => new DOMRect(left - x, top - y, width, height);

const paintedIn = (sleeper: Element, ctx: RuleContext): Coated[] =>
  [sleeper, ...flatInside(sleeper, ctx).slice(0, MAX_SLEEPERS)].flatMap(
    (node) => {
      const style = getComputedStyle(node);
      const bg = parseColor(style.backgroundColor)?.rgba;
      const known =
        !MEDIA_TAGS.has(tagOf(node)) &&
        style.backgroundImage === "none" &&
        bg !== undefined;

      return known && bg.a === 0
        ? []
        : [{ bg: known ? bg : null, node, rect: rectOf(node, ctx) }];
    }
  );

const coatedIn = (sleeper: Element, ctx: RuleContext): Coated[] => {
  const layers = paintedIn(sleeper, ctx);
  const slide = slideOf(sleeper, ctx);

  return slide === null
    ? layers
    : layers.flatMap((layer) => [
        layer,
        { ...layer, rect: landedBox(layer.rect, slide) },
      ]);
};

const sleptIn = (node: Element, ctx: RuleContext): DOMRect => {
  const box = rectOf(node, ctx);
  const slept = new DOMRect(
    box.left,
    box.top,
    Math.max(box.width, node.scrollWidth),
    Math.max(box.height, node.scrollHeight)
  );
  const slide = slideOf(node, ctx);

  return slide === null
    ? slept
    : new DOMRect(
        slept.left - Math.max(0, slide.x),
        slept.top - Math.max(0, slide.y),
        slept.width + Math.abs(slide.x),
        slept.height + Math.abs(slide.y)
      );
};

const viewportHeld = (el: Element): boolean =>
  indexIn("contrast:viewport-held", el, () => {
    for (let at: Element | null = el; at; at = flatParentOf(at)) {
      if (styleAt(at).position === "fixed") {
        return true;
      }
    }

    return false;
  });

const closedMenu = (node: Element, ctx: RuleContext): boolean =>
  viewportHeld(node) &&
  flatInside(node, ctx).some((part) => matchesOf(part, FOCUSABLE));

const passesOver = (rect: DOMRect, text: DOMRect): boolean => {
  const top = text.top + WIN.scrollY;
  const past = top - Math.max(0, pageHeight() - WIN.innerHeight);

  return (
    rect.left <= text.left &&
    rect.right >= text.right &&
    top >= rect.top &&
    past + text.height <= rect.bottom
  );
};

const sleepersIn = (el: Element, ctx: RuleContext): readonly Sleeper[] =>
  foundAcross("contrast:sleepers", el, ctx, (root) =>
    selectIn(root, '[style*="opacity"]').flatMap((node) => {
      const opacity = Number(getComputedStyle(node).opacity);

      return opacity < 1 &&
        scripted(node, ctx) &&
        sleeps(node, opacity) &&
        !closedMenu(node, ctx)
        ? [
            {
              layers: lazy(() => coatedIn(node, ctx)),
              node,
              rect: sleptIn(node, ctx),
              waking: opacity > ASLEEP,
            },
          ]
        : [];
    })
  );

const lightsUp = (control: Element | null, rect: DOMRect): boolean => {
  if (control === null) {
    return false;
  }

  const box = control.getBoundingClientRect();

  return contains(
    new DOMRect(
      box.left - HIGHLIGHT,
      box.top - HIGHLIGHT,
      box.width + HIGHLIGHT * 2,
      box.height + HIGHLIGHT * 2
    ),
    rect
  );
};

const underText = (
  node: Element,
  el: Element,
  floor: Element | null
): boolean =>
  !(floor !== null && sunkUnder(node, floor)) &&
  !paintsAbove(node, el) &&
  paintsBetween(node, el, floor);

const wakesUnder = (
  { bg, node, rect }: Coated,
  el: Element,
  {
    back,
    control,
    floor,
    ink,
    need,
    text,
  }: {
    back: Rgba;
    control: Element | null;
    floor: Element | null;
    ink: Rgba;
    need: number;
    text: DOMRect;
  }
): boolean =>
  (viewportHeld(node) && !viewportHeld(el)
    ? passesOver(rect, text)
    : contains(rect, text)) &&
  !lightsUp(control, rect) &&
  (bg === null || contrastRatio(ink, onto(bg, back)) >= need) &&
  underText(node, el, floor);

const lettersBox = (el: Element, ctx: RuleContext): DOMRect =>
  shown(el, TEXT_BOX) ?? rectOf(el, ctx);

const LEFT_FOR_LATER = "[data-src], [data-srcset], [data-lazy-src]";

const growsLater = (img: HTMLImageElement): boolean =>
  (img.naturalWidth <= 1 ||
    (matchesOf(img, LEFT_FOR_LATER) && hasPrefix(img.currentSrc, "data:"))) &&
  getComputedStyle(img).aspectRatio === "auto";

const LINES_UP = /flex|grid/u;

const newGrowth = (): Map<Element, boolean> => new Map();

const growsWithin = (top: Element, ctx: RuleContext): boolean => {
  const known = ctx.pass("contrast:may-grow", newGrowth);
  let grows = known.get(top);

  if (grows === undefined) {
    const parent = boxParentOf(top);

    grows =
      parent !== null && LINES_UP.test(getComputedStyle(parent).display)
        ? growsWithin(parent, ctx)
        : flatInside(top, ctx).some((img) => isPicture(img) && growsLater(img));

    known.set(top, grows);
  }

  return grows;
};

const ridesAlone = (from: Element, top: Element): boolean => {
  for (let at: Element | null = from; at !== top; at = flatParentOf(at)) {
    if (at === null) {
      return true;
    }

    const { overflowX, overflowY, position } = styleAt(at);

    if (
      position === "fixed" ||
      position === "sticky" ||
      SCROLLING.has(overflowX) ||
      SCROLLING.has(overflowY) ||
      (at !== from && overflowX === "hidden" && at.scrollWidth > at.clientWidth)
    ) {
      return true;
    }
  }

  return false;
};

const shutOut = (
  layer: Element,
  el: Element,
  text: DOMRect,
  ctx: RuleContext
): boolean =>
  cutOffFrom(layer, el, text, ctx, (clip) => {
    const top = commonOf(clip, el);

    if (
      top === null ||
      ridesAlone(clip, top) ||
      ridesAlone(el, top) ||
      growsWithin(top, ctx)
    ) {
      return false;
    }

    wakeOnSwell(clip, el, ctx);

    return true;
  });

const sleeperUnder = (
  el: Element,
  colors: { back: Rgba; ink: Rgba; need: number },
  ctx: RuleContext
): Sleeper | null => {
  const sleepers = sleepersIn(el, ctx);

  if (sleepers.length === 0) {
    return null;
  }

  const text = lettersBox(el, ctx);
  const { floor } = floorOf(CHAIN, text, ctx);
  const control = flatClosestOf(el, PRESSABLE);

  return (
    sleepers.find(
      ({ layers, node, rect }) =>
        !holdsFlat(node, el) &&
        !(control !== null && holdsFlat(control, node)) &&
        (viewportHeld(node) || intersects(rect, text)) &&
        layers().some(
          (layer) =>
            wakesUnder(layer, el, { ...colors, control, floor, text }) &&
            !shutOut(layer.node, el, text, ctx)
        )
    ) ?? null
  );
};

const newDawns = (): Map<Element, Coated[]> => new Map();

const FULL_BLEED = 0.98;

const APPEARS: ReadonlySet<string> = new Set(["all", "opacity"]);

const dawnIn = (host: Element, name: (typeof PSEUDOS)[number]): Coated[] => {
  const style = getComputedStyle(host, name);
  const { position } = style;

  if (
    (position !== "absolute" && position !== "fixed") ||
    style.content === "none" ||
    !(Number(style.zIndex) < 0) ||
    Number(style.opacity) > ASLEEP ||
    !parseTransitions(style).some(
      ({ ms, property }) => ms > 0 && APPEARS.has(property)
    )
  ) {
    return [];
  }

  const rgba = parseColor(style.backgroundColor)?.rgba;
  const bg = style.backgroundImage === "none" ? (rgba ?? null) : null;

  return bg?.a === 0
    ? []
    : [{ bg, node: host, rect: reachOfPseudo(host, position, style) }];
};

const dawnsOf = (host: Element, ctx: RuleContext): readonly Coated[] => {
  const known = ctx.pass("contrast:dawns", newDawns);
  const dawns =
    known.get(host) ??
    (rectOf(host, ctx).width >= WIN.innerWidth * FULL_BLEED
      ? PSEUDOS.flatMap((name) => dawnIn(host, name))
      : []);

  known.set(host, dawns);

  return dawns;
};

const dawnsUnder = (
  el: Element,
  { back, ink, need }: { back: Rgba; ink: Rgba; need: number },
  ctx: RuleContext
): boolean => {
  const text = lettersBox(el, ctx);
  const { floor } = floorOf(CHAIN, text, ctx);
  let dawns = false;

  for (let at = flatParentOf(el); at !== null; at = flatParentOf(at)) {
    dawns ||= dawnsOf(at, ctx).some(
      ({ bg, rect }) =>
        contains(rect, text) &&
        (bg === null || contrastRatio(ink, onto(bg, back)) >= need)
    );

    if (dawns && stacks(getComputedStyle(at), false)) {
      return true;
    }

    if (at === floor) {
      return false;
    }
  }

  return dawns;
};

const asReveal = (found: Finding, reason: string = REVEAL_REASON): Finding => ({
  ...found,
  data: { ...found.data, color: String(found.data?.fg), ratio: "?" },
  reason,
  tier: "review",
});

const awakened = (
  el: Element,
  found: Finding | null,
  ctx: RuleContext
): Finding | null => {
  const back = parseColor(String(found?.data?.bg ?? ""))?.rgba;
  const ink = parseColor(String(found?.data?.fg ?? ""))?.rgba;
  const need = Number(found?.data?.need);

  if (
    found?.tier !== "certain" ||
    back === undefined ||
    ink === undefined ||
    Number.isNaN(need)
  ) {
    return found;
  }

  const sleeper = sleeperUnder(el, { back, ink, need }, ctx);

  if (sleeper === null) {
    return dawnsUnder(el, { back, ink, need }, ctx) ? asReveal(found) : found;
  }

  if (sleeper.waking) {
    recheckLater(ctx, WAKE_MS, el);
  }

  return asReveal(found);
};

const LAZY_SOURCE = /^data-.*(?:lazy|original|src)/u;

const LAZY_FILL_NAMES = [
  "data-background",
  "data-background-image",
  "data-bg",
  "data-bg-image",
  "data-bg-src",
  "data-bgset",
  "data-lazy-background",
];

const LAZY_STYLE_NAMES = ["data-lazy-style", "data-style"];

const FILLS_LATER = /(?:^|;)\s*background(?:-image)?\s*:[^;]*url\(/iu;

const LAZY_SOURCE_NAMES = ["data-image-src", "data-lazy-src", "data-src"];

const anyOf = (names: readonly string[]): string =>
  names.map((name) => `[${name}]`).join(",");

const LAZY_BOX =
  '[class*="lazy" i]:not(.lazyloaded), [uk-img], [data-uk-img], [data-parallax]';

const LAZY_FILLS = `:is(${anyOf([...LAZY_FILL_NAMES, ...LAZY_STYLE_NAMES])}, ${LAZY_BOX}):not(audio, embed, iframe, img, script, source, video)`;

const PICTURE_FILE = /\.(?:avif|gif|jpe?g|png|svg|webp)\b/iu;

const PICTURE_URL = /^\s*(?:url\(|data:image\/|https?:|\/)/iu;

const PICTURE_HOST =
  /^\s*(?:https?:)?\/\/(?:[^/?]*\.)?(?:images?|imgix|imgs?|photos?)\b[^/?]*\/|^\s*(?:https?:)?\/\/[^?]*\?(?:.*&)?(?:crop|fit|fm)=/iu;

const STAND_IN = 2;

const OWN_TEXT = /^(?:alt|class|id|longdesc|on.*|src|srcset|style|title)$/u;

const namesSource = (el: Element): boolean =>
  el.getAttributeNames().some((name) => {
    if (OWN_TEXT.test(name)) {
      return false;
    }

    const value = attrOf(el, name)?.trim() ?? "";

    return LAZY_SOURCE.test(name) ? value !== "" : PICTURE_FILE.test(value);
  });

const LAZY_CLASS = /(?:^|\s)lazy(?:-?load(?:ing)?)?(?:\s|$)/u;

const LAZY_DONE =
  /(?:^|\s)(?!\S*(?:not|un))(?:[a-z]+[-_])*(?:image|img|is|lazy|ll)?loaded(?:\s|$)/iu;

const LAZY_FLAGS: readonly [string, string][] = [
  ["data-ll-status", "loaded"],
  ["data-loaded", "true"],
  ["data-was-processed", "true"],
];

const standsIn = (img: HTMLImageElement): boolean =>
  hasPrefix(img.currentSrc, "data:") &&
  Math.max(img.naturalWidth, img.naturalHeight) <= STAND_IN &&
  Math.min(img.offsetWidth, img.offsetHeight) > STAND_IN;

const PROMISED_NAMES = [
  "data-lazy-src",
  "data-lazy-srcset",
  "data-original",
  "data-src",
  "data-srcset",
];

const fileOf = (url: string): string => {
  const file = url.split(/[?#]/u)[0]?.split("/").at(-1) ?? "";

  try {
    return decodeURIComponent(file);
  } catch {
    return file;
  }
};

const namesFile = (value: string, file: string): boolean =>
  [value, ...value.split(/[\s,]+/u)].some((url) => fileOf(url) === file);

const promisedBy = (img: HTMLImageElement): string[] => {
  const picture = img.parentElement;
  const sources =
    picture instanceof HTMLPictureElement
      ? [...picture.querySelectorAll("source")]
      : [];

  return [img, ...sources].flatMap((el) =>
    PROMISED_NAMES.map((name) => attrOf(el, name)?.trim() ?? "").filter(
      (value) => value !== ""
    )
  );
};

const namesOther = (img: HTMLImageElement): boolean => {
  const promised = promisedBy(img);

  if (promised.length === 0) {
    return false;
  }

  const file = fileOf(img.currentSrc);

  return file !== "" && !promised.some((value) => namesFile(value, file));
};

const marksLazy = (img: HTMLImageElement): boolean => {
  const names = attrOf(img, "class") ?? "";

  return (
    LAZY_CLASS.test(names) &&
    !LAZY_DONE.test(names) &&
    !LAZY_FLAGS.some(([name, value]) => attrOf(img, name) === value)
  );
};

const hiddenYet = (img: HTMLImageElement): boolean =>
  marksLazy(img) && Number(getComputedStyle(img).opacity) === 0;

const unloaded = (img: HTMLImageElement): boolean =>
  !img.complete ||
  standsIn(img) ||
  hiddenYet(img) ||
  ((img.currentSrc === "" ||
    hasPrefix(img.currentSrc, "data:") ||
    Math.max(img.naturalWidth, img.naturalHeight) <= STAND_IN) &&
    namesSource(img));

const FILL_NAME = /^data-(?:.*-)?(?:background|bg)(?:-.*)?$/u;

const TILE_NAME = /^data-(?:lazy-)?(?:image|img)(?:-(?:src|url))?$/u;

const FILE_URL = /^[^\s"'{}]+\.(?:avif|gif|jpe?g|png|svg|webp)(?:[?#]\S*)?$/iu;

const EXTENSION = /\.\w+$/u;

const WORD_CHAR = /[\p{L}\p{N}]/u;

const showsFile = (el: Element, url: string): boolean => {
  const stem = fileOf(url).replace(EXTENSION, "");

  return [...el.querySelectorAll("img")].some((img) => {
    const source = img.currentSrc || (attrOf(img, "src") ?? "");
    const file = fileOf(source);

    return (
      !hasPrefix(source, "data:") &&
      hasPrefix(file, stem) &&
      !WORD_CHAR.test(file.charAt(stem.length)) &&
      img.getClientRects().length > 0
    );
  });
};

const namesBackground = (el: Element): boolean =>
  el.getAttributeNames().some((name) => {
    const url = (attrOf(el, name) ?? "").trim();

    return (
      FILE_URL.test(url) &&
      (FILL_NAME.test(name) || (TILE_NAME.test(name) && !showsFile(el, url)))
    );
  });

const namesFill = (el: Element): boolean =>
  LAZY_FILL_NAMES.some((name) => PICTURE_URL.test(attrOf(el, name) ?? "")) ||
  [...LAZY_FILL_NAMES, ...LAZY_SOURCE_NAMES].some((name) =>
    PICTURE_FILE.test(attrOf(el, name) ?? "")
  ) ||
  LAZY_STYLE_NAMES.some((name) => FILLS_LATER.test(attrOf(el, name) ?? "")) ||
  (matchesOf(el, LAZY_BOX) &&
    (namesBackground(el) ||
      LAZY_SOURCE_NAMES.some((name) =>
        PICTURE_HOST.test(attrOf(el, name) ?? "")
      )));

const unfilled = (el: Element): boolean => {
  if (!namesFill(el)) {
    return false;
  }

  const { backgroundImage } = getComputedStyle(el);

  return backgroundImage === "none" || backgroundImage.includes('url("data:');
};

const waitsForImage = (picture: Element): boolean =>
  picture.querySelector("img") === null && namesSource(picture);

const IMAGE_TAG = /-(?:image|img|photo|picture)$/u;

const LOADERS = ["data-src", "data-srcset", "poster", "src", "srcset"]
  .map(
    (name) =>
      `[${name}]:not(audio, embed, iframe, img, input, script, source, track, video)`
  )
  .join(",");

const loadsImage = (el: Element): boolean =>
  tagOf(el).includes("-") &&
  el.shadowRoot === null &&
  [...el.querySelectorAll("canvas, img, svg, video")].every(
    (node) => node.getClientRects().length === 0
  ) &&
  (IMAGE_TAG.test(tagOf(el)) ||
    PICTURE_FILE.test(attrOf(el, "poster") ?? attrOf(el, "src") ?? ""));

const waitsToPlay = (video: HTMLVideoElement): boolean =>
  video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA &&
  video.error === null &&
  (video.preload !== "none" || video.autoplay) &&
  (attrOf(video, "src") !== null || video.querySelector("source") !== null) &&
  Number(getComputedStyle(video).opacity) === 0;

const unloadedIn = (el: Element, ctx: RuleContext): readonly Element[] =>
  foundAcross<Element>("contrast:unloaded", el, ctx, (root) => [
    ...selectIn<HTMLImageElement>(root, "img").filter(unloaded),
    ...selectIn(root, LAZY_FILLS).filter(unfilled),
    ...selectIn(root, "picture").filter(waitsForImage),
    ...selectIn<HTMLVideoElement>(root, "video").filter(waitsToPlay),
    ...selectIn(root, LOADERS).filter(loadsImage),
  ]);

const placeholdersIn = (
  el: Element,
  ctx: RuleContext
): readonly HTMLImageElement[] =>
  foundAcross("contrast:placeholders", el, ctx, (root) =>
    selectIn<HTMLImageElement>(root, "img").filter(namesOther)
  );

const BLANK_RATIO = 2;

const heldAround = (
  el: Element,
  floor: Element | null,
  blank: boolean,
  ctx: RuleContext
): Element[] => {
  const held: Element[] = [];

  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    held.push(
      ...[at, ...heldInside(at, ctx)].filter((node) => {
        const state = pictureHeld(node, ctx);

        return state === "yes" || (blank && state === "maybe");
      })
    );

    if (at === floor) {
      return held;
    }
  }

  return held;
};

const NEARLY_OPAQUE = 0.98;

const cardUnder = (text: DOMRect, ctx: RuleContext): Element | null => {
  const { floor } = floorOf(CHAIN, text, ctx);

  if (floor !== null) {
    return floor;
  }

  const remains = CHAIN.reduce(
    (product, node) => product * readLayer(node, ctx).opacity,
    1
  );

  return remains < NEARLY_OPAQUE
    ? null
    : (CHAIN.find(
        (node) =>
          readLayer(node, ctx).bg.a >= 1 && contains(fillOf(node, ctx), text)
      ) ?? null);
};

const drawnAsWords = (node: Element): node is HTMLImageElement =>
  isPicture(node) &&
  node.complete &&
  node.naturalWidth === 0 &&
  (attrOf(node, "alt")?.trim() ?? "") !== "";

type Loose = { free: boolean; visible: boolean };

const newLoose = (): Map<Element, Loose> => new Map();

const looseOf = (node: Element, ctx: RuleContext): Loose => {
  const known = ctx.pass("contrast:loose", newLoose);
  let loose = known.get(node);

  if (loose === undefined) {
    const { aspectRatio, visibility } = getComputedStyle(node);

    loose = { free: aspectRatio === "auto", visible: visibility === "visible" };
    known.set(node, loose);
  }

  return loose;
};

const unsized = (node: Element, text: DOMRect, ctx: RuleContext): boolean =>
  isPicture(node) &&
  (drawnAsWords(node) ||
    (rectOf(node, ctx).height < text.height && looseOf(node, ctx).free)) &&
  looseOf(node, ctx).visible;

const spillsFrom = (
  host: Element,
  text: DOMRect,
  ctx: RuleContext
): boolean => {
  const box = rectOf(host, ctx);

  return (
    box.left < text.right &&
    box.right > text.left &&
    (text.top < box.top - 1 || text.bottom > box.bottom + 1)
  );
};

const PIXELS = /^[\d.]+px$/u;

const PERCENT = /^[\d.]+%$/u;

const TALLEST = 2;

const LINES = 3;

const askedFor = (
  img: HTMLImageElement,
  name: "height" | "max-width" | "width"
): string => {
  const style = getComputedStyle(img);

  if (typeof img.computedStyleMap === "function") {
    const asked = img.computedStyleMap().get(name)?.toString() ?? "auto";

    return asked === "auto" && style.display === "inline"
      ? img.style.getPropertyValue(name) || asked
      : asked;
  }

  const used = style.getPropertyValue(name);

  return name === "height" &&
    leadingNumber(used) <= leadingNumber(style.fontSize) * LINES
    ? "auto"
    : used;
};

const lengthOf = (asked: string, whole: number): number | null => {
  if (PIXELS.test(asked)) {
    return leadingNumber(asked);
  }

  return PERCENT.test(asked) ? (leadingNumber(asked) * whole) / 100 : null;
};

const PASSES = /^(?:contents|inline|table-.*)$/u;

const HUGS = /^(?:inline|table)/u;

const wraps = (el: Element, inner: number, ctx: RuleContext): boolean => {
  const style = getComputedStyle(el);
  const { borderSpacing, cssFloat, display, position } = style;
  const above = boxParentOf(el);

  if (above === null || PASSES.test(display)) {
    return above !== null;
  }

  const spare = hasSuffix(display, "table") ? leadingNumber(borderSpacing) : 0;

  return (
    (HUGS.test(display) ||
      cssFloat !== "none" ||
      OUT_OF_FLOW.has(position) ||
      LINES_UP.test(getComputedStyle(above).display)) &&
    boxIn(rectOf(el, ctx), style, "content-box").width <= inner + spare * 2 + 1
  );
};

const frameAround = (
  img: HTMLImageElement,
  box: DOMRect,
  ctx: RuleContext
): Element | null => {
  if (OUT_OF_FLOW.has(getComputedStyle(img).position)) {
    return img.offsetParent;
  }

  let frame = flatParentOf(img);
  let inner = box.width;

  while (frame !== null && wraps(frame, inner, ctx)) {
    inner = Math.max(inner, rectOf(frame, ctx).width);
    frame = flatParentOf(frame);
  }

  return frame;
};

const laterBox = (img: HTMLImageElement, ctx: RuleContext): DOMRect => {
  const box = rectOf(img, ctx);
  const around = frameAround(img, box, ctx);
  const frame = around === null ? box : rectOf(around, ctx);
  const wide = Math.min(
    lengthOf(askedFor(img, "width"), frame.width) ?? frame.width,
    lengthOf(askedFor(img, "max-width"), frame.width) ?? Infinity
  );
  const height = askedFor(img, "height");
  const tall = PIXELS.test(height)
    ? leadingNumber(height)
    : Math.max(wide * TALLEST, height === "auto" ? 0 : frame.height);
  const left = Math.min(box.left, Math.max(frame.left, box.right - wide));
  const right = Math.max(box.right, box.left + wide);
  const rises =
    OUT_OF_FLOW.has(getComputedStyle(img).position) ||
    (around !== null && !getComputedStyle(around).display.includes("block"));
  const top = rises
    ? Math.min(box.top, Math.max(frame.top, box.bottom - tall))
    : box.top;

  return new DOMRect(
    left,
    top,
    right - left,
    Math.max(box.bottom, box.top + tall) - top
  );
};

const LOOSE_LINE: Readonly<RegExp> = /^(?:auto$|span )/u;

const namesLine = (...ends: readonly string[]): boolean =>
  ends.some((end) => !LOOSE_LINE.test(end));

const pinsCell = (style: CSSStyleDeclaration): boolean =>
  namesLine(style.gridRowStart, style.gridRowEnd) &&
  namesLine(style.gridColumnStart, style.gridColumnEnd);

const sharesCell = (
  el: Element,
  style: CSSStyleDeclaration,
  waiting: readonly Element[],
  ctx: RuleContext
): Element | null =>
  (pinsCell(style) ? waiting : []).find((node) => {
    const grid = boxParentOf(el);
    const cell =
      grid !== null && hasSuffix(getComputedStyle(grid).display, "grid")
        ? flatKids(grid, ctx).find((kid) => holdsFlat(kid, node))
        : undefined;

    return (
      cell !== undefined &&
      cell !== el &&
      getComputedStyle(cell).gridArea === style.gridArea
    );
  }) ?? null;

const newPhotoFrames = (): Map<Element, Element | null> => new Map();

const failedToLoad = (img: HTMLImageElement): boolean =>
  img.complete &&
  img.naturalWidth === 0 &&
  img.currentSrc !== "" &&
  !hasPrefix(img.currentSrc, "data:");

const photoFrameOf = (
  img: HTMLImageElement,
  ctx: RuleContext
): Element | null => {
  const known = ctx.pass("contrast:photo-frames", newPhotoFrames);
  let frame = known.get(img);

  if (frame === undefined) {
    frame =
      failedToLoad(img) || getComputedStyle(img).display === "none"
        ? null
        : frameAround(img, rectOf(img, ctx), ctx);

    known.set(img, frame);
  }

  return frame;
};

const holdsPhotoRoom = (
  node: Element,
  el: Element,
  { floor, text }: { floor: Element | null; text: DOMRect },
  ctx: RuleContext
): boolean => {
  if (!isPicture(node)) {
    return false;
  }

  const frame = photoFrameOf(node, ctx);

  if (frame === null) {
    return false;
  }

  const box = rectOf(frame, ctx);

  return (
    intersects(box, text) &&
    !holdsFlat(frame, el) &&
    intersects(clipTo(laterBox(node, ctx), box), text) &&
    underText(node, el, floor) &&
    !flooredOver(frame, el, text, ctx)
  );
};

const hungOverPicture = (
  el: Element,
  text: DOMRect,
  { floor, images }: { floor: Element | null; images: readonly Element[] },
  ctx: RuleContext
): Element | null => {
  const waiting = images.filter((node) => unsized(node, text, ctx));
  let free: ReturnType<typeof freeOf> = "";

  if (waiting.length === 0) {
    return null;
  }

  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    const style = getComputedStyle(at);

    if (free === "absolute" && freed(free, style) === "") {
      const host = at;
      const spills = spillsFrom(host, text, ctx);
      const cover = waiting.find(
        (node) =>
          holdsFlat(host, node) &&
          !holdsFlat(node, el) &&
          (drawnAsWords(node)
            ? intersects(laterBox(node, ctx), text)
            : spills || holdsPhotoRoom(node, el, { floor, text }, ctx))
      );

      if (cover !== undefined) {
        return cover;
      }

      free = "";
    }

    const mate = sharesCell(at, style, waiting, ctx);

    if (mate !== null) {
      return mate;
    }

    if (at === floor) {
      return null;
    }

    free = freeOf(free, style);
  }

  return null;
};

const reaches = (
  node: Element,
  el: Element,
  text: DOMRect,
  ctx: RuleContext
): boolean => {
  const parent = drawnAsWords(node) ? flatParentOf(node) : null;

  if (contains(rectOf(node, ctx), text)) {
    return true;
  }

  return (
    drawnAsWords(node) &&
    parent !== null &&
    !holdsFlat(parent, el) &&
    contains(rectOf(parent, ctx), text) &&
    intersects(laterBox(node, ctx), text)
  );
};

const hidTillLoad = (node: Element): boolean => {
  const parent = flatParentOf(node);

  return (
    (isPicture(node)
      ? node.currentSrc === "" || hasPrefix(node.currentSrc, "data:")
      : loadsImage(node)) &&
    namesSource(node) &&
    parent !== null &&
    getComputedStyle(parent).visibility === "visible"
  );
};

const hasPicture = (media: Element): boolean =>
  media instanceof HTMLVideoElement
    ? media.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
    : isPicture(media) && media.complete && media.naturalWidth > 0;

const inClearWrapper = (media: Element, el: Element): boolean => {
  for (
    let at = flatParentOf(media);
    at !== null && !holdsFlat(at, el);
    at = flatParentOf(at)
  ) {
    if (Number(getComputedStyle(at).opacity) === 0) {
      return true;
    }
  }

  return false;
};

const unshownIn = (el: Element, text: DOMRect, ctx: RuleContext): Element[] =>
  foundAcross<Element>("contrast:media", el, ctx, (root) => [
    ...selectIn(root, "img, video"),
  ]).filter(
    (media) =>
      hasPicture(media) &&
      contains(rectOf(media, ctx), text) &&
      inClearWrapper(media, el)
  );

const awaitsPicture = (
  el: Element,
  found: Finding | null,
  ctx: RuleContext
): Finding | null => {
  if (found?.tier !== "certain") {
    return found;
  }

  const switched = switchesPictures(el, ctx);
  const blank = Number(found.data?.ratio) < BLANK_RATIO;
  const text = lettersBox(el, ctx);
  const images = [
    ...unloadedIn(el, ctx),
    ...(blank ? unshownIn(el, text, ctx) : []),
  ];
  const blanks = placeholdersIn(el, ctx);

  if (!switched && images.length === 0 && blanks.length === 0) {
    return found;
  }

  const floor = cardUnder(text, ctx);
  const pending = switched
    ? [...images, ...heldAround(el, floor, blank, ctx)]
    : images;

  const lies = (node: Element): boolean =>
    reaches(node, el, text, ctx) &&
    (getComputedStyle(node).visibility === "visible" || hidTillLoad(node)) &&
    (holdsFlat(node, el)
      ? floor === null || holdsFlat(floor, node)
      : underText(node, el, floor));

  const awaited =
    pending.find(lies) ??
    blanks.find((img) => lies(img) && (marksLazy(img) || evenPicture(img))) ??
    hungOverPicture(el, text, { floor, images }, ctx);

  if (awaited === null) {
    return found;
  }

  if (isPicture(awaited)) {
    wakeOnLoad(awaited, el, ctx);
  }

  return { ...found, reason: MEDIA_REASON, tier: "review" };
};

const unloadedUnder = (
  el: Element,
  rect: DOMRect,
  ctx: RuleContext
): boolean => {
  const images = unloadedIn(el, ctx).filter((node) => node !== el);

  if (images.length === 0) {
    return false;
  }

  const { floor } = floorOf(chainOf(el, ctx), rect, ctx);

  return (
    images.some(
      (node) =>
        contains(rectOf(node, ctx), rect) &&
        (getComputedStyle(node).visibility === "visible" ||
          hidTillLoad(node)) &&
        (holdsFlat(node, el)
          ? floor === null || holdsFlat(floor, node)
          : underText(node, el, floor))
    ) || hungOverPicture(el, rect, { floor, images }, ctx) !== null
  );
};

const FAINT = 0.4;

const NEARLY_GONE = 0.2;

const SETS_UP_FADE = /(?:^|;)\s*(?:animation|--[\w-]*(?:delay|duration))/u;

const fadesIn = (el: Element): boolean => {
  const { transitionDuration, transitionProperty, willChange } =
    getComputedStyle(el);
  const spans = argsOfList(transitionDuration);

  return (
    willChange.includes("opacity") ||
    SETS_UP_FADE.test(attrOf(el, "style") ?? "") ||
    playingOn(el).length > 0 ||
    argsOfList(transitionProperty).some(
      (name, at) =>
        name.trim() === "opacity" && cycled(spans, at, "0s").trim() !== "0s"
    )
  );
};

const wordsIn = (el: Element, ctx: RuleContext): number =>
  flatText(el, ctx).replace(/\s+/gu, "").length;

const TAB_STOP = '[tabindex="0"]';

const USABLE = [
  PRESSABLE,
  "input",
  "textarea",
  "select",
  '[contenteditable]:not([contenteditable="false"])',
  ...[
    "checkbox",
    "gridcell",
    "menuitem",
    "menuitemcheckbox",
    "menuitemradio",
    "option",
    "radio",
    "slider",
    "switch",
    "tab",
    "treeitem",
  ].map((role) => `[role="${role}"]`),
].join(", ");

const pans = (el: Element): boolean => {
  const { overflowX, overflowY } = getComputedStyle(el);

  return SCROLLING.has(overflowX) || SCROLLING.has(overflowY);
};

const isUsable = (el: Element): boolean => {
  if (flatClosestOf(el, USABLE) !== null) {
    return true;
  }

  let at = flatClosestOf(el, TAB_STOP);

  while (at !== null && pans(at)) {
    const above = flatParentOf(at);

    at = above && flatClosestOf(above, TAB_STOP);
  }

  return at !== null;
};

const isFaintBlock = (at: Element, el: Element, ctx: RuleContext): boolean => {
  const { opacity } = readLayer(at, ctx);

  return (
    opacity < FAINT &&
    !isUsable(at) &&
    motionIn([at], ctx).states.length === 0 &&
    (opacity < NEARLY_GONE ||
      (wordsIn(at, ctx) > wordsIn(el, ctx) && fadesIn(at)))
  );
};

type DimStep = { at: Element; block: boolean };

const dimSteps = (el: Element, ctx: RuleContext): DimStep[] => {
  const dims: DimStep[] = [];

  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    dims.push({ at, block: isFaintBlock(at, el, ctx) });
  }

  return dims.slice(0, dims.findLastIndex(({ block }) => block) + 1);
};

const heldUp = (
  dims: readonly DimStep[],
  again: () => Finding | null,
  ctx: RuleContext
): Finding | null => {
  const last = { ...LAST };

  try {
    for (const { at, block } of dims) {
      if (block || (readLayer(at, ctx).opacity >= FAINT && fadesIn(at))) {
        HELD.set(at, 1);
      }
    }

    return again();
  } finally {
    HELD.clear();
    Object.assign(LAST, last);
  }
};

const throughFaint = (
  el: Element,
  found: Finding | null,
  {
    again,
    ask,
  }: { again: () => Finding | null; ask: (found: Finding) => Finding },
  ctx: RuleContext
): Finding | null => {
  const dims = found?.tier === "certain" ? dimSteps(el, ctx) : [];

  if (found === null || dims.length === 0) {
    return found;
  }

  const full = heldUp(dims, again, ctx);

  if (full?.tier !== "certain") {
    return ask(found);
  }

  return dims.some(({ at, block }) => block && fadesIn(at)) ? full : found;
};

const faintly = (
  el: Element,
  found: Finding | null,
  ctx: RuleContext
): Finding | null =>
  throughFaint(
    el,
    found,
    {
      again: () => checkWith(el, ctx),
      ask: (seen) => asReveal(seen, FAINT_REASON),
    },
    ctx
  );

const OVER_HALF = 0.5;

const inkMet = (box: DOMRect, ink: readonly DOMRect[]): number =>
  ink.reduce((sum, line) => sum + overlapOf(line, box), 0);

const OPEN_CLIP = /^(?:none|inset\([^1-9)]*(?:round.*)?\))$/u;

const CORNER_COUNT = 4;

const CORNERS = "0 0,100% 0,100% 100%,0 100%";

const clipsNothing = (clip: string): boolean => {
  const points = /^polygon\((?<points>[^()]*)\)$/u.exec(clip)?.groups?.points;

  if (points === undefined) {
    return OPEN_CLIP.test(clip);
  }

  const corners = points
    .split(",")
    .map((point) => point.trim().replace(/\b0(?:px|%)/gu, "0"));

  return [corners, corners.toReversed()].some(
    (turn) =>
      turn.length === CORNER_COUNT &&
      `${CORNERS},${CORNERS}`.includes(turn.join(","))
  );
};

const shows = (style: CSSStyleDeclaration): boolean =>
  style.display !== "none" &&
  style.visibility === "visible" &&
  Number(style.opacity) > ASLEEP &&
  !hasPrefix(style.getPropertyValue("clip"), "rect") &&
  clipsNothing(style.clipPath) &&
  !style.filter.includes("opacity(") &&
  unmasked(style) &&
  (parseColor(style.webkitTextFillColor || style.color)?.rgba.a ?? 1) > ASLEEP;

const redrawn = (el: Element): boolean => {
  const words = (el.textContent ?? "").trim();
  const ink = inkRects(el);
  const size = ink.reduce((sum, { height, width }) => sum + width * height, 0);

  return PSEUDOS.some((side) => {
    const style = getComputedStyle(el, side);
    const { content, position, zIndex } = style;
    const said = saidIn(content);

    return (
      position === "absolute" &&
      shows(style) &&
      !hasPrefix(zIndex, "-") &&
      said.length > 2 &&
      said.slice(1, -1).trim() === words &&
      inkMet(sweptPseudo(blockOf(el, position), style, el), ink) >
        size * OVER_HALF
    );
  });
};

const underItsTwin = (el: Element, found: Finding | null): Finding | null =>
  found?.tier === "certain" && redrawn(el)
    ? asReveal(found, PSEUDO_REASON)
    : found;

const byWord = (
  el: Element,
  found: Finding | null,
  ctx: RuleContext
): Finding | null =>
  found?.tier === "certain" && lightsByWord(el, ctx)
    ? { ...found, reason: WORDS_REASON, tier: "review" }
    : found;

type Revealed = {
  at: number;
  color: string;
  found: Finding | null;
  look: string;
} | null;

const REVEALED = new WeakMap<RuleContext, WeakMap<Element, Revealed>>();

const REVEALS: ReadonlySet<string> = new Set([REVEAL_REASON, WORDS_REASON]);

const revealedOf = (ctx: RuleContext): WeakMap<Element, Revealed> => {
  const known = REVEALED.get(ctx) ?? new WeakMap<Element, Revealed>();

  REVEALED.set(ctx, known);

  return known;
};

const standingOf = (el: Element, ctx: RuleContext): string => {
  const { fontSize, fontWeight } = readLayer(el, ctx).style;
  const look = [ctx.target, el.textContent, fontSize, fontWeight];

  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    const { bg, style } = readLayer(at, ctx);

    look.push(style.backgroundColor, style.backgroundImage);

    if (bg.a === 1) {
      break;
    }
  }

  return JSON.stringify(look);
};

const dimmedBy = (el: Element, ctx: RuleContext): Element[] => {
  const found: Element[] = [];

  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    if (readLayer(at, ctx).opacity < 1 && scripted(at, ctx)) {
      found.push(at);
    }
  }

  return found;
};

const onceShown = (
  el: Element,
  found: Finding | null,
  ctx: RuleContext
): Finding | null => {
  const revealed = revealedOf(ctx);
  const known = revealed.get(el);

  if (REVEALS.has(found?.reason ?? "")) {
    if (
      known?.look === standingOf(el, ctx) &&
      (found?.reason === WORDS_REASON ||
        (known.color === getComputedStyle(el).color &&
          (known.found !== null ||
            ctx.swept?.(dimmedBy(el, ctx), known.at) === true)))
    ) {
      return known.found;
    }

    keepIn(revealed, el, null);

    return found;
  }

  if (
    (known !== undefined || found?.tier === "certain") &&
    !LAST.held &&
    found?.tier !== "review" &&
    dimmedBy(el, ctx).length === 0
  ) {
    keepIn(revealed, el, {
      at: performance.now(),
      color: getComputedStyle(el).color,
      found,
      look: standingOf(el, ctx),
    });
  }

  return found;
};

type Faint = { left: number; still: boolean };

const UNFADED: Faint = { left: 1, still: true };

const standsStill = (el: Element): boolean =>
  playingOn(el).every(({ playState }) => playState === "paused");

const faintFrom = (el: Element | null): Faint =>
  el === null
    ? UNFADED
    : sliceIn("contrast:faint", el, () => {
        const above = faintFrom(flatParentOf(el));
        const style = getComputedStyle(el);

        if (hidesBack(el, style)) {
          return { left: 0, still: standsStill(el) };
        }

        const opacity = opacityOf(
          style.display === "contents",
          undefined,
          style
        );

        return opacity < 1
          ? {
              left: above.left * opacity,
              still: above.still && standsStill(el),
            }
          : above;
      });

const barelyThere = (el: Element): boolean => {
  const { left, still } = faintFrom(el);

  return left < ASLEEP && still;
};

type Homed = { found: Finding | null; home: Home; target: string };

const HOMED = new WeakMap<RuleContext, WeakMap<Element, Homed>>();

const homedOf = (ctx: RuleContext): WeakMap<Element, Homed> => {
  const known = HOMED.get(ctx) ?? new WeakMap<Element, Homed>();

  HOMED.set(ctx, known);

  return known;
};

const homeVerdict = (el: Element, ctx: RuleContext): Homed | null => {
  const homed = atRest() ? undefined : homedOf(ctx).get(el);

  if (homed === undefined) {
    return null;
  }

  const home =
    homed.target === ctx.target && pinHolder(el) !== null
      ? stillHome(el, homed.home, ctx)
      : null;

  if (home !== null) {
    homed.home = home;

    return homed;
  }

  dropFrom(homedOf(ctx), el);
  UPROOTED.add(el);

  return null;
};

const HOMING = new WeakMap<Element, number>();

const HOMING_MS = 250;

const HOMING_TRIES = 3;

const homeLater = (el: Element, ctx: RuleContext): void => {
  const tries = HOMING.get(el) ?? 0;

  if (tries < HOMING_TRIES && !homedOf(ctx).has(el)) {
    HOMING.set(el, tries + 1);
    recheckIn(ctx, HOMING_MS * 2 ** tries, el, false);
  }
};

const cutShort = (el: Element): boolean =>
  shutBox(el) !== null || reachStop(el, wordsRect(el)) !== null;

const atHome = (
  el: Element,
  found: Finding | null,
  ctx: RuleContext
): Finding | null => {
  const rests = atRest();

  if (rests) {
    restNow(ctx);
  }

  if (pinHolder(el) === null) {
    return found;
  }

  if (!rests) {
    return found?.tier === "certain" && swaysUnder(el, ctx)
      ? { ...found, reason: COVERED_REASON, tier: "review" }
      : found;
  }

  const gone = !LAST.held && found === null && cutShort(el);
  const home =
    LAST.held || found?.reason === MOVING_REASON || gone
      ? null
      : homeOf(el, ctx);

  if (gone) {
    dropFrom(homedOf(ctx), el);
  } else if (home !== null) {
    keepIn(homedOf(ctx), el, { found, home, target: ctx.target });
    HOMING.delete(el);
    UPROOTED.delete(el);
  } else if (LAST.held) {
    homeLater(el, ctx);
  }

  return found;
};

const LAZY_TEXT: { now: Grown | null } = { now: null };

const failsGrown = (el: Element, ctx: RuleContext): Finding | null => {
  if (LAZY_TEXT.now === null) {
    return null;
  }

  const last = { ...LAST };

  try {
    GROWN.now = LAZY_TEXT.now;

    const found = checkWith(el, ctx);

    return found === null ? null : unlaidOf(found);
  } finally {
    GROWN.now = null;
    Object.assign(LAST, last);
  }
};

const MAX_COPIES = 20;

const bandPast = (text: DOMRect, { left, right }: Sides): DOMRect | null =>
  text.left < right && text.right > left
    ? null
    : new DOMRect(left, text.top, right - left, text.height);

const plainRoad = (
  chain: readonly Element[],
  from: number,
  band: DOMRect,
  ctx: RuleContext
): boolean => {
  const rider = chain[from];

  if (rider === undefined) {
    return false;
  }

  const copies = [...(rider.parentElement?.children ?? [])].filter(
    (node) =>
      node.localName === rider.localName &&
      attrOf(node, "class") === attrOf(rider, "class")
  );

  return (
    copies.length <= MAX_COPIES &&
    chain
      .slice(from + 1)
      .every(
        (node) =>
          !ridesAcross(node, ctx) &&
          plainLayer(readLayer(node, ctx)) &&
          paintedPseudos(node).length === 0
      ) &&
    !mightBeCovered(
      rider,
      band,
      ctx,
      copies.filter((node) => ridesAcross(node, ctx))
    )
  );
};

const waitsPast = (el: Element, read: Finding, ctx: RuleContext): boolean => {
  const sides = ctx.pass("contrast:page-sides", pageSides);

  if (sides === null) {
    return false;
  }

  const extent = textExtent(el);
  const band = bandPast(extent.width > 0 ? extent : rectOf(el, ctx), sides);

  if (band === null) {
    return false;
  }

  const chain = chainOf(el, ctx);
  const from = chain.findIndex((node) => ridesAcross(node, ctx));

  return (
    from !== -1 &&
    (read.tier !== "certain" || !plainRoad(chain, from, band, ctx))
  );
};

const liesPast = ({ left, right }: DOMRect, sides: Sides): boolean =>
  left >= sides.right || right <= sides.left;

const brightestIn = (
  track: Element,
  sides: Sides,
  ctx: RuleContext
): number => {
  const known = ctx.pass(
    "contrast:brightest-slide",
    () => new Map<Element, number>()
  );
  const kept = known.get(track);

  if (kept !== undefined) {
    return kept;
  }

  let most = 0;

  for (const slide of flatKids(track, ctx)) {
    if (!liesPast(rectOf(slide, ctx), sides)) {
      most = Math.max(most, readLayer(slide, ctx).opacity);
    }
  }

  known.set(track, most);

  return most;
};

const dimmedPast = (el: Element, ctx: RuleContext): boolean => {
  const sides = ctx.pass("contrast:page-sides", pageSides);

  if (sides === null || !liesPast(rectOf(el, ctx), sides)) {
    return false;
  }

  const chain = chainOf(el, ctx);

  return (
    !chain.some((node) => SCROLLING.has(getComputedStyle(node).overflowX)) &&
    chain.some((slide) => {
      const { opacity } = readLayer(slide, ctx);
      const track = opacity < 1 ? flatParentOf(slide) : null;

      return track !== null && brightestIn(track, sides, ctx) > opacity;
    })
  );
};

const staysOut = (el: Element, read: Finding, ctx: RuleContext): boolean =>
  (read.tier === "review" && shutFor(el, ctx)) ||
  waitsPast(el, read, ctx) ||
  dimmedPast(el, ctx);

const checkNow = (el: Element, ctx: RuleContext): Finding | null => {
  if (isUnexposed(el) && !veilsSpeech(el, ctx)) {
    return null;
  }

  if (barelyThere(el)) {
    shutFor(el, ctx);

    return null;
  }

  if (isVeil(el, ctx)) {
    return {
      data: { need: THRESHOLDS[ctx.target].normal, ratio: "?" },
      reason: VEIL_REASON,
      rule: RULE_ID,
      tier: "review",
    };
  }

  const homed = homeVerdict(el, ctx);

  if (homed !== null) {
    wakeAtRest(el, ctx);

    return homed.found;
  }

  LAST.held = false;
  LAST.painted = false;
  LAST.passed = false;
  LAST.plain = false;
  LAST.scrolled = false;
  LAST.shaded = false;
  LAST.slides = false;
  LAST.tinted = false;
  LAST.ground = null;
  LAST.strays = new Set();
  RANGED.back = null;

  const budget = budgetOf(ctx);
  const waiting = new WeakRef(el);

  budget.waits = false;
  askAnew();
  stirAnew();

  budget.wake = () => {
    const at = waiting.deref();

    if (at !== undefined) {
      recheckQuietly(ctx, 0, at);
    }
  };

  try {
    const read = failsFaded(el, checkWith(el, ctx), ctx);

    if (read !== null && staysOut(el, read, ctx)) {
      return null;
    }

    const found = edgesChecked(
      el,
      replayed(
        el,
        slidden(grounded(el, onGround(el, rangedOf(read), ctx), ctx)),
        ctx
      ),
      ctx
    );

    if (!stirs() && quietIn() === 0) {
      STIRRED.delete(el);
    }

    const awake = awakened(el, calmed(el, found, ctx), ctx);
    const loaded = awaitsPicture(el, underItsTwin(el, awake), ctx);
    const seen = faintly(el, loaded, ctx) ?? failsGrown(el, ctx);
    const kept = remember(el, ctx, onceShown(el, byWord(el, seen, ctx), ctx));

    return atHome(
      el,
      throughLoop(
        ctx,
        el,
        kept,
        (box) => shutBox(box) === null && cutShort(el)
      ),
      ctx
    );
  } finally {
    CHAIN.length = 0;
    FADES.length = 0;
    FADE.clear();
    TEXT_BOX.node = null;
    TEXT_BOX.rect = null;
  }
};

const SLOTS: ReadonlySet<string> = new Set(["canvas", "div", "figure", "span"]);

const newLayered = (): Map<Element, boolean> => new Map();

const layeredIn = (section: Element, ctx: RuleContext): boolean => {
  const known = ctx.pass("contrast:lazy", newLayered);
  const layered = known.get(section) ?? stretched(section);

  known.set(section, layered);

  return layered;
};

const ownFloor = (
  el: Element,
  rect: DOMRect,
  section: Element,
  ctx: RuleContext
): boolean => {
  let hasFloor = false;

  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    if (at === section) {
      return (
        (hasFloor || readLayer(at, ctx).bg.a >= 1) && !layeredIn(section, ctx)
      );
    }

    if (boxless(at)) {
      continue;
    }

    if (!boxHolds(rectOf(at, ctx), rect)) {
      return false;
    }

    hasFloor ||= readLayer(at, ctx).bg.a >= 1;
  }

  return false;
};

const picturesOf = (el: Element, ctx: RuleContext): Element[] => {
  const pictures: Element[] = [];

  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    const layer = readLayer(at, ctx);

    if (layer.image !== null) {
      pictures.push(at);
    }

    if (layer.bg.a >= 1) {
      break;
    }
  }

  return pictures;
};

const unlaidFill = (el: Element, ctx: RuleContext): Element | null => {
  const section = skippedIn(el);

  return section !== null &&
    resizes(section, ctx) &&
    (picturesOf(el, ctx).length > 0 || layeredIn(section, ctx))
    ? section
    : null;
};

const unlaidIn = (ctx: RuleContext): readonly Element[] =>
  ctx.pass("contrast:unlaid", () =>
    lazyBoxes(ctx).filter((section) => resizes(section, ctx))
  );

const ROWS: ReadonlySet<string> = new Set([
  "flex",
  "grid",
  "inline-flex",
  "inline-grid",
]);

const paddingOf = (style: CSSStyleDeclaration, side: string): number =>
  leadingNumber(style.getPropertyValue(`padding-${side}`)) || 0;

const MAX_INSET = 32;

const PINNED_SIDES = new Set(["absolute", "fixed", "sticky"]);

const gapOf = (box: Element, side: "bottom" | "top"): number => {
  const style = getComputedStyle(box);
  const margin = leadingNumber(style.getPropertyValue(`margin-${side}`)) || 0;
  const inset = PINNED_SIDES.has(style.position)
    ? leadingNumber(style[side]) || 0
    : 0;

  return Math.min(MAX_INSET, Math.max(0, margin + inset));
};

const fillsUp = (box: Element, parent: Element): boolean => {
  const style = getComputedStyle(parent);
  const inner = box.getBoundingClientRect();
  const outer = parent.getBoundingClientRect();

  return (
    ROWS.has(style.display) ||
    (inner.height > 0 &&
      inner.top <=
        outer.top + paddingOf(style, "top") + gapOf(box, "top") + 2 &&
      inner.bottom >=
        outer.bottom - paddingOf(style, "bottom") - gapOf(box, "bottom") - 2)
  );
};

const branchOf = (parent: Element, inner: Element): Element => {
  let at = inner;

  for (
    let above = flatParentOf(at);
    above !== null && above !== parent;
    above = flatParentOf(at)
  ) {
    at = above;
  }

  return at;
};

const abreast = (box: Element, parent: Element, section: Element): boolean => {
  const own = box.getBoundingClientRect();
  const other = branchOf(parent, section).getBoundingClientRect();

  return (
    own.height > 0 &&
    own.top <= other.top + gapOf(box, "top") + 1 &&
    own.bottom >= other.bottom - gapOf(box, "bottom") - 1 &&
    (other.height > 1 || fillsUp(box, parent))
  );
};

const growsWith = (box: Element, section: Element): boolean => {
  let at = box;

  for (
    let parent = flatParentOf(at);
    parent !== null;
    parent = flatParentOf(at)
  ) {
    if (holdsFlat(parent, section)) {
      return abreast(at, parent, section);
    }

    if (!fillsUp(at, parent)) {
      return false;
    }

    at = parent;
  }

  return false;
};

const tallAs = (style: CSSStyleDeclaration, height: number): boolean =>
  leadingNumber(style.height) >= height - 1;

const laysPseudo = (box: Element, rect: DOMRect): boolean =>
  PSEUDOS.some((pseudo) => {
    const style = getComputedStyle(box, pseudo);

    return (
      !NO_CONTENT.has(style.content) &&
      OUT_OF_FLOW.has(style.position) &&
      leadingNumber(style.opacity) !== 0 &&
      tallAs(style, rect.height) &&
      (style.backgroundImage !== "none" ||
        ((parseColor(style.backgroundColor)?.rgba.a ?? 1) > 0 &&
          !tallAs(style, box.clientHeight)))
    );
  });

const layersOver = (el: Element, ctx: RuleContext): Element[] => {
  const rect = rectOf(el, ctx);
  const hosts: Element[] = [];
  let onFloor = false;

  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    const style = getComputedStyle(at);

    if (
      !(style.maskImage === "" || style.maskImage === "none") ||
      (!onFloor && laysPseudo(at, rect))
    ) {
      hosts.push(at);
    }

    onFloor ||= readLayer(at, ctx).bg.a >= 1;
  }

  return hosts;
};

const sharedWith = (el: Element, node: Element): Element | null => {
  let at: Element | null = el;

  while (at !== null && !holdsFlat(at, node)) {
    at = flatParentOf(at);
  }

  return at;
};

const spans = (inner: DOMRect, outer: DOMRect): boolean =>
  inner.top <= outer.top + 1 && inner.bottom >= outer.bottom - 1;

const steadyUnder = (
  node: Element,
  shared: Element,
  ctx: RuleContext
): boolean => {
  const layer = readLayer(node, ctx);
  const box = node.getBoundingClientRect();

  return (
    layer.image === null &&
    !PSEUDOS.some(
      (pseudo) => !NO_CONTENT.has(getComputedStyle(node, pseudo).content)
    ) &&
    spans(
      box,
      styleAt(node).position === "fixed"
        ? new DOMRect(0, 0, WIN.innerWidth, WIN.innerHeight)
        : shared.getBoundingClientRect()
    )
  );
};

const heightSet = (el: Element): boolean =>
  typeof el.computedStyleMap === "function" &&
  PIXELS.test(String(el.computedStyleMap().get("height")));

const LOOSE_HEIGHT = /^(?:contents|inline|table.*)$/u;

const holdsSize = (el: Element): boolean => {
  const { aspectRatio, display, overflowY, position } = getComputedStyle(el);

  return (
    OUT_OF_FLOW.has(position) ||
    (aspectRatio !== "auto" && overflowY !== "visible") ||
    (!LOOSE_HEIGHT.test(display) && heightSet(el))
  );
};

const lacksHeight = (img: HTMLImageElement): boolean =>
  img.height <= STAND_IN ||
  (typeof img.computedStyleMap === "function" &&
    getComputedStyle(img).display !== "inline" &&
    String(img.computedStyleMap().get("height")) === "auto");

const waitsForSource = (img: HTMLImageElement): boolean =>
  !img.complete ||
  (img.currentSrc === "" || hasPrefix(img.currentSrc, "data:")
    ? namesSource(img) ||
      (img.parentElement?.localName === "picture" &&
        [...img.parentElement.children].some(namesSource))
    : false);

const mayGrow = (img: HTMLImageElement): boolean =>
  waitsForSource(img) &&
  Math.max(img.naturalWidth, img.naturalHeight) <= STAND_IN &&
  img.getClientRects().length > 0 &&
  lacksHeight(img) &&
  getComputedStyle(img).aspectRatio === "auto" &&
  !OUT_OF_FLOW.has(getComputedStyle(img).position);

const holderOf = (img: Element): Element | null => {
  for (let at = flatParentOf(img); at !== null; at = flatParentOf(at)) {
    if (holdsSize(at)) {
      return at;
    }
  }

  return null;
};

type Growing = readonly (readonly [HTMLImageElement, Element | null])[];

const growingIn = (el: Element, ctx: RuleContext): Growing =>
  foundAcross("contrast:growing", el, ctx, (root) =>
    selectIn<HTMLImageElement>(root, "img")
      .filter(mayGrow)
      .map((img) => [img, holderOf(img)] as const)
  );

const pusherOf = (el: Element, ctx: RuleContext): Element | null => {
  const growing = growingIn(el, ctx);

  if (growing.length === 0) {
    return null;
  }

  const boxes = picturesOf(el, ctx);

  for (const [img, holder] of growing) {
    if (
      (holder === null || holdsFlat(holder, el)) &&
      boxes.some((box) => holdsFlat(box, img))
    ) {
      return img;
    }
  }

  return null;
};

type Later = { beside: boolean; sections: readonly Element[] };

const NOT_LATER: Later = { beside: false, sections: [] };

const setsInset = (el: Element): boolean =>
  typeof el.computedStyleMap === "function" &&
  ["top", "bottom"].some(
    (side) => String(el.computedStyleMap().get(side)) !== "auto"
  );

const fixedApart = (el: Element, sections: readonly Element[]): boolean => {
  const pin = pinHolder(el);

  return (
    pin !== null &&
    getComputedStyle(pin).position === "fixed" &&
    viewFixed(pin) &&
    setsInset(pin) &&
    !sections.some((section) => holdsFlat(pin, section))
  );
};

const movedBy = (el: Element, ctx: RuleContext): Later => {
  const unlaid = unlaidIn(ctx).filter((section) => !holdsFlat(section, el));

  if (unlaid.length === 0) {
    return NOT_LATER;
  }

  const { blocker, ground, strays } = LAST;
  const painters = new Set(
    [...strays, blocker, ground?.node ?? null].filter((node) => node !== null)
  );
  const beside = layersOver(el, ctx);
  const apart = fixedApart(el, unlaid);

  for (const node of painters) {
    const shared = sharedWith(el, node);

    if (
      shared !== null &&
      !(apart && fixedApart(node, unlaid)) &&
      !steadyUnder(node, shared, ctx)
    ) {
      beside.push(shared);
    }
  }

  const movesIn = (boxes: readonly Element[]): Element[] =>
    unlaid.filter((section) =>
      boxes.some((box) => holdsFlat(box, section) || growsWith(box, section))
    );

  return {
    beside: movesIn(beside).length > 0,
    sections: movesIn([...beside, ...picturesOf(el, ctx)]),
  };
};

const failsAnywhere = (el: Element, ctx: RuleContext): boolean => {
  const last = { ...LAST };

  try {
    UNSETTLED.now = true;

    return checkWith(el, ctx)?.tier === "certain";
  } finally {
    UNSETTLED.now = false;
    Object.assign(LAST, last);
  }
};

const restsBelow = (el: Element, ctx: RuleContext): boolean => {
  let top = rectOf(el, ctx).top + WIN.scrollY;

  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    if (onCanvas(at, ctx)) {
      break;
    }

    if (readLayer(at, ctx).bg.a >= 1) {
      return false;
    }

    top += at.scrollTop;
  }

  return top >= WIN.innerHeight;
};

const meetsLater = (el: Element, ctx: RuleContext): boolean =>
  opensBehind(ctx) && pinHolder(el) === null && restsBelow(el, ctx);

const drawsNothing = (node: Element): boolean =>
  (tagOf(node) === "canvas" || !MEDIA.has(tagOf(node))) &&
  !paintsBox(getComputedStyle(node)) &&
  PSEUDOS.every((pseudo) => {
    const style = getComputedStyle(node, pseudo);

    return (
      NO_CONTENT.has(style.content) || (wordless(style) && !paintsBox(style))
    );
  });

const drawsNone = (node: Element, ctx: RuleContext): boolean =>
  !HUMAN_TEXT.test(flatText(node, ctx)) &&
  drawsNothing(node) &&
  flatInside(node, ctx).every(drawsNothing);

const fillsParent = (node: Element, ctx: RuleContext): boolean => {
  const parent = boxParentOf(node);

  return parent !== null && boxHolds(rectOf(node, ctx), rectOf(parent, ctx));
};

const isSlot = (node: Element, ctx: RuleContext): boolean => {
  if (!SLOTS.has(node.localName)) {
    return false;
  }

  const style = getComputedStyle(node);

  return (
    style.position === "absolute" &&
    (style.aspectRatio !== "auto" || fillsParent(node, ctx)) &&
    (style.zIndex === "auto" || style.zIndex === "0") &&
    style.visibility === "visible" &&
    drawsNone(node, ctx)
  );
};

const isFrame = (node: Element): boolean => {
  const { aspectRatio, position, visibility } = getComputedStyle(node);

  return (
    SLOTS.has(node.localName) &&
    (position === "static" || position === "relative") &&
    aspectRatio !== "auto" &&
    visibility === "visible"
  );
};

const newFrames = (): Map<Element, readonly Element[]> => new Map();

const framesIn = (parent: Element, ctx: RuleContext): readonly Element[] => {
  const known = ctx.pass("contrast:frames", newFrames);
  const frames =
    known.get(parent) ??
    (isStubbed(parent)
      ? []
      : flatKids(parent, ctx)
          .filter((node) => drawsNone(node, ctx))
          .flatMap((node) => [node, ...flatInside(node, ctx)].filter(isFrame)));

  known.set(parent, frames);

  return frames;
};

const slotsIn = (parent: Element, ctx: RuleContext): readonly Element[] => {
  const known = ctx.pass(
    "contrast:slots",
    () => new Map<Element, readonly Element[]>()
  );
  const slots =
    known.get(parent) ??
    (isStubbed(parent)
      ? []
      : flatKids(parent, ctx).filter((node) => isSlot(node, ctx)));

  known.set(parent, slots);

  return slots;
};

const sealsBox = (node: Element, rect: DOMRect, ctx: RuleContext): boolean => {
  const { bg, style } = readLayer(node, ctx);

  return (
    (bg.a >= 1 || opaqueGradient(style)) && boxHolds(rectOf(node, ctx), rect)
  );
};

const paintersAt = (
  el: Element,
  rect: DOMRect,
  ctx: RuleContext
): readonly Element[] =>
  layersAt(
    el,
    new DOMRect(
      rect.x + WIN.scrollX,
      rect.y + WIN.scrollY,
      rect.width,
      rect.height
    ),
    ctx
  ).flatMap((layer) => (layer.text ? [] : [layer.el]));

const lidOver = (
  slot: Element,
  el: Element,
  painters: readonly Element[],
  ctx: RuleContext
): boolean => {
  const rect = rectOf(el, ctx);

  return painters.some(
    (node) =>
      !holdsFlat(node, slot) &&
      paintsAbove(node, slot) &&
      !paintsAbove(node, el) &&
      sealsBox(node, rect, ctx)
  );
};

const decked = (node: Element, words: DOMRect, ctx: RuleContext): boolean => {
  const { image, insets, look, style } = readLayer(node, ctx);

  return (
    image !== null ||
    insets.some(
      ({ reach }) => reach > insetRoom(node, style, rectOf(node, ctx), words)
    ) ||
    (look?.fills ?? []).some((fill) => intersects(fill.rect, words))
  );
};

const bareTone = (
  slot: Element,
  words: DOMRect,
  painters: readonly Element[],
  ctx: RuleContext
): Rgba | null => {
  let floor: Element | null = flatParentOf(slot);

  while (floor !== null && readLayer(floor, ctx).bg.a < 1) {
    if (readLayer(floor, ctx).bg.a > 0 || decked(floor, words, ctx)) {
      return null;
    }

    floor = flatParentOf(floor);
  }

  if (floor !== null && decked(floor, words, ctx)) {
    return null;
  }

  const raisedFloor = painters.some(
    (node) =>
      !holdsFlat(node, slot) &&
      !paintsAbove(node, slot) &&
      (floor === null || !paintsBelow(node, floor))
  );

  if (raisedFloor) {
    return null;
  }

  return floor === null ? WHITE : readLayer(floor, ctx).bg;
};

const UNSEEN_RATIO = 1.25;

const FAINT_RATIO = 1.1;

const drewUnder = (slot: Element, found: Finding, tone: Rgba): boolean => {
  const seen = parseColor(String(found.data?.bg ?? ""))?.rgba;

  return (
    (tagOf(slot) === "canvas" || slot.querySelector("canvas") !== null) &&
    seen !== undefined &&
    contrastRatio(seen, tone) >= FAINT_RATIO
  );
};

const mayGetPicture = (
  el: Element,
  found: Finding,
  ctx: RuleContext
): boolean => {
  const ink = parseColor(String(found.data?.fg ?? ""))?.rgba;
  const dim = Number(found.data?.ratio) < BLANK_RATIO;
  const rect = rectOf(el, ctx);

  const mayFill = (slot: Element): boolean => {
    const painters = paintersAt(el, rect, ctx);

    if (lidOver(slot, el, painters, ctx)) {
      return false;
    }

    if (
      dim &&
      tagOf(slot) !== "canvas" &&
      styleOf(slot).aspectRatio !== "auto" &&
      styleOf(slot).position === "absolute"
    ) {
      return true;
    }

    const tone = bareTone(slot, wordsRect(el), painters, ctx);

    return (
      ink !== undefined &&
      tone !== null &&
      contrastRatio(ink, tone) < UNSEEN_RATIO &&
      !drewUnder(slot, found, tone)
    );
  };

  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    const style = styleOf(at);
    const parent = flatParentOf(at);

    if (
      readLayer(at, ctx).bg.a >= 1 ||
      SCROLLING.has(style.overflowX) ||
      SCROLLING.has(style.overflowY) ||
      style.position === "fixed" ||
      style.position === "sticky"
    ) {
      return false;
    }

    if (
      parent !== null &&
      [
        ...slotsIn(parent, ctx),
        ...(style.position === "absolute" ? framesIn(parent, ctx) : []),
      ].some(
        (slot) =>
          precedes(slot, at) &&
          boxHolds(rectOf(slot, ctx), rect) &&
          mayFill(slot)
      )
    ) {
      return true;
    }
  }

  return false;
};

const HOLLOW = new WeakSet<Element>();

const stillAsked = (el: Element, found: Finding, ctx: RuleContext): boolean => {
  if (!atRest() && homedOf(ctx).has(el)) {
    return HOLLOW.has(el);
  }

  if (mayGetPicture(el, found, ctx)) {
    HOLLOW.add(el);
  } else if (!LAST.held) {
    HOLLOW.delete(el);
  }

  return HOLLOW.has(el);
};

const LAG_MS = 16;

type Awaited = { release: () => void; since: number };

const DRAWING = new WeakMap<Element, Awaited>();

const awaitsFore = (el: Element, ctx: RuleContext): boolean => {
  const rect = rectOf(el, ctx);

  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    if (mayHavePseudos(at, ctx)) {
      for (const pseudo of PSEUDOS) {
        const style = getComputedStyle(at, pseudo);

        if (style.display !== "none" && arriving(style)) {
          return true;
        }
      }
    }

    if (sealsBox(at, rect, ctx)) {
      return false;
    }
  }

  return false;
};

const letGo = (el: Element, ctx: RuleContext): void => {
  const known = DRAWING.get(el);

  if (known !== undefined && !awaitsFore(el, ctx)) {
    known.release();
    DRAWING.delete(el);
  }
};

const heldForFore = (el: Element, ctx: RuleContext): boolean => {
  const known = DRAWING.get(el) ?? {
    release: recheckIn(ctx, ARRIVE_MS + LAG_MS, el, true),
    since: performance.now(),
  };

  DRAWING.set(el, known);

  return performance.now() - known.since < ARRIVE_MS;
};

const asked = (found: Finding | null): Finding | null =>
  found?.tier === "certain" ? unlaidOf(found) : found;

const FAR_OFF = 5000;

const PARKED: ReadonlySet<string> = new Set(["absolute", "fixed"]);

const parkedAway = (el: Element): boolean => {
  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    const { left, position } = getComputedStyle(at);

    if (PARKED.has(position) && leadingNumber(left) <= -FAR_OFF) {
      return true;
    }
  }

  return false;
};

const crossOf = (a: DOMRect, b: DOMRect): DOMRect => {
  const left = Math.max(a.left, b.left);
  const top = Math.max(a.top, b.top);

  return new DOMRect(
    left,
    top,
    Math.max(0, Math.min(a.right, b.right) - left),
    Math.max(0, Math.min(a.bottom, b.bottom) - top)
  );
};

const farFromView = (el: Element, { reason }: Finding): boolean => {
  const words = wordsRect(el);
  const stop = reachStop(el, words, true);

  return (
    stop !== null &&
    (parkedAway(el) ||
      (reason === COVERED_REASON &&
        (LAST.blocker === null ||
          stop === DOC.documentElement(document) ||
          outOfReach(stop, stop.getBoundingClientRect()) ||
          outOfReach(
            LAST.blocker,
            crossOf(LAST.blocker.getBoundingClientRect(), words),
            true
          ))))
  );
};

const carriedIn = (el: Element, box: Element): boolean => {
  for (
    let at: Element | null = el;
    at !== null && at !== box;
    at = flatParentOf(at)
  ) {
    const { transform, translate } = getComputedStyle(at);

    if (transform !== "none" || translate !== "none") {
      return true;
    }
  }

  return false;
};

const tuckedAway = (el: Element, ctx: RuleContext): boolean => {
  const words = wordsRect(el);
  const box = reachStop(el, words);

  if (
    box === null ||
    box === DOC.documentElement(document) ||
    words.top < box.getBoundingClientRect().bottom ||
    carriedIn(el, box)
  ) {
    return false;
  }

  wakeOnOpen(ctx, box, el);

  return true;
};

const checkLaid = (el: Element, ctx: RuleContext): Finding | null => {
  letGo(el, ctx);

  const unlaid = outgrown(el, () => rectOf(el, ctx), ctx);

  LAST.unlaid = null;

  if (unlaid === null) {
    LAST.blocker = null;
    LAST.ground = null;
    LAST.strays = new Set();

    const found = checkNow(el, ctx);

    if (found?.tier !== "certain") {
      return found === null || farFromView(el, found) || tuckedAway(el, ctx)
        ? null
        : found;
    }

    const later = movedBy(el, ctx);

    if (
      later.sections.length > 0 &&
      (later.beside || !failsAnywhere(el, ctx))
    ) {
      for (const section of later.sections) {
        wakeOnShown(section, el, ctx);
      }

      return asked(found);
    }

    const pusher = pusherOf(el, ctx);

    if (pusher !== null && !failsAnywhere(el, ctx)) {
      wakeOnLoad(pusher, el, ctx);

      return { ...found, reason: GROWTH_REASON, tier: "review" };
    }

    const holder = unlaidFill(el, ctx);

    if (holder !== null) {
      wakeOnShown(holder, el, ctx);

      return asked(found);
    }

    if (awaitsFore(el, ctx)) {
      LAST.held = heldForFore(el, ctx);

      return LAST.held
        ? null
        : { ...found, reason: MEDIA_REASON, tier: "review" };
    }

    if (stillAsked(el, found, ctx)) {
      return { ...found, reason: SLOT_REASON, tier: "review" };
    }

    return meetsLater(el, ctx)
      ? { ...found, reason: COVERED_REASON, tier: "review" }
      : found;
  }

  const { rect, section } = unlaid;

  LAST.unlaid = section;

  if (section.getRootNode() instanceof ShadowRoot) {
    wakeOnShown(section, el, ctx);
  }

  try {
    if (ownFloor(el, rect, section, ctx)) {
      GROWN.now = { rect, section, text: el };
    } else {
      LAZY_TEXT.now = { rect, section: null, text: el };
    }

    const found = checkNow(el, ctx);

    dropFrom(homedOf(ctx), el);

    return asked(found);
  } finally {
    GROWN.now = null;
    LAZY_TEXT.now = null;
  }
};

const sureOf = (found: Finding | null): Sure => {
  if (LAST.held) {
    return "held";
  }

  return found !== null || LAST.passed || LAST.painted ? "sure" : "gone";
};

const ONCE: ReadonlySet<string> = new Set([
  FAINT_REASON,
  REVEAL_REASON,
  WORDS_REASON,
]);

const UNDER_SHEET: ReadonlySet<string> = new Set([
  COVERED_REASON,
  COVER_REASON,
  PSEUDO_REASON,
  ROUNDING_REASON,
  SPOT_REASON,
]);

const UNDER_MASK: ReadonlySet<string> = new Set([
  MASK_REASON,
  SCROLL_END_REASON,
]);

const wordsOnly = (node: Element, style: CSSStyleDeclaration): boolean =>
  node.namespaceURI !== SVG_NS &&
  !MEDIA_TAGS.has(tagOf(node)) &&
  !paintsBox(style) &&
  !outlines(style) &&
  !glassy(style) &&
  !drawsPseudo(node);

const BUTTONS = 'button, [role="button" i]';

const sitsOnSheet = (node: Element, sheet: Element, el: Element): boolean => {
  const button = closestOf(node, BUTTONS);

  return (
    button !== null &&
    button.parentElement === sheet.parentElement &&
    !holdsFlat(button, el) &&
    getComputedStyle(button).position === "absolute"
  );
};

const underOnly = (
  el: Element,
  { el: sheet, pseudo }: FadeSheet,
  ctx: RuleContext
): Element | null => {
  const extent = textExtent(el);
  const other = underOthers(
    el,
    extent.width > 0 ? extent : rectOf(el, ctx),
    ctx,
    (node, style, shadow) =>
      (pseudo ? node === sheet : holdsFlat(sheet, node)) ||
      (!shadow && (wordsOnly(node, style) || sitsOnSheet(node, sheet, el))),
    true,
    true
  );

  return other ? null : sheet;
};

const fadeHost = (
  el: Element,
  reason: string,
  ctx: RuleContext
): Element | null => {
  if (UNDER_MASK.has(reason)) {
    return maskOver(el);
  }

  if (!UNDER_SHEET.has(reason)) {
    return null;
  }

  const sheet = sheetOver(el, ctx);

  return sheet === null ? fadedBy(el) : underOnly(el, sheet, ctx);
};

const SMEARS = 0.25;

const HAZES = 2;

const blurredBy = (el: Element, least: number): Element | null => {
  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    if (reachBlur(getComputedStyle(at).filter) >= least) {
      return at;
    }
  }

  return null;
};

const smearedBy = (el: Element): Element | null =>
  blurredBy(el, leadingNumber(getComputedStyle(el).fontSize) * SMEARS);

const CAUSES: ReadonlyMap<
  string,
  { host: (el: Element) => Element | null; kind: string }
> = new Map([
  [DISABLED_REASON, { host: offHost, kind: "disabled" }],
  [FILTER_REASON, { host: (el) => blurredBy(el, HAZES), kind: "blur" }],
  [LAZY_REASON, { host: () => LAST.unlaid, kind: "unlaid" }],
]);

const causeOf = (
  el: Element,
  reason: string
): { host: Element; kind: string } | null => {
  const cause = CAUSES.get(reason);
  const host = cause?.host(el) ?? null;

  return cause === undefined || host === null
    ? null
    : { host, kind: cause.kind };
};

const MATCHED = new WeakMap<RuleContext, WeakSet<Element>>();

const matchedIn = (ctx: RuleContext): WeakSet<Element> => {
  const known = MATCHED.get(ctx) ?? new WeakSet<Element>();

  MATCHED.set(ctx, known);

  return known;
};

const ROSTER = "table, ul, ol, dl";

const matchedCause = (
  el: Element,
  ctx: RuleContext
): { host: Element; kind: string } | null => {
  const names = attrOf(el, "class") ?? "";
  const host =
    names !== "" && matchedIn(ctx).has(el) ? el.closest(ROSTER) : null;

  if (host === null) {
    return null;
  }

  const { color, webkitTextFillColor } = getComputedStyle(el);

  return {
    host,
    kind: `matched ${webkitTextFillColor || color} ${el.localName} ${names}`,
  };
};

const oncePerCause = (
  el: Element,
  found: Finding | null,
  ctx: RuleContext
): Finding | null => {
  const reason = found?.reason ?? "";
  const smear =
    found?.tier === "review" && reason !== VEIL_REASON ? smearedBy(el) : null;

  if (found !== null && smear !== null) {
    return leadsAmong(el, { host: smear, kind: "blur" }, ctx)
      ? { ...found, reason: SMEARED_REASON }
      : null;
  }

  if (ONCE.has(reason)) {
    return leadsSentence(el, reason, ctx) ? found : null;
  }

  const cause = causeOf(el, reason) ?? matchedCause(el, ctx);

  if (cause !== null) {
    return leadsAmong(el, cause, ctx) ? found : null;
  }

  const host = fadeHost(el, reason, ctx);

  if (host !== null) {
    return leadsAmong(el, { host, kind: "fade" }, ctx) ? found : null;
  }

  leavesSentence(el, ctx);

  return found;
};

const sinksInto = (
  el: Element,
  words: DOMRect,
  ink: string,
  ctx: RuleContext
): boolean => {
  for (const node of chainOf(el, ctx)) {
    const { bg, contents, image, insets, look } = readLayer(node, ctx);

    if (
      !contents &&
      (image !== null ||
        insets.length > 0 ||
        look?.fills.some(({ rect }) => intersects(rect, words)) === true)
    ) {
      return false;
    }

    if (!contents && bg.a > 0) {
      if (toCss({ ...bg, a: 1 }) !== ink) {
        return false;
      }

      if (
        bg.a === 1 &&
        (onCanvas(node, ctx) || contains(node.getBoundingClientRect(), words))
      ) {
        return true;
      }
    }
  }

  const { color, unknown } = canvasColor(ctx);

  return !unknown && toCss(color) === ink;
};

const blendsIn = (
  el: Element,
  found: Finding,
  { style, words }: { style: CSSStyleDeclaration; words: DOMRect },
  ctx: RuleContext
): boolean => {
  if (
    found.tier !== "certain" ||
    found.data?.ratio !== 1 ||
    visibleShadow(style.textShadow) ||
    stroked(style)
  ) {
    return false;
  }

  const ink = parseColor(style.webkitTextFillColor || style.color)?.rgba;

  return (
    ink !== undefined &&
    ink.a > 0 &&
    sinksInto(el, words, toCss({ ...ink, a: 1 }), ctx) &&
    !mightBeCovered(el, words, ctx)
  );
};

const untilSeen = (
  el: Element,
  found: Finding | null,
  ctx: RuleContext
): Finding | null => {
  const matched = matchedIn(ctx);

  if (
    found !== null &&
    blendsIn(el, found, { style: getComputedStyle(el), words: inkBox(el) }, ctx)
  ) {
    matched.add(el);
    wasSeen(el, ctx);

    return { ...found, confirm: true };
  }

  matched.delete(el);

  if (
    found?.tier === "certain" &&
    Number(found.data?.ratio) < UNSEEN_RATIO &&
    !wasSeen(el, ctx)
  ) {
    return { ...found, confirm: true };
  }

  if (found?.tier !== "certain") {
    noteSeen(el, ctx);
  }

  return found;
};

const confirm = (el: Element, ctx: RuleContext): boolean | string =>
  matchedIn(ctx).has(el) ? MATCHED_REASON : wasSeen(el, ctx) || UNSEEN_REASON;

const tookBack = (
  el: Element,
  found: Finding | null,
  before: Kept | undefined,
  ctx: RuleContext
): boolean => {
  const kept = keptOf(ctx).get(el);

  return (
    kept !== before &&
    kept?.found?.tier === "certain" &&
    found?.tier !== "certain"
  );
};

const newScaled = (): Map<Element, readonly Element[]> => new Map();

const scaledUnder = (el: Element, ctx: RuleContext): readonly Element[] => {
  const known = ctx.slice("contrast:scaled", newScaled);
  const seen = known.get(el);

  if (seen !== undefined) {
    return seen;
  }

  const above = flatParentOf(el);
  const higher = above === null ? [] : scaledUnder(above, ctx);
  const { bg, contents, image, look, style } = readLayer(el, ctx);
  const grounds = !contents && bg.a === 1 && image === null ? [] : higher;
  const found =
    (image !== null && scalesPaint(style)) ||
    (look !== null &&
      PSEUDOS.some((pseudo) => scalesPaint(getComputedStyle(el, pseudo))))
      ? [onCanvas(el, ctx) ? DOC.documentElement(document) : el, ...grounds]
      : grounds;

  known.set(el, found);

  return found;
};

const watchGrounds = (el: Element, ctx: RuleContext): void => {
  for (const ground of scaledUnder(el, ctx)) {
    wakeOnSwell(ground, el, ctx);
  }
};

const seenAtRest = (el: Element, turn: Element, sample: Sample): boolean => {
  const { height, left, top, width } = wordsRect(el);

  HELD.set(turn, 1);

  try {
    return (
      !inkless(sample) &&
      !vanished(el) &&
      !cutAway(el) &&
      restsOf(turn).some(
        ({ x, y }) =>
          reachStop(el, new DOMRect(left + x, top + y, width, height)) === null
      )
    );
  } finally {
    HELD.clear();
  }
};

const inTurn = (
  el: Element,
  found: Finding | null,
  ctx: RuleContext
): Finding | null => {
  const turn = turnOf(el, ctx);

  if (turn === null || isUnexposed(el)) {
    return found;
  }

  const sample = sampleOf(el, ctx);

  return sample !== null && (found !== null || seenAtRest(el, turn, sample))
    ? unknownReview(COVERED_REASON, needOf(sample, ctx), sample)
    : null;
};

const edgesInk = (el: Element, ctx: RuleContext): boolean => {
  const style = sampleOf(el, ctx)?.style;

  return (
    style !== undefined && (visibleShadow(castBy(style)) || stroked(style))
  );
};

const namedRatio = (
  el: Element,
  found: Finding | null,
  ctx: RuleContext
): Finding | null => {
  if (found?.tier !== "certain" || !edgesInk(el, ctx)) {
    return found;
  }

  const { data = {} } = found;
  const ink = parseColor(String(data.fg))?.rgba;
  const back = parseColor(String(data.bg))?.rgba;

  if (!ink || !back) {
    return found;
  }

  const ratio = Math.floor(contrastRatio(ink, back) * CENTS) / CENTS;

  return ratio < Number(data.ratio)
    ? { ...found, data: { ...data, ratio } }
    : found;
};

const checkBare = (el: Element, ctx: RuleContext): Finding | null => {
  const at = performance.now();

  watchGrounds(el, ctx);

  LAST.held = false;
  LAST.painted = false;
  LAST.passed = false;
  LAST.rovers = [];
  clearScene();

  const before = keptOf(ctx).get(el);
  const { undo, value: found } = undoable(() => checkLaid(el, ctx));
  const sure = sureOf(found);

  if (tookBack(el, found, before, ctx)) {
    if (found === null) {
      undo();
    } else {
      keepIn(keptOf(ctx), el, { found, target: ctx.target });
    }
  }

  const staged = offstage(el, found, ctx, { at, sure });

  if (staged !== found) {
    undo();
  }

  const { key, pending, roves } = SCENE;

  const layers = [...LAST.rovers, ...roves];
  const judged = steadied(el, staged, { key, layers, pending }, ctx);

  const said = oncePerCause(
    el,
    inTurn(el, untilSeen(el, judged, ctx), ctx),
    ctx
  );

  return namedRatio(el, said, ctx);
};

const check = (el: Element, ctx: RuleContext): Finding | null =>
  besideVeils(el, ctx, () => checkBare(el, ctx));

const measured = (issue: Issue): boolean =>
  issue.data?.ratio !== "?" &&
  issue.data?.fg !== undefined &&
  issue.reason !== MEDIA_REASON;

const headlineOf =
  (noun: string) =>
  (issue: Issue): string => {
    const need = issue.data?.need;

    return measured(issue)
      ? `${noun} ${ratioText(Number(issue.data?.ratio))}, needs ${need}:1`
      : `${noun} unknown, needs ${need}:1`;
  };

const headline: (issue: Issue) => string = headlineOf("text contrast");

const value = (issue: Issue): string =>
  measured(issue) ? ratioText(Number(issue.data?.ratio)) : "contrast ?";

const suggestionOf = (issue: Issue): Suggestion | null =>
  suggestColor(
    String(issue.data?.fg),
    String(issue.data?.bg),
    Number(issue.data?.need),
    FORMATS.find((format) => format === issue.data?.space) ?? "hex",
    String(issue.data?.authored ?? "")
  );

const fixOf =
  (part: string) =>
  (issue: Issue): Fix => {
    if (!measured(issue)) {
      return { text: CONTRAST_HELP };
    }

    const suggestion = suggestionOf(issue);

    if (!suggestion) {
      return {
        text: "no text color reaches the ratio on this background, change the background",
      };
    }

    return {
      code: `color: ${suggestion.css};`,
      swatch: suggestion.hex,
      text: `change the ${part} color to reach ${ratioText(suggestion.ratio)}`,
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
      `${ratioText(Number(data.ratio))}, needs ${data.need}:1. ${hexOf(fg)} on ${hexOf(bg)} at ${data.size} px, weight ${data.weight}`,
    ],
  };
};

const UNKNOWN_LINES: Record<string, string> = {
  [CLIPPED_REASON]: "The text is clipped to a background",
  [COVERED_REASON]: COVERED_LINE,
  [FIRST_LINE_REASON]: "A ::first-line rule changes the color",
  [FRAME_REASON]: "Text sits on a border image",
  [RIM_REASON]: "Text sits on a border",
  [IMAGE_REASON]: "Text sits on an image or gradient",
  [INSET_REASON]: "An inner shadow reaches the text",
  [INLINE_REASON]: "An inline background may not reach",
  [MASK_REASON]: "A mask fades the text",
  [MEDIA_REASON]: "Text sits on an image",
  [MOVING_REASON]: "It is still animating",
  [RANGE_REASON]: "Its opacity is animated",
  [GRADIENT_INK_REASON]: "Its gradient fill passes in only some colors",
  [NATIVE_REASON]: "Safari draws this control natively",
  [PSEUDO_REASON]: "A pseudo-element paints over or under it",
  [REVEAL_REASON]: "A script fades it in",
  [LAZY_REASON]: "Its section is not laid out yet",
  [GROWTH_REASON]: "An image that loads may move it",
  [SLOT_REASON]: "A picture may still load under it",
  [UNSEEN_REASON]: "A picture may load under it on scroll",
  [FAINT_REASON]: "It is almost faded out",
  [MATCHED_REASON]: "It has the color of its background",
  [SCHEME_REASON]: "The background follows the color scheme",
  [BEHIND_REASON]: "A backdrop shows through",
  [CROSSED_REASON]: "Another open popover shares its spot",
  [TOP_REASON]: "It opens above a faded wrapper",
  [SEALED_REASON]: "Its background is in a closed root",
  [SHADOW_REASON]: "The text has a shadow",
  [SMEARED_REASON]: "It is blurred",
  [STROKE_REASON]: "The text has a stroke",
  [VEIL_REASON]: "Covers the page while it is open",
};

const REVIEW_LINES: Record<string, string> = {
  [COVERED_REASON]: COVERED_LINE,
  [DISABLED_REASON]: "Looks disabled, which is exempt",
  [OVERLAP_REASON]: "Another element overlaps it",
  [ROUNDING_REASON]: "Within rounding of the threshold",
  [SCROLL_END_REASON]: "Faded at the end of its scroll",
  [SHADOW_REASON]: "Its shadow shows at the letter edges",
  [SPOT_REASON]: "Too low in part of the text",
  [WORDS_REASON]: "Its words may light up on scroll",
  [WIDE_REASON]: "Measured after clipping to sRGB",
};

const CHANNEL_DIGITS = 3;

const channelText = (channel: string): string => {
  const amount = Number(channel);

  return Number.isFinite(amount)
    ? amount.toFixed(CHANNEL_DIGITS).replace(/^0(?=\.)/u, "")
    : channel;
};

const shortValue = (css: string): string => {
  const wide = WIDE_COLOR.exec(css)?.groups;

  return wide === undefined
    ? css
    : `${wide.space} ${(wide.channels ?? "").trim().split(/\s+/u).map(channelText).join(" ")}`;
};

const HEX_BYTES = /^#(?<r>[\da-f]{2})(?<g>[\da-f]{2})(?<b>[\da-f]{2})$/iu;

const lumaOf = (css: string): number => {
  const bytes = HEX_BYTES.exec(css)?.groups;
  const parsed = parseColor(
    bytes === undefined
      ? css
      : `rgb(${[bytes.r, bytes.g, bytes.b].map((byte) => Number.parseInt(byte ?? "0", 16)).join(" ")})`
  );

  return parsed ? luminance(parsed.rgba) : 0;
};

const reviewLine = (issue: Issue): string | null =>
  issue.tier === "review"
    ? (REVIEW_LINES[issue.reason ?? ""] ?? capitalize(issue.reason ?? ""))
    : null;

const aloneLine = (part: string): string =>
  `${capitalize(part)} color alone can't fix this`;

const backgroundNote = (fg: string, bg: string): SheetRow =>
  note(`make the background ${lumaOf(fg) > lumaOf(bg) ? "darker" : "lighter"}`);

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

  if (data.space !== undefined && data.space !== "hex") {
    return data.space === data.format || data.space !== "oklch"
      ? `${verb} just enough, hue kept`
      : `${verb} just enough, as oklch`;
  }

  return `${verb} just enough to pass`;
};

const BACKDROP_REASONS: ReadonlySet<string> = new Set([
  IMAGE_REASON,
  MEDIA_REASON,
]);

const unknownNote = (reason: string): string => {
  if (reason === SCHEME_REASON) {
    return "check it in light and dark mode";
  }

  if (reason === VEIL_REASON) {
    return "close it to check the text behind";
  }

  return BACKDROP_REASONS.has(reason)
    ? "check the weakest spot by eye"
    : "check it by eye";
};

const unknownCard = (issue: Issue): CardCopy => {
  const color = issue.data?.fg ?? issue.data?.color;
  const reason = issue.reason ?? "";

  return {
    line: UNKNOWN_LINES[reason] ?? capitalize(reason),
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
      note(unknownNote(reason)),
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
    const space = FORMATS.find((format) => format === data.space) ?? "hex";
    const authored = String(data.authored ?? "");
    const own = authored !== "" && spaceOf(authored) === space;
    let written: string | null = null;

    if (own && !hasPrefix(space, "ok")) {
      written = authored;
    } else if (space !== "hex") {
      written = writeIn(own ? authored : fg, space);
    }

    const before = {
      kind: "code",
      ratio: ratioText(Number(data.ratio)),
      sign: "-",
      swatch: fg,
      text: written === null ? hexOf(fg) : shortValue(written),
    } as const;
    const suggestion = suggestionOf(issue);
    const review = reviewLine(issue);

    if (suggestion === null) {
      return {
        line: review ?? aloneLine(part),
        sheet: [before, backgroundNote(fg, bg)],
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
  dropped: leavesSentence,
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
    shadow: true,
    source: "WCAG 2.2",
    tier: "certain",
    title: "text contrast is too low",
    wcag: "1.4.3",
  },
  prepare: prepareCssAndCover,
  scope: "element",
  value,
};

export type { Layers, Walked };
export {
  soleFill,
  spreadOf,
  FIRST_QUIET_MS,
  SCRIPT_BUDGET_MS,
  SHADOW_LENGTH,
  SHADOW_SPLIT,
  THRESHOLDS,
  aloneLine,
  axisOf,
  backgroundNote,
  canvasColor,
  chainOf,
  compose,
  contrast,
  evidence,
  fixOf,
  IMAGE_REASON,
  hullLayers,
  headlineOf,
  linesAside,
  isLarge,
  DISABLED_CLASS,
  DISABLED_MARK,
  FAINT_REASON,
  INACTIVE_CLASS,
  MATCHED_REASON,
  PAGE_TAGS,
  asReveal,
  barelyThere,
  blendsIn,
  throughFade,
  throughFaint,
  watchGrounds,
  underOwnFloor,
  unloadedUnder,
  reviewLine,
  suggestionOf,
  svgMisses,
  unknownCard,
  value,
  verdict,
  ARRIVE_MS,
  DOUBT_MS,
  PSEUDO_REASON,
  variantsOf,
  walkChain,
  walkText,
  UNSEEN_REASON,
};
