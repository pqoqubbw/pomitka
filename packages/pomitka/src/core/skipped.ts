import { flatParentOf } from "./el";
import { leadingNumber } from "./number";

const PAINTED = { contentVisibilityAuto: true } as CheckVisibilityOptions;

const boxHolds = (box: DOMRect, rect: DOMRect): boolean =>
  rect.left >= box.left - 1 &&
  rect.right <= box.right + 1 &&
  rect.top >= box.top - 1 &&
  rect.bottom <= box.bottom + 1;

const FLOWS: ReadonlySet<string> = new Set(["block", "flow-root"]);

const takesWidth = (section: Element): boolean => {
  const above = flatParentOf(section);
  const { display, float, position } = getComputedStyle(section);

  return (
    above !== null &&
    FLOWS.has(getComputedStyle(above).display) &&
    !display.startsWith("inline") &&
    float === "none" &&
    (position === "static" || position === "relative")
  );
};

const stays = (section: Element, box: DOMRect, rect: DOMRect): boolean =>
  boxHolds(box, rect) ||
  (rect.top >= box.top - 1 &&
    rect.bottom <= box.bottom + 1 &&
    takesWidth(section));

type Outgrown = { rect: DOMRect; section: Element };

const wordsBox = (el: Element): DOMRect => {
  const boxes = [...el.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => {
      const range = document.createRange();

      range.selectNodeContents(node);

      return range.getBoundingClientRect();
    })
    .filter(({ width }) => width > 0);

  if (boxes.length === 0) {
    return el.getBoundingClientRect();
  }

  const left = Math.min(...boxes.map((box) => box.left));
  const top = Math.min(...boxes.map((box) => box.top));

  return new DOMRect(
    left,
    top,
    Math.max(...boxes.map((box) => box.right)) - left,
    Math.max(...boxes.map((box) => box.bottom)) - top
  );
};

const boxless = (el: Element): boolean =>
  getComputedStyle(el).display === "contents";

const boxedOf = (el: Element): Element => {
  let at = el;

  for (
    let above = flatParentOf(at);
    above !== null && boxless(at);
    above = flatParentOf(at)
  ) {
    at = above;
  }

  return at;
};

const lazyBox = (el: Element): DOMRect | null =>
  getComputedStyle(el).contentVisibility === "auto"
    ? el.getBoundingClientRect()
    : null;

const FALLBACK = /(?<size>[\d.]+)px/u;

const lengthOf = (value: string): number => leadingNumber(value) || 0;

const isPlaceholder = (section: Element): boolean => {
  const style = getComputedStyle(section);
  const room =
    section.clientHeight -
    lengthOf(style.paddingTop) -
    lengthOf(style.paddingBottom);
  const size = FALLBACK.exec(style.containIntrinsicHeight ?? "")?.groups?.size;

  return Math.abs(room - Number(size ?? 0)) <= 1;
};

const outgrownSelf = (section: Element, el: Element): Outgrown | null => {
  const box = lazyBox(section);

  if (box === null || !isPlaceholder(section)) {
    return null;
  }

  const rect = wordsBox(el);

  return rect.top >= box.top - 1 && rect.bottom <= box.bottom + 1
    ? null
    : { rect, section };
};

const skippedIn = (el: Element): Element | null => {
  if (typeof el.checkVisibility !== "function") {
    return null;
  }

  const boxed = el.checkVisibility() ? el : boxedOf(el);

  if (!boxed.checkVisibility() || boxed.checkVisibility(PAINTED)) {
    return null;
  }

  for (let node = flatParentOf(boxed); node; node = flatParentOf(node)) {
    if (lazyBox(node) !== null) {
      return node;
    }
  }

  return null;
};

const LAID = new WeakMap<Element, number>();

const shownKid = (section: Element): Element | undefined =>
  [...section.children].find((child) => child.checkVisibility());

const isLaid = (section: Element): boolean => {
  const kid = shownKid(section);

  if (kid === undefined || kid.checkVisibility(PAINTED)) {
    LAID.set(section, section.clientHeight);
  }

  return LAID.get(section) === section.clientHeight;
};

const overflows = (section: Element): boolean => {
  if (shownKid(section)?.checkVisibility(PAINTED) === true) {
    return false;
  }

  const { bottom } = section.getBoundingClientRect();
  const boxes =
    section.children.length === 0
      ? [wordsBox(section)]
      : [...section.children]
          .filter((child) => child.getClientRects().length > 0)
          .map((child) => child.getBoundingClientRect());

  return boxes.some((box) => box.bottom > bottom + 1);
};

const mayResize = (section: Element): boolean =>
  (!isLaid(section) && isPlaceholder(section)) || overflows(section);

const outgrown = (
  el: Element,
  rectNow: () => DOMRect = () => el.getBoundingClientRect()
): Outgrown | null => {
  if (typeof el.checkVisibility !== "function") {
    return null;
  }

  const boxed = el.checkVisibility() ? el : boxedOf(el);

  if (!boxed.checkVisibility()) {
    return null;
  }

  if (boxed.checkVisibility(PAINTED)) {
    return outgrownSelf(boxed, el);
  }

  const rect = boxed === el ? rectNow() : wordsBox(el);

  for (let node = flatParentOf(boxed); node; node = flatParentOf(node)) {
    const box = lazyBox(node);

    if (box !== null && !stays(node, box, rect)) {
      return { rect, section: node };
    }
  }

  return null;
};

const PSEUDOS = ["::before", "::after"] as const;

const MAX_LAYERS = 600;

const layered = (el: Element): boolean =>
  PSEUDOS.some((pseudo) => {
    const { content, position } = getComputedStyle(el, pseudo);

    return content !== "none" && position === "absolute";
  });

const stretched = (lazy: Element): boolean => {
  const edge = lazy.getBoundingClientRect();

  const reaches = (el: Element): boolean => {
    const box = el.getBoundingClientRect();

    return (
      Math.abs(box.bottom - edge.bottom) <= 1 ||
      Math.abs(box.right - edge.right) <= 1
    );
  };

  const inside = [...lazy.querySelectorAll("*")];

  return (
    inside.length > MAX_LAYERS ||
    layered(lazy) ||
    inside.some(
      (el) => getComputedStyle(el).position === "absolute" && reaches(el)
    )
  );
};

export { boxHolds, boxless, mayResize, outgrown, skippedIn, stretched };
