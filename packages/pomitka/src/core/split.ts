import type { RuleContext } from "../types";
import { parseColor } from "./color";
import { tagOf } from "./dom";
import {
  attrOf,
  checkVisibilityOf,
  closestOf,
  firstChildOf,
  isTextNode,
  matchesOf,
  nextSiblingOf,
  nodeAfter,
  parentOf,
} from "./el";
import { hasPrefix, hasSuffix } from "./native";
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

const inRow = (el: Element, style: CSSStyleDeclaration): boolean => {
  const parent = parentOf(el);

  return (
    hasPrefix(style.display, "inline") ||
    (parent !== null && hasSuffix(getComputedStyle(parent).display, "flex"))
  );
};

const plainPiece = (el: Element): boolean => {
  const style = getComputedStyle(el);

  return (
    inRow(el, style) &&
    parseColor(style.backgroundColor)?.rgba.a === 0 &&
    leadingNumber(style.paddingLeft) === 0 &&
    [
      style.borderBottomWidth,
      style.borderLeftWidth,
      style.borderRightWidth,
      style.borderTopWidth,
    ].every((width) => leadingNumber(width) === 0)
  );
};

const partsOf = (host: Element): Element[] => {
  const parts: Element[] = [];

  for (let at = firstChildOf(host); at; at = nextSiblingOf(at)) {
    if (NON_SPACE.test(at.textContent ?? "")) {
      parts.push(at);
    }
  }

  return parts;
};

const bareWords = (host: Element): boolean => {
  for (let node = host.firstChild; node; node = nodeAfter(node)) {
    if (isTextNode(node) && NON_SPACE.test(node.nodeValue ?? "")) {
      return true;
    }
  }

  return false;
};

const inPieces = (host: Element, tag: string): boolean => {
  const parts = partsOf(host);

  const words = parts.filter(
    (part) => tagOf(part) === tag && WORD.test((part.textContent ?? "").trim())
  );

  return words.length >= LEAST && words.length >= parts.length * MOST;
};

const cutUp = (host: Element, tag: string): boolean =>
  inPieces(host, tag) && !bareWords(host);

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

const piecesIn = (host: Element, tag: string, ctx: RuleContext): boolean => {
  const known = ctx.slice("split:pieces", newHosts);
  const pieces = known.get(host) ?? inPieces(host, tag);

  known.set(host, pieces);

  return pieces;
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

const OWN_CONTROL =
  'a[href], button, [tabindex], [role="button"], [role="link"], [role="menuitem"], [role="option"], [role="radio"], [role="tab"], [role="treeitem"]';

const lightsByWord = (el: Element, ctx: RuleContext): boolean => {
  if (!WORD.test((el.textContent ?? "").trim())) {
    return false;
  }

  let changed = false;
  let piece = el;

  for (let level = 0; level < LEVELS; level += 1) {
    const host = parentOf(piece);
    const tag = tagOf(piece);

    if (
      host === null ||
      !PIECE.has(tag) ||
      matchesOf(piece, OWN_CONTROL) ||
      !plainPiece(piece)
    ) {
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

const sentenceOf = (el: Element, ctx: RuleContext): Element | null => {
  let sentence: Element | null = null;
  let piece = el;

  for (let level = 0; level < LEVELS; level += 1) {
    const host = parentOf(piece);
    const tag = tagOf(piece);

    if (
      host === null ||
      !PIECE.has(tag) ||
      !hasPrefix(getComputedStyle(piece).display, "inline") ||
      !plainPiece(piece)
    ) {
      break;
    }

    if (piecesIn(host, tag, ctx)) {
      sentence = host;
    }

    piece = host;
  }

  return sentence === null || closestOf(sentence, LITERAL) !== null
    ? null
    : sentence;
};

type Row = {
  asking: Set<Element>;
  inOrder: boolean;
  last: Element | null;
  lead: Element | null;
};

type Rows = {
  of: WeakMap<Element, Row>;
  rows: WeakMap<Element, Map<string, Row>>;
};

const ROWS = new WeakMap<RuleContext, Rows>();

const rowsOf = (ctx: RuleContext): Rows => {
  const known = ROWS.get(ctx) ?? { of: new WeakMap(), rows: new WeakMap() };

  ROWS.set(ctx, known);

  return known;
};

const isBefore = (el: Element, other: Element): boolean =>
  el.contains(other) ||
  el.compareDocumentPosition(other) === Node.DOCUMENT_POSITION_FOLLOWING;

const SEEN = { visibilityProperty: true } as const;

const present = (el: Element, ctx: RuleContext): boolean =>
  el.isConnected && ctx.audits?.(el) !== false && checkVisibilityOf(el, SEEN);

const inPageOrder = (els: Iterable<Element>): Element[] =>
  [...els].toSorted((one, other) => (isBefore(one, other) ? -1 : 1));

const joins = (row: Row, el: Element): void => {
  if (!row.asking.has(el)) {
    row.inOrder &&=
      row.last === null || (row.last.isConnected && isBefore(row.last, el));

    row.last = el;
    row.asking.add(el);
  }
};

const firstOf = (row: Row, ctx: RuleContext): Element | null => {
  const sorted = ctx.pass("sentence:sorted", () => new Set<Row>());

  if (!row.inOrder || !sorted.has(row)) {
    row.asking = new Set(
      inPageOrder([...row.asking].filter((el) => el.isConnected))
    );

    row.last = [...row.asking].at(-1) ?? null;
    row.inOrder = true;
    sorted.add(row);
  }

  for (const el of row.asking) {
    if (present(el, ctx)) {
      return el;
    }

    row.asking.delete(el);
  }

  return null;
};

const led = (row: Row, el: Element, ctx: RuleContext): boolean => {
  const was = row.lead;

  if (was === null || !row.asking.has(was) || !present(was, ctx)) {
    row.lead = firstOf(row, ctx);
  } else if (row.asking.has(el) && isBefore(el, was)) {
    row.lead = el;
  }

  for (const other of [was, row.lead]) {
    if (other !== null && other !== el && row.lead !== was) {
      ctx.recheck?.(other);
    }
  }

  return row.lead === el;
};

const leavesSentence = (el: Element, ctx: RuleContext): void => {
  const { of } = rowsOf(ctx);
  const row = of.get(el);

  if (row !== undefined) {
    of.delete(el);
    row.asking.delete(el);
    led(row, el, ctx);
  }
};

const leadsAmong = (
  el: Element,
  { host, kind }: { host: Element; kind: string },
  ctx: RuleContext
): boolean => {
  const { of, rows } = rowsOf(ctx);
  const known = rows.get(host) ?? new Map<string, Row>();
  const row = known.get(kind) ?? {
    asking: new Set(),
    inOrder: true,
    last: null,
    lead: null,
  };

  if (of.get(el) !== row) {
    leavesSentence(el, ctx);
  }

  known.set(kind, row);
  rows.set(host, known);
  of.set(el, row);
  joins(row, el);

  return led(row, el, ctx);
};

const leadsSentence = (
  el: Element,
  reason: string,
  ctx: RuleContext
): boolean => {
  const host = sentenceOf(el, ctx);
  const kind = `${reason} ${getComputedStyle(el).color}`;

  return host === null || leadsAmong(el, { host, kind }, ctx);
};

export { leadsAmong, leadsSentence, leavesSentence, lightsByWord };
