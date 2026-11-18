import { accessibleName, labelsOf } from "../core/accname";
import {
  describe,
  isAriaHidden,
  isDisabled,
  isInert,
  isInvisible,
  isRendered,
} from "../core/dom";
import type {
  Data,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

type Entry = {
  el: Element;
  x: number;
  y: number;
  w: number;
  h: number;
  frame: Element | null;
  visible: boolean;
};

type Grid = Map<string, Entry[]>;

type Equivalents = {
  hrefs: Map<string, Entry[]>;
  names: Map<string, Entry[]>;
};

type Step = Generator<number | undefined, undefined, undefined>;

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

const INLINE = new Set([
  "inline",
  "inline-block",
  "inline-flex",
  "inline-grid",
]);

const CLIPPING = new Set(["auto", "scroll", "hidden", "clip"]);
const FRAMES = new Set(["fixed", "sticky"]);
const NATIVE_BOX = new Set(["checkbox", "radio"]);
const NATIVE_FACE = new Set(["button", "submit", "reset", "color", "file"]);

const AA_SIZE = 24;
const DECIDE_WEIGHT = 32;
const AAA_SIZE = 44;
const CELL = 48;
const ROUND = 0.05;
const BAND = 0.5;
const TEXT_MIN = 2;
const NATIVE_MIN = 12;
const NATIVE_MAX = 16;

const WHITESPACE = /\s+/gu;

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
    node && node !== document.body;
    node = node.parentElement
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
  blocks: Map<Element, boolean>;
  frames: Map<Element, Element | null>;
  clips: Map<Element, DOMRect | null>;
  width: number;
  height: number;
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
  for (let node = el.parentElement; node; node = node.parentElement) {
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

const firstHit = (cx: number, cy: number, ctx: RuleContext): Element | null => {
  for (const hit of document.elementsFromPoint(cx, cy)) {
    if (!ctx.isOwn(hit)) {
      return hit;
    }
  }

  return null;
};

const eligible = (el: Element, ctx: RuleContext): boolean =>
  !(
    ctx.isOwn(el) ||
    isDisabled(el) ||
    isInert(el) ||
    isAriaHidden(el) ||
    !isRendered(el) ||
    isInvisible(el)
  );

const unreachable = (
  el: Element,
  rect: DOMRect,
  frame: Element | null,
  reading: Reading
): boolean =>
  frame !== null ||
  rect.right + scrollX <= 0 ||
  rect.bottom + scrollY <= 0 ||
  rect.left + scrollX >= reading.width ||
  rect.top + scrollY >= reading.height ||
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

  if (rect.width <= 1 || rect.height <= 1) {
    return null;
  }

  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const visible = cx >= 0 && cy >= 0 && cx < innerWidth && cy < innerHeight;
  const frame = frameOf(el, reading.frames);

  if (visible) {
    reading.hits += 1;

    const hit = firstHit(cx, cy, ctx);

    if (hit === null || (hit !== el && !el.contains(hit))) {
      return null;
    }
  } else if (unreachable(el, rect, frame, reading)) {
    return null;
  }

  return {
    el,
    frame,
    h: rect.height,
    visible,
    w: rect.width,
    x: rect.left + scrollX,
    y: rect.top + scrollY,
  };
};

const buildGrid = function* buildGrid(entries: Entry[], grid: Grid): Step {
  for (const t of entries) {
    const x0 = Math.floor((t.x - AA_SIZE) / CELL);
    const x1 = Math.floor((t.x + t.w + AA_SIZE) / CELL);
    const y0 = Math.floor((t.y - AA_SIZE) / CELL);
    const y1 = Math.floor((t.y + t.h + AA_SIZE) / CELL);

    for (let cx = x0; cx <= x1; cx += 1) {
      for (let cy = y0; cy <= y1; cy += 1) {
        const key = `${cx}:${cy}`;
        const bucket = grid.get(key);

        if (bucket) {
          bucket.push(t);
        } else {
          grid.set(key, [t]);
        }
      }
    }

    yield;
  }
};

const distanceToRect = (x: number, y: number, t: Entry): number => {
  const dx = Math.max(t.x - x, 0, x - (t.x + t.w));
  const dy = Math.max(t.y - y, 0, y - (t.y + t.h));

  return Math.hypot(dx, dy);
};

const conflictOf = (t: Entry, grid: Grid): Entry | null => {
  const cx = t.x + t.w / 2;
  const cy = t.y + t.h / 2;
  const seen = new Set<Entry>();
  let unsure: Entry | null = null;

  for (const other of grid.get(
    `${Math.floor(cx / CELL)}:${Math.floor(cy / CELL)}`
  ) ?? []) {
    if (
      other === t ||
      seen.has(other) ||
      other.frame !== t.frame ||
      other.el.contains(t.el) ||
      t.el.contains(other.el)
    ) {
      continue;
    }

    seen.add(other);

    const hitsRect = distanceToRect(cx, cy, other) < AA_SIZE / 2;
    const hitsCircle =
      under(other, AA_SIZE) &&
      Math.hypot(other.x + other.w / 2 - cx, other.y + other.h / 2 - cy) <
        AA_SIZE;

    if (hitsRect || hitsCircle) {
      if (other.visible && t.visible) {
        return other;
      }

      unsure ??= other;
    }
  }

  return unsure;
};

const blockOf = (el: Element): Element | null => {
  let block = el.parentElement;

  while (block && INLINE.has(getComputedStyle(block).display)) {
    block = block.parentElement;
  }

  return block;
};

const blockHasText = (block: Element): boolean => {
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  let length = 0;

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (
      !node.parentElement?.closest(TARGETS) &&
      !node.parentElement?.closest("script, style")
    ) {
      length += (node.textContent ?? "")
        .replaceAll(WHITESPACE, " ")
        .trim().length;

      if (length >= TEXT_MIN) {
        return true;
      }
    }
  }

  return false;
};

const inlineInText = (el: Element, blocks: Map<Element, boolean>): boolean => {
  if (!INLINE.has(getComputedStyle(el).display)) {
    return false;
  }

  const block = blockOf(el);

  if (!block) {
    return false;
  }

  const known = blocks.get(block);

  if (known !== undefined) {
    return known;
  }

  const found = blockHasText(block);

  blocks.set(block, found);

  return found;
};

const nativeDefault = (t: Entry): boolean =>
  t.el instanceof HTMLInputElement &&
  NATIVE_BOX.has(t.el.type) &&
  getComputedStyle(t.el).appearance === "auto" &&
  t.w >= NATIVE_MIN &&
  t.w <= NATIVE_MAX &&
  t.h >= NATIVE_MIN &&
  t.h <= NATIVE_MAX;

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
    NATIVE_BORDERS.has(style.borderTopStyle)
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

const hrefOf = (el: Element): string | null =>
  el instanceof HTMLAnchorElement ? el.href : null;

const push = (map: Map<string, Entry[]>, key: string, entry: Entry): void => {
  const list = map.get(key);

  if (list) {
    list.push(entry);
  } else {
    map.set(key, [entry]);
  }
};

const buildEquivalents = function* buildEquivalents(
  entries: Entry[],
  limit: number,
  out: Equivalents
): Step {
  for (const other of entries) {
    if (meets(other, limit)) {
      const href = hrefOf(other.el);

      if (href !== null) {
        push(out.hrefs, href, other);
      }

      const theirs = accessibleName(other.el);

      if (!theirs.unsure && theirs.name !== "") {
        push(out.names, theirs.name.toLowerCase(), other);
      }
    }

    yield;
  }
};

const apart = (t: Entry, other: Entry): boolean =>
  other !== t && !other.el.contains(t.el) && !t.el.contains(other.el);

const equivalentTo = (t: Entry, index: Equivalents): boolean => {
  const href = hrefOf(t.el);

  if (
    href !== null &&
    (index.hrefs.get(href) ?? []).some((other) => apart(t, other))
  ) {
    return true;
  }

  const own = accessibleName(t.el);
  const name = own.unsure ? "" : own.name.toLowerCase();

  return (
    name !== "" &&
    (index.names.get(name) ?? []).some((other) => apart(t, other))
  );
};

const reviewReason = (
  t: Entry,
  index: Equivalents,
  limit: number,
  aaa: boolean
): string | null => {
  if (Math.min(t.w, t.h) >= limit - BAND) {
    return `the target is within half a pixel of ${limit}px`;
  }

  if (looksUnstyled(t.el)) {
    return "this looks like a default control the author did not style";
  }

  if (t.el instanceof HTMLInputElement && labelsOf(t.el).length > 0) {
    return "a label may extend the hit area";
  }

  if (enlargedByPseudo(t.el)) {
    return "a pseudo-element may enlarge the hit area";
  }

  if (equivalentTo(t, index)) {
    return "another target on the page does the same thing and is large enough";
  }

  if (!t.visible && (!aaa || under(t, AA_SIZE))) {
    return "offscreen, the spacing around it can't be confirmed";
  }

  return null;
};

const decide = (
  t: Entry,
  index: Equivalents,
  conflict: Entry | null,
  aaa: boolean,
  blocks: Map<Element, boolean>
): Finding | null => {
  const limit = aaa ? AAA_SIZE : AA_SIZE;
  const data: Data = {
    h: Math.round(t.h),
    need: limit,
    size: `${format(t.w)}×${format(t.h)}`,
    w: Math.round(t.w),
  };

  if (conflict) {
    data.near = describe(conflict.el);
  }

  const base = {
    data,
    level: aaa ? "aaa" : "aa",
    rule: "target",
    wcag: aaa ? "2.5.5" : "2.5.8",
  } as const;

  const review = (reason: string): Finding => ({
    ...base,
    reason,
    tier: "review",
  });

  if (inlineInText(t.el, blocks) || nativeDefault(t)) {
    return null;
  }

  const reason = reviewReason(t, index, limit, aaa);

  if (reason !== null) {
    return { ...review(reason), pending: !t.visible };
  }

  if (conflict && !(t.visible && conflict.visible)) {
    return review("a neighbouring target is offscreen or unconfirmed");
  }

  return { ...base, tier: "certain" };
};

const isTarget = (el: Element): boolean =>
  (TARGET_TAGS.has(el.localName) || el.hasAttribute("role")) &&
  el.matches(TARGETS);

const steps = function* steps(
  root: Element,
  ctx: RuleContext
): Generator<number | undefined, Finding[], undefined> {
  const reading: Reading = {
    blocks: new Map(),
    clips: new Map(),
    frames: new Map(),
    height: document.documentElement.scrollHeight,
    hits: 0,
    width: document.documentElement.scrollWidth,
  };
  const entries: Entry[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);

  for (let el = walker.nextNode(); el; el = walker.nextNode()) {
    const { hits } = reading;

    if (el instanceof Element && isTarget(el)) {
      const entry = readEntry(el, reading, ctx);

      if (entry) {
        entries.push(entry);
      }
    }

    yield reading.hits > hits ? DECIDE_WEIGHT : undefined;
  }

  const grid: Grid = new Map();

  yield* buildGrid(entries, grid);
  const out: Finding[] = [];
  const indexes = new Map<number, Equivalents>();

  const indexFor = function* indexFor(
    limit: number
  ): Generator<number | undefined, Equivalents, undefined> {
    const known = indexes.get(limit);

    if (known) {
      return known;
    }

    const index: Equivalents = { hrefs: new Map(), names: new Map() };

    yield* buildEquivalents(entries, limit, index);
    indexes.set(limit, index);

    return index;
  };

  for (const t of entries) {
    yield;

    let finding: Finding | null = null;
    let decided = false;

    if (under(t, AA_SIZE)) {
      const conflict = conflictOf(t, grid);

      if (conflict) {
        decided = true;

        finding = decide(
          t,
          yield* indexFor(AA_SIZE),
          conflict,
          false,
          reading.blocks
        );

        if (finding === null) {
          yield DECIDE_WEIGHT;

          continue;
        }
      }
    }

    if (finding === null && ctx.target === "aaa" && under(t, AAA_SIZE)) {
      decided = true;

      finding = decide(
        t,
        yield* indexFor(AAA_SIZE),
        null,
        true,
        reading.blocks
      );
    }

    if (finding) {
      out.push({ ...finding, node: t.el });
    }

    if (decided) {
      yield DECIDE_WEIGHT;
    }
  }

  return out;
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
  `target is ${issue.data?.size}, needs ${issue.data?.need}×${issue.data?.need}`;

const value = (issue: Issue): string => String(issue.data?.size);

const fix = (issue: Issue): Fix => {
  const need = Number(issue.data?.need);
  const w = Number(issue.data?.w);
  const h = Number(issue.data?.h);
  const x = Math.max(Math.ceil((need - w) / 2), 0);
  const y = Math.max(Math.ceil((need - h) / 2), 0);
  const text =
    need === AA_SIZE
      ? "make it at least 24px, or leave a 24px circle around it clear of other targets"
      : "make it at least 44px, there is no spacing exception at this level";

  return {
    code: `min-width: ${need}px; min-height: ${need}px;`,
    text: `${text}, about ${x}px horizontal and ${y}px vertical padding more`,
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
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "targets",
    help: "make the target at least 24px, or keep a 24px circle around it free of other targets. At AAA the target must be 44px.",
    id: "target",
    label: "target",
    level: "aa",
    title: "touch target is too small",
    wcag: "2.5.8",
  },
  scope: "page",
  steps,
  value,
};

export { target };
