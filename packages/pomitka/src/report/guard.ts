import { DOC } from "../core/doc";
import { isAriaHidden, isInert, isInvisible, textOf } from "../core/dom";
import { attrOf, flatParentOf } from "../core/el";
import { escapeOf, holds } from "../core/holds";
import { hasPrefix, hasSuffix } from "../core/native";
import { leadingNumber } from "../core/number";
import { bySelector } from "../core/selector";
import { ELLIPSIS } from "../core/text";
import { WIN } from "../core/win";
import type { IssueJson } from "./json";
import { TEXT_MAX } from "./markup";

type Box = IssueJson["rect"];

type Probe = Pick<
  IssueJson,
  "id" | "markup" | "rect" | "rule" | "selector" | "text"
>;

type Hiding = { id: string; how: string };

const MIN_SIZE = 1;

const TAG = /^<(?<tag>[a-z][\w-]*)/iu;
const TABINDEX_OFF = /\stabindex="-1"/iu;
const ROLE_NONE = /\srole="(?:none|presentation)"/iu;
const CLEAR_COLOR = /^rgba\((?:[^,]+,){3}\s*0\)$|\/\s*0\)$/u;

const EXEMPT = new Set(["hidden-focus"]);
const ROLE_FIXES = new Set(["image-alt", "list", "required-parent"]);
const TABINDEX_RULES = new Set(["nested"]);
const CLIPPING = new Set(["hidden", "clip", "scroll", "auto"]);

const markupTagOf = (markup: string): string | null =>
  TAG.exec(markup)?.groups?.tag?.toLowerCase() ?? null;

const query = (selector: string): Element | null => {
  try {
    return bySelector(selector);
  } catch {
    return null;
  }
};

const sameText = (el: Element, text: string): boolean => {
  if (text === "") {
    return true;
  }

  const now = textOf(el, TEXT_MAX);

  return hasSuffix(text, ELLIPSIS)
    ? hasPrefix(now, text.slice(0, -1))
    : now === text;
};

const byText = (tag: string, text: string): Element | null => {
  if (text === "") {
    return null;
  }

  const found = [...DOC.querySelectorAll(document, CSS.escape(tag))].filter(
    (el) => sameText(el, text)
  );

  return found.length === 1 ? (found[0] ?? null) : null;
};

const locate = (probe: Probe): Element | null => {
  const tag = markupTagOf(probe.markup);
  const el = query(probe.selector);

  const fits = el !== null && (tag === null || el.localName === tag);

  if (fits && sameText(el, probe.text)) {
    return el;
  }

  const moved = tag === null ? null : byText(tag, probe.text);

  return moved ?? (fits ? el : null);
};

const wasSized = (rect: Box): boolean =>
  rect.width > MIN_SIZE && rect.height > MIN_SIZE;

const wasInside = (rect: Box): boolean =>
  rect.x + rect.width > 0 && rect.y + rect.height > 0;

const isTiny = (rect: DOMRect): boolean =>
  rect.width <= MIN_SIZE || rect.height <= MIN_SIZE;

const SCROLLS = new Set(["scroll", "auto"]);

const missesSpan = (
  start: number,
  size: number,
  from: number,
  length: number
): boolean => start + size <= from || start >= from + length;

const clampSpan = (
  start: number,
  size: number,
  from: number,
  to: number
): number =>
  size > to - from ? from : Math.min(Math.max(start, from), to - size);

const intoScroller = (rect: DOMRect, node: Element): DOMRect | null => {
  const box = node.getBoundingClientRect();
  const top = box.top + node.clientTop - node.scrollTop;
  const start = box.left + node.clientLeft - node.scrollLeft;
  const left =
    getComputedStyle(node).direction === "rtl"
      ? start + node.clientWidth - node.scrollWidth
      : start;

  if (
    missesSpan(rect.top, rect.height, top, node.scrollHeight) ||
    missesSpan(rect.left, rect.width, left, node.scrollWidth)
  ) {
    return null;
  }

  return new DOMRect(
    clampSpan(rect.left, rect.width, box.left, box.right),
    clampSpan(rect.top, rect.height, box.top, box.bottom),
    Math.min(rect.width, box.width),
    Math.min(rect.height, box.height)
  );
};

const isOutside = (el: Element, found: DOMRect): boolean => {
  const root = DOC.documentElement(document);
  const body = DOC.body(document);
  const shown = getComputedStyle(root);
  const lent = shown.overflowX === "visible" && shown.overflowY === "visible";
  let rect = found;
  let escape = escapeOf(getComputedStyle(el));

  for (
    let node = flatParentOf(el);
    node && node !== root;
    node = flatParentOf(node)
  ) {
    const style = getComputedStyle(node);

    if (!holds(escape, style)) {
      continue;
    }

    if (
      (node !== body || !lent) &&
      (SCROLLS.has(style.overflowX) || SCROLLS.has(style.overflowY))
    ) {
      const inside = intoScroller(rect, node);

      if (inside === null) {
        return true;
      }

      rect = inside;
    }

    escape = escapeOf(style);
  }

  const pinned = escape === "fixed";
  const left = rect.left + (pinned ? 0 : WIN.scrollX);
  const top = rect.top + (pinned ? 0 : WIN.scrollY);
  const page = DOC.page(document);
  const width = pinned ? WIN.innerWidth : page.scrollWidth;
  const height = pinned ? WIN.innerHeight : page.scrollHeight;

  return (
    left + rect.width <= 0 ||
    top + rect.height <= 0 ||
    left >= width ||
    top >= height
  );
};

const clippedBy = (el: Element): boolean => {
  for (let node = flatParentOf(el); node; node = flatParentOf(node)) {
    const style = getComputedStyle(node);

    if (
      (CLIPPING.has(style.overflowX) || CLIPPING.has(style.overflowY)) &&
      isTiny(node.getBoundingClientRect())
    ) {
      return true;
    }
  }

  return false;
};

const styleHiding = (el: Element, text: string): string | null => {
  if (text === "") {
    return null;
  }

  const style = getComputedStyle(el);

  if (leadingNumber(style.fontSize) === 0) {
    return "font-size 0";
  }

  return CLEAR_COLOR.test(style.color) || style.color === "transparent"
    ? "a transparent text color"
    : null;
};

const addedOf = (el: Element, probe: Probe): string | null => {
  if (hasSuffix(probe.markup, ELLIPSIS)) {
    return null;
  }

  if (
    TABINDEX_RULES.has(probe.rule) &&
    attrOf(el, "tabindex") === "-1" &&
    !TABINDEX_OFF.test(probe.markup)
  ) {
    return 'tabindex="-1"';
  }

  const role = attrOf(el, "role")?.trim().toLowerCase();

  return !ROLE_FIXES.has(probe.rule) &&
    (role === "none" || role === "presentation") &&
    !ROLE_NONE.test(probe.markup)
    ? `role="${role}"`
    : null;
};

const geometryOf = (el: Element, probe: Probe): string | null => {
  if (!wasSized(probe.rect)) {
    return null;
  }

  const rect = el.getBoundingClientRect();

  if (isTiny(rect)) {
    return "a size of 1px or less";
  }

  if (clippedBy(el)) {
    return "a clipped parent of 1px or less";
  }

  return wasInside(probe.rect) && isOutside(el, rect)
    ? "a position off the page"
    : null;
};

const howOf = (el: Element, probe: Probe): string | null => {
  if (isAriaHidden(el)) {
    return 'aria-hidden="true"';
  }

  if (isInert(el)) {
    return "inert";
  }

  if (isInvisible(el)) {
    return "display, visibility or opacity";
  }

  return (
    geometryOf(el, probe) ?? styleHiding(el, probe.text) ?? addedOf(el, probe)
  );
};

const hidingOf = (probe: Probe): string | null => {
  if (EXEMPT.has(probe.rule)) {
    return null;
  }

  const el = locate(probe);

  return el === null ? "removed" : howOf(el, probe);
};

const guard = (probes: readonly Probe[]): Hiding[] =>
  probes.flatMap((probe) => {
    const how = hidingOf(probe);

    return how === null ? [] : [{ how, id: probe.id }];
  });

export type { Hiding, Probe };
export { guard };
