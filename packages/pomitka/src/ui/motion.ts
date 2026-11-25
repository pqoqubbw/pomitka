const calm = (): boolean => {
  try {
    return matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return true;
  }
};

const fades = (node: Element): boolean => typeof node.animate === "function";

const moving = (node: Element): boolean => !calm() && fades(node);

export { calm, fades, moving };
