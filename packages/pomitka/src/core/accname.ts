import { NAME_FROM_CONTENT, roleOf } from "./aria";
import { DOC } from "./doc";
import { isAriaHidden, isRendered, tagOf } from "./dom";
import { attrOf, closestUp, hasAttrOf, matchesOf } from "./el";
import { epochMemo, inEpoch, indexIn } from "./epoch";

type NameState = {
  unsure: boolean;
  visited: Set<Node>;
  depth: number;
  hiddenRef: boolean;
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

const hiddenForName = (el: Element) => isAriaHidden(el) || !isRendered(el);

const pseudoText = (
  el: Element,
  pseudo: "::before" | "::after",
  state: NameState
): string => {
  const { content } = getComputedStyle(el, pseudo);

  if (EMPTY_CONTENT.has(content) || VENDOR_KEYWORD.test(content)) {
    return "";
  }

  const alt = /\/\s*"(?<value>(?:[^"\\]|\\.)*)"\s*$/u.exec(content);

  if (alt) {
    return alt.groups?.value ?? "";
  }

  const plain = /^"(?<value>(?:[^"\\]|\\.)*)"$/u.exec(content);

  if (plain) {
    return plain.groups?.value ?? "";
  }

  state.unsure = true;

  return "";
};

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
    .filter((label) => !hiddenForName(label))
    .map((label) => walk(label, state, true, true))
    .join(" ");
};

const buttonName = (
  el: HTMLInputElement,
  type: string,
  state: NameState,
  walk: Walk
): string => {
  const labelled = labelsName(el, state, walk).trim();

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
    const labelled = labelsName(el, state, walk).trim();
    const alt = attrOf(el, "alt")?.trim() ?? "";

    return labelled || alt || (attrOf(el, "title")?.trim() ?? "");
  }

  return labelsName(el, state, walk);
};

const tableCaption = (el: Element): string => {
  if (!isTable(el)) {
    return "";
  }

  return el.caption?.textContent ?? "";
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

  if (tag === "svg") {
    return el.querySelector(":scope > title")?.textContent ?? "";
  }

  if (tag === "fieldset") {
    return el.querySelector(":scope > legend")?.textContent ?? "";
  }

  if (tag === "figure") {
    return el.querySelector(":scope > figcaption")?.textContent ?? "";
  }

  if (tag === "table") {
    return tableCaption(el);
  }

  return "";
};

const contentName = (
  el: Element,
  state: NameState,
  inLabelledby: boolean,
  walk: Walk
): string => {
  let text = pseudoText(el, "::before", state);

  for (const child of childNodesOf(el, state)) {
    if (isTextNode(child)) {
      text += child.data;

      continue;
    }

    if (!isElementNode(child)) {
      continue;
    }

    const part = walk(child, state, true, inLabelledby);
    const { display } = getComputedStyle(child);

    text += BLOCK_DISPLAYS.has(display) ? part : ` ${part} `;
  }

  return text + pseudoText(el, "::after", state);
};

const lookupById = (root: Node, id: string): Element | null => {
  const found = isIdRoot(root) ? root.getElementById?.(id) : undefined;

  return found ?? DOC.getElementById(document, id);
};

const walkReferenced = (
  node: Element,
  state: NameState,
  walk: Walk
): string => {
  const saved = state.hiddenRef;

  state.hiddenRef = hiddenForName(node);

  const text = walk(node, state, true, true);

  state.hiddenRef = saved;

  return text;
};

const labelledbyName = (el: Element, state: NameState, walk: Walk): string => {
  const labelledby = attrOf(el, "aria-labelledby");

  if (labelledby === null || labelledby === "") {
    return "";
  }

  const root = el.getRootNode();
  const parts = labelledby
    .trim()
    .split(/\s+/u)
    .map((id) => lookupById(root, id))
    .filter((node): node is HTMLElement => node !== null)
    .map((node) => walkReferenced(node, state, walk));

  return parts.join(" ").trim();
};

const fallbackName = (el: Element): string => {
  const title = attrOf(el, "title")?.trim();

  if (title !== undefined && title !== "") {
    return title;
  }

  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    return attrOf(el, "placeholder")?.trim() ?? "";
  }

  return "";
};

const computeIn = (
  el: Element,
  state: NameState,
  inTraversal: boolean,
  inLabelledby: boolean
): string => {
  if (state.visited.has(el)) {
    return "";
  }

  if ((!inLabelledby || !state.hiddenRef) && hiddenForName(el)) {
    return "";
  }

  if (!inLabelledby) {
    const labelled = labelledbyName(el, state, compute);

    if (labelled) {
      return labelled;
    }
  }

  state.visited.add(el);

  const role = roleOf(el);

  if (inTraversal && EMBEDDED_CONTROLS.has(role)) {
    return controlValue(el, role);
  }

  const label = attrOf(el, "aria-label")?.trim();

  if (label !== undefined && label !== "") {
    return label;
  }

  if (role !== "presentation" && role !== "none") {
    const native = nativeName(el, state, compute).trim();

    if (native) {
      return native;
    }
  }

  if (inTraversal || NAME_FROM_CONTENT.has(role)) {
    const content = contentName(el, state, inLabelledby, compute);

    if (content.trim()) {
      return content;
    }
  }

  return fallbackName(el);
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
    unsure: false,
    visited: new Set(),
  };
  const name = compute(el, state, false, false).replaceAll(/\s+/gu, " ").trim();
  const result = { name, unsure: state.unsure };

  names?.set(el, result);

  return result;
};

export { accessibleName, labelsOf };
