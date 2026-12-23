import { DOC } from "./doc";
import { isTextNode } from "./el";
import { visibleShadow } from "./fills";

type Meter = { context: CanvasRenderingContext2D | null };

const METER: Meter = { context: null };

const SLACK = 1;

const FIT = 1;

const NON_SPACE = /\S/u;

const contextOf = (doc: Document): CanvasRenderingContext2D | null => {
  if (METER.context === null) {
    const canvas = DOC.createElement(doc, "canvas");

    METER.context = canvas.getContext("2d");
  }

  return METER.context;
};

const shownText = (text: string, transform: string): string => {
  if (transform === "lowercase") {
    return text.toLowerCase();
  }

  return transform === "uppercase" || transform === "capitalize"
    ? text.toUpperCase()
    : text;
};

const fontOf = (style: CSSStyleDeclaration): string =>
  `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;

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

  const metrics = context.measureText(shownText(text, style.textTransform));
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

  for (let node = el.firstChild; node; node = node.nextSibling) {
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

export { inkOf, inkRects, inksMeet };
