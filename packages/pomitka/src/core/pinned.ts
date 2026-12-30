const INSETS = ["top", "bottom", "left", "right"] as const;

const pinsAt = (style: CSSStyleDeclaration): boolean => {
  const { display, position } = style;

  return (
    display !== "contents" &&
    (position === "fixed" ||
      (position === "sticky" &&
        INSETS.some((inset) => style[inset] !== "auto")))
  );
};

export { pinsAt };
