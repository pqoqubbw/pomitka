import { STYLE_VISIBLE, isUnexposed } from "./dom";
import { attrOf, checkVisibilityOf, isPicture } from "./el";

const DEFERRED = /^data-.*src/u;

const filled = (el: Element, attribute: string): boolean =>
  Boolean(attrOf(el, attribute)?.trim());

const arriving = (img: HTMLImageElement): boolean =>
  !img.complete ||
  (img.naturalWidth === 0 &&
    !filled(img, "src") &&
    !filled(img, "srcset") &&
    (img.loading === "lazy" ||
      img.getAttributeNames().some((name) => DEFERRED.test(name))));

const naming = (img: Element): img is HTMLImageElement =>
  isPicture(img) &&
  filled(img, "alt") &&
  checkVisibilityOf(img) &&
  !checkVisibilityOf(img, STYLE_VISIBLE) &&
  !isUnexposed(img) &&
  arriving(img);

const standsIn = (el: Element): boolean =>
  el.localName === "data-img" && filled(el, "alt") && !isUnexposed(el);

const unloadedIn = (el: Element): "later" | "loading" | null => {
  const pending = [...el.querySelectorAll("img[alt]")].filter(naming);

  if (pending.some((img) => !img.complete && img.loading !== "lazy")) {
    return "loading";
  }

  return pending.length > 0 ||
    [...el.querySelectorAll("data-img[alt]")].some(standsIn)
    ? "later"
    : null;
};

export { filled, unloadedIn };
