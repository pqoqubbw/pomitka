import type { RuleContext } from "../types";
import { copyOf } from "./copies";
import { upright } from "./cover";
import { recheckLater } from "./later";
import { bitmapOf, dropScratch, placedIn, scratch } from "./picture";
import type { Box } from "./picture";

const SIDE = 48;

const INKED = 8;

const DENSE = 247;

const SHARE = 0.1;

const KEPT = new WeakMap<Element, Map<string, Film>>();

const MAX_KEPT = 64;

type Film = "clear" | "sheer" | "solid" | "tainted";

const OPAQUE_FILE = /\.jpe?g(?:[?#]|$)/iu;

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

const EVEN = new WeakMap<Element, { even: boolean; src: string }>();

const oneShade = (img: HTMLImageElement): boolean => {
  const paint = scratch(SIDE, SIDE);

  if (paint === null) {
    return false;
  }

  try {
    paint.drawImage(img, 0, 0, SIDE, SIDE);

    const { data } = paint.getImageData(0, 0, SIDE, SIDE);

    return data.every((value, at) => value === data[at % 4]);
  } catch {
    dropScratch();

    return false;
  }
};

const evenPicture = (img: HTMLImageElement): boolean => {
  const src = img.currentSrc;
  const known = EVEN.get(img);

  if (known?.src === src) {
    return known.even;
  }

  const even = img.naturalWidth > 0 && oneShade(img);

  EVEN.set(img, { even, src });

  return even;
};

const readAt = (
  img: HTMLImageElement | ImageBitmap,
  object: Box,
  region: Box
): Film => {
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
    dropScratch();

    return "tainted";
  }
};

const copied = (
  img: HTMLImageElement,
  el: Element,
  ctx: RuleContext
): ImageBitmap | "sampling" | null => {
  const asked = new WeakRef(ctx);

  const wake = (): void => {
    const live = asked.deref();

    if (live !== undefined) {
      recheckLater(live, 0, el);
    }
  };

  const size = bitmapOf(img, wake);

  if (size === undefined || size === null) {
    return size === undefined ? "sampling" : null;
  }

  return copyOf(
    { referrer: img.referrerPolicy, url: img.currentSrc },
    size,
    wake
  );
};

const SEEN = new WeakMap<HTMLImageElement, WeakMap<Element, Film>>();

const untainted = (
  img: HTMLImageElement,
  el: Element,
  place: { object: Box; region: Box },
  ctx: RuleContext
): Film => {
  if (OPAQUE_FILE.test(img.currentSrc)) {
    return "solid";
  }

  const copy = copied(img, el, ctx);
  const seen = SEEN.get(img) ?? new WeakMap<Element, Film>();

  if (copy === "sampling") {
    return seen.get(el) ?? "clear";
  }

  const read =
    copy === null ? "sheer" : readAt(copy, place.object, place.region);
  const film = read === "tainted" ? "sheer" : read;

  seen.set(el, film);
  SEEN.set(img, seen);

  return film;
};

const filmOf = (
  img: HTMLImageElement,
  style: CSSStyleDeclaration,
  { el, text }: { el: Element; text: DOMRect },
  ctx: RuleContext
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

  return film === "tainted"
    ? untainted(img, el, { object, region }, ctx)
    : film;
};

const filmed = (
  node: Element,
  style: CSSStyleDeclaration,
  at: { el: Element; faded: boolean; text: DOMRect },
  ctx: RuleContext
): boolean => {
  if (
    !(node instanceof HTMLImageElement) ||
    !node.complete ||
    node.naturalWidth === 0 ||
    node.naturalHeight === 0
  ) {
    return false;
  }

  const film = filmOf(node, style, at, ctx);

  return (
    film === "sheer" ||
    (film === "solid" && (at.faded || (style.maskImage ?? "none") !== "none"))
  );
};

export { evenPicture, filmed };
