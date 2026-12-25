import { flatParentOf } from "./el";

const PAINTED = { contentVisibilityAuto: true } as CheckVisibilityOptions;

const boxHolds = (box: DOMRect, rect: DOMRect): boolean =>
  rect.left >= box.left - 1 &&
  rect.right <= box.right + 1 &&
  rect.top >= box.top - 1 &&
  rect.bottom <= box.bottom + 1;

const outgrown = (
  el: Element,
  rectNow: () => DOMRect = () => el.getBoundingClientRect()
): Element | null => {
  if (
    typeof el.checkVisibility !== "function" ||
    el.checkVisibility(PAINTED) ||
    !el.checkVisibility()
  ) {
    return null;
  }

  const rect = rectNow();

  for (let node = flatParentOf(el); node; node = flatParentOf(node)) {
    if (getComputedStyle(node).contentVisibility !== "auto") {
      continue;
    }

    const box = node.getBoundingClientRect();

    if (!boxHolds(box, rect)) {
      return rect.top >= box.top - 1 && rect.left >= box.left - 1 ? node : null;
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

export { boxHolds, outgrown, stretched };
