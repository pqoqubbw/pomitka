import { inTreeOrder } from "../core/accname";
import { prepareCss } from "../core/css-index";
import { derived, flatSheet } from "../core/css-rules";
import type { FlatSheet } from "../core/css-rules";
import { DOC } from "../core/doc";
import {
  describe,
  FOCUSABLE,
  isRendered,
  isUnexposed,
  textOf,
} from "../core/dom";
import { isStubbed, matchesOf, parentOf } from "../core/el";
import { OUT_OF_FLOW, LAYOUTS } from "../core/keywords";
import { hasPrefix } from "../core/native";
import { note } from "../core/sheet";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

type Item = { el: Element; rect: DOMRect; letters: number };

const RULE_ID = "meaningful-sequence";

const CACHE = new WeakMap<FlatSheet, string[]>();

const PLACEMENT = [
  "grid-row-start",
  "grid-row-end",
  "grid-column-start",
  "grid-column-end",
];

const REORDERING = new Set([
  "order",
  "flex-direction",
  "grid-auto-flow",
  "grid-template-areas",
  ...PLACEMENT,
]);

const LINE = /^-?\d+$|^-?\d+\s+[a-z][\w-]*$|^[a-z][\w-]*(?:\s+-?\d+)?$/iu;

const NOT_LINE = new Set(["auto", "inherit", "initial", "unset", "revert"]);

const INLINE =
  '[style*="order" i], [style*="reverse" i], [style*="grid" i], [style*="flex-flow" i]';

const INDEPENDENT =
  'article, aside, footer, header, main, nav, section, form, [role~="article" i], [role~="banner" i], [role~="complementary" i], [role~="contentinfo" i], [role~="main" i], [role~="navigation" i], [role~="region" i], [role~="search" i]';

const UNITS = `${FOCUSABLE}, h1, h2, h3, h4, h5, h6, [role~="heading" i], ${INDEPENDENT}`;

const FIGURE = 'figure, [role~="figure" i]';

const LETTERS = /\p{L}/gu;

const MIN_LETTERS = 12;

const TOLERANCE = 2;

const MAX_ITEMS = 200;

const WEIGHT = 4;

const isLine = (value: string): boolean => {
  const text = value.trim();

  return (
    text !== "" &&
    !NOT_LINE.has(text) &&
    LINE.test(text) &&
    !hasPrefix(text, "span")
  );
};

const reorders = (style: CSSStyleDeclaration): boolean => {
  const order = style.getPropertyValue("order").trim();

  return (
    (order !== "" && order !== "0") ||
    style.getPropertyValue("flex-direction").includes("reverse") ||
    style.getPropertyValue("grid-auto-flow").includes("dense") ||
    !["", "none"].includes(
      style.getPropertyValue("grid-template-areas").trim()
    ) ||
    PLACEMENT.some((name) => isLine(style.getPropertyValue(name)))
  );
};

const mayReorder = (names: readonly string[]): boolean =>
  names.some((name) => REORDERING.has(name));

const selectorsIn = (sheet: CSSStyleSheet): string[] => {
  const flat = sheet.disabled ? null : flatSheet(sheet);

  if (flat === null) {
    return [];
  }

  return derived(CACHE, flat, () => {
    const selectors: string[] = [];

    for (const { names, nested, selector, style } of flat.items) {
      if (
        !nested &&
        mayReorder(names) &&
        reorders(style) &&
        !selector.includes("::")
      ) {
        selectors.push(selector);
      }
    }

    return selectors;
  });
};

const merged = (lists: Element[][], valid: boolean): Element[] => {
  if (!valid || lists.length < 2) {
    return lists.flat();
  }

  return [...new Set(lists.flat())].toSorted(inTreeOrder);
};

const candidates = function* candidates(
  root: Element,
  ctx: RuleContext
): Generator<number | undefined, Set<Element>, undefined> {
  const selectors = [
    ...DOC.styleSheets(ctx.doc),
    ...DOC.adoptedStyleSheets(ctx.doc),
  ].flatMap((sheet) => selectorsIn(sheet));
  const lists: Element[][] = [];
  let valid = true;

  for (const selector of selectors) {
    try {
      const list = [...root.querySelectorAll(selector)];

      if (list.length > 0) {
        lists.push(list);
      }
    } catch {
      valid = false;
    }

    yield;
  }

  const found = merged(lists, valid);

  for (const el of root.querySelectorAll(INLINE)) {
    if (el instanceof HTMLElement && !isStubbed(el) && reorders(el.style)) {
      found.push(el);
    }
  }

  const containers = new Set<Element>();

  for (const el of found) {
    containers.add(el);

    const parent = parentOf(el);

    if (parent !== null) {
      containers.add(parent);
    }
  }

  return containers;
};

const lettersOf = (el: Element): number =>
  (el.textContent ?? "").match(LETTERS)?.length ?? 0;

const itemsOf = (container: Element): Item[] => {
  const items: Item[] = [];

  for (const el of container.children) {
    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();

    if (
      !OUT_OF_FLOW.has(style.position) &&
      rect.width > 0 &&
      rect.height > 0 &&
      !isUnexposed(el)
    ) {
      items.push({
        el,
        letters: lettersOf(el),
        rect,
      });
    }

    if (items.length > MAX_ITEMS) {
      break;
    }
  }

  return items;
};

const precedes = (later: DOMRect, earlier: DOMRect, rtl: boolean): boolean => {
  if (later.bottom <= earlier.top + TOLERANCE) {
    return true;
  }

  if (earlier.bottom <= later.top + TOLERANCE) {
    return false;
  }

  return rtl
    ? later.left >= earlier.right - TOLERANCE
    : later.right <= earlier.left + TOLERANCE;
};

const isFigure = (el: Element): boolean => {
  const figure = matchesOf(el, FIGURE) ? el : el.querySelector(FIGURE);

  return figure !== null && figure.textContent.trim() === el.textContent.trim();
};

const isUnit = (el: Element): boolean =>
  matchesOf(el, UNITS) || el.querySelector(UNITS) !== null || isFigure(el);

const meaningful = (first: Item, second: Item): boolean =>
  first.letters >= MIN_LETTERS &&
  second.letters >= MIN_LETTERS &&
  !isUnit(first.el) &&
  !isUnit(second.el);

const inversion = (container: Element): [Item, Item] | null => {
  const style = getComputedStyle(container);

  if (!LAYOUTS.has(style.display)) {
    return null;
  }

  const items = itemsOf(container);

  if (items.length < 2) {
    return null;
  }

  const rtl = style.direction === "rtl";

  for (let index = 1; index < items.length; index += 1) {
    const first = items[index - 1];
    const second = items[index];

    if (
      first !== undefined &&
      second !== undefined &&
      precedes(second.rect, first.rect, rtl) &&
      meaningful(first, second)
    ) {
      return [first, second];
    }
  }

  return null;
};

const steps = function* steps(
  root: Element,
  ctx: RuleContext
): Generator<number | undefined, Finding[], undefined> {
  const findings: Finding[] = [];

  for (const container of yield* candidates(root, ctx)) {
    yield WEIGHT;

    if (
      !ctx.isOwn(container) &&
      !isUnexposed(container) &&
      isRendered(container)
    ) {
      const pair = inversion(container);

      if (pair !== null) {
        findings.push({
          data: {
            first: textOf(pair[0].el),
            second: textOf(pair[1].el),
            where: describe(container),
          },
          node: container,
          reason:
            "screen readers and Tab follow the source order, but CSS shows it in another order",
          rule: RULE_ID,
          tier: "review",
        });
      }
    }
  }

  return findings;
};

const headline = (): string => "visual order differs from source order";

const card = (): CardCopy => ({
  line: "Screen readers follow the source",
  sheet: [note("reorder the source, not the css")],
});

const value = (issue: Issue): string =>
  `"${String(issue.data?.second)}" before "${String(issue.data?.first)}"`;

const fix = (): Fix => ({
  text: "put the elements in the source in the order people should read them, and lay them out without order, reverse or grid placement",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["container", String(issue.data?.where)],
    ["first in the source", String(issue.data?.first)],
    ["shown first", String(issue.data?.second)],
  ],
});

const meaningfulSequence: Rule = {
  card,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Reading order?",
    family: "structure",
    help: "screen readers and the tab key follow the source order, so content that css shows in another order reads differently than it looks.",
    id: RULE_ID,
    label: "reading order",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "CSS shows content in a different order than the source",
    wcag: "1.3.2",
  },
  prepare: prepareCss,
  scope: "page",
  steps,
  value,
};

export { meaningfulSequence };
