import { DOC } from "./doc";

const isImitated = (root: ShadowRoot): boolean =>
  typeof root.getAnimations !== "function";

const livingRoot = (root: Node): Document | ShadowRoot => {
  if (!(root instanceof ShadowRoot)) {
    return document;
  }

  return isImitated(root) ? livingRoot(root.host.getRootNode()) : root;
};

const animationsIn = (root: Document | ShadowRoot): Animation[] =>
  root instanceof ShadowRoot
    ? root.getAnimations()
    : DOC.getAnimations(document);

const ownAnimations = (root: ShadowRoot): Animation[] =>
  isImitated(root) ? [] : root.getAnimations();

const sheetsInside = (root: ShadowRoot): CSSStyleSheet[] => {
  const living = livingRoot(root);

  return living instanceof ShadowRoot
    ? [...living.styleSheets, ...living.adoptedStyleSheets]
    : [];
};

export { animationsIn, isImitated, livingRoot, ownAnimations, sheetsInside };
