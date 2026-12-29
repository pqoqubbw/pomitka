import { contextOf, fontOf } from "./meter";
import { leadingNumber } from "./number";

const TYPED: ReadonlySet<string> = new Set([
  "email",
  "search",
  "tel",
  "text",
  "url",
]);

const RIGHT_TO_LEFT = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/u;

const STARTS: ReadonlySet<string> = new Set(["start", "left"]);

const GROWTH = 1.05;

const CARET = 0.25;

const lengthOf = (text: string, style: CSSStyleDeclaration): number | null => {
  const context = contextOf(document);

  if (context === null) {
    return null;
  }

  context.font = fontOf(style);

  const drawn = style.textTransform === "none" ? text : text.toUpperCase();
  const width = Math.max(
    context.measureText(text).width,
    context.measureText(drawn).width
  );
  const gaps =
    Math.max(0, leadingNumber(style.letterSpacing) || 0) * text.length +
    Math.max(0, leadingNumber(style.wordSpacing) || 0) * text.length;

  return width * GROWTH + gaps + leadingNumber(style.fontSize) * CARET;
};

const PLAIN_STRETCH: ReadonlySet<string> = new Set(["100%", "normal"]);

const stretched = (style: CSSStyleDeclaration): boolean =>
  !PLAIN_STRETCH.has(style.fontStretch || "normal") ||
  (style.fontVariationSettings || "normal") !== "normal" ||
  (style.fontSizeAdjust || "none") !== "none";

const typedSpan = (
  el: HTMLInputElement,
  text: string,
  shown: CSSStyleDeclaration,
  room: DOMRect,
  zoom = 1
): DOMRect => {
  const style = getComputedStyle(el);

  if (
    !TYPED.has(el.type) ||
    el.scrollLeft !== 0 ||
    style.direction !== "ltr" ||
    style.writingMode !== "horizontal-tb" ||
    !STARTS.has(style.textAlign) ||
    style.textIndent !== "0px" ||
    stretched(shown) ||
    RIGHT_TO_LEFT.test(text)
  ) {
    return room;
  }

  const length = lengthOf(text, shown);

  return length === null || length * zoom >= room.width
    ? room
    : new DOMRect(room.left, room.top, length * zoom, room.height);
};

export { typedSpan };
