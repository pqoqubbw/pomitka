import {
  WHITE,
  contrastRatio,
  over,
  parseColor,
  premultiply,
  unpremultiply,
} from "../core/color";
import type { Rgba } from "../core/color";
import { DOC } from "../core/doc";
import { describe, tagOf } from "../core/dom";
import { parentOf } from "../core/el";
import { leadingNumber } from "../core/number";
import {
  changes,
  createTracker,
  hovered,
  nodesAround,
  provable,
  snapshot,
  trackHosts,
} from "../live/focus-style";
import type { Mark, Snapshot, StyleChange } from "../live/focus-style";
import { onKeyboardFocus, settle } from "../live/keyboard";
import type {
  Evidence,
  Finding,
  Fix,
  Issue,
  LiveContext,
  Rule,
} from "../types";

type Ring = { style: string; width: number; color: string; offset: number };

type Pending = {
  nodes: Element[];
  focused: Snapshot;
  ring: Ring;
  provable: boolean;
  mark: Mark;
};

type Measure = { area: number; required: number; ratio: number };

const RULE_ID = "focus-appearance";
const MIN_RATIO = 3;
const RATIO_SLACK = 0.005;
const AREA_SLACK = 1;
const EDGE = 1;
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
  "the background behind the outline is not one known colour";

const isSkipped = (el: Element): boolean =>
  SKIPPED.has(el.localName) ||
  (el instanceof HTMLElement && el.isContentEditable) ||
  (tagOf(el).includes("-") && el.shadowRoot !== null);

const px = (value: string): number => {
  const parsed = leadingNumber(value);

  return Number.isFinite(parsed) ? parsed : 0;
};

const ringOf = (el: Element): Ring => {
  const style = getComputedStyle(el);

  return {
    color: style.outlineColor,
    offset: px(style.outlineOffset),
    style: style.outlineStyle,
    width: px(style.outlineWidth),
  };
};

const outside = (entry: Pending): boolean => {
  const active = DOC.activeElement(document);

  return active === null || !entry.nodes.includes(active);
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
    px(style.borderTopWidth),
    px(style.borderRightWidth),
    px(style.borderBottomWidth),
    px(style.borderLeftWidth)
  );
};

const sizeOf = (el: Element, box: DOMRect): [number, number] =>
  el instanceof HTMLElement
    ? [el.offsetWidth, el.offsetHeight]
    : [box.width, box.height];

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
  const innerWidth = width + 2 * ring.offset;
  const innerHeight = height + 2 * ring.offset;

  if (innerWidth <= 0 || innerHeight <= 0) {
    return "the outline offset is larger than the element";
  }

  const color = parseColor(ring.color);
  const backgrounds = backgroundUnder(el, ring, isOwn);

  if (color === null || backgrounds === null) {
    return UNKNOWN_BACKGROUND;
  }

  const area =
    (innerWidth + 2 * ring.width) * (innerHeight + 2 * ring.width) -
    innerWidth * innerHeight;
  const ratio = Math.min(
    ...backgrounds.map((background) =>
      contrastRatio(
        unpremultiply(over(premultiply(color.rgba), premultiply(background))),
        background
      )
    )
  );

  return { area, ratio, required: 4 * (width + height) };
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

  if (!outlined || entry.ring.width <= 0) {
    return review("focus is shown by something other than an outline");
  }

  if (entry.ring.style === "auto") {
    return onlyOutline
      ? null
      : review("the browser focus ring is mixed with other changes");
  }

  if (entry.ring.style !== "solid") {
    return review(
      `the outline is ${entry.ring.style}, so its painted area is unclear`
    );
  }

  const result = measure(el, entry.ring, isOwn);

  if (typeof result === "string") {
    return review(result);
  }

  if (!fails(result)) {
    return null;
  }

  const data = {
    area: Math.round(result.area),
    element: describe(el),
    ratio: Math.round(result.ratio * 100) / 100,
    required: Math.round(result.required),
    width: entry.ring.width,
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

const watch = (ctx: LiveContext): (() => void) => {
  const focused = new Map<Element, Pending>();
  const blurred = new Map<Element, Pending>();
  const marks = new WeakMap<Element, Mark>();
  const tracker = createTracker(ctx.isOwn);

  trackHosts();

  const onFocusStart = ctx.guard((event: FocusEvent): void => {
    if (event.target instanceof Element) {
      marks.set(event.target, tracker.mark());
    }
  });

  const compare = ctx.guard(
    async (el: Element, entry: Pending): Promise<void> => {
      const settled = await settle(entry.nodes);

      if (!settled || !el.isConnected || hovered(el) || !outside(entry)) {
        return;
      }

      const diff = changes(entry.nodes, entry.focused, snapshot(entry.nodes));
      const calm = tracker.calmSince(entry.mark);

      ctx.report(
        el,
        RULE_ID,
        diff.length === 0 ? null : verdict(el, entry, diff, calm, ctx.isOwn)
      );
    }
  );

  const flushBlurred = ctx.guard((): void => {
    for (const [el, entry] of blurred) {
      if (outside(entry)) {
        blurred.delete(el);
        compare(el, entry);
      }
    }
  });

  const onBlur = ctx.guard((event: FocusEvent): void => {
    const { target } = event;
    const entry = target instanceof Element ? focused.get(target) : undefined;

    if (target instanceof Element && entry) {
      focused.delete(target);
      blurred.set(target, entry);
    }
  });

  const inspect = ctx.guard(async (el: Element): Promise<void> => {
    const nodes = nodesAround(el);
    const mark = marks.get(el) ?? tracker.mark();
    const settled = await settle(nodes);

    if (settled && DOC.activeElement(document) === el && !hovered(el)) {
      focused.set(el, {
        focused: snapshot(nodes),
        mark,
        nodes,
        provable: provable(el, nodes, ctx.isOwn, ctx.shadowRootOf),
        ring: ringOf(el),
      });
    }
  });

  const keyboard = onKeyboardFocus(
    ctx.isOwn,
    ctx.guard((el) => {
      if (!isSkipped(el)) {
        inspect(el);
      }
    })
  );

  DOC.addEventListener(document, "focus", onFocusStart, true);
  DOC.addEventListener(document, "focusout", onBlur, true);
  DOC.addEventListener(document, "focusin", flushBlurred, true);

  return () => {
    keyboard.stop();
    DOC.removeEventListener(document, "focus", onFocusStart, true);
    DOC.removeEventListener(document, "focusout", onBlur, true);
    DOC.removeEventListener(document, "focusin", flushBlurred, true);
    tracker.stop();

    focused.clear();
    blurred.clear();
  };
};

const headline = (issue: Issue): string =>
  issue.tier === "certain"
    ? `the focus outline on ${issue.data?.element} is too thin or too faint`
    : `check the focus indicator on ${issue.data?.element ?? "this element"}`;

const value = (issue: Issue): string =>
  issue.data?.ratio === undefined
    ? "check focus"
    : `${issue.data.width}px, ${issue.data.ratio}:1`;

const fix = (): Fix => ({
  code: ":focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }",
  text: "draw a solid outline at least 2px thick that has 3:1 contrast with the background around it",
});

const evidence = (issue: Issue): Evidence =>
  issue.data?.ratio === undefined
    ? { kind: "text", text: issue.reason ?? "" }
    : {
        kind: "pairs",
        pairs: [
          ["outline", `${issue.data.width}px`],
          ["area", `${issue.data.area} of ${issue.data.required} needed`],
          ["contrast", `${issue.data.ratio}:1 of 3:1`],
        ],
      };

const focusAppearance: Rule = {
  evidence,
  fix,
  headline,
  meta: {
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
