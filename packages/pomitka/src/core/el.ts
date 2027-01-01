import { DOC } from "./doc";
import { epochMemo, inEpoch, indexIn } from "./epoch";

type Getter = (this: Node) => unknown;

const NODE_GETTERS = new Map<string, Getter | null>();

const ELEMENT_GETTERS = new Map<string, Getter | null>();

const getterOf = (proto: object, name: string): Getter | null => {
  const getters = proto === Node.prototype ? NODE_GETTERS : ELEMENT_GETTERS;
  const known = getters.get(name);

  if (known !== undefined) {
    return known;
  }

  const found = Object.getOwnPropertyDescriptor(proto, name)?.get ?? null;

  getters.set(name, found);

  return found;
};

const DOCUMENT_NODE = 9;

const isDocumentNode = (node: Node): node is Document =>
  getterOf(Node.prototype, "nodeType")?.call(node) === DOCUMENT_NODE;

const isTextNode = (node: Node): node is Text =>
  node.nodeType === Node.TEXT_NODE;

const isElementNode = (node: EventTarget | null | undefined): node is Element =>
  node instanceof Element ||
  (node as Node | null | undefined)?.nodeType === Node.ELEMENT_NODE;

const isPicture = (
  node: EventTarget | null | undefined
): node is HTMLImageElement =>
  node instanceof HTMLImageElement ||
  (isElementNode(node) &&
    !(node instanceof HTMLElement) &&
    node.localName === "img");

const readElement = (node: Node, name: string): Element | null => {
  const value: unknown = isElementNode(node)
    ? getterOf(Element.prototype, name)?.call(node)
    : Reflect.get(node, name);

  return typeof value === "object" &&
    value !== null &&
    isElementNode(value as Node)
    ? (value as Element)
    : null;
};

const WALKERS: { all: TreeWalker | null; elements: TreeWalker | null } = {
  all: null,
  elements: null,
};

const stepAcross = (
  node: Node,
  step: "firstChild" | "nextSibling" | "previousSibling",
  among: "all" | "elements" = "elements"
): Node | null => {
  const walker =
    WALKERS[among] ??
    Document.prototype.createTreeWalker.call(
      document,
      document,
      among === "all" ? NodeFilter.SHOW_ALL : NodeFilter.SHOW_ELEMENT
    );

  WALKERS[among] = walker;
  walker.currentNode = node;

  const next = walker[step]();

  walker.currentNode = document;

  return next;
};

const elementAcross = (
  node: Node,
  step: "firstChild" | "nextSibling" | "previousSibling"
): Element | null => {
  const next = stepAcross(node, step);

  return isElementNode(next) ? next : null;
};

const nodeAfter = (node: Node): ChildNode | null =>
  node instanceof Node
    ? node.nextSibling
    : (stepAcross(node, "nextSibling", "all") as ChildNode | null);

const nodeBefore = (node: Node): ChildNode | null =>
  node instanceof Node
    ? node.previousSibling
    : (stepAcross(node, "previousSibling", "all") as ChildNode | null);

const isStranger = (node: Node): boolean =>
  !(node instanceof Element) && isElementNode(node);

const firstChildOf = (node: ParentNode): Element | null =>
  isStranger(node)
    ? elementAcross(node, "firstChild")
    : readElement(node, "firstElementChild");

const slotOf = (node: Node): Element | null =>
  readElement(node, "assignedSlot");

const nextSiblingOf = (node: Node): Element | null =>
  isStranger(node)
    ? elementAcross(node, "nextSibling")
    : readElement(node, "nextElementSibling");

const previousSiblingOf = (node: Node): Element | null =>
  isStranger(node)
    ? elementAcross(node, "previousSibling")
    : readElement(node, "previousElementSibling");

const closestOf = (el: Element, selector: string): Element | null =>
  Element.prototype.closest.call(el, selector);

const closestUp = (el: Node, selector: string): Element | null => {
  const parent = parentOf(el);

  return parent === null ? null : closestOf(parent, selector);
};

const matchesOf = (el: Element, selector: string): boolean =>
  Element.prototype.matches.call(el, selector);

const checkVisibilityOf = (
  el: Element,
  options?: CheckVisibilityOptions
): boolean => Element.prototype.checkVisibility.call(el, options);

const attrOf = (el: Element, name: string): string | null =>
  Element.prototype.getAttribute.call(el, name);

const loadFrom = (
  node: HTMLImageElement | HTMLVideoElement,
  url: string
): void => {
  Element.prototype.setAttribute.call(node, "src", url);
};

const domIdOf = (el: Element): string => attrOf(el, "id") ?? "";

const hasAttrOf = (el: Element, name: string): boolean =>
  Element.prototype.hasAttribute.call(el, name);

type FlatGetters = {
  assignedSlot: Getter | undefined;
  parentElement: Getter | undefined;
  parentNode: Getter | undefined;
};

const FLAT: { getters: FlatGetters | null } = { getters: null };

const flatGetters = (): FlatGetters => {
  FLAT.getters ??= {
    assignedSlot: Object.getOwnPropertyDescriptor(
      Element.prototype,
      "assignedSlot"
    )?.get,
    parentElement: Object.getOwnPropertyDescriptor(
      Node.prototype,
      "parentElement"
    )?.get,
    parentNode: Object.getOwnPropertyDescriptor(Node.prototype, "parentNode")
      ?.get,
  };

  return FLAT.getters;
};

const asElement = (value: unknown): Element | null =>
  value !== null &&
  typeof value === "object" &&
  (value as Node).nodeType === Node.ELEMENT_NODE
    ? (value as Element)
    : null;

const hostAbove = (el: Element): Element | null => {
  const up = flatGetters().parentNode?.call(el) as Node | null | undefined;

  return up?.nodeType === Node.DOCUMENT_FRAGMENT_NODE && "host" in up
    ? asElement(up.host)
    : null;
};

const parentOf = (node: Node): Element | null =>
  (flatGetters().parentElement?.call(node) as Element | null | undefined) ??
  null;

const upOf = (el: Element): Element | null => parentOf(el) ?? hostAbove(el);

const flatParentOf = (el: Element): Element | null => {
  const { assignedSlot, parentElement } = flatGetters();
  const above = assignedSlot?.call(el) ?? parentElement?.call(el);

  return (above as Element | null | undefined) ?? hostAbove(el);
};

const boxParentOf = (el: Element): Element | null => {
  let parent = flatParentOf(el);

  while (parent !== null && getComputedStyle(parent).display === "contents") {
    parent = flatParentOf(parent);
  }

  return parent;
};

const namedParentOf = (el: Element): Element | null => {
  let parent = flatParentOf(el);

  while (parent instanceof HTMLSlotElement) {
    parent = flatParentOf(parent);
  }

  return parent;
};

const rootNodeOf = (node: Node): Node => Node.prototype.getRootNode.call(node);

const holdsFlat = (outer: Element, inner: Element): boolean => {
  if (Node.prototype.contains.call(outer, inner)) {
    return true;
  }

  if (rootNodeOf(outer) === rootNodeOf(inner)) {
    return false;
  }

  for (let at: Element | null = inner; at !== null; at = flatParentOf(at)) {
    if (at === outer) {
      return true;
    }
  }

  return false;
};

const isForeignTo = (el: Element): boolean => {
  for (
    let node: Element | null = el;
    node !== null && node !== DOC.body(document);
    node = flatParentOf(node)
  ) {
    if (!(node instanceof Element)) {
      return true;
    }
  }

  return false;
};

const walkFlat = (el: Element, selector: string): Element | null => {
  for (
    let node: Element | null = el;
    node !== null;
    node = flatParentOf(node)
  ) {
    if (matchesOf(node, selector)) {
      return node;
    }
  }

  return null;
};

const flatClosestOf = (el: Element, selector: string): Element | null => {
  if (!inEpoch()) {
    return walkFlat(el, selector);
  }

  const memos = epochMemo(
    "flat-closest",
    () => new Map<string, WeakMap<Element, Element | null>>()
  );
  let memo = memos.get(selector);

  if (!memo) {
    memo = new WeakMap();
    memos.set(selector, memo);
  }

  const path: Element[] = [];
  let found: Element | null = null;

  for (
    let node: Element | null = el;
    node !== null;
    node = flatParentOf(node)
  ) {
    const known = memo.get(node);

    if (known !== undefined) {
      found = known;
      break;
    }

    path.push(node);

    if (matchesOf(node, selector)) {
      found = node;
      break;
    }
  }

  for (const node of path) {
    memo.set(node, found);
  }

  return found;
};

const READ_MEMBERS = new Set([
  "attributes",
  "children",
  "childNodes",
  "classList",
  "className",
  "closest",
  "contains",
  "dataset",
  "firstElementChild",
  "getAttribute",
  "getAttributeNames",
  "getBoundingClientRect",
  "getClientRects",
  "getRootNode",
  "hasAttribute",
  "lastElementChild",
  "localName",
  "matches",
  "nextElementSibling",
  "nodeName",
  "nodeType",
  "ownerDocument",
  "parentElement",
  "parentNode",
  "previousElementSibling",
  "querySelector",
  "querySelectorAll",
  "shadowRoot",
  "style",
  "tabIndex",
  "tagName",
  "textContent",
]);

const nameOfControl = (control: Element): string[] => [
  Element.prototype.getAttribute.call(control, "name") ?? "",
  Element.prototype.getAttribute.call(control, "id") ?? "",
];

const memberOf = (holder: object, key: string): unknown =>
  Object.getOwnPropertyDescriptor(holder, key)?.value;

const keepsNative = (el: Element, key: string): boolean => {
  const own = memberOf(el, key);

  return (
    typeof own === "function" &&
    (own === memberOf(Element.prototype, key) ||
      own === memberOf(Node.prototype, key) ||
      (key === "matches" &&
        own === memberOf(Element.prototype, "webkitMatchesSelector")))
  );
};

const shadowsMember = (el: Element): boolean =>
  Reflect.ownKeys(el).some(
    (key) =>
      typeof key === "string" && READ_MEMBERS.has(key) && !keepsNative(el, key)
  );

const isStubbed = (el: Element): boolean =>
  !(el instanceof HTMLFormElement) && shadowsMember(el);

const controlsOf = (form: Element): readonly Element[] => {
  if (!(form instanceof HTMLFormElement)) {
    return [];
  }

  const controls: unknown = Object.getOwnPropertyDescriptor(
    HTMLFormElement.prototype,
    "elements"
  )?.get?.call(form);

  return controls instanceof HTMLFormControlsCollection ? [...controls] : [];
};

const isClobbered = (el: Element): boolean => {
  if (!(el instanceof HTMLFormElement)) {
    return false;
  }

  return indexIn("el:clobbered", el, () =>
    controlsOf(el).some((control) =>
      nameOfControl(control).some((key) => READ_MEMBERS.has(key))
    )
  );
};

const insideClobbered = (el: Element): boolean => {
  for (let node = parentOf(el); node !== null; node = parentOf(node)) {
    if (isClobbered(node)) {
      return true;
    }
  }

  return false;
};

const stubbedAround = (el: Element): boolean => {
  for (let node: Element | null = el; node !== null; node = parentOf(node)) {
    if (isStubbed(node)) {
      return true;
    }
  }

  return false;
};

const hasClobberedForm = (doc: Document): boolean => {
  const forms: unknown = DOC.forms(doc);

  return (
    forms instanceof HTMLCollection &&
    [...forms].some((form) => isClobbered(form))
  );
};

export {
  boxParentOf,
  attrOf,
  isDocumentNode,
  closestUp,
  hasClobberedForm,
  domIdOf,
  checkVisibilityOf,
  closestOf,
  controlsOf,
  hasAttrOf,
  insideClobbered,
  firstChildOf,
  flatClosestOf,
  flatParentOf,
  holdsFlat,
  isClobbered,
  isElementNode,
  isForeignTo,
  isPicture,
  isStubbed,
  isTextNode,
  loadFrom,
  matchesOf,
  namedParentOf,
  nextSiblingOf,
  nodeAfter,
  nodeBefore,
  parentOf,
  previousSiblingOf,
  rootNodeOf,
  slotOf,
  stubbedAround,
  upOf,
};
