import { NAME_FROM_CONTENT, roleOf } from "./aria";
import { contentText } from "./css-content";
import { DOC } from "./doc";
import { isRendered, tagOf } from "./dom";
import {
  attrOf,
  closestOf,
  closestUp,
  flatClosestOf,
  hasAttrOf,
  matchesOf,
} from "./el";
import { epochMemo, inEpoch, indexIn } from "./epoch";

type NameState = {
  unsure: boolean;
  visited: Set<Node>;
  depth: number;
  hiddenRef: boolean;
  relocated: Element | null;
  root: Element;
};

type NameResult = { name: string; unsure: boolean };

type Walk = (
  el: Element,
  state: NameState,
  inTraversal: boolean,
  inLabelledby: boolean
) => string;

type Labelled = Element & { labels?: NodeListOf<HTMLLabelElement> | null };

type IdRoot = Node & {
  getElementById?: (id: string) => HTMLElement | null;
};

const MAX_DEPTH = 200;

const SVG_NS = "http://www.w3.org/2000/svg";

const OPTION_TAGS: ReadonlySet<string> = new Set(["optgroup", "option"]);

const ARIA_HIDDEN = '[aria-hidden="true" i]';

const ASCII_TEXT = /[^\t\n\f\r ]/u;

const ASCII_RUN = /[\t\n\f\r ]+/gu;

const ASCII_EDGES = /^[\t\n\f\r ]+|[\t\n\f\r ]+$/gu;

const ANY_TEXT = /\S/u;

const WORD_START = /(?<lead>^|[^\p{L}\p{N}\p{M}'’])(?<letter>\p{L})/gu;

const SHOWN_ONLY: CheckVisibilityOptions = { contentVisibilityAuto: true };

const EMBEDDED_CONTROLS = new Set([
  "textbox",
  "searchbox",
  "combobox",
  "listbox",
  "slider",
  "spinbutton",
]);

const BLOCK_DISPLAYS = new Set(["inline", "contents"]);

const EMPTY_CONTENT: ReadonlySet<string> = new Set([
  "",
  "none",
  "normal",
  "no-open-quote",
  "no-close-quote",
]);

const VENDOR_KEYWORD = /^-[a-z]+-[a-z-]+$/u;

const LABELLED_TAGS: ReadonlySet<string> = new Set([
  "button",
  "select",
  "textarea",
  "meter",
  "progress",
  "output",
]);

const labelUp = (el: Element): HTMLLabelElement | null => {
  const found = closestUp(el, "label");

  return found instanceof HTMLLabelElement ? found : null;
};

const isLabelled = (el: Element): el is Labelled => "labels" in el;

const forLabels = (
  root: Document | ShadowRoot,
  id: string
): HTMLLabelElement[] =>
  indexIn("accname:labels", root, () => {
    const index = new Map<string, HTMLLabelElement[]>();

    for (const label of root.querySelectorAll<HTMLLabelElement>("label[for]")) {
      const list = index.get(label.htmlFor);

      if (list) {
        list.push(label);
      } else {
        index.set(label.htmlFor, [label]);
      }
    }

    return index;
  }).get(id) ?? [];

const inTreeOrder = (a: Node, b: Node): number =>
  Math.floor(a.compareDocumentPosition(b) / Node.DOCUMENT_POSITION_FOLLOWING) %
    2 ===
  1
    ? -1
    : 1;

const labelsOf = (el: Element): HTMLLabelElement[] => {
  if (!isLabelled(el)) {
    return [];
  }

  const root = el.getRootNode();

  if (
    !inEpoch() ||
    !el.isConnected ||
    !(root instanceof Document || root instanceof ShadowRoot)
  ) {
    return [...(el.labels ?? [])];
  }

  const found: HTMLLabelElement[] = [];

  for (let label = labelUp(el); label; label = labelUp(label)) {
    if (label.control === el) {
      found.push(label);
    }
  }

  if (el.id !== "") {
    for (const label of forLabels(root, el.id)) {
      if (label.control === el && !found.includes(label)) {
        found.push(label);
      }
    }
  }

  return found.length > 1 ? found.toSorted(inTreeOrder) : found;
};

const isInputLike = (el: Element): el is HTMLInputElement => "type" in el;

const isTable = (el: Element): el is HTMLTableElement => "caption" in el;

const isIdRoot = (node: Node): node is IdRoot => "getElementById" in node;

const isTextNode = (node: Node): node is Text =>
  node.nodeType === Node.TEXT_NODE;

const isElementNode = (node: Node): node is Element =>
  node.nodeType === Node.ELEMENT_NODE;

const asciiTrim = (text: string): string => text.replaceAll(ASCII_EDGES, "");

const hasText = (text: string): boolean => ASCII_TEXT.test(text);

const SKIPPED_ONLY = {
  checkVisibilityCSS: true,
  contentVisibilityAuto: false,
  visibilityProperty: true,
} as CheckVisibilityOptions;

const visibleIgnoringSkip = (el: Element): boolean =>
  el.checkVisibility(SKIPPED_ONLY);

const hiddenForName = (el: Element, state?: NameState): boolean => {
  const hider = flatClosestOf(el, ARIA_HIDDEN);

  if (
    hider !== null &&
    (!state?.relocated || state.relocated.contains(hider))
  ) {
    return true;
  }

  if (isRendered(el) || visibleIgnoringSkip(el)) {
    return false;
  }

  const select = OPTION_TAGS.has(tagOf(el)) ? closestOf(el, "select") : null;

  return !(
    select instanceof HTMLSelectElement &&
    (select.multiple || select.size > 1) &&
    isRendered(select)
  );
};

const visibilityHidden = (el: Element, state: NameState): boolean => {
  const hider = flatClosestOf(el, ARIA_HIDDEN);

  return (
    (hider === null ||
      (state.relocated !== null && !state.relocated.contains(hider))) &&
    el.checkVisibility(SHOWN_ONLY) &&
    getComputedStyle(el).visibility !== "visible"
  );
};

const transformed = (text: string, transform: string): string => {
  if (transform === "uppercase") {
    return text.toUpperCase();
  }

  if (transform === "lowercase") {
    return text.toLowerCase();
  }

  if (transform === "capitalize") {
    return text.replaceAll(
      WORD_START,
      (_match: string, lead: string, letter: string) =>
        lead + letter.toUpperCase()
    );
  }

  return text;
};

const pseudoText = (
  el: Element,
  pseudo: "::before" | "::after",
  state: NameState
): string => {
  const style = getComputedStyle(el, pseudo);
  const { content } = style;

  if (EMPTY_CONTENT.has(content) || VENDOR_KEYWORD.test(content)) {
    return "";
  }

  const resolved = contentText(el, style, content);

  if (resolved.unsure) {
    state.unsure = true;
  }

  return resolved.text;
};

const selectedOptions = (el: Element): string =>
  [...el.querySelectorAll('[role~="option"][aria-selected="true" i]')]
    .map((option) => option.textContent ?? "")
    .join(" ");

const controlValue = (el: Element, role: string) => {
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    return el.value;
  }

  if (el instanceof HTMLSelectElement) {
    return el.selectedOptions[0]?.textContent ?? "";
  }

  if (role === "slider" || role === "spinbutton") {
    return attrOf(el, "aria-valuetext") ?? attrOf(el, "aria-valuenow") ?? "";
  }

  if (role === "textbox" || role === "searchbox") {
    return el.textContent ?? "";
  }

  if (role === "listbox") {
    return selectedOptions(el);
  }

  if (role === "combobox") {
    return el.textContent ?? "";
  }

  return "";
};

const NON_SPACE = /\S/u;

const NAMING_PARTS = "title, [aria-label], [aria-labelledby]";

const referenceMayName = (el: SVGUseElement): boolean => {
  const href = attrOf(el, "href") ?? attrOf(el, "xlink:href") ?? "";

  if (href === "") {
    return false;
  }

  if (!href.startsWith("#")) {
    return true;
  }

  const target = lookupById(el.getRootNode(), href.slice(1));

  if (target === null) {
    return false;
  }

  return [target, ...target.querySelectorAll(NAMING_PARTS)].some(
    (part) =>
      (part.localName === "title" && NON_SPACE.test(part.textContent ?? "")) ||
      NON_SPACE.test(attrOf(part, "aria-label") ?? "") ||
      hasAttrOf(part, "aria-labelledby")
  );
};

const childNodesOf = (el: Element, state: NameState): Node[] => {
  if (el.shadowRoot) {
    state.unsure = true;

    return [...el.shadowRoot.childNodes];
  }

  if (el instanceof HTMLSlotElement) {
    state.unsure = true;

    return el.assignedNodes({ flatten: true });
  }

  if (tagOf(el).includes("-") && matchesOf(el, ":defined")) {
    state.unsure = true;
  }

  if (el instanceof SVGUseElement && referenceMayName(el)) {
    state.unsure = true;
  }

  return [...el.childNodes];
};

const labelsName = (el: Element, state: NameState, walk: Walk): string => {
  const labels = labelsOf(el);

  if (labels.length === 0) {
    return "";
  }

  return labels
    .filter((label) => !hiddenForName(label, state))
    .map(
      (label) =>
        labelledbyName(label, state, walk) || walk(label, state, true, true)
    )
    .join(" ");
};

const buttonName = (
  el: HTMLInputElement,
  type: string,
  state: NameState,
  walk: Walk
): string => {
  const labelled = asciiTrim(labelsName(el, state, walk));

  if (labelled) {
    return labelled;
  }

  if (hasAttrOf(el, "value")) {
    return el.value;
  }

  if (type === "submit") {
    return "Submit";
  }

  if (type === "reset") {
    return "Reset";
  }

  return "";
};

const inputName = (el: Element, state: NameState, walk: Walk): string => {
  if (!isInputLike(el)) {
    return labelsName(el, state, walk);
  }

  const { type } = el;

  if (type === "button" || type === "submit" || type === "reset") {
    return buttonName(el, type, state, walk);
  }

  if (type === "image") {
    const labelled = asciiTrim(labelsName(el, state, walk));
    const alt = asciiTrim(attrOf(el, "alt") ?? "");

    return labelled || alt || asciiTrim(attrOf(el, "title") ?? "");
  }

  return labelsName(el, state, walk);
};

const firstShown = (el: Element, tag: string, state: NameState): string => {
  for (const child of el.children) {
    if (tagOf(child) === tag && !hiddenForName(child, state)) {
      return child.textContent ?? "";
    }
  }

  return "";
};

const svgTitle = (el: Element): string => {
  for (const child of el.children) {
    if (tagOf(child) === "title" && child.namespaceURI === SVG_NS) {
      return child.textContent ?? "";
    }
  }

  return "";
};

const nativeName = (el: Element, state: NameState, walk: Walk): string => {
  const tag = tagOf(el);

  if (tag === "input") {
    return inputName(el, state, walk);
  }

  if (LABELLED_TAGS.has(tag)) {
    return labelsName(el, state, walk);
  }

  if (tag === "img" || tag === "area") {
    return attrOf(el, "alt") ?? "";
  }

  if (el.namespaceURI === SVG_NS) {
    return svgTitle(el);
  }

  if (tag === "fieldset") {
    return firstShown(el, "legend", state);
  }

  if (tag === "table" && isTable(el)) {
    return firstShown(el, "caption", state);
  }

  return "";
};

const lookupById = (root: Node, id: string): Element | null => {
  const found = isIdRoot(root) ? root.getElementById?.(id) : undefined;

  return found ?? DOC.getElementById(document, id);
};

const ownersIn = (root: Document | ShadowRoot): Map<Element, Element> =>
  indexIn("accname:owners", root, () => {
    const owners = new Map<Element, Element>();

    for (const owner of root.querySelectorAll("[aria-owns]")) {
      if (hiddenForName(owner)) {
        continue;
      }

      for (const id of (attrOf(owner, "aria-owns") ?? "").split(ASCII_RUN)) {
        const target = id === "" ? null : lookupById(root, id);

        if (
          target !== null &&
          !owners.has(target) &&
          !target.contains(owner) &&
          isRendered(target)
        ) {
          owners.set(target, owner);
        }
      }
    }

    return owners;
  });

const ownersOf = (el: Element): Map<Element, Element> | null => {
  const root = el.getRootNode();

  return root instanceof Document || root instanceof ShadowRoot
    ? ownersIn(root)
    : null;
};

const ownedElsewhere = (child: Element, parent: Element): boolean => {
  if (child.id === "") {
    return false;
  }

  const owner = ownersOf(child)?.get(child);

  return owner !== undefined && owner !== parent;
};

const ownedBy = (el: Element): Element[] => {
  const raw = attrOf(el, "aria-owns");

  if (raw === null || !hasText(raw)) {
    return [];
  }

  const owners = ownersOf(el);

  if (owners === null) {
    return [];
  }

  const root = el.getRootNode();

  return raw
    .split(ASCII_RUN)
    .map((id) => (id === "" ? null : lookupById(root, id)))
    .filter(
      (target): target is Element =>
        target !== null && owners.get(target) === el
    );
};

const spaced = (child: Element, part: string): string =>
  BLOCK_DISPLAYS.has(getComputedStyle(child).display) ? part : ` ${part} `;

const walkOwned = (
  node: Element,
  state: NameState,
  inLabelledby: boolean,
  walk: Walk
): string => {
  const saved = state.relocated;

  state.relocated = node;

  const text = walk(node, state, true, inLabelledby);

  state.relocated = saved;

  return text;
};

const contentName = (
  el: Element,
  state: NameState,
  inLabelledby: boolean,
  walk: Walk,
  ownText: boolean
): string => {
  let text = ownText ? pseudoText(el, "::before", state) : "";
  let transform: string | null = null;

  for (const child of childNodesOf(el, state)) {
    if (isTextNode(child)) {
      if (ownText) {
        transform ??= getComputedStyle(el).textTransform;
        text += transformed(child.data, transform);
      }

      continue;
    }

    if (!isElementNode(child) || ownedElsewhere(child, el)) {
      continue;
    }

    text += spaced(child, walk(child, state, true, inLabelledby));
  }

  for (const owned of ownedBy(el)) {
    text += spaced(owned, walkOwned(owned, state, inLabelledby, walk));
  }

  return ownText ? text + pseudoText(el, "::after", state) : text;
};

const walkReferenced = (
  node: Element,
  state: NameState,
  walk: Walk
): string => {
  const { hiddenRef, relocated } = state;

  state.hiddenRef = hiddenForName(node);
  state.relocated = null;

  const text = walk(node, state, true, true);

  state.hiddenRef = hiddenRef;
  state.relocated = relocated;

  return text;
};

const labelledbyName = (el: Element, state: NameState, walk: Walk): string => {
  const labelledby = attrOf(el, "aria-labelledby");

  if (labelledby === null || !hasText(labelledby)) {
    return "";
  }

  const root = el.getRootNode();
  const parts = labelledby
    .split(ASCII_RUN)
    .map((id) => (id === "" ? null : lookupById(root, id)))
    .filter((node): node is Element => node !== null)
    .map((node) => walkReferenced(node, state, walk));

  return asciiTrim(parts.join(" "));
};

const fallbackName = (el: Element): string => {
  const title = asciiTrim(attrOf(el, "title") ?? "");

  if (title !== "") {
    return title;
  }

  if (el.namespaceURI === SVG_NS && tagOf(el) === "a") {
    return asciiTrim(attrOf(el, "xlink:title") ?? "");
  }

  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    return asciiTrim(attrOf(el, "placeholder") ?? "");
  }

  return "";
};

const hiddenName = (
  el: Element,
  state: NameState,
  inTraversal: boolean,
  inLabelledby: boolean
): string => {
  if (!inTraversal || !visibilityHidden(el, state)) {
    return "";
  }

  state.visited.add(el);

  return contentName(el, state, inLabelledby, compute, false);
};

const ownName = (
  el: Element,
  role: string,
  state: NameState,
  inTraversal: boolean,
  inLabelledby: boolean
): string => {
  if (role !== "presentation" && role !== "none") {
    const native = asciiTrim(nativeName(el, state, compute));

    if (native) {
      return native;
    }
  }

  if (inTraversal || NAME_FROM_CONTENT.has(role)) {
    const content = contentName(el, state, inLabelledby, compute, true);

    if (hasText(content)) {
      return content;
    }

    const fallback = fallbackName(el);

    return fallback === "" && inTraversal ? content : fallback;
  }

  return fallbackName(el);
};

const controlRole = (el: Element, role: string): string =>
  role === "" && tagOf(el) === "input" ? "textbox" : role;

const computeIn = (
  el: Element,
  state: NameState,
  inTraversal: boolean,
  inLabelledby: boolean
): string => {
  if (state.visited.has(el)) {
    return "";
  }

  if ((!inLabelledby || !state.hiddenRef) && hiddenForName(el, state)) {
    return hiddenName(el, state, inTraversal, inLabelledby);
  }

  const slot = tagOf(el) === "slot";

  if (!(inLabelledby || slot)) {
    const labelled = labelledbyName(el, state, compute);

    if (labelled) {
      return labelled;
    }
  }

  state.visited.add(el);

  const role = roleOf(el);
  const control = controlRole(el, role);
  const label = slot ? "" : asciiTrim(attrOf(el, "aria-label") ?? "");
  const labelled = ANY_TEXT.test(label);

  if (
    inTraversal &&
    EMBEDDED_CONTROLS.has(control) &&
    !(labelled && el === state.root)
  ) {
    return controlValue(el, control);
  }

  if (labelled) {
    return label;
  }

  return ownName(el, role, state, inTraversal, inLabelledby);
};

const compute: Walk = (el, state, inTraversal, inLabelledby) => {
  if (state.depth >= MAX_DEPTH) {
    state.unsure = true;

    return "";
  }

  state.depth += 1;

  const text = computeIn(el, state, inTraversal, inLabelledby);

  state.depth -= 1;

  return text;
};

const accessibleName = (el: Element): NameResult => {
  const names = inEpoch()
    ? epochMemo("accname:names", () => new Map<Element, NameResult>())
    : null;
  const known = names?.get(el);

  if (known) {
    return known;
  }

  const state: NameState = {
    depth: 0,
    hiddenRef: false,
    relocated: null,
    root: el,
    unsure: false,
    visited: new Set(),
  };
  const name = asciiTrim(
    compute(el, state, false, false).replaceAll(ASCII_RUN, " ")
  );
  const result = {
    name: ANY_TEXT.test(name) ? name : "",
    unsure: state.unsure,
  };

  names?.set(el, result);

  return result;
};

export { accessibleName, labelsOf };
