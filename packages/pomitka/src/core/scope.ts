import { isDocumentNode } from "./el";
import { inEpoch } from "./epoch";
import { ownersById } from "./ids";
import type { IdRoot } from "./ids";

const scopeOf = (el: Element): IdRoot => {
  const root = el.getRootNode();

  return root instanceof ShadowRoot || isDocumentNode(root) ? root : document;
};

const isOwned = (el: Element): boolean =>
  el.id !== "" &&
  (inEpoch()
    ? ownersById(scopeOf(el)).has(el.id)
    : scopeOf(el).querySelector(`[aria-owns~="${CSS.escape(el.id)}"]`) !==
      null);

export { isOwned, scopeOf };
