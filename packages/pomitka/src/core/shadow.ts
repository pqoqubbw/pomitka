import { DOC } from "./doc";

const isImitated = (root: ShadowRoot): boolean =>
  typeof root.getAnimations !== "function";

const animationsIn = (root: Node): Animation[] =>
  root instanceof ShadowRoot && !isImitated(root)
    ? root.getAnimations()
    : DOC.getAnimations(document);

const sheetsInside = (root: ShadowRoot): CSSStyleSheet[] =>
  isImitated(root) ? [] : [...root.styleSheets, ...root.adoptedStyleSheets];

export { animationsIn, isImitated, sheetsInside };
