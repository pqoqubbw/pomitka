import {
  WHITE,
  contrastRatio,
  over,
  parseColor,
  premultiply,
  ratioText,
  toHex,
  unpremultiply,
  blend,
} from "../core/color";
import type { Rgba } from "../core/color";
import { DOC } from "../core/doc";
import { describe, tagOf } from "../core/dom";
import { parentOf } from "../core/el";
import { escapeOf, holds } from "../core/holds";
import { CLIPPING } from "../core/keywords";
import { hasPrefix, hasSuffix } from "../core/native";
import { leadingNumber, pixelsOf } from "../core/number";
import { code, note } from "../core/sheet";
import { changes, watchFocusChange } from "../live/focus-style";
import type { FocusEntry, StyleChange } from "../live/focus-style";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  LiveContext,
  Rule,
  SheetRow,
} from "../types";

type Ring = { style: string; width: number; color: string; offset: number };

type Pending = FocusEntry<Ring>;

type Measure = { area: number; cut: boolean; required: number; ratio: number };

type Box = { left: number; top: number; right: number; bottom: number };

const RULE_ID = "focus-appearance";
const MIN_RATIO = 3;
const RATIO_SLACK = 0.005;
const AREA_SLACK = 1;
const EDGE = 1;
const INSET_WIDTH = 3;
const PROBE = 1;
const MAX_DESCENDANTS = 64;

const SKIPPED = new Set(["select", "canvas", "iframe"]);

const OUTLINE_PROPERTIES = new Set([
  "outline-style",
  "outline-width",
  "outline-color",
  "outline-offset",
]);

const UNKNOWN_BACKGROUND =
  "the background behind the outline is not one known color";

const SHORT_HEX = /^#(?<r>[\da-f])\k<r>(?<g>[\da-f])\k<g>(?<b>[\da-f])\k<b>$/u;

const hexOf = (css: string): string => {
  const parsed = parseColor(css);

  if (parsed === null) {
    return css;
  }

  const hex = toHex(parsed.rgba);
  const short = SHORT_HEX.exec(hex)?.groups;

  return short === undefined ? hex : `#${short.r}${short.g}${short.b}`;
};

const ringData = (ring: Ring) => ({
  color: hexOf(ring.color),
  style: ring.style,
  width: ring.width,
});

const isSkipped = (el: Element): boolean =>
  SKIPPED.has(el.localName) ||
  (el instanceof HTMLElement && el.isContentEditable) ||
  (tagOf(el).includes("-") && el.shadowRoot !== null);

const ringOf = (el: Element): Ring => {
  const style = getComputedStyle(el);

  return {
    color: style.outlineColor,
    offset: pixelsOf(style.outlineOffset),
    style: style.outlineStyle,
    width: pixelsOf(style.outlineWidth),
  };
};

const visibleRects = (rects: DOMRectList): DOMRect[] =>
  [...rects].filter((rect) => rect.width > 0 && rect.height > 0);

const oneLine = (el: Element): boolean => {
  const range = DOC.createRange(el.ownerDocument);

  range.selectNodeContents(el);

  const rects = visibleRects(range.getClientRects());
  const top = Math.max(...rects.map((rect) => rect.top));
  const bottom = Math.min(...rects.map((rect) => rect.bottom));

  return rects.length === 0 || top < bottom;
};

const inside = (inner: DOMRect, outer: DOMRect): boolean =>
  inner.left >= outer.left - EDGE &&
  inner.top >= outer.top - EDGE &&
  inner.right <= outer.right + EDGE &&
  inner.bottom <= outer.bottom + EDGE;

const overflows = (el: Element, box: DOMRect): boolean | null => {
  const descendants = el.querySelectorAll("*");

  if (descendants.length > MAX_DESCENDANTS) {
    return null;
  }

  const range = DOC.createRange(el.ownerDocument);

  range.selectNodeContents(el);

  return [range, ...descendants].some((node) =>
    visibleRects(node.getClientRects()).some((rect) => !inside(rect, box))
  );
};

const paintsPlainly = (style: CSSStyleDeclaration): boolean =>
  style.backgroundImage === "none" &&
  style.filter === "none" &&
  (style.backdropFilter ?? "none") === "none" &&
  style.mixBlendMode === "normal" &&
  leadingNumber(style.opacity) === 1;

const backgroundFrom = (start: Element): Rgba | null => {
  const layers: Rgba[] = [];

  for (let node: Element | null = start; node; node = parentOf(node)) {
    const style = getComputedStyle(node);
    const color = parseColor(style.backgroundColor);

    if (!paintsPlainly(style) || color === null) {
      return null;
    }

    layers.push(color.rgba);

    if (color.rgba.a >= 1) {
      break;
    }
  }

  const last = layers.at(-1);

  if (last === undefined || last.a < 1) {
    const scheme = getComputedStyle(
      DOC.documentElement(start.ownerDocument)
    ).colorScheme;

    if (scheme.includes("dark")) {
      return null;
    }

    layers.push(WHITE);
  }

  let below = premultiply(WHITE);

  for (const layer of layers.toReversed()) {
    below = over(premultiply(layer), below);
  }

  return unpremultiply(below);
};

const probePoints = (box: DOMRect, out: number): [number, number][] => [
  [box.left + box.width / 2, box.top - out],
  [box.left + box.width / 2, box.bottom + out],
  [box.left - out, box.top + box.height / 2],
  [box.right + out, box.top + box.height / 2],
];

const backgroundUnder = (
  el: Element,
  ring: Ring,
  isOwn: (el: Element) => boolean
): Rgba[] | null => {
  const box = el.getBoundingClientRect();
  const middle = ring.offset + ring.width / 2;
  const out = middle < 0 ? Math.min(middle, -PROBE) : Math.max(middle, PROBE);
  const view = DOC.documentElement(el.ownerDocument);
  const backgrounds: Rgba[] = [];

  for (const [x, y] of probePoints(box, out)) {
    if (x < 0 || y < 0 || x >= view.clientWidth || y >= view.clientHeight) {
      return null;
    }

    const hit = el.ownerDocument
      .elementsFromPoint(x, y)
      .find((node) => !isOwn(node));
    const fits =
      hit !== undefined &&
      (out < 0 ? hit === el : hit !== el && hit.contains(el));
    const background = fits ? backgroundFrom(hit) : null;

    if (background === null) {
      return null;
    }

    backgrounds.push(background);
  }

  return backgrounds;
};

const borderWidth = (el: Element): number => {
  const style = getComputedStyle(el);

  return Math.max(
    pixelsOf(style.borderTopWidth),
    pixelsOf(style.borderRightWidth),
    pixelsOf(style.borderBottomWidth),
    pixelsOf(style.borderLeftWidth)
  );
};

const sizeOf = (el: Element, box: DOMRect): [number, number] =>
  el instanceof HTMLElement
    ? [el.offsetWidth, el.offsetHeight]
    : [box.width, box.height];

const clipMargin = (style: CSSStyleDeclaration): number =>
  /border-box|content-box/u.test(style.getPropertyValue("overflow-clip-margin"))
    ? Infinity
    : leadingNumber(style.getPropertyValue("overflow-clip-margin")) || 0;

const spanAlong = (
  overflow: string,
  start: number,
  size: number,
  scroll: readonly [number, number],
  margin: number
): [number, number] => {
  if (!CLIPPING.has(overflow)) {
    return [-Infinity, Infinity];
  }

  return overflow === "clip"
    ? [start - margin, start + size + margin]
    : [start - scroll[0], start - scroll[0] + scroll[1]];
};

const UNCLIPPED = /^(?:inline|contents|ruby.*|table|table-(?!cell).*)$/u;

const clipsAt = (node: Element, style: CSSStyleDeclaration): boolean =>
  node instanceof HTMLElement && !UNCLIPPED.test(style.display);

const startsElsewhere = (style: CSSStyleDeclaration): boolean =>
  !hasPrefix(style.writingMode, "horizontal") ||
  (hasSuffix(style.display, "flex") &&
    `${style.flexDirection} ${style.flexWrap}`.includes("reverse")) ||
  `${style.alignContent} ${style.justifyContent}`.includes("end");

const ranges = (node: Element): boolean =>
  node.scrollWidth > node.clientWidth + EDGE ||
  node.scrollHeight > node.clientHeight + EDGE;

const regionOf = (node: Element, style: CSSStyleDeclaration): Box => {
  const box = node.getBoundingClientRect();
  const margin = clipMargin(style);
  const before =
    style.direction === "rtl" ? node.scrollWidth - node.clientWidth : 0;
  const [left, right] = spanAlong(
    style.overflowX,
    box.left + node.clientLeft,
    node.clientWidth,
    [node.scrollLeft + before, node.scrollWidth],
    margin
  );
  const [top, bottom] = spanAlong(
    style.overflowY,
    box.top + node.clientTop,
    node.clientHeight,
    [node.scrollTop, node.scrollHeight],
    margin
  );

  return { bottom, left, right, top };
};

const OPEN: Box = {
  bottom: Infinity,
  left: -Infinity,
  right: Infinity,
  top: -Infinity,
};

const roomAround = (el: Element): Box => {
  const root = DOC.documentElement(el.ownerDocument);
  const body = DOC.body(el.ownerDocument);
  const room = { ...OPEN };
  let escape = escapeOf(getComputedStyle(el));
  let across = true;
  let along = true;

  for (
    let node = parentOf(el);
    node && node !== root && node !== body;
    node = parentOf(node)
  ) {
    const style = getComputedStyle(node);

    if (style.display === "contents" || !holds(escape, style)) {
      continue;
    }

    escape = escapeOf(style);

    if (!clipsAt(node, style)) {
      continue;
    }

    if (startsElsewhere(style) && ranges(node)) {
      return room;
    }

    const region = regionOf(node, style);

    if (across) {
      room.left = Math.max(room.left, region.left);
      room.right = Math.min(room.right, region.right);

      across =
        region.right - region.left <= node.clientWidth + EDGE ||
        region.right === Infinity;
    }

    if (along) {
      room.top = Math.max(room.top, region.top);
      room.bottom = Math.min(room.bottom, region.bottom);

      along =
        region.bottom - region.top <= node.clientHeight + EDGE ||
        region.bottom === Infinity;
    }
  }

  return room;
};

const areaIn = (box: DOMRect, out: number, room: Box): number =>
  Math.max(
    0,
    Math.min(box.right + out, room.right) - Math.max(box.left - out, room.left)
  ) *
  Math.max(
    0,
    Math.min(box.bottom + out, room.bottom) - Math.max(box.top - out, room.top)
  );

const cutFrom = (
  el: Element,
  box: DOMRect,
  ring: Ring,
  [width, height]: readonly [number, number]
): number => {
  if (Math.abs(box.width - width) > 1 || Math.abs(box.height - height) > 1) {
    return 0;
  }

  const room = roomAround(el);
  const outer = ring.offset + ring.width;
  const drawn = (space: Box): number =>
    areaIn(box, outer, space) - areaIn(box, ring.offset, space);

  const loose: Box = {
    bottom: room.bottom + EDGE,
    left: room.left - EDGE,
    right: room.right + EDGE,
    top: room.top - EDGE,
  };

  return drawn(OPEN) - drawn(loose) > AREA_SLACK
    ? drawn(OPEN) - drawn(room)
    : 0;
};

const measure = (
  el: Element,
  ring: Ring,
  isOwn: (el: Element) => boolean
): Measure | string => {
  const box = el.getBoundingClientRect();

  if (visibleRects(el.getClientRects()).length !== 1 || !oneLine(el)) {
    return "the element wraps over more than one line";
  }

  const overflow = overflows(el, box);

  if (overflow !== false) {
    return "content sticks out of the element, so the outline may grow around it";
  }

  if (
    ring.offset < 0 &&
    (ring.offset + ring.width > 0 || borderWidth(el) > 0)
  ) {
    return "the outline is drawn over the border";
  }

  const [width, height] = sizeOf(el, box);
  const insideWidth = width + 2 * ring.offset;
  const insideHeight = height + 2 * ring.offset;

  if (insideWidth <= 0 || insideHeight <= 0) {
    return "the outline offset is larger than the element";
  }

  const color = parseColor(ring.color);
  const backgrounds = backgroundUnder(el, ring, isOwn);

  if (color === null || backgrounds === null) {
    return UNKNOWN_BACKGROUND;
  }

  const cut = cutFrom(el, box, ring, [width, height]);
  const area =
    (insideWidth + 2 * ring.width) * (insideHeight + 2 * ring.width) -
    insideWidth * insideHeight -
    cut;
  const ratio = Math.min(
    ...backgrounds.map((background) =>
      contrastRatio(blend(color.rgba, background), background)
    )
  );

  return { area, cut: cut > AREA_SLACK, ratio, required: 4 * (width + height) };
};

const fails = (result: Measure): boolean =>
  result.area < result.required - AREA_SLACK ||
  result.ratio < MIN_RATIO - RATIO_SLACK;

const review = (reason: string): Finding => ({
  reason,
  rule: RULE_ID,
  tier: "review",
});

const verdict = (
  el: Element,
  entry: Pending,
  diff: readonly StyleChange[],
  calm: boolean,
  isOwn: (el: Element) => boolean
): Finding | null => {
  const outlined = diff.some(
    (change) => change.node === el && OUTLINE_PROPERTIES.has(change.property)
  );
  const onlyOutline = diff.every(
    (change) => change.node === el && OUTLINE_PROPERTIES.has(change.property)
  );

  if (!outlined || entry.extra.width <= 0) {
    return review("focus is shown by something other than an outline");
  }

  if (entry.extra.style === "auto") {
    return onlyOutline
      ? null
      : review("the browser focus ring is mixed with other changes");
  }

  if (entry.extra.style !== "solid") {
    return {
      ...review(
        `the outline is ${entry.extra.style}, so its painted area is unclear`
      ),
      data: ringData(entry.extra),
    };
  }

  const result = measure(el, entry.extra, isOwn);

  if (typeof result === "string") {
    return review(result);
  }

  if (!fails(result)) {
    return null;
  }

  const data = {
    ...ringData(entry.extra),
    area: Math.round(result.area),
    cut: result.cut ? 1 : 0,
    element: describe(el),
    ratio: Math.round(result.ratio * 100) / 100,
    required: Math.round(result.required),
  };

  if (onlyOutline && entry.provable && calm) {
    return { data, rule: RULE_ID, tier: "certain" };
  }

  return {
    ...review(
      "the outline is too small or too faint, but other things also change on focus"
    ),
    data,
  };
};

const watch = (ctx: LiveContext): (() => void) =>
  watchFocusChange(ctx, {
    capture: ringOf,
    id: RULE_ID,
    judge: (el, entry, now, calm) => {
      const diff = changes(entry.nodes, entry.focused, now);

      return diff.length === 0
        ? null
        : verdict(el, entry, diff, calm, ctx.isOwn);
    },
    skip: isSkipped,
  });

const headline = (issue: Issue): string => {
  if (issue.tier === "certain") {
    return "focus indicator is too small or faint";
  }

  return issue.data?.style === undefined
    ? "check the focus indicator"
    : "focus indicator may be too faint";
};

const SHORT_REASONS: Record<string, string> = {
  "content sticks out of the element, so the outline may grow around it":
    "Content sticks out of the element",
  "focus is shown by something other than an outline":
    "Focus shows without an outline",
  "the background behind the outline is not one known color":
    "The background is not one known color",
  "the browser focus ring is mixed with other changes":
    "Browser ring mixes with other changes",
  "the element wraps over more than one line":
    "It wraps over more than one line",
  "the outline is drawn over the border":
    "The outline is drawn over the border",
  "the outline offset is larger than the element":
    "Outline offset exceeds the element",
};

const STYLE_COPY: Record<string, readonly [string, string]> = {
  dashed: [
    "Dashes make the painted area unclear",
    "fine if the dashes stand out",
  ],
  dotted: ["Dots make the painted area unclear", "fine if the dots stand out"],
};

const outlineOf = (issue: Issue): string =>
  `outline: ${issue.data?.width}px ${issue.data?.style} ${issue.data?.color};`;

const measured = (issue: Issue): string =>
  Number(issue.data?.ratio) < MIN_RATIO - RATIO_SLACK
    ? `Ring contrast is ${ratioText(Number(issue.data?.ratio))}, needs 3:1`
    : `Ring area is ${issue.data?.area} px², needs ${issue.data?.required}`;

const cutOff = (issue: Issue): boolean =>
  issue.data?.cut === 1 && Number(issue.data.ratio) >= MIN_RATIO - RATIO_SLACK;

const insetWidth = (issue: Issue): number =>
  Math.max(INSET_WIDTH, Number(issue.data?.width));

const card = (issue: Issue): CardCopy => {
  if (cutOff(issue)) {
    return {
      line: `Cut off by overflow, ${issue.data?.area} of ${issue.data?.required} px² show`,
      sheet: [
        code("+", `outline-width: ${insetWidth(issue)}px;`),
        code("+", `outline-offset: -${insetWidth(issue)}px;`),
        note("or add padding to the box that clips"),
      ],
    };
  }

  if (issue.data?.style === undefined) {
    const reason = issue.reason ?? "";

    return {
      line: SHORT_REASONS[reason] ?? reason,
      sheet: [note("tab to it and look at the ring")],
    };
  }

  if (issue.data.ratio === undefined) {
    const [line, hint] = STYLE_COPY[String(issue.data.style)] ?? [
      `A ${issue.data.style} ring makes the painted area unclear`,
      "fine if it stands out",
    ];

    return { line, sheet: [code("", outlineOf(issue)), note(hint)] };
  }

  const sheet: SheetRow[] = [
    code("-", outlineOf(issue)),
    code("+", "outline: 2px solid currentColor;"),
    code("+", "outline-offset: 2px;"),
  ];

  return { line: measured(issue), sheet };
};

const value = (issue: Issue): string =>
  issue.data?.ratio === undefined
    ? "check focus"
    : `${issue.data.width} px, ${ratioText(Number(issue.data.ratio))}`;

const fix = (issue: Issue): Fix =>
  cutOff(issue)
    ? {
        code: `outline-width: ${insetWidth(issue)}px; outline-offset: -${insetWidth(issue)}px;`,
        text: "draw the outline inside the element, or add padding to the box whose overflow cuts it off",
      }
    : {
        code: ":focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }",
        text: "draw a solid outline at least 2 px thick with 3:1 contrast against the colors around it",
      };

const evidence = (issue: Issue): Evidence =>
  issue.data?.ratio === undefined
    ? { kind: "text", text: issue.reason ?? "" }
    : {
        kind: "pairs",
        pairs: [
          ["outline", `${issue.data.width}px`],
          ["area", `${issue.data.area} of ${issue.data.required} needed`],
          ["contrast", `${ratioText(Number(issue.data.ratio))} of 3:1`],
        ],
      };

const focusAppearance: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Focus style?",
    family: "focus",
    help: "the keyboard focus indicator should be at least as large as a 2px line around the element and have 3:1 contrast with what it covers.",
    id: RULE_ID,
    input: true,
    label: "weak focus",
    level: "aaa",
    source: "WCAG 2.2",
    tier: "certain",
    title: "focus indicator is too small or faint",
    wcag: "2.4.13",
  },
  scope: "live",
  value,
  watch,
};

export { focusAppearance };
