import { FOCUSABLE } from "./keys";

const focusedIn = (roots: readonly HTMLElement[]): Element | null => {
  for (const node of roots) {
    const top = node.getRootNode();
    const active = top instanceof ShadowRoot ? top.activeElement : null;

    if (active && roots.some((root) => root.contains(active))) {
      return active;
    }
  }

  return null;
};

const focusKeyIn = (
  roots: readonly HTMLElement[],
  key: string | null
): boolean => {
  if (key === null) {
    return false;
  }

  for (const root of roots) {
    for (const node of root.querySelectorAll<HTMLElement>("[data-key]")) {
      if (node.dataset.key === key) {
        node.focus({ preventScroll: true });

        return true;
      }
    }
  }

  return false;
};

const focusFirstIn = (scope: Element): boolean => {
  const first = scope.querySelector<HTMLElement>(FOCUSABLE);

  first?.focus({ preventScroll: true });

  return first !== null;
};

export { focusFirstIn, focusKeyIn, focusedIn };
