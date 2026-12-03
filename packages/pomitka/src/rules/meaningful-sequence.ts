import { inTreeOrder } from "../core/accname";
import {
  isGrouping,
  memoSheet,
  nestedSelector,
  sheetRules,
} from "../core/css-rules";
import type { SheetMemo } from "../core/css-rules";
import { DOC } from "../core/doc";
import {
  FOCUSABLE,
  describe,
  isAriaHidden,
  isRendered,
  textOf,
} from "../core/dom";
import { matchesOf, parentOf } from "../core/el";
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

const CACHE: SheetMemo<string[]> = new WeakMap();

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

const LAYOUTS = new Set(["flex", "inline-flex", "grid", "inline-grid"]);

const OUT_OF_FLOW = new Set(["absolute", "fixed"]);

const INDEPENDENT =
  'article, aside, footer, header, main, nav, section, form, [role~="article" i], [role~="banner" i], [role~="complementary" i], [role~="contentinfo" i], [role~="main" i], [role~="navigation" i], [role~="region" i], [role~="search" i]';

const UNITS = `${FOCUSABLE}, h1, h2, h3, h4, h5, h6, [role~="heading" i], ${INDEPENDENT}`;

const LETTERS = /\p{L}/gu;

const MIN_LETTERS = 12;

const TOLERANCE = 2;

const MAX_ITEMS = 200;

const isLine = (value: string): boolean => {
  const text = value.trim();

  return (
    text !== "" &&
    !NOT_LINE.has(text) &&
    LINE.test(text) &&
    !text.startsWith("span")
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

const mayReorder = (style: CSSStyleDeclaration): boolean => {
  const count = style.length;

  for (let index = 0; index < count; index += 1) {
    if (REORDERING.has(style.item(index))) {
      return true;
    }
  }

  return false;
};

const walk = (
  rules: CSSRuleList,
  parent: string | null,
  found: string[]
): void => {
  for (const rule of rules) {
    if (rule instanceof CSSImportRule) {
      const inner = rule.styleSheet ? sheetRules(rule.styleSheet) : null;

      if (inner !== null) {
        walk(inner, parent, found);
      }
    } else if (rule instanceof CSSStyleRule) {
      const selector = nestedSelector(rule.selectorText, parent);

      const { style } = rule;

      if (mayReorder(style) && reorders(style) && !selector.includes("::")) {
        found.push(selector);
      }

      walk(rule.cssRules, selector, found);
    } else if (isGrouping(rule)) {
      walk(rule.cssRules, parent, found);
    }
  }
};

const selectorsIn = (sheet: CSSStyleSheet): string[] => {
  const rules = sheet.disabled ? null : sheetRules(sheet);

  if (rules === null) {
    return [];
  }

  return memoSheet(CACHE, sheet, rules, () => {
    const selectors: string[] = [];

    walk(rules, null, selectors);

    return selectors;
  });
};

const select = (root: Element, selectors: readonly string[]): Element[] => {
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
  }

  if (!valid || lists.length < 2) {
    return lists.flat();
  }

  return [...new Set(lists.flat())].toSorted(inTreeOrder);
};

const candidates = (root: Element, ctx: RuleContext): Set<Element> => {
  const selectors = [
    ...DOC.styleSheets(ctx.doc),
    ...DOC.adoptedStyleSheets(ctx.doc),
  ].flatMap((sheet) => selectorsIn(sheet));
  const found = select(root, selectors);

  for (const el of root.querySelectorAll(INLINE)) {
    if (el instanceof HTMLElement && reorders(el.style)) {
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
      !isAriaHidden(el)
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

const isUnit = (el: Element): boolean =>
  matchesOf(el, UNITS) || el.querySelector(UNITS) !== null;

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

const check = (root: Element, ctx: RuleContext): Finding[] => {
  const findings: Finding[] = [];

  for (const container of candidates(root, ctx)) {
    if (
      !ctx.isOwn(container) &&
      !isAriaHidden(container) &&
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
  check,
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
  scope: "page",
  value,
};

export { meaningfulSequence };
