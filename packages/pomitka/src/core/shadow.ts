import { DOC } from "./doc";

const isImitated = (root: ShadowRoot): boolean =>
  typeof root.getAnimations !== "function";

const livingRoot = (root: Node): Document | ShadowRoot =>
  root instanceof ShadowRoot && !isImitated(root) ? root : document;

const animationsIn = (root: Document | ShadowRoot): Animation[] =>
  root instanceof ShadowRoot
    ? root.getAnimations()
    : DOC.getAnimations(document);

const ownAnimations = (root: ShadowRoot): Animation[] =>
  isImitated(root) ? [] : root.getAnimations();

const sheetsInside = (root: ShadowRoot): CSSStyleSheet[] =>
  isImitated(root) ? [] : [...root.styleSheets, ...root.adoptedStyleSheets];

export { animationsIn, isImitated, livingRoot, ownAnimations, sheetsInside };
