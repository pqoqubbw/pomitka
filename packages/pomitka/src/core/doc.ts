import { SVG_NS } from "./text";

type Method = (...args: unknown[]) => unknown;

type Listener = ((event: never) => void) | EventListenerObject;

const FOUND = new Map<string, PropertyDescriptor | null>();

const descriptorOf = (name: string): PropertyDescriptor | null => {
  const known = FOUND.get(name);

  if (known !== undefined) {
    return known;
  }

  let found: PropertyDescriptor | null = null;

  for (
    let proto = Object.getPrototypeOf(document) as object | null;
    proto !== null && found === null;
    proto = Object.getPrototypeOf(proto) as object | null
  ) {
    found = Object.getOwnPropertyDescriptor(proto, name) ?? null;
  }

  FOUND.set(name, found);

  return found;
};

const read = <T>(doc: Document, name: string): T =>
  descriptorOf(name)?.get?.call(doc) as T;

const call = <T>(doc: Document, name: string, args: unknown[]): T => {
  const method: unknown = descriptorOf(name)?.value;

  if (typeof method !== "function") {
    throw new TypeError(`pomitka: document.${name} is missing`);
  }

  return (method as Method).apply(doc, args) as T;
};

const DOC = {
  activeElement: (doc: Document): Element | null => read(doc, "activeElement"),
  addEventListener: (
    doc: Document,
    type: string,
    listener: Listener,
    options?: AddEventListenerOptions | boolean
  ): void => {
    call(doc, "addEventListener", [type, listener, options]);
  },
  adoptedStyleSheets: (doc: Document): CSSStyleSheet[] =>
    read(doc, "adoptedStyleSheets"),
  baseURI: (doc: Document): string => read(doc, "baseURI"),
  body: (doc: Document): HTMLElement => read(doc, "body"),
  compatMode: (doc: Document): string => read(doc, "compatMode"),
  createDocumentFragment: (doc: Document): DocumentFragment =>
    call(doc, "createDocumentFragment", []),
  createElement: <K extends string>(
    doc: Document,
    tag: K
  ): K extends keyof HTMLElementTagNameMap
    ? HTMLElementTagNameMap[K]
    : HTMLElement => call(doc, "createElement", [tag]),
  createRange: (doc: Document): Range => call(doc, "createRange", []),
  currentScript: (doc: Document): HTMLOrSVGScriptElement | null =>
    read(doc, "currentScript"),
  createSvg: <K extends keyof SVGElementTagNameMap>(
    doc: Document,
    tag: K
  ): SVGElementTagNameMap[K] => call(doc, "createElementNS", [SVG_NS, tag]),
  createTag: <K extends keyof HTMLElementTagNameMap>(
    doc: Document,
    tag: K
  ): HTMLElementTagNameMap[K] => call(doc, "createElement", [tag]),
  createTextNode: (doc: Document, text: string): Text =>
    call(doc, "createTextNode", [text]),
  createTreeWalker: (
    doc: Document,
    root: Node,
    what?: number,
    filter?: NodeFilter | null
  ): TreeWalker => call(doc, "createTreeWalker", [root, what, filter]),
  defaultView: (doc: Document): (Window & typeof globalThis) | null =>
    read(doc, "defaultView"),
  documentElement: (doc: Document): HTMLElement => read(doc, "documentElement"),
  elementFromPoint: (doc: Document, x: number, y: number): Element | null =>
    call(doc, "elementFromPoint", [x, y]),
  elementsFromPoint: (doc: Document, x: number, y: number): Element[] =>
    call(doc, "elementsFromPoint", [x, y]),
  fonts: (doc: Document): FontFaceSet => read(doc, "fonts"),
  forms: (doc: Document): HTMLCollectionOf<HTMLFormElement> =>
    read(doc, "forms"),
  getAnimations: (doc: Document): Animation[] => call(doc, "getAnimations", []),
  getElementById: (doc: Document, id: string): HTMLElement | null =>
    call(doc, "getElementById", [id]),
  getElementsByTagNameNS: (
    doc: Document,
    namespace: string,
    tag: string
  ): HTMLCollectionOf<Element> =>
    call(doc, "getElementsByTagNameNS", [namespace, tag]),
  hasFocus: (doc: Document): boolean => call(doc, "hasFocus", []),
  head: (doc: Document): HTMLHeadElement | null => read(doc, "head"),
  page: (doc: Document): Element =>
    read<Element | null>(doc, "scrollingElement") ??
    read<Element>(doc, "documentElement"),
  querySelector: <E extends Element = Element>(
    doc: Document,
    selector: string
  ): E | null => call(doc, "querySelector", [selector]),
  querySelectorAll: <E extends Element = Element>(
    doc: Document,
    selector: string
  ): NodeListOf<E> => call(doc, "querySelectorAll", [selector]),
  readyState: (doc: Document): DocumentReadyState => read(doc, "readyState"),
  removeEventListener: (
    doc: Document,
    type: string,
    listener: Listener,
    options?: EventListenerOptions | boolean
  ): void => {
    call(doc, "removeEventListener", [type, listener, options]);
  },
  scrollingElement: (doc: Document): Element | null =>
    read(doc, "scrollingElement"),
  styleSheets: (doc: Document): StyleSheetList => read(doc, "styleSheets"),
  timeline: (doc: Document): DocumentTimeline => read(doc, "timeline"),
  title: (doc: Document): string => read(doc, "title"),
  view: (doc: Document): Element =>
    (read<string>(doc, "compatMode") === "BackCompat"
      ? read<Element | null>(doc, "body")
      : null) ?? read<Element>(doc, "documentElement"),
  visibilityState: (doc: Document): DocumentVisibilityState =>
    read(doc, "visibilityState"),
};

export { DOC };
