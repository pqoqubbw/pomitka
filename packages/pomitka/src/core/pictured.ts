import type { RuleContext } from "../types";
import { tagOf } from "./dom";
import { attrOf } from "./el";
import { mayHavePseudos } from "./pseudo";

const PAINTS = [
  "background-image",
  "border-image-source",
  "content",
  "list-style-image",
  "mask-image",
  "-webkit-mask-image",
  "-webkit-mask-box-image-source",
] as const;

const SIDES = ["::before", "::after"] as const;

const styledWith = (
  style: CSSStyleDeclaration,
  urls: readonly string[]
): string[] => {
  const values = PAINTS.map((name) => style.getPropertyValue(name)).filter(
    (value) => value.includes("url(")
  );

  return values.length === 0
    ? []
    : urls.filter((url) => values.some((value) => value.includes(url)));
};

const sourceOf = (el: Element): string | null => {
  if (el instanceof HTMLImageElement) {
    return el.currentSrc || el.src;
  }

  if (el instanceof HTMLVideoElement) {
    return el.poster;
  }

  if (el instanceof HTMLInputElement) {
    return el.type === "image" ? el.src : null;
  }

  const href =
    tagOf(el) === "image"
      ? (attrOf(el, "href") ?? attrOf(el, "xlink:href"))
      : null;

  return href !== null && URL.canParse(href, document.baseURI)
    ? new URL(href, document.baseURI).href
    : null;
};

const picturesOn = (
  el: Element,
  urls: readonly string[],
  ctx: RuleContext
): string[] => {
  const source = sourceOf(el);

  return [
    ...urls.filter((url) => url === source),
    ...styledWith(getComputedStyle(el), urls),
    ...(mayHavePseudos(el, ctx)
      ? SIDES.flatMap((side) => styledWith(getComputedStyle(el, side), urls))
      : []),
  ];
};

export { picturesOn };
