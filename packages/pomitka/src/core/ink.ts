import { DOC } from "./doc";

type Meter = { context: CanvasRenderingContext2D | null };

const METER: Meter = { context: null };

const SLACK = 1;

const FIT = 1;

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

export { inkOf };
