import { DOC } from "./doc";
import { indexIn } from "./epoch";

const NO_KEYS: ReadonlySet<string> = new Set();

const keysByTarget = (
  root: Document | ShadowRoot
): Map<Element, Set<string>> => {
  const found = new Map<Element, Set<string>>();

  for (const { effect } of root === document
    ? DOC.getAnimations(document)
    : root.getAnimations()) {
    if (
      effect instanceof KeyframeEffect &&
      effect.target !== null &&
      effect.pseudoElement === null
    ) {
      const keys = found.get(effect.target) ?? new Set<string>();

      for (const frame of effect.getKeyframes()) {
        for (const key of Object.keys(frame)) {
          keys.add(key);
        }
      }

      found.set(effect.target, keys);
    }
  }

  return found;
};

const animates = (el: Element, names: ReadonlySet<string>): boolean => {
  const root = el.getRootNode();
  const scope = root instanceof ShadowRoot ? root : document;
  const keys = indexIn("animated:keys", scope, () => keysByTarget(scope)).get(
    el
  );

  return [...(keys ?? NO_KEYS)].some((key) => names.has(key));
};

export { animates };
