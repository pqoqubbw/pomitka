import type { RuleContext } from "../types";
import { checkVisibilityOf, flatParentOf } from "./el";
import { leadingNumber } from "./number";

const PAINTED = { contentVisibilityAuto: true } as CheckVisibilityOptions;

const boxless = (el: Element): boolean =>
  getComputedStyle(el).display === "contents";

const boxHolds = (box: DOMRect, rect: DOMRect): boolean =>
  rect.left >= box.left - 1 &&
  rect.right <= box.right + 1 &&
  rect.top >= box.top - 1 &&
  rect.bottom <= box.bottom + 1;

const lengthOf = (value: string): number => leadingNumber(value) || 0;

const FLOWS: ReadonlySet<string> = new Set(["block", "flow-root"]);

const STRETCHES: ReadonlySet<string> = new Set(["auto", "normal", "stretch"]);

const stacks = (above: CSSStyleDeclaration): boolean =>
  FLOWS.has(above.display) ||
  (above.display === "flex" &&
    above.flexDirection.startsWith("column") &&
    above.flexWrap === "nowrap");

const roomIn = (el: Element, style: CSSStyleDeclaration): number =>
  el.clientWidth - lengthOf(style.paddingLeft) - lengthOf(style.paddingRight);

const fills = (el: Element, above: Element): boolean => {
  const style = getComputedStyle(el);
  const outer = getComputedStyle(above);
  const { width } = style;
  const across =
    el instanceof HTMLElement
      ? el.offsetWidth +
        lengthOf(style.marginLeft) +
        lengthOf(style.marginRight)
      : 0;

  return (
    stacks(outer) &&
    !style.display.startsWith("inline") &&
    style.display !== "table" &&
    style.float === "none" &&
    (style.position === "static" || style.position === "relative") &&
    (FLOWS.has(outer.display) ||
      STRETCHES.has(
        style.alignSelf === "auto" ? outer.alignItems : style.alignSelf
      )) &&
    (Math.abs(across - roomIn(above, outer)) <= 1 || width === style.maxWidth)
  );
};

const takesWidth = (section: Element): boolean => {
  let el = section;

  for (
    let above = flatParentOf(el);
    above !== null;
    above = flatParentOf(above)
  ) {
    if (!boxless(above)) {
      if (!fills(el, above)) {
        return false;
      }

      el = above;
    }
  }

  return true;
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

  const boxed = checkVisibilityOf(el) ? el : boxedOf(el);

  if (!checkVisibilityOf(boxed) || checkVisibilityOf(boxed, PAINTED)) {
    return null;
  }

  for (let node = flatParentOf(boxed); node; node = flatParentOf(node)) {
    if (lazyBox(node) !== null) {
      return node;
    }
  }

  return null;
};

const growsFreely = (section: Element): boolean =>
  isPlaceholder(section) && getComputedStyle(section).maxHeight === "none";

const LAID = new WeakMap<Element, number>();

const kidsOf = (section: Element): Element[] =>
  [...section.children].flatMap((kid) => (boxless(kid) ? kidsOf(kid) : [kid]));

const shownKid = (section: Element): Element | undefined =>
  kidsOf(section).find((child) => checkVisibilityOf(child));

const isLaid = (section: Element): boolean => {
  const kid = shownKid(section);

  if (kid === undefined || checkVisibilityOf(kid, PAINTED)) {
    LAID.set(section, section.clientHeight);
  }

  return LAID.get(section) === section.clientHeight;
};

const overflows = (section: Element): boolean => {
  const kid = shownKid(section);

  if (kid !== undefined && checkVisibilityOf(kid, PAINTED)) {
    return false;
  }

  const { bottom } = section.getBoundingClientRect();
  const boxes =
    section.children.length === 0
      ? [wordsBox(section)]
      : kidsOf(section)
          .filter((child) => child.getClientRects().length > 0)
          .map((child) => child.getBoundingClientRect());

  return boxes.some((box) => box.bottom > bottom + 1);
};

const mayResize = (section: Element): boolean =>
  (!isLaid(section) && isPlaceholder(section)) || overflows(section);

const newSections = (): Map<Element, boolean> => new Map();

const resizes = (section: Element, ctx: RuleContext): boolean => {
  const known = ctx.pass("skipped:resizes", newSections);
  const resized = known.get(section) ?? mayResize(section);

  known.set(section, resized);

  return resized;
};

const outgrown = (
  el: Element,
  rectNow: () => DOMRect,
  ctx: RuleContext
): Outgrown | null => {
  if (typeof el.checkVisibility !== "function") {
    return null;
  }

  const boxed = checkVisibilityOf(el) ? el : boxedOf(el);

  if (!checkVisibilityOf(boxed)) {
    return null;
  }

  if (checkVisibilityOf(boxed, PAINTED)) {
    return outgrownSelf(boxed, el);
  }

  const own = rectNow();
  const rect = boxed === el && own.width > 0 ? own : wordsBox(el);

  for (let node = flatParentOf(boxed); node; node = flatParentOf(node)) {
    const box = lazyBox(node);

    if (box !== null && !stays(node, box, rect) && resizes(node, ctx)) {
      return { rect, section: node };
    }
  }

  return null;
};

const PSEUDOS = ["::before", "::after"] as const;

const MAX_LAYERS = 8000;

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

export {
  boxHolds,
  boxless,
  growsFreely,
  mayResize,
  outgrown,
  resizes,
  skippedIn,
  stretched,
};
