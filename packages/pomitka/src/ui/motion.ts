const calm = (): boolean => {
  try {
    return matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return true;
  }
};

const fades = (node: Element): boolean => typeof node.animate === "function";

const moving = (node: Element): boolean => !calm() && fades(node);

const cancelAll = (node: Element | null | undefined, subtree = false): void => {
  for (const animation of node?.getAnimations({ subtree }) ?? []) {
    animation.cancel();
  }
};

const rise = (y: number): Keyframe => ({ transform: `translateY(${y}px)` });

export { calm, cancelAll, fades, moving, rise };
