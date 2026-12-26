import { DOC } from "../core/doc";
import { paintsBox } from "../core/fills";
import { SCROLLING } from "../core/keywords";
import { leadingNumber } from "../core/number";
import { standInOf } from "../core/stand-in";
import type { Issue } from "../types";

type Mode = "box" | "lines" | "text";

const TEXT_RULES: ReadonlySet<string> = new Set(["contrast"]);

const PSEUDOS = ["::before", "::after"] as const;

const WORDS = /\S/u;

const SLACK = 1;

const DRAWN = 64;

const CHOICES: ReadonlySet<string> = new Set(["checkbox", "radio"]);

const holdsWords = (node: ChildNode): node is Text =>
  node instanceof Text && WORDS.test(node.data);

const drawnBox = (el: Element): boolean => {
  const { height, width } = el.getBoundingClientRect();

  return width <= DRAWN && height <= DRAWN && !WORDS.test(el.textContent ?? "");
};

const shownFor = (el: Element): Element => {
  if (!(el instanceof HTMLInputElement) || !CHOICES.has(el.type)) {
    return el;
  }

  const visual = standInOf(el);

  return visual !== null && drawnBox(visual) ? visual : el;
};

const textOnly = (issues: readonly Issue[]): boolean =>
  issues.length > 0 && issues.every((issue) => TEXT_RULES.has(issue.rule));

const boxless = (el: Element, style: CSSStyleDeclaration): boolean =>
  !paintsBox(style) &&
  (style.outlineStyle === "none" || leadingNumber(style.outlineWidth) === 0) &&
  PSEUDOS.every((name) => {
    const fore = getComputedStyle(el, name);

    return (
      fore.content === "none" ||
      fore.content === "normal" ||
      fore.position !== "absolute" ||
      !paintsBox(fore)
    );
  });

const modeOf = (el: Element, issues: readonly Issue[]): Mode => {
  if (shownFor(el) !== el) {
    return "box";
  }

  const style = getComputedStyle(el);

  if (style.display === "inline" && style.writingMode === "horizontal-tb") {
    return "lines";
  }

  return textOnly(issues) &&
    !SCROLLING.has(style.overflowX) &&
    !SCROLLING.has(style.overflowY) &&
    [...el.childNodes].some(holdsWords) &&
    boxless(el, style)
    ? "text"
    : "box";
};

const unionOf = (rects: readonly DOMRect[]): DOMRect | null => {
  const seen = rects.filter((rect) => rect.width > 0 && rect.height > 0);

  if (seen.length === 0) {
    return null;
  }

  const left = Math.min(...seen.map((rect) => rect.left));
  const top = Math.min(...seen.map((rect) => rect.top));

  return new DOMRect(
    left,
    top,
    Math.max(...seen.map((rect) => rect.right)) - left,
    Math.max(...seen.map((rect) => rect.bottom)) - top
  );
};

const sameRow = (a: DOMRect, b: DOMRect): boolean =>
  Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) >
  Math.min(a.height, b.height) / 2;

const rowsOf = (rects: Iterable<DOMRect>): DOMRect[] => {
  const rows: DOMRect[] = [];

  for (const rect of rects) {
    if (rect.width === 0 || rect.height === 0) {
      continue;
    }

    const last = rows.at(-1);

    if (last !== undefined && sameRow(last, rect)) {
      rows[rows.length - 1] = unionOf([last, rect]) ?? last;
    } else {
      rows.push(rect);
    }
  }

  return rows;
};

const alike = (a: DOMRect, b: DOMRect): boolean =>
  Math.abs(a.left - b.left) <= SLACK &&
  Math.abs(a.right - b.right) <= SLACK &&
  Math.abs(a.top - b.top) <= SLACK &&
  Math.abs(a.bottom - b.bottom) <= SLACK;

const textBox = (el: Element): DOMRect | null => {
  const range = DOC.createRange(document);
  const rects: DOMRect[] = [];

  for (const node of el.childNodes) {
    if (holdsWords(node)) {
      range.selectNodeContents(node);
      rects.push(range.getBoundingClientRect());
    }
  }

  return unionOf(rects);
};

const inside = (rect: DOMRect, box: DOMRect, el: Element): DOMRect | null => {
  const { overflowX, overflowY } = getComputedStyle(el);
  const left =
    overflowX === "visible" ? rect.left : Math.max(rect.left, box.left);
  const right =
    overflowX === "visible" ? rect.right : Math.min(rect.right, box.right);
  const top = overflowY === "visible" ? rect.top : Math.max(rect.top, box.top);
  const bottom =
    overflowY === "visible" ? rect.bottom : Math.min(rect.bottom, box.bottom);

  return right > left && bottom > top
    ? new DOMRect(left, top, right - left, bottom - top)
    : null;
};

const areasOf = (target: Element, mode: Mode): DOMRect[] => {
  const el = shownFor(target);
  const box = el.getBoundingClientRect();

  if (mode === "box" || box.width === 0 || box.height === 0) {
    return [box];
  }

  if (mode === "lines") {
    const rows = rowsOf(el.getClientRects());
    const all = rows.length > 1 ? unionOf(rows) : null;

    return all !== null && alike(all, box) ? rows : [box];
  }

  const text = textBox(el);

  return [(text === null ? null : inside(text, box, el)) ?? box];
};

export type { Mode };
export { areasOf, modeOf, shownFor, textOnly, unionOf };
