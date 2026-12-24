const HOLDING_CHANGES =
  /\b(?:transform|perspective|filter|backdrop-filter|translate|rotate|scale|contain)\b/u;

const CONTAINED: Readonly<RegExp> = /\b(?:paint|layout|strict|content)\b/u;

const holdsInline = (style: CSSStyleDeclaration): boolean =>
  style.filter !== "none" || style.backdropFilter !== "none";

const holdsBox = (style: CSSStyleDeclaration): boolean =>
  style.transform !== "none" ||
  style.translate !== "none" ||
  style.rotate !== "none" ||
  style.scale !== "none" ||
  style.perspective !== "none" ||
  style.filter !== "none" ||
  style.backdropFilter !== "none" ||
  HOLDING_CHANGES.test(style.willChange) ||
  CONTAINED.test(style.contain) ||
  style.containerType !== "normal";

const holdsFixed = (style: CSSStyleDeclaration): boolean =>
  style.display === "inline" ? holdsInline(style) : holdsBox(style);

const holdsAbsolute = (style: CSSStyleDeclaration): boolean =>
  style.position !== "static" || holdsFixed(style);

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

export { CONTAINED, escapeOf, holds, holdsAbsolute, holdsFixed };
