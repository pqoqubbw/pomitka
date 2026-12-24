import type { RuleContext } from "../types";
import { parseColor } from "./color";
import { tagOf } from "./dom";
import { attrOf, closestOf } from "./el";
import { leadingNumber } from "./number";

const PIECE: ReadonlySet<string> = new Set([
  "b",
  "div",
  "em",
  "font",
  "i",
  "span",
  "strong",
]);

const LITERAL = "code, kbd, nav, pre, samp, svg, table";

const WORD = /^\S{1,48}$/u;

const LIT = /(?:^|;)\s*(?:color|opacity)\s*:/iu;

const CHANGING = /\b(?:all|color|opacity)\b/u;

const LASTS = /[1-9]/u;

const LEAST = 3;

const MOST = 0.8;

const LEVELS = 3;

const NON_SPACE = /\S/u;

const inRow = (el: Element, style: CSSStyleDeclaration): boolean =>
  style.display.startsWith("inline") ||
  (el.parentElement !== null &&
    getComputedStyle(el.parentElement).display.endsWith("flex"));

const plainPiece = (el: Element): boolean => {
  const style = getComputedStyle(el);

  return (
    inRow(el, style) &&
    parseColor(style.backgroundColor)?.rgba.a === 0 &&
    leadingNumber(style.paddingLeft) === 0 &&
    leadingNumber(style.borderLeftWidth) === 0
  );
};

const cutUp = (host: Element, tag: string): boolean => {
  const parts = [...host.children].filter((part) =>
    NON_SPACE.test(part.textContent ?? "")
  );

  const words = parts.filter(
    (part) => tagOf(part) === tag && WORD.test((part.textContent ?? "").trim())
  );

  return (
    words.length >= LEAST &&
    words.length >= parts.length * MOST &&
    [...host.childNodes].every(
      (node) =>
        node.nodeType !== Node.TEXT_NODE ||
        !NON_SPACE.test(node.nodeValue ?? "")
    )
  );
};

const newHosts = (): Map<Element, boolean> => new Map();

const splitHost = (host: Element, tag: string, ctx: RuleContext): boolean => {
  const known = ctx.slice("split:hosts", newHosts);
  let split = known.get(host);

  if (split === undefined) {
    split = cutUp(host, tag);
    known.set(host, split);
  }

  return split;
};

const changes = (el: Element): boolean => {
  const style = getComputedStyle(el);

  return (
    Number(style.opacity) < 1 ||
    LIT.test(attrOf(el, "style") ?? "") ||
    (CHANGING.test(style.transitionProperty) &&
      LASTS.test(style.transitionDuration))
  );
};

const lightsByWord = (el: Element, ctx: RuleContext): boolean => {
  if (!WORD.test((el.textContent ?? "").trim())) {
    return false;
  }

  let changed = false;
  let piece = el;

  for (let level = 0; level < LEVELS; level += 1) {
    const host = piece.parentElement;
    const tag = tagOf(piece);

    if (host === null || !PIECE.has(tag) || !plainPiece(piece)) {
      return false;
    }

    changed ||= changes(piece);

    if (splitHost(host, tag, ctx) && changed) {
      return closestOf(host, LITERAL) === null;
    }

    piece = host;
  }

  return false;
};

export { lightsByWord };
