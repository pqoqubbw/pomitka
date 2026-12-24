import { upright } from "./cover";
import { placedIn, scratch } from "./picture";
import type { Box } from "./picture";

const SIDE = 48;

const INKED = 8;

const DENSE = 247;

const SHARE = 0.1;

const KEPT = new WeakMap<Element, Map<string, Film>>();

const MAX_KEPT = 64;

type Film = "clear" | "sheer" | "solid";

const sharedBy = (a: Box, b: DOMRect): Box | null => {
  const left = Math.max(a.left, b.left);
  const top = Math.max(a.top, b.top);
  const width = Math.min(a.left + a.width, b.right) - left;
  const height = Math.min(a.top + a.height, b.bottom) - top;

  return width > 0 && height > 0 ? { height, left, top, width } : null;
};

const judged = (alphas: Uint8ClampedArray): Film => {
  const pixels = alphas.length / 4;
  let drawn = 0;
  let sheer = 0;

  for (let at = 3; at < alphas.length; at += 4) {
    const alpha = alphas[at] ?? 0;

    drawn += alpha > INKED ? 1 : 0;
    sheer += alpha > INKED && alpha < DENSE ? 1 : 0;
  }

  if (sheer >= pixels * SHARE) {
    return "sheer";
  }

  return drawn === 0 ? "clear" : "solid";
};

const readAt = (img: HTMLImageElement, object: Box, region: Box): Film => {
  const width = Math.min(SIDE, Math.ceil(region.width));
  const height = Math.min(SIDE, Math.ceil(region.height));
  const paint = scratch(width, height);

  if (paint === null) {
    return "sheer";
  }

  const x = width / region.width;
  const y = height / region.height;

  try {
    paint.drawImage(
      img,
      (object.left - region.left) * x,
      (object.top - region.top) * y,
      object.width * x,
      object.height * y
    );

    return judged(paint.getImageData(0, 0, width, height).data);
  } catch {
    return "sheer";
  }
};

const filmOf = (
  img: HTMLImageElement,
  style: CSSStyleDeclaration,
  text: DOMRect
): Film => {
  const object = placedIn(
    style,
    img.getBoundingClientRect(),
    img.naturalWidth,
    img.naturalHeight
  );

  if (object === null) {
    return "sheer";
  }

  const region = upright(img) ? sharedBy(object, text) : object;

  if (region === null) {
    return "clear";
  }

  const token = [
    img.currentSrc,
    region.left - object.left,
    region.top - object.top,
    region.width,
    region.height,
    object.width,
    object.height,
  ]
    .map((part) => (typeof part === "number" ? Math.round(part) : part))
    .join("|");
  const kept = KEPT.get(img) ?? new Map<string, Film>();
  let film = kept.get(token);

  if (film === undefined) {
    if (kept.size >= MAX_KEPT) {
      kept.clear();
    }

    film = readAt(img, object, region);
    kept.set(token, film);
    KEPT.set(img, kept);
  }

  return film;
};

const filmed = (
  node: Element,
  style: CSSStyleDeclaration,
  text: DOMRect,
  faded: boolean
): boolean => {
  if (
    !(node instanceof HTMLImageElement) ||
    !node.complete ||
    node.naturalWidth === 0 ||
    node.naturalHeight === 0
  ) {
    return false;
  }

  const film = filmOf(node, style, text);

  return film === "sheer" || (faded && film === "solid");
};

export { filmed };
