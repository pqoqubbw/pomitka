import { DOC } from "../core/doc";
import { tagOf } from "../core/dom";
import { checkVisibilityOf } from "../core/el";
import { paintsBox } from "../core/fills";
import { SCROLLING } from "../core/keywords";
import { hasPrefix } from "../core/native";
import { leadingNumber } from "../core/number";
import { standInOf } from "../core/stand-in";
import type { Issue } from "../types";

type Contents = { boxes: DOMRect[]; inlines: Element[] };

type Mode = "box" | "held" | "lines" | "text";

const TEXT_RULES: ReadonlySet<string> = new Set(["contrast"]);

const PSEUDOS = ["::before", "::after"] as const;

const WORDS = /\S/u;

const QUOTED = /^"(?<text>.*)"$/su;

const SLACK = 1;

const DRAWN = 64;

const WHOLE: ReadonlySet<string> = new Set([
  "button",
  "canvas",
  "embed",
  "iframe",
  "img",
  "input",
  "meter",
  "object",
  "progress",
  "select",
  "svg",
  "textarea",
  "video",
]);

const OUTSIDE: ReadonlySet<string> = new Set(["absolute", "fixed"]);

const SEEN = { opacityProperty: true, visibilityProperty: true };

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
    return textOnly(issues) ? "lines" : "held";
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

const spells = (el: Element): boolean =>
  [...el.childNodes].some(holdsWords) ||
  PSEUDOS.some((name) => {
    const { content, display, position } = getComputedStyle(el, name);

    return (
      content !== "none" &&
      content !== "normal" &&
      (WORDS.test(content.replace(QUOTED, "$<text>")) ||
        hasPrefix(display, "inline-")) &&
      display !== "none" &&
      !OUTSIDE.has(position)
    );
  });

const contentsOf = (el: Element): Contents => {
  const boxes: DOMRect[] = [];
  const inlines = [el];

  for (const child of el.children) {
    const { display, position } = getComputedStyle(child);

    if (display === "none" || OUTSIDE.has(position)) {
      continue;
    }

    if (
      display === "contents" ||
      (display === "inline" && !WHOLE.has(tagOf(child)))
    ) {
      const within = contentsOf(child);

      boxes.push(...within.boxes);
      inlines.push(...within.inlines);
    } else if (checkVisibilityOf(child, SEEN)) {
      boxes.push(child.getBoundingClientRect());
    }
  }

  return { boxes, inlines };
};

const joined = (
  lines: readonly DOMRect[],
  held: readonly DOMRect[]
): DOMRect[] => {
  let rows = [...lines];

  for (const box of held) {
    const met = rows.filter((row) => sameRow(row, box));

    rows = [
      ...rows.filter((row) => !met.includes(row)),
      unionOf([...met, box]) ?? box,
    ];
  }

  return rows.toSorted((a, b) => a.top - b.top);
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

const sized = ({ height, width }: DOMRect): boolean => width > 0 && height > 0;

const linesOf = (el: Element, box: DOMRect): DOMRect[] => {
  const rows = rowsOf(el.getClientRects());
  const all = rows.length > 1 ? unionOf(rows) : null;

  return all !== null && alike(all, box) ? rows : [box];
};

const areasOf = (target: Element, mode: Mode): DOMRect[] => {
  const el = shownFor(target);
  const box = el.getBoundingClientRect();

  if (mode === "held") {
    const { boxes, inlines } = contentsOf(el);
    const held = rowsOf(boxes);

    if (held.length === 0) {
      return areasOf(target, "lines");
    }

    return inlines.some(spells) || !boxless(el, getComputedStyle(el))
      ? joined(linesOf(el, box).filter(sized), held)
      : held;
  }

  if (mode === "box" || !sized(box)) {
    return [box];
  }

  if (mode === "lines") {
    return linesOf(el, box);
  }

  const text = textBox(el);

  return [(text === null ? null : inside(text, box, el)) ?? box];
};

export type { Mode };
export { areasOf, modeOf, shownFor, textOnly, unionOf };
