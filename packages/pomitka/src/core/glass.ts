import { parseColor } from "./color";
import { flatParentOf } from "./el";

const glassy = (style: CSSStyleDeclaration): boolean =>
  !["", "none", undefined].includes(style.backdropFilter);

const BACKDROP_ROOTS = /opacity|filter|mask|mix-blend-mode|clip-path/u;

const rootsBackdrop = (style: CSSStyleDeclaration): boolean =>
  style.opacity !== "1" ||
  style.filter !== "none" ||
  glassy(style) ||
  style.mixBlendMode !== "normal" ||
  !["", "none"].includes(style.maskImage) ||
  style.clipPath !== "none" ||
  BACKDROP_ROOTS.test(style.willChange);

const underRoot = (from: Element | null): Element | null => {
  let tinted = false;

  for (let at = from; at !== null; at = flatParentOf(at)) {
    const style = getComputedStyle(at);

    if (style.display !== "contents") {
      const alpha = parseColor(style.backgroundColor)?.rgba.a ?? 0;

      if (alpha === 1) {
        return null;
      }

      tinted ||= alpha > 0 || style.backgroundImage !== "none";

      if (rootsBackdrop(style)) {
        return tinted ? at : null;
      }
    }
  }

  return null;
};

const rootAbove = (from: Element | null): Element | null => {
  for (let at = from; at !== null; at = flatParentOf(at)) {
    if (rootsBackdrop(getComputedStyle(at))) {
      return at;
    }
  }

  return null;
};

export { glassy, rootAbove, rootsBackdrop, underRoot };
