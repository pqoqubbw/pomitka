import { attrOf } from "./el";
import { inEpoch, indexIn } from "./epoch";

const WHITESPACE = /[\t\n\f\r ]+/u;

const scopeOf = (el: Element): ParentNode => {
  const root = el.getRootNode();

  return root instanceof ShadowRoot || root instanceof Document
    ? root
    : document;
};

const ownedIn = (scope: ParentNode): Set<string> =>
  indexIn("scope:owned", scope, () => {
    const owned = new Set<string>();

    for (const owner of scope.querySelectorAll("[aria-owns]")) {
      for (const id of (attrOf(owner, "aria-owns") ?? "").split(WHITESPACE)) {
        owned.add(id);
      }
    }

    return owned;
  });

const isOwned = (el: Element): boolean =>
  el.id !== "" &&
  (inEpoch()
    ? ownedIn(scopeOf(el)).has(el.id)
    : scopeOf(el).querySelector(`[aria-owns~="${CSS.escape(el.id)}"]`) !==
      null);

export { isOwned, scopeOf };
