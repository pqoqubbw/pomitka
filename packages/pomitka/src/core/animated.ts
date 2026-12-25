import { DOC } from "./doc";
import { epochMemo } from "./epoch";

const NO_KEYS: ReadonlySet<string> = new Set();

const keysByTarget = (): Map<Element, Set<string>> => {
  const found = new Map<Element, Set<string>>();

  for (const { effect } of DOC.getAnimations(document)) {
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

const animates = (el: Element, names: RegExp): boolean =>
  [...(epochMemo("animated:keys", keysByTarget).get(el) ?? NO_KEYS)].some(
    (key) => names.test(key)
  );

export { animates };
