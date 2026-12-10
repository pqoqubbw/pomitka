import { isDocumentNode } from "./el";
import { inEpoch } from "./epoch";
import { ownersById, reflectedOwned } from "./ids";
import type { IdRoot } from "./ids";

const scopeOf = (el: Element): IdRoot => {
  const root = el.getRootNode();

  return root instanceof ShadowRoot || isDocumentNode(root) ? root : document;
};

const ownedById = (el: Element): boolean =>
  el.id !== "" &&
  (inEpoch()
    ? ownersById(scopeOf(el)).has(el.id)
    : scopeOf(el).querySelector(`[aria-owns~="${CSS.escape(el.id)}"]`) !==
      null);

const isOwned = (el: Element): boolean => {
  if (ownedById(el)) {
    return true;
  }

  const reflected = reflectedOwned(scopeOf(el));

  return reflected.unknown || reflected.owned.has(el);
};

export { isOwned, scopeOf };
