const scopeOf = (el: Element): ParentNode => {
  const root = el.getRootNode();

  return root instanceof ShadowRoot || root instanceof Document
    ? root
    : document;
};

const isOwned = (el: Element): boolean =>
  el.id !== "" &&
  scopeOf(el).querySelector(`[aria-owns~="${CSS.escape(el.id)}"]`) !== null;

export { isOwned, scopeOf };
