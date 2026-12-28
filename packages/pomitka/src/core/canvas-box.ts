import { parseColor } from "./color";
import { tagOf } from "./dom";
import { visibleShadow } from "./fills";
import { SIDES } from "./keywords";
import { leadingNumber } from "./number";

const widthOf = (s: CSSStyleDeclaration, part: string): number =>
  leadingNumber(s.getPropertyValue(part)) || 0;

const isCanvas = (el: Element): el is HTMLCanvasElement =>
  tagOf(el) === "canvas" && "getContext" in el;

const bare = (s: CSSStyleDeclaration): boolean =>
  s.filter === "none" &&
  (s.backdropFilter ?? "none") === "none" &&
  !visibleShadow(s.boxShadow) &&
  s.backgroundImage === "none" &&
  parseColor(s.backgroundColor)?.rgba.a === 0 &&
  (s.objectFit === "fill" || s.objectFit === "") &&
  (s.outlineStyle === "none" || widthOf(s, "outline-width") === 0) &&
  SIDES.every((side) => widthOf(s, `border-${side}-width`) === 0);

export { bare, isCanvas, widthOf };
