const calm = (): boolean => {
  try {
    return matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return true;
  }
};

const moving = (node: Element): boolean =>
  !calm() && typeof node.animate === "function";

export { calm, moving };
