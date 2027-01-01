import type { RuleContext } from "../types";
import { COLOR_TOKEN, parseColor } from "./color";
import type { Rgba } from "./color";
import { firstChildOf, flatParentOf, holdsFlat, nextSiblingOf } from "./el";
import { fadeAxes, maskRange } from "./mask";
import { hasPrefix } from "./native";
import { leadingNumber } from "./number";
import { paintsAbove } from "./order";

const CLEAR = 0.1;

const SOLID = 0.6;

const NEAR = 0.1;

const LEVELS = 12;

const MOST = 12;

const PSEUDOS = ["::before", "::after"] as const;

const NO_CONTENT: ReadonlySet<string> = new Set(["none", "normal"]);

const LINEAR = "linear-gradient(";

const WHITE: Rgba = { a: 1, b: 1, g: 1, r: 1 };

const erasesTo = (style: CSSStyleDeclaration): Rgba | null => {
  if (
    style.position !== "absolute" ||
    hasPrefix(style.zIndex, "-") ||
    !hasPrefix(style.backgroundImage, LINEAR)
  ) {
    return null;
  }

  let clear = false;
  let solid: Rgba | null = null;

  for (const token of style.backgroundImage.match(COLOR_TOKEN) ?? []) {
    const tone = parseColor(token)?.rgba;

    if (tone === undefined) {
      return null;
    }

    clear ||= tone.a <= CLEAR;

    if (tone.a >= SOLID && tone.a > (solid?.a ?? 0)) {
      solid = tone;
    }
  }

  return clear ? solid : null;
};

type FadeSheet = { box: DOMRect; el: Element; pseudo: boolean; tone: Rgba };

const heldBy = (el: Element): Element => {
  let at = el;

  for (
    let next = flatParentOf(at);
    next !== null && getComputedStyle(at).position === "static";
    next = flatParentOf(at)
  ) {
    at = next;
  }

  return at;
};

const pseudoBox = (el: Element, style: CSSStyleDeclaration): DOMRect => {
  const frame = heldBy(el).getBoundingClientRect();
  const [left, top, width, height] = [
    style.left,
    style.top,
    style.width,
    style.height,
  ].map(leadingNumber);

  return new DOMRect(
    frame.left + (left ?? 0),
    frame.top + (top ?? 0),
    width,
    height
  );
};

const sheetsAt = (el: Element): FadeSheet[] => {
  const sheets: FadeSheet[] = [];
  const own = erasesTo(getComputedStyle(el));

  if (own !== null) {
    sheets.push({
      box: el.getBoundingClientRect(),
      el,
      pseudo: false,
      tone: own,
    });
  }

  for (const pseudo of PSEUDOS) {
    const style = getComputedStyle(el, pseudo);
    const tone = NO_CONTENT.has(style.content) ? null : erasesTo(style);

    if (tone !== null) {
      sheets.push({ box: pseudoBox(el, style), el, pseudo: true, tone });
    }
  }

  return sheets;
};

const childrenOf = (el: Element): Element[] => {
  const children: Element[] = [];

  for (
    let at = firstChildOf(el);
    at !== null && children.length < MOST;
    at = nextSiblingOf(at)
  ) {
    children.push(at);
  }

  return children;
};

const newSheets = (): Map<Element, readonly FadeSheet[]> => new Map();

const sheetsIn = (host: Element, ctx: RuleContext): readonly FadeSheet[] => {
  const known = ctx.slice("fade:sheets", newSheets);
  const sheets =
    known.get(host) ??
    [
      host,
      ...childrenOf(host).flatMap((child) => [child, ...childrenOf(child)]),
    ].flatMap(sheetsAt);

  known.set(host, sheets);

  return sheets;
};

const groundOf = (el: Element): Rgba => {
  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    const fill = parseColor(getComputedStyle(at).backgroundColor)?.rgba;

    if (fill?.a === 1) {
      return fill;
    }
  }

  return WHITE;
};

const alike = (one: Rgba, other: Rgba): boolean =>
  (["b", "g", "r"] as const).every(
    (channel) => Math.abs(one[channel] - other[channel]) <= NEAR
  );

const meets = (one: DOMRect, other: DOMRect): boolean =>
  one.left < other.right &&
  one.right > other.left &&
  one.top < other.bottom &&
  one.bottom > other.top;

const SCROLLS = /auto|scroll/u;

const sheetOver = (el: Element, ctx: RuleContext): FadeSheet | null => {
  let box = el.getBoundingClientRect();
  let ground: Rgba | null = null;
  let host = flatParentOf(el);

  for (let level = 0; host !== null && level < LEVELS; level += 1) {
    for (const sheet of sheetsIn(host, ctx)) {
      if (
        meets(sheet.box, box) &&
        (holdsFlat(sheet.el, el) || paintsAbove(sheet.el, el))
      ) {
        ground ??= groundOf(el);

        if (alike(sheet.tone, ground)) {
          return sheet;
        }
      }
    }

    if (SCROLLS.test(getComputedStyle(host).overflow)) {
      box = host.getBoundingClientRect();
    }

    host = flatParentOf(host);
  }

  return null;
};

const maskOver = (el: Element): Element | null => {
  for (let at: Element | null = el; at !== null; at = flatParentOf(at)) {
    if (getComputedStyle(at).maskImage !== "none") {
      return at;
    }
  }

  return null;
};

const WHOLE = 0.98;

const scrollsIn = (el: Element, mask: Element): boolean => {
  const axes = fadeAxes(getComputedStyle(mask), mask.getBoundingClientRect());

  for (let at = flatParentOf(el); at !== null; at = flatParentOf(at)) {
    const style = getComputedStyle(at);

    if (
      (axes?.has("x") !== false && SCROLLS.test(style.overflowX)) ||
      (axes?.has("y") !== false &&
        SCROLLS.test(style.overflowY) &&
        at.scrollHeight > at.clientHeight)
    ) {
      return true;
    }

    if (at === mask) {
      return false;
    }
  }

  return false;
};

const fadedBy = (el: Element): Element | null => {
  const mask = maskOver(el);

  if (mask === null || scrollsIn(el, mask)) {
    return null;
  }

  const range = maskRange(
    getComputedStyle(mask),
    mask.getBoundingClientRect(),
    el.getBoundingClientRect()
  );

  return range !== null && range.lo < WHOLE ? mask : null;
};

export type { FadeSheet };
export { fadedBy, maskOver, sheetOver };
