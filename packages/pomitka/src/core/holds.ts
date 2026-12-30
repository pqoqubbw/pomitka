import { tagOf } from "./dom";
import { SVG_NS } from "./text";

const HOLDING_CHANGES =
  /\b(?:transform|perspective|filter|backdrop-filter|translate|rotate|scale|contain)\b/u;

const CONTAINED: Readonly<RegExp> = /\b(?:paint|layout|strict|content)\b/u;

const frosted = (style: CSSStyleDeclaration): boolean =>
  !["", "none", undefined].includes(style.backdropFilter);

const holdsInline = (style: CSSStyleDeclaration): boolean =>
  style.filter !== "none" || frosted(style);

const holdsBox = (style: CSSStyleDeclaration): boolean =>
  style.transform !== "none" ||
  style.translate !== "none" ||
  style.rotate !== "none" ||
  style.scale !== "none" ||
  style.perspective !== "none" ||
  style.transformStyle === "preserve-3d" ||
  style.filter !== "none" ||
  frosted(style) ||
  HOLDING_CHANGES.test(style.willChange) ||
  (style.contentVisibility ?? "visible") !== "visible" ||
  CONTAINED.test(style.contain);

const holdsFixed = (style: CSSStyleDeclaration): boolean =>
  style.display !== "contents" &&
  (style.display === "inline" ? holdsInline(style) : holdsBox(style));

const holdsAbsolute = (style: CSSStyleDeclaration): boolean =>
  (style.position !== "static" && style.display !== "contents") ||
  holdsFixed(style);

const escapeOf = (style: CSSStyleDeclaration): string =>
  style.position === "fixed" || style.position === "absolute"
    ? style.position
    : "";

const holds = (escape: string, style: CSSStyleDeclaration): boolean => {
  if (escape === "fixed") {
    return holdsFixed(style);
  }

  return escape !== "absolute" || holdsAbsolute(style);
};

const UNCLIPPED =
  /^(?:contents|inline|table-(?:row|column)(?:-group)?|table-(?:header|footer)-group)$/u;

const canClip = (el: Element, style: CSSStyleDeclaration): boolean =>
  !UNCLIPPED.test(style.display) ||
  el.namespaceURI === SVG_NS ||
  (style.display === "inline" && tagOf(el) === "button");

export {
  frosted,
  canClip,
  CONTAINED,
  escapeOf,
  holds,
  holdsAbsolute,
  holdsFixed,
};
