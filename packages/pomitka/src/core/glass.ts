import { animates } from "./animated";
import { parseColor } from "./color";
import { flatParentOf } from "./el";

const glassy = (style: CSSStyleDeclaration): boolean =>
  !["", "none", undefined].includes(style.backdropFilter);

const BACKDROP_ROOTS = /opacity|filter|mask|mix-blend-mode|clip-path/u;

const GROUPED_KEYS =
  /^(?:opacity|filter|backdropFilter|clipPath|mask|webkitMask)/u;

const RARE_ROOTS = [
  "view-transition-name",
  "-webkit-box-reflect",
  "-webkit-mask-box-image-source",
] as const;

const rootsBackdrop = (style: CSSStyleDeclaration, el: Element): boolean =>
  style.opacity !== "1" ||
  style.filter !== "none" ||
  glassy(style) ||
  style.mixBlendMode !== "normal" ||
  !["", "none"].includes(style.maskImage) ||
  style.clipPath !== "none" ||
  BACKDROP_ROOTS.test(style.willChange) ||
  RARE_ROOTS.some(
    (name) => !["", "none", "root"].includes(style.getPropertyValue(name))
  ) ||
  animates(el, GROUPED_KEYS);

const holds = (outer: Element, inner: Element): boolean => {
  const around = outer.getBoundingClientRect();
  const box = inner.getBoundingClientRect();

  return (
    around.left <= box.left &&
    around.top <= box.top &&
    around.right >= box.right &&
    around.bottom >= box.bottom
  );
};

const underRoot = (from: Element | null, inner: Element): Element | null => {
  let tinted = false;

  for (let at = from; at !== null; at = flatParentOf(at)) {
    const style = getComputedStyle(at);

    if (style.display !== "contents") {
      const alpha = parseColor(style.backgroundColor)?.rgba.a ?? 0;

      if (alpha === 1 && holds(at, inner)) {
        return null;
      }

      tinted ||=
        alpha > 0 ||
        style.backgroundImage !== "none" ||
        style.boxShadow.includes("inset");

      if (rootsBackdrop(style, at)) {
        return tinted ? at : null;
      }
    }
  }

  return null;
};

const rootAbove = (from: Element | null): Element | null => {
  for (let at = from; at !== null; at = flatParentOf(at)) {
    if (rootsBackdrop(getComputedStyle(at), at)) {
      return at;
    }
  }

  return null;
};

export { glassy, rootAbove, rootsBackdrop, underRoot };
