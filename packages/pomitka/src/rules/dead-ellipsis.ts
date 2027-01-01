import { cssIndexOf } from "../core/css-index";
import { derived, flatSheet } from "../core/css-rules";
import type { FlatSheet } from "../core/css-rules";
import { DOC } from "../core/doc";
import {
  describe,
  isUnexposed,
  OPAQUE_OPTIONS,
  styleOf,
  textOf,
} from "../core/dom";
import {
  checkVisibilityOf,
  isTextNode,
  parentOf,
  stubbedAround,
} from "../core/el";
import { LAYOUTS, OUT_OF_FLOW, SCROLLING } from "../core/keywords";
import { hasPrefix, hasSuffix } from "../core/native";
import { leadingNumber } from "../core/number";
import { code, note } from "../core/sheet";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

type Kind = "flex" | "grows" | "inline" | "visible";

type Span = { left: number; right: number };

type Placed = { child: Element; rect: DOMRect };

type Dead = { kind: Kind; item?: Element };

const RULE_ID = "dead-ellipsis";

const INLINE_STYLE = '[style*="text-overflow"]';

const EVERYTHING = "*";

const FIELDS = new Set(["input", "option", "select", "textarea"]);

const ALONG = new Set(["row", "row-reverse"]);

const KEEPS_LINE = /^(?:nowrap|pre)$/u;

const MIN_WIDTH = 8;

const SLACK = 3;

const FIT = 1.5;

const ROOM = 2;

const MAX_TEXTS = 50;

const TEXT_LENGTH = 60;

const WEIGHT = 2;

const SELECTORS = new WeakMap<FlatSheet, readonly string[]>();

const selectorsIn = (flat: FlatSheet): readonly string[] =>
  derived(SELECTORS, flat, () => [
    ...new Set(
      flat.items
        .filter(
          (item) =>
            item.names.includes("text-overflow") &&
            item.style.getPropertyValue("text-overflow").includes("ellipsis")
        )
        .map((item) => item.selector)
    ),
  ]);

const markedIn = (root: Element, selector: string): Element[] => {
  try {
    return [...root.querySelectorAll(selector)];
  } catch {
    return [];
  }
};

const candidatesIn = (root: Element, ctx: RuleContext): Set<Element> => {
  const flats = cssIndexOf(root, ctx).sheets.map((sheet) => flatSheet(sheet));
  const selectors = flats.some((flat) => flat === null || flat.unreadable)
    ? [EVERYTHING]
    : [
        INLINE_STYLE,
        ...flats.flatMap((flat) => (flat === null ? [] : selectorsIn(flat))),
      ];

  return new Set(selectors.flatMap((selector) => markedIn(root, selector)));
};

const oneLine = (style: CSSStyleDeclaration): boolean =>
  KEEPS_LINE.test(style.whiteSpace) ||
  style.getPropertyValue("text-wrap-mode") === "nowrap";

const contentOf = (el: Element, style: CSSStyleDeclaration): Span => {
  const rect = el.getBoundingClientRect();
  const left = rect.left + el.clientLeft;

  return {
    left: left + leadingNumber(style.paddingLeft),
    right: left + el.clientWidth - leadingNumber(style.paddingRight),
  };
};

const paddingOf = (el: Element): Span => {
  const left = el.getBoundingClientRect().left + el.clientLeft;

  return { left, right: left + el.clientWidth };
};

const beyond = (inner: Span, outer: Span, rtl: boolean): number =>
  rtl ? outer.left - inner.left : inner.right - outer.right;

const flowsOut = (from: Element, top: Element): boolean => {
  for (
    let node: Element | null = from;
    node !== null && node !== top;
    node = parentOf(node)
  ) {
    const style = styleOf(node);

    if (
      style.overflowX !== "visible" ||
      OUT_OF_FLOW.has(style.position) ||
      !oneLine(style)
    ) {
      return false;
    }
  }

  return true;
};

const textSpan = (el: Element): Span | null => {
  const range = DOC.createRange(el.ownerDocument);
  const walker = DOC.createTreeWalker(
    el.ownerDocument,
    el,
    NodeFilter.SHOW_TEXT
  );
  const span: Span = { left: Infinity, right: -Infinity };
  let count = 0;

  for (
    let node = walker.nextNode();
    node !== null && count < MAX_TEXTS;
    node = walker.nextNode()
  ) {
    const holder = parentOf(node);

    if (
      isTextNode(node) &&
      node.data.trim() !== "" &&
      holder !== null &&
      flowsOut(holder, el)
    ) {
      range.selectNodeContents(node);

      const rect = range.getBoundingClientRect();

      if (rect.width > 0) {
        span.left = Math.min(span.left, rect.left);
        span.right = Math.max(span.right, rect.right);
        count += 1;
      }
    }
  }

  return count === 0 ? null : span;
};

const scrollsAround = (el: Element): boolean => {
  const html = DOC.documentElement(el.ownerDocument);
  const body = DOC.body(el.ownerDocument);

  for (let node = parentOf(el); node; node = parentOf(node)) {
    if (
      node !== html &&
      node !== body &&
      SCROLLING.has(styleOf(node).overflowX) &&
      node.scrollWidth > node.clientWidth + 1
    ) {
      return true;
    }
  }

  return false;
};

const deadInline = (el: Element, text: Span, rtl: boolean): Dead | null => {
  for (let node = parentOf(el); node; node = parentOf(node)) {
    const style = styleOf(node);

    if (style.display !== "inline" && style.display !== "contents") {
      return (style.overflowX !== "visible" && style.textOverflow !== "clip") ||
        hasPrefix(style.display, "table") ||
        !unscaled(node) ||
        beyond(text, contentOf(node, style), rtl) <= SLACK
        ? null
        : { kind: "inline" };
    }
  }

  return null;
};

const isFlex = (el: Element): boolean => hasSuffix(styleOf(el).display, "flex");

const unscaled = (el: Element): boolean =>
  !(el instanceof HTMLElement) ||
  Math.abs(el.getBoundingClientRect().width - el.offsetWidth) <= 1;

const rowOf = (style: CSSStyleDeclaration): boolean =>
  hasSuffix(style.display, "grid") ||
  (hasSuffix(style.display, "flex") && ALONG.has(style.flexDirection));

const newRows = (): Map<Element, Placed[]> => new Map();

const placedIn = (row: Element, ctx: RuleContext): Placed[] => {
  const rows = ctx.pass(`${RULE_ID}:rows`, newRows);
  const known = rows.get(row);

  if (known !== undefined) {
    return known;
  }

  const placed = [...row.children]
    .map((child) => ({ child, rect: child.getBoundingClientRect() }))
    .filter(
      ({ child, rect }) =>
        rect.width > 0 && !OUT_OF_FLOW.has(styleOf(child).position)
    );

  rows.set(row, placed);

  return placed;
};

const besideIn = (item: Element, row: Element, ctx: RuleContext): Placed[] => {
  const own = item.getBoundingClientRect();

  return styleOf(row).flexWrap === "nowrap" || !isFlex(row)
    ? placedIn(row, ctx).filter(
        ({ rect }) => rect.top < own.bottom && rect.bottom > own.top
      )
    : [{ child: item, rect: own }];
};

const outerSpan = (el: Element, rect: DOMRect): Span => {
  const style = styleOf(el);

  return {
    left: rect.left - leadingNumber(style.marginLeft),
    right: rect.right + leadingNumber(style.marginRight),
  };
};

const pushedOut = (
  item: Element,
  row: Element,
  style: CSSStyleDeclaration,
  rtl: boolean,
  ctx: RuleContext
): number => {
  const own = item.getBoundingClientRect();
  const edge = contentOf(row, style);

  return Math.max(
    0,
    ...besideIn(item, row, ctx)
      .filter(
        ({ child, rect }) =>
          child === item ||
          (rtl ? rect.right <= own.left + 1 : rect.left >= own.right - 1)
      )
      .map(({ child, rect }) => beyond(outerSpan(child, rect), edge, rtl))
  );
};

const outerWidth = (el: Element): number => {
  const { left, right } = outerSpan(el, el.getBoundingClientRect());

  return right - left;
};

const fills = (child: Element, box: Element, ctx: RuleContext): boolean => {
  const style = styleOf(box);
  const { left, right } = contentOf(box, style);

  if (hasSuffix(style.display, "grid")) {
    return false;
  }

  if (!rowOf(style)) {
    return outerWidth(child) >= right - left - FIT;
  }

  const line = besideIn(child, box, ctx);
  const gaps = (leadingNumber(style.columnGap) || 0) * (line.length - 1);

  return (
    line.reduce((sum, item) => sum + outerWidth(item.child), gaps) >=
    right - left - FIT
  );
};

const growing = (
  el: Element,
  style: CSSStyleDeclaration,
  text: Span,
  rtl: boolean,
  ctx: RuleContext
): Dead | null => {
  const room = contentOf(el, style);
  const width = text.right - text.left;

  if (Math.abs(room.right - room.left - width) > FIT) {
    return null;
  }

  const spare = ROOM * leadingNumber(style.fontSize);
  let inner = el;

  for (let item = parentOf(el); item; item = parentOf(item)) {
    const row = parentOf(item);
    const own = styleOf(item);

    if (
      row === null ||
      !unscaled(row) ||
      !fills(inner, item, ctx) ||
      own.overflowX !== "visible" ||
      OUT_OF_FLOW.has(own.position) ||
      hasPrefix(own.display, "table")
    ) {
      return null;
    }

    const around = styleOf(row);

    if (
      rowOf(around) &&
      own.minWidth === "auto" &&
      (hasSuffix(around.display, "grid") || Number(own.flexShrink) > 0)
    ) {
      const past = pushedOut(item, row, around, rtl, ctx);

      if (past > SLACK && width > past + spare) {
        return { item, kind: "grows" };
      }
    }

    inner = item;
  }

  return null;
};

const deadOf = (el: Element, ctx: RuleContext): Dead | null => {
  const style = styleOf(el);

  if (
    !style.textOverflow.includes("ellipsis") ||
    !oneLine(style) ||
    FIELDS.has(el.localName) ||
    style.display === "none" ||
    style.display === "contents" ||
    !hasPrefix(style.writingMode, "horizontal")
  ) {
    return null;
  }

  const text = textSpan(el);

  if (
    text === null ||
    isUnexposed(el) ||
    !checkVisibilityOf(el, OPAQUE_OPTIONS) ||
    scrollsAround(el)
  ) {
    return null;
  }

  const rtl = style.direction === "rtl";

  if (style.display === "inline") {
    return deadInline(el, text, rtl);
  }

  if (el.clientWidth < MIN_WIDTH || !unscaled(el)) {
    return null;
  }

  if (style.overflowX === "visible") {
    return beyond(text, contentOf(el, style), rtl) > SLACK
      ? { kind: "visible" }
      : null;
  }

  if (LAYOUTS.has(style.display)) {
    return beyond(text, paddingOf(el), rtl) > SLACK ? { kind: "flex" } : null;
  }

  return el.scrollWidth <= el.clientWidth + 1
    ? growing(el, style, text, rtl, ctx)
    : null;
};

const steps = function* steps(
  root: Element,
  ctx: RuleContext
): Generator<number | undefined, Finding[], undefined> {
  const out: Finding[] = [];

  for (const el of candidatesIn(root, ctx)) {
    yield WEIGHT;

    const dead = ctx.isOwn(el) || stubbedAround(el) ? null : deadOf(el, ctx);

    if (dead !== null) {
      out.push({
        confirm: true,
        data: {
          kind: dead.kind,
          text: textOf(el, TEXT_LENGTH),
          ...(dead.item && { item: describe(dead.item) }),
        },
        node: el,
        rule: RULE_ID,
        tier: "improve",
      });
    }
  }

  return out;
};

const confirm = (el: Element, ctx: RuleContext): boolean =>
  deadOf(el, ctx) !== null;

const kindOf = (issue: Issue): Kind => {
  const kind = issue.data?.kind;

  return kind === "flex" || kind === "grows" || kind === "inline"
    ? kind
    : "visible";
};

const headline = (issue: Issue): string =>
  kindOf(issue) === "flex"
    ? "long text is cut with no ellipsis"
    : "long text sticks out, no ellipsis";

const value = (): string => "no ellipsis";

const FIXES: Record<Kind, Fix> = {
  flex: {
    code: '<span style="min-width: 0; overflow: hidden; text-overflow: ellipsis;">',
    text: "put the text in its own element and move the ellipsis there, a flex or grid box never draws one",
  },
  grows: {
    code: "min-width: 0;",
    text: "let the flex or grid item around it shrink, or the item grows with the text and the ellipsis never shows",
  },
  inline: {
    code: "display: block; overflow: hidden;",
    text: "make it a block, overflow and text-overflow do nothing on an inline element",
  },
  visible: {
    code: "overflow: hidden;",
    text: "add overflow: hidden, text-overflow does nothing without it",
  },
};

const fix = (issue: Issue): Fix => {
  const kind = kindOf(issue);

  return kind === "grows"
    ? {
        ...FIXES.grows,
        text: `add min-width: 0 to ${issue.data?.item}, or it grows with the text and the ellipsis never shows`,
      }
    : FIXES[kind];
};

const CARDS: Record<Kind, CardCopy> = {
  flex: {
    line: "Moved to the text, flex boxes skip it",
    sheet: [
      code("+", "<span>…</span>"),
      note("with the ellipsis and min-width: 0"),
    ],
  },
  grows: {
    line: "Allowed the item around it to shrink",
    sheet: [code("+", "min-width: 0;")],
  },
  inline: {
    line: "Made a block, so the ellipsis works",
    sheet: [code("+", "display: block;"), code("+", "overflow: hidden;")],
  },
  visible: {
    line: "Clipped, so the ellipsis shows",
    sheet: [code("+", "overflow: hidden;")],
  },
};

const card = (issue: Issue): CardCopy => {
  const kind = kindOf(issue);

  return kind === "grows"
    ? {
        ...CARDS.grows,
        sheet: [...CARDS.grows.sheet, note(`on ${issue.data?.item}`)],
      }
    : CARDS[kind];
};

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["text", String(issue.data?.text)],
    ["text-overflow", "ellipsis, but it never shows"],
  ],
});

const deadEllipsis: Rule = {
  card,
  confirm,
  evidence,
  fix,
  headline,
  meta: {
    family: "improve-layout",
    help: "the css asks for an ellipsis, but the text still runs past its box.",
    id: RULE_ID,
    label: "dead ellipsis",
    level: "aa",
    source: "platform guideline",
    tier: "improve",
    title: "ellipsis is set but never shows",
    wcag: "",
  },
  scope: "page",
  steps,
  value,
};

export { deadEllipsis };
