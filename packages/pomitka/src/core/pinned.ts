const pinsAt = ({
  bottom,
  left,
  position,
  right,
  top,
}: CSSStyleDeclaration): boolean =>
  position === "fixed" ||
  (position === "sticky" &&
    [bottom, left, right, top].some((inset) => inset !== "auto"));

export { pinsAt };
