import { flatParentOf } from "./el";

const RESTING: ReadonlySet<string> = new Set([
  "none",
  "matrix(1, 0, 0, 1, 0, 0)",
]);

const unposed = (style: CSSStyleDeclaration): boolean =>
  RESTING.has(style.transform) &&
  ["translate", "rotate", "scale", "offset-path"].every((name) => {
    const value = style.getPropertyValue(name);

    return value === "" || value === "none";
  });

const unposedUp = (el: Element, style: CSSStyleDeclaration): boolean => {
  if (!unposed(style)) {
    return false;
  }

  for (let at: Element | null = el; at; at = flatParentOf(at)) {
    if (!unposed(getComputedStyle(at))) {
      return false;
    }
  }

  return true;
};

export { unposed, unposedUp };
