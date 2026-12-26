import { DOC } from "./doc";
import { inEpoch, indexIn, sliceIn } from "./epoch";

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

const NO_ANIMATIONS: readonly Animation[] = [];

const listedIn = (
  root: Document | ShadowRoot
): Map<Element, readonly Animation[]> => {
  const found = new Map<Element, Animation[]>();

  for (const animation of root === document
    ? DOC.getAnimations(document)
    : root.getAnimations()) {
    const { effect } = animation;

    if (
      effect instanceof KeyframeEffect &&
      effect.target !== null &&
      effect.pseudoElement === null
    ) {
      const known = found.get(effect.target);

      if (known === undefined) {
        found.set(effect.target, [animation]);
      } else {
        known.push(animation);
      }
    }
  }

  return found;
};

const playingOn = (el: Element): readonly Animation[] => {
  const root = el.getRootNode();
  const scope = root instanceof ShadowRoot ? root : document;

  return inEpoch() && root === scope
    ? (sliceIn("animated:playing", scope, () => listedIn(scope)).get(el) ??
        NO_ANIMATIONS)
    : Element.prototype.getAnimations.call(el);
};

export { animates, playingOn };
