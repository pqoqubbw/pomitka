import { DOC } from "./doc";
import { isTextNode, nodeAfter } from "./el";
import { visibleShadow } from "./fills";
import { boxIn } from "./layers";
import { lazy } from "./lazy";
import { contextOf, fontOf } from "./meter";
import { leadingNumber } from "./number";

const SLACK = 1;

const FIT = 1;

const NON_SPACE = /\S/u;

const FRINGE = 0.5;

const MAX_LETTERS = 400;

const LETTERS = lazy(
  () =>
    /^[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{N}\p{P}\p{S}\s]+$/u
);

const JOINED = lazy(() => /\p{M}|\p{Cf}/u);

const shownTexts = (text: string, transform: string): string[] => {
  if (transform === "lowercase") {
    return [text.toLowerCase()];
  }

  if (transform === "capitalize") {
    return [text, text.toUpperCase()];
  }

  return [transform === "uppercase" ? text.toUpperCase() : text];
};

const inkOf = (
  lines: readonly DOMRect[],
  text: string,
  style: CSSStyleDeclaration,
  doc: Document
): DOMRect | null => {
  const context = contextOf(doc);

  if (context === null || lines.length === 0) {
    return null;
  }

  context.font = fontOf(style);

  const metrics = context.measureText(
    shownTexts(text, style.textTransform).join("")
  );
  const box = metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent;
  let top = Number.POSITIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;
  let left = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;

  for (const line of lines) {
    if (Math.abs(line.height - box) > FIT) {
      return null;
    }

    const baseline = line.top + metrics.fontBoundingBoxAscent;

    top = Math.min(
      top,
      Math.max(line.top, baseline - metrics.actualBoundingBoxAscent - SLACK)
    );

    bottom = Math.max(
      bottom,
      Math.min(line.bottom, baseline + metrics.actualBoundingBoxDescent + SLACK)
    );

    left = Math.min(left, line.left);
    right = Math.max(right, line.right);
  }

  return new DOMRect(left, top, right - left, bottom - top);
};

const plain = (style: CSSStyleDeclaration): boolean =>
  style.writingMode === "horizontal-tb" &&
  style.textDecorationLine === "none" &&
  !visibleShadow(style.textShadow) &&
  style.getPropertyValue("text-emphasis-style") === "none" &&
  style.getPropertyValue("-webkit-text-stroke-width") === "0px";

const same = (rect: DOMRect): DOMRect => rect;

const inkRects = (
  el: Element,
  flat: (rect: DOMRect) => DOMRect = same
): DOMRect[] => {
  const doc = el.ownerDocument;
  const range = DOC.createRange(doc);
  const style = getComputedStyle(el);
  const tight = plain(style);
  const rects: DOMRect[] = [];

  for (let node = el.firstChild; node; node = nodeAfter(node)) {
    const text = isTextNode(node) ? (node.nodeValue ?? "") : "";

    if (NON_SPACE.test(text)) {
      range.selectNodeContents(node);

      for (const drawn of range.getClientRects()) {
        if (drawn.width > 0 && drawn.height > 0) {
          const rect = flat(drawn);

          rects.push((tight ? inkOf([rect], text, style, doc) : null) ?? rect);
        }
      }
    }
  }

  return rects;
};

const inksMeet = (a: readonly DOMRect[], b: readonly DOMRect[]): boolean =>
  a.some((one) =>
    b.some(
      (other) =>
        one.left < other.right &&
        one.right > other.left &&
        one.top < other.bottom &&
        one.bottom > other.top
    )
  );

const letterOf = (
  { height, left, top }: DOMRect,
  letter: string,
  context: CanvasRenderingContext2D
): DOMRect | null => {
  const metrics = context.measureText(letter);
  const up = metrics.fontBoundingBoxAscent;

  if (Math.abs(height - up - metrics.fontBoundingBoxDescent) > FIT) {
    return null;
  }

  const from = left - metrics.actualBoundingBoxLeft - FRINGE;
  const over = top + up - metrics.actualBoundingBoxAscent - FRINGE;

  return new DOMRect(
    from,
    over,
    left + metrics.actualBoundingBoxRight + FRINGE - from,
    top + up + metrics.actualBoundingBoxDescent + FRINGE - over
  );
};

const lettersOf = (el: Element): DOMRect[] | null => {
  const doc = el.ownerDocument;
  const context = contextOf(doc);
  const style = getComputedStyle(el);
  const texts = [...el.childNodes].filter(isTextNode);
  const words = texts.map((node) => node.nodeValue ?? "").join("");

  if (
    context === null ||
    !plain(style) ||
    words.length > MAX_LETTERS ||
    !LETTERS().test(words) ||
    JOINED().test(words)
  ) {
    return null;
  }

  context.font = fontOf(style);

  const range = DOC.createRange(doc);
  const letters: DOMRect[] = [];

  for (const node of texts) {
    const text = node.nodeValue ?? "";

    for (const [at, letter] of [...text.matchAll(/\S/gu)].map(
      (found) => [found.index, found[0]] as const
    )) {
      range.setStart(node, at);
      range.setEnd(node, at + letter.length);

      for (const rect of range.getClientRects()) {
        for (const shown of rect.width > 0
          ? shownTexts(letter, style.textTransform)
          : []) {
          const ink = letterOf(rect, shown, context);

          if (ink === null) {
            return null;
          }

          letters.push(ink);
        }
      }
    }
  }

  return letters;
};

const lettersMeet = (
  a: Element,
  b: Element,
  moved: (rect: DOMRect) => DOMRect
): boolean => {
  const one = lettersOf(a);
  const other = one === null ? null : lettersOf(b);

  return one === null || other === null || inksMeet(one, other.map(moved));
};

const BARE_PART = 0.75;

const EDGE = 0.01;

const overlapOf = (a: DOMRect, b: DOMRect): number =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

const SAID = /"[^"]*[\p{L}\p{N}][^"]*"|attr\(|counters?\(/u;

const DRAWN_CONTENT =
  /(?:url|image-set)\([^)]*\)|\s\/\s*(?:"[^"]*"|attr\([^)]*\))\s*$/gu;

const saidIn = (content: string): string =>
  content.replace(DRAWN_CONTENT, "").trim();

const addsWords = (el: Element): boolean =>
  ["::before", "::after"].some((side) => {
    const { content, visibility } = getComputedStyle(el, side);

    return visibility === "visible" && SAID.test(saidIn(content));
  });

const CENTERED: ReadonlySet<string> = new Set(["button", "reset", "submit"]);

const slackBefore = (
  el: Element,
  { direction, textAlign }: CSSStyleDeclaration,
  room: number
): number => {
  if (
    textAlign === "center" ||
    (el instanceof HTMLInputElement &&
      CENTERED.has(el.type) &&
      textAlign === "start")
  ) {
    return room / 2;
  }

  return textAlign === "right" ||
    textAlign === (direction === "rtl" ? "start" : "end")
    ? room
    : 0;
};

const fieldInk = (el: Element, words: string): DOMRect[] => {
  const doc = el.ownerDocument;
  const context = contextOf(doc);
  const style = getComputedStyle(el);
  const box = boxIn(el.getBoundingClientRect(), style, "content-box");

  if (
    context === null ||
    words.trim() === "" ||
    !plain(style) ||
    style.textIndent.includes("%") ||
    el.scrollLeft !== 0
  ) {
    return [];
  }

  context.font = fontOf(style);

  const metrics = context.measureText(
    shownTexts(words, style.textTransform).join("")
  );
  const spaced = (leadingNumber(style.letterSpacing) || 0) * words.length;
  const indent = leadingNumber(style.textIndent) || 0;
  const width = Math.min(box.width, Math.max(0, metrics.width + spaced));
  const room = Math.max(0, box.width - width - indent);
  const height = metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent;
  const line = new DOMRect(
    box.left +
      (style.direction === "rtl" ? 0 : indent) +
      slackBefore(el, style, room),
    box.top + (box.height - height) / 2,
    width,
    height
  );

  return [inkOf([line], words, style, doc) ?? line];
};

const VALUE_LINE = 1.5;

const SUM = /^calc\([^()]*\)$/u;

const TERM = /(?<sign>[+-]?)\s*(?<size>[\d.]+(?:e[+-]?\d+)?)(?<unit>%|px)/gu;

const indentIn = (indent: string, wide: number): number | null => {
  if (indent.includes("(") && !SUM.test(indent)) {
    return null;
  }

  let total = 0;

  for (const { groups } of indent.matchAll(TERM)) {
    const size = Number(groups?.size);
    const length = groups?.unit === "%" ? (size * wide) / 100 : size;

    total += groups?.sign === "-" ? -length : length;
  }

  return total;
};

const PULLED: Readonly<Record<string, number>> = {
  center: 0.5,
  end: 0,
  left: 1,
  right: 0,
  start: 1,
};

const MIRRORED: Readonly<Record<string, number>> = {
  ...PULLED,
  left: 0,
  right: 1,
};

const pullOf = ({ direction, textAlign }: CSSStyleDeclaration): number =>
  (direction === "rtl" ? MIRRORED : PULLED)[textAlign] ?? 1;

const NORMAL_LINE = 1.15;

const lineShows = (
  el: Element,
  { lineHeight, paddingTop }: CSSStyleDeclaration,
  size: number,
  tall: number
): boolean => {
  if (el instanceof HTMLSelectElement) {
    return (
      tall >= size / 2 &&
      (leadingNumber(lineHeight) || 0) <= el.clientHeight * VALUE_LINE
    );
  }

  if (!(el instanceof HTMLInputElement && CENTERED.has(el.type))) {
    return true;
  }

  const line = leadingNumber(lineHeight) || size * NORMAL_LINE;

  return (
    leadingNumber(paddingTop) + Math.max(line, tall) / 2 <= el.clientHeight
  );
};

const valueShows = (el: Element): boolean => {
  const style = getComputedStyle(el);
  const size = leadingNumber(style.fontSize);
  const half = size / 2;
  const wide =
    el.clientWidth -
    leadingNumber(style.paddingLeft) -
    leadingNumber(style.paddingRight);
  const tall =
    el.clientHeight -
    leadingNumber(style.paddingTop) -
    leadingNumber(style.paddingBottom);
  const indent = indentIn(style.textIndent, wide);

  return (
    wide >= half &&
    indent !== null &&
    indent * pullOf(style) > -half &&
    indent <= wide - half &&
    lineShows(el, style, size, tall)
  );
};

const BEFORE_END: ReadonlySet<string> = new Set([
  "auto",
  "center",
  "left",
  "start",
]);

const PICKED_INSET = 8;

const PICKED_SLACK = 1.1;

const PICKED_LINE = 1.4;

const startsPlainly = (style: CSSStyleDeclaration): boolean =>
  plain(style) &&
  style.direction === "ltr" &&
  BEFORE_END.has(style.textAlign) &&
  BEFORE_END.has(style.getPropertyValue("text-align-last") || "auto");

const pickedBox = (el: HTMLSelectElement, words: string): DOMRect => {
  const whole = el.getBoundingClientRect();
  const context = contextOf(el.ownerDocument);
  const style = getComputedStyle(el);
  const box = boxIn(whole, style, "content-box");
  const zoomed = el.offsetWidth === 0 ? 1 : whole.width / el.offsetWidth;

  if (
    box.width <= SLACK ||
    box.height <= SLACK ||
    (leadingNumber(style.lineHeight) || 0) * zoomed > box.height + SLACK
  ) {
    return whole;
  }

  const indent = indentIn(style.textIndent, box.width / zoomed);

  if (
    context === null ||
    indent === null ||
    indent < 0 ||
    !startsPlainly(style)
  ) {
    return box;
  }

  context.font = fontOf(style);

  const {
    fontBoundingBoxAscent: up,
    fontBoundingBoxDescent: down,
    width,
  } = context.measureText(shownTexts(words, style.textTransform).join(""));
  const spaced = (leadingNumber(style.letterSpacing) || 0) * words.length;
  const reach =
    (Math.max(0, width + spaced) * PICKED_SLACK + PICKED_INSET + indent) *
    zoomed;
  const middle =
    style.textAlign === "center" ||
    style.getPropertyValue("text-align-last") === "center";
  const tall = Math.min(box.height, (up + down) * PICKED_LINE * zoomed);

  return new DOMRect(
    box.left,
    box.top + (box.height - tall) / 2,
    Math.min(box.width, middle ? (box.width + reach) / 2 : reach),
    tall
  );
};

const cutTo = (rect: DOMRect, port: Port): DOMRect => {
  const left = Math.max(rect.left, port.left);
  const top = Math.max(rect.top, port.top);

  return new DOMRect(
    left,
    top,
    Math.max(0, Math.min(rect.right, port.right) - left),
    Math.max(0, Math.min(rect.bottom, port.bottom) - top)
  );
};

type Port = { bottom: number; left: number; right: number; top: number };

const LETTER_SHOWN = 0.5;

const mostlyIn = (rect: DOMRect, port: Port): boolean => {
  const cut = cutTo(rect, port);

  return (
    cut.width >= rect.width * LETTER_SHOWN &&
    cut.height >= rect.height * LETTER_SHOWN
  );
};

const inkUnder = (
  el: Element,
  covers: readonly DOMRect[],
  { field, port }: { field: string | null; port: Port }
): "bare" | "cut" | "gone" => {
  const whole = field === null ? inkRects(el) : fieldInk(el, field);
  const lines = whole
    .map((line) => cutTo(line, port))
    .filter((line) => line.width > 0 && line.height > 0);

  if (lines.length === 0) {
    return "cut";
  }

  if (
    lines.every((line) =>
      covers.some(
        (cover) => overlapOf(line, cover) >= line.width * line.height - EDGE
      )
    )
  ) {
    return addsWords(el) ? "cut" : "gone";
  }

  const units =
    (field === null ? lettersOf(el) : null)
      ?.filter((letter) => mostlyIn(letter, port))
      .map((letter) => cutTo(letter, port)) ?? lines;
  const bare = units.filter((unit) => {
    let hidden = 0;

    for (const cover of covers) {
      hidden += overlapOf(unit, cover);
    }

    return hidden <= unit.width * unit.height * (1 - BARE_PART);
  });

  return bare.length > 0 && bare.length * 2 >= units.length ? "bare" : "cut";
};

export {
  inkOf,
  inkRects,
  inksMeet,
  inkUnder,
  lettersMeet,
  overlapOf,
  pickedBox,
  valueShows,
  saidIn,
};
