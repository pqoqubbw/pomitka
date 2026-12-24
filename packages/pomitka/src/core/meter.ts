import { DOC } from "./doc";

type Meter = { context: CanvasRenderingContext2D | null };

const METER: Meter = { context: null };

const contextOf = (doc: Document): CanvasRenderingContext2D | null => {
  if (METER.context === null) {
    const canvas = DOC.createElement(doc, "canvas");

    METER.context = canvas.getContext("2d");
  }

  return METER.context;
};

const fontOf = (style: CSSStyleDeclaration): string =>
  `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;

type Seat = { base: number; middle: number };

const FIT = 1;

const seatOf = (line: DOMRect, style: CSSStyleDeclaration): Seat | null => {
  const context = contextOf(document);

  if (context === null) {
    return null;
  }

  context.font = fontOf(style);

  const {
    actualBoundingBoxAscent: half,
    fontBoundingBoxAscent: up,
    fontBoundingBoxDescent: down,
  } = context.measureText("x");

  return Math.abs(line.height - up - down) > FIT
    ? null
    : { base: line.top + up, middle: line.top + up - half / 2 };
};

export { contextOf, fontOf, seatOf };
