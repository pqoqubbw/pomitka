import { accessibleName, labelsOf } from "../core/accname";
import {
  coverHolds,
  coverNow,
  mightBeHidden,
  prepareCover,
  withCover,
} from "../core/cover";
import { DOC } from "../core/doc";
import { describe, isInvisible, tagOf, probeControl } from "../core/dom";
import {
  attrOf,
  closestOf,
  hasAttrOf,
  isElementNode,
  isTextNode,
  matchesOf,
  parentOf,
} from "../core/el";
import { mayHavePseudos } from "../core/pseudo";
import { code, note } from "../core/sheet";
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
  frame: Element | null | undefined;
  clear: boolean | undefined;
  rect: DOMRect;
  reading: Reading;
  sx: number;
  sy: number;
  alive: boolean | undefined;
  href?: string | null;
  named?: string;
};

type Live = (t: Entry) => boolean;

type Box = { x: number; y: number; w: number; h: number };

type Bucket = Entry | Entry[];

type Grid = Map<number, Map<number, Bucket>>;

type Equivalents = {
  hrefs: Map<string, Entry[]>;
  names: Map<string, Entry[]>;
};

type Step = Generator<number | undefined, undefined, undefined>;

type Spot = { x: number; y: number };

type Memo = {
  cover: object;
  frames: Map<Element, Spot>;
  mark: Mark;
  findings: Finding[];
  target: Target;
  size: TargetSize | undefined;
};

type State = {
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

const SILENCED = '[aria-disabled="true" i], [inert], [aria-hidden="true" i]';

const INLINE = new Set([
  "inline",
  "inline-block",
  "inline-flex",
  "inline-grid",
]);

const CLIPPING = new Set(["hidden", "clip"]);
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
const NATIVE_MIN = 12;
const NATIVE_MAX = 16;

const REGION_LIMIT = 4000;
const BOX_LIMIT = 64;

const WHITESPACE = /\s+/gu;

const STATES = new WeakMap<RuleContext, State>();

const format = (value: number): string =>
  Math.abs(value - Math.round(value)) < ROUND
    ? String(Math.round(value))
    : value.toFixed(1);

const under = (entry: Entry, limit: number): boolean =>
  entry.w < limit - ROUND || entry.h < limit - ROUND;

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

type Reading = {
  hits: number;
  blocks: Map<Element, number>;
  frames: Map<Element, Element | null>;
  clips: Map<Element, DOMRect | null>;
  width: number;
  height: number;
  sx: number;
  sy: number;
};

const look = (reading: Reading): void => {
  reading.sx = scrollX;
  reading.sy = scrollY;
};

const clipOf = (node: Element, reading: Reading): DOMRect | null => {
  const known = reading.clips.get(node);

  if (known !== undefined) {
    return known;
  }

  const style = getComputedStyle(node);
  const rect =
    CLIPPING.has(style.overflowX) || CLIPPING.has(style.overflowY)
      ? node.getBoundingClientRect()
      : null;

  reading.clips.set(node, rect);

  return rect;
};

const clippedAway = (
  el: Element,
  cx: number,
  cy: number,
  reading: Reading
): boolean => {
  for (let node = parentOf(el); node; node = parentOf(node)) {
    const rect = clipOf(node, reading);

    if (
      rect &&
      (cx < rect.left || cx > rect.right || cy < rect.top || cy > rect.bottom)
    ) {
      return true;
    }
  }

  return false;
};

const eligible = (el: Element, ctx: RuleContext): boolean =>
  !(
    ctx.isOwn(el) ||
    matchesOf(el, ":disabled") ||
    closestOf(el, SILENCED) !== null ||
    isInvisible(el)
  );

const outside = (
  rect: DOMRect,
  frame: Element | null,
  reading: Reading
): boolean => {
  if (frame !== null && getComputedStyle(frame).position === "fixed") {
    return (
      rect.right <= 0 ||
      rect.bottom <= 0 ||
      rect.left >= innerWidth ||
      rect.top >= innerHeight
    );
  }

  return (
    rect.right + scrollX <= 0 ||
    rect.bottom + scrollY <= 0 ||
    rect.left + scrollX >= reading.width ||
    rect.top + scrollY >= reading.height
  );
};

const unreachable = (
  el: Element,
  rect: DOMRect,
  frame: Element | null,
  reading: Reading
): boolean =>
  outside(rect, frame, reading) ||
  clippedAway(
    el,
    rect.left + rect.width / 2,
    rect.top + rect.height / 2,
    reading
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

  return {
    alive: undefined,
    clear: undefined,
    el,
    frame: undefined,
    h: height,
    reading,
    rect,
    sx,
    sy,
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
  scrollX === t.sx && scrollY === t.sy ? t.rect : t.el.getBoundingClientRect();

const liveIn = (): Live => (t) => {
  t.alive ??= !unreachable(t.el, rectOf(t), frameIn(t), t.reading);

  return t.alive;
};

const clearOf = (t: Entry, ctx: RuleContext): boolean => {
  if (t.clear === undefined) {
    const clear = !mightBeHidden(t.el, t.el.getBoundingClientRect(), ctx);

    t.reading.hits += 1;
    t.clear = clear;
  }

  return t.clear;
};

const clearBeside = (t: Entry, other: Entry, ctx: RuleContext): boolean =>
  clearOf(t, ctx) ||
  !mightBeHidden(t.el, t.el.getBoundingClientRect(), ctx, [other.el]);

const clearPair = (t: Entry, other: Entry, ctx: RuleContext): boolean =>
  clearBeside(t, other, ctx) && clearBeside(other, t, ctx);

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

const distanceToRect = (x: number, y: number, t: Entry): number => {
  const dx = Math.max(t.x - x, 0, x - (t.x + t.w));
  const dy = Math.max(t.y - y, 0, y - (t.y + t.h));

  return Math.hypot(dx, dy);
};

const conflictOf = (
  t: Entry,
  grid: Grid,
  live: Live,
  ctx: RuleContext
): Entry | null => {
  const cx = t.x + t.w / 2;
  const cy = t.y + t.h / 2;
  let seen = null as Set<Entry> | null;
  let unsure: Entry | null = null;

  for (const other of cellAt(
    grid,
    Math.floor(cx / CELL),
    Math.floor(cy / CELL)
  )) {
    const hitsRect = distanceToRect(cx, cy, other) < AA_SIZE / 2;
    const hitsCircle =
      under(other, AA_SIZE) &&
      Math.hypot(other.x + other.w / 2 - cx, other.y + other.h / 2 - cy) <
        AA_SIZE;

    if (
      other === t ||
      !(hitsRect || hitsCircle) ||
      seen?.has(other) === true ||
      !other.el.isConnected ||
      frameIn(other) !== frameIn(t) ||
      other.el.contains(t.el) ||
      t.el.contains(other.el)
    ) {
      continue;
    }

    seen ??= new Set();
    seen.add(other);

    if (live(other)) {
      if (clearPair(t, other, ctx)) {
        return other;
      }

      unsure ??= other;
    }
  }

  return unsure;
};

const blockOf = (el: Element): Element | null => {
  let block = parentOf(el);

  while (block && INLINE.has(getComputedStyle(block).display)) {
    block = parentOf(block);
  }

  return block;
};

const NOT_TEXT = `${TARGETS}, script, style`;

const TEXT_OUTSIDE: NodeFilter = {
  acceptNode: (node) => {
    if (isTextNode(node)) {
      return NodeFilter.FILTER_ACCEPT;
    }

    return isElementNode(node) && matchesOf(node, NOT_TEXT)
      ? NodeFilter.FILTER_REJECT
      : NodeFilter.FILTER_SKIP;
  },
};

const blockText = (block: Element): number => {
  if (closestOf(block, NOT_TEXT)) {
    return 0;
  }

  const walker = DOC.createTreeWalker(
    document,
    block,
    NodeFilter.SHOW_ELEMENT + NodeFilter.SHOW_TEXT,
    TEXT_OUTSIDE
  );
  let length = 0;

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    length += (node.textContent ?? "")
      .replaceAll(WHITESPACE, " ")
      .trim().length;

    if (length >= TEXT_MIN) {
      return TEXT_MIN;
    }
  }

  return length;
};

const inlineText = (el: Element, blocks: Map<Element, number>): number => {
  if (!INLINE.has(getComputedStyle(el).display)) {
    return 0;
  }

  const block = blockOf(el);

  if (!block) {
    return 0;
  }

  const known = blocks.get(block);

  if (known !== undefined) {
    return known;
  }

  const found = blockText(block);

  blocks.set(block, found);

  return found;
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
      t.w >= NATIVE_MIN &&
      t.w <= NATIVE_MAX &&
      t.h >= NATIVE_MIN &&
      t.h <= NATIVE_MAX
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

const enlargedByPseudo = (el: Element): boolean =>
  (["::before", "::after"] as const).some((pseudo) => {
    const style = getComputedStyle(el, pseudo);

    return (
      style.content !== "none" &&
      style.content !== "normal" &&
      style.position === "absolute"
    );
  });

const mayEnlarge = (el: Element, ctx: RuleContext): boolean =>
  tagOf(el).includes("-") || el.shadowRoot !== null || mayHavePseudos(el, ctx);

const hrefOf = (el: Element): string | null =>
  el instanceof HTMLAnchorElement ? el.href : null;

const sameDestination = (t: Entry, other: Entry): boolean => {
  const href = hrefOf(t.el);

  return href !== null && href !== "" && href === hrefOf(other.el);
};

const push = (map: Map<string, Entry[]>, key: string, entry: Entry): void => {
  const list = map.get(key);

  if (list) {
    list.push(entry);
  } else {
    map.set(key, [entry]);
  }
};

const addTo = (out: Equivalents, limit: number, other: Entry): void => {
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

const equivalentTo = (t: Entry, index: Equivalents, live: Live): boolean => {
  const href = hrefOf(t.el);

  if (
    href !== null &&
    (index.hrefs.get(href) ?? []).some(
      (other) => apart(t, other) && live(other)
    )
  ) {
    return true;
  }

  if (index.names.size === 0) {
    return false;
  }

  const own = accessibleName(t.el);
  const name = own.unsure ? "" : own.name.toLowerCase();

  return (
    name !== "" &&
    (index.names.get(name) ?? []).some(
      (other) => apart(t, other) && live(other)
    )
  );
};

const TWIN_REASON =
  "a large enough link or button right beside it may do the same thing";

const COMBOBOX_REASON =
  "the large enough combobox right beside it may open the same popup";

const TWIN_TARGETS = 'a[href], button, [role="button"], [role="link"]';
const COMBOBOX = '[role="combobox" i]';
const TWIN_GAP = 4;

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

const nameOf = (el: Element): string => {
  const own = accessibleName(el);

  return own.unsure ? "" : own.name.trim().toLowerCase();
};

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

  for (const other of parent.children) {
    if (other === t.el) {
      continue;
    }

    if (
      other.matches(COMBOBOX) &&
      opensWith(t.el, other, popup) &&
      touching(t, other, limit)
    ) {
      return COMBOBOX_REASON;
    }

    if (popup && other.matches(TWIN_TARGETS) && touching(t, other, limit)) {
      return TWIN_REASON;
    }
  }

  return null;
};

const COVER_REASON = "another element might cover it";

const reviewReason = (
  t: Entry,
  index: Equivalents,
  limit: number,
  aaa: boolean,
  live: Live,
  ctx: RuleContext
): string | null => {
  if (Math.min(t.w, t.h) >= limit - BAND) {
    return `the target is within half a pixel of ${limit} px`;
  }

  if (looksUnstyled(t.el)) {
    return "this looks like a default control the author did not style";
  }

  if (t.el instanceof HTMLInputElement && labelsOf(t.el).length > 0) {
    return "a label may extend the hit area";
  }

  if (mayEnlarge(t.el, ctx) && enlargedByPseudo(t.el)) {
    return "a pseudo-element may enlarge the hit area";
  }

  if (equivalentTo(t, index, live)) {
    return "another target on the page does the same thing and is large enough";
  }

  const twin = besideLarger(t, limit);

  if (twin !== null) {
    return twin;
  }

  if (!clearOf(t, ctx) && (!aaa || under(t, AA_SIZE))) {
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

const SAME_PLACE_REASON =
  "the target next to it goes to the same place, so the two may count as one";

const NEIGHBOR_REASON =
  "another element might cover it or the target next to it";

const INLINE_REASON =
  "it shares its line with a little non-target text, so the inline exception may apply";

const PRESET_REASON =
  "smaller than the 44px of WCAG 2.5.5, the target size this check is set to";
const PLATFORM_REASON =
  "meets 44px but is smaller than the 48px platform guideline this check is set to";

const presetOf = (t: Entry, size: number): Spec => ({
  ...AAA_SPEC,
  limit: size,
  preset: under(t, AAA_SIZE) ? "wcag" : "platform",
});

const decide = (
  t: Entry,
  index: Equivalents,
  conflict: Entry | null,
  spec: Spec,
  blocks: Map<Element, number>,
  live: Live,
  ctx: RuleContext
): Finding | null => {
  const { limit } = spec;
  const aaa = !spec.spacing;
  const data: Data = {
    h: Math.round(t.h),
    need: limit,
    size: `${format(t.w)}×${format(t.h)}`,
    w: Math.round(t.w),
  };

  if (conflict) {
    data.near = describe(conflict.el);
  }

  data.short = `${t.w < limit - ROUND ? "w" : ""}${t.h < limit - ROUND ? "h" : ""}`;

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

  if (text >= TEXT_MIN || nativeDefault(t)) {
    return null;
  }

  const reason = reviewReason(t, index, limit, aaa, live, ctx);

  if (reason !== null) {
    return review(reason);
  }

  if (text > 0) {
    return review(INLINE_REASON);
  }

  if (conflict && !clearPair(t, conflict, ctx)) {
    return review(NEIGHBOR_REASON);
  }

  if (conflict && sameDestination(t, conflict)) {
    return review(SAME_PLACE_REASON);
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

    const built: Equivalents = { hrefs: new Map(), names: new Map() };

    yield* buildEquivalents(entries(), limit, built);
    indexes.set(limit, built);

    return built;
  };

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

      const equivalents = yield* indexFor(AA_SIZE);

      finding = yield* withCover(ctx, () =>
        decide(t, equivalents, conflict, AA_SPEC, reading.blocks, live, ctx)
      );

      if (finding === null) {
        yield DECIDE_WEIGHT * (1 + reading.hits - hits);

        return null;
      }
    }
  }

  if (finding === null && aaa && under(t, AAA_SIZE)) {
    if (!live(t)) {
      yield DECIDE_WEIGHT * (reading.hits - hits);

      return null;
    }

    decided = true;

    const equivalents = yield* indexFor(AAA_SIZE);

    finding = yield* withCover(ctx, () =>
      decide(t, equivalents, null, AAA_SPEC, reading.blocks, live, ctx)
    );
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
        ctx
      )
    );
  }

  if (decided || reading.hits > hits) {
    yield DECIDE_WEIGHT * ((decided ? 1 : 0) + reading.hits - hits);
  }

  return finding;
};

const newReading = (): Reading => ({
  blocks: new Map(),
  clips: new Map(),
  frames: new Map(),
  height: DOC.documentElement(document).scrollHeight,
  hits: 0,
  sx: scrollX,
  sy: scrollY,
  width: DOC.documentElement(document).scrollWidth,
});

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
    state.vw === innerWidth &&
    state.vh === innerHeight
    ? state
    : null;
};

const stays = (t: Entry, memo: Memo, scrolled: boolean): boolean | null => {
  if (!t.el.isConnected) {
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

  const sx = scrollX;
  const sy = scrollY;
  const scrolled = state.scrollX !== sx || state.scrollY !== sy;
  const framed = yield* unmoved(state, state.memo, scrolled);
  const now = ctx.world?.mark() ?? null;

  if (
    framed === null ||
    mark === null ||
    now === null ||
    now.stamp !== mark.stamp ||
    now.text !== mark.text ||
    scrollX !== sx ||
    scrollY !== sy
  ) {
    return null;
  }

  if (scrolled) {
    const reading = newReading();

    for (const t of state.byEl.values()) {
      t.reading.clips.clear();
    }

    for (const t of framed) {
      const entry = readEntry(t.el, reading, ctx);

      forget(state, t);

      if (entry) {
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

const steps = function* steps(
  root: Element,
  ctx: RuleContext
): Generator<number | undefined, Finding[], undefined> {
  const known = yield* replay(root, ctx);

  if (known) {
    return known;
  }

  STATES.delete(ctx);

  const mark = ctx.world?.mark() ?? null;
  const reading = newReading();
  const { sx, sy } = reading;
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

  const grid: Grid = new Map();

  yield* buildGrid(entries, grid);
  const out: Finding[] = [];
  const indexes = new Map<number, Equivalents>();
  const indexFor = indexer(indexes, () => entries);

  for (const t of entries) {
    yield;

    const finding = yield* judge(t, grid, indexFor, ctx, reading);

    if (finding) {
      out.push({ ...finding, node: t.el });
    }
  }

  const cover = coverNow(ctx);
  const still =
    mark !== null && cover !== null && sx === scrollX && sy === scrollY;
  const frames = still ? yield* framesOf(entries) : null;

  STATES.set(ctx, {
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
    scrollX,
    scrollY,
    vh: innerHeight,
    vw: innerWidth,
  });

  return out;
};

const pageBox = (rect: DOMRect): Box => ({
  h: rect.height,
  w: rect.width,
  x: rect.left + scrollX,
  y: rect.top + scrollY,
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
  near(t.x, rect.left + scrollX) &&
  near(t.y, rect.top + scrollY) &&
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
  state.scrollX === scrollX &&
  state.scrollY === scrollY &&
  state.vw === innerWidth &&
  state.vh === innerHeight;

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
    { h: innerHeight, w: innerWidth, x: scrollX, y: scrollY },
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

  const reading = newReading();

  state.memo = null;

  yield* refresh(state, damage, judged, reading, ctx);

  const indexFor = indexer(state.indexes, () => state.byEl.values());
  const findings: Finding[] = [];
  const owners = new Set(damage.reread);

  for (const t of judged) {
    owners.add(t.el);

    const finding = yield* judge(t, state.grid, indexFor, ctx, reading);

    if (finding) {
      findings.push({ ...finding, node: t.el });
    }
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
