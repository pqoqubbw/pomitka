import { NAME_FROM_CONTENT, roleOf } from "./aria";
import { isAriaHidden, isRendered } from "./dom";

type NameState = { unsure: boolean; visited: Set<Node> };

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

const EMBEDDED_CONTROLS = new Set([
  "textbox",
  "searchbox",
  "combobox",
  "listbox",
  "slider",
  "spinbutton",
]);

const BLOCK_DISPLAYS = new Set(["inline", "contents"]);

const LABELLED_TAGS: ReadonlySet<string> = new Set([
  "button",
  "select",
  "textarea",
  "meter",
  "progress",
  "output",
]);

const isLabelled = (el: Element): el is Labelled => "labels" in el;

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

  if (!content || content === "none" || content === "normal") {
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
    return (
      el.getAttribute("aria-valuetext") ??
      el.getAttribute("aria-valuenow") ??
      ""
    );
  }

  if (role === "textbox" || role === "searchbox") {
    return el.textContent ?? "";
  }

  return "";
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

  if (el.localName.includes("-") && customElements.get(el.localName)) {
    state.unsure = true;
  }

  return [...el.childNodes];
};

const labelsName = (el: Element, state: NameState, walk: Walk): string => {
  const labels = isLabelled(el) ? el.labels : undefined;

  if (labels === undefined || labels === null || labels.length === 0) {
    return "";
  }

  return [...labels].map((label) => walk(label, state, true, true)).join(" ");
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

  if (el.hasAttribute("value")) {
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
    return el.getAttribute("alt") ?? el.getAttribute("value") ?? "Submit";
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
  const tag = el.localName;

  if (tag === "input") {
    return inputName(el, state, walk);
  }

  if (LABELLED_TAGS.has(tag)) {
    return labelsName(el, state, walk);
  }

  if (tag === "img" || tag === "area") {
    return el.getAttribute("alt") ?? "";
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

  return found ?? document.querySelector(`#${CSS.escape(id)}`);
};

const labelledbyName = (el: Element, state: NameState, walk: Walk): string => {
  const labelledby = el.getAttribute("aria-labelledby");

  if (labelledby === null || labelledby === "") {
    return "";
  }

  const root = el.getRootNode();
  const parts = labelledby
    .trim()
    .split(/\s+/u)
    .map((id) => lookupById(root, id))
    .filter((node): node is HTMLElement => node !== null)
    .map((node) => walk(node, state, true, true));

  return parts.join(" ").trim();
};

const fallbackName = (el: Element): string => {
  const title = el.getAttribute("title")?.trim();

  if (title !== undefined && title !== "") {
    return title;
  }

  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    return el.getAttribute("placeholder")?.trim() ?? "";
  }

  return "";
};

const compute = (
  el: Element,
  state: NameState,
  inTraversal: boolean,
  inLabelledby: boolean
): string => {
  if (state.visited.has(el)) {
    return "";
  }

  state.visited.add(el);

  if (!inLabelledby && hiddenForName(el)) {
    return "";
  }

  if (!inLabelledby) {
    const labelled = labelledbyName(el, state, compute);

    if (labelled) {
      return labelled;
    }
  }

  const role = roleOf(el);

  if (inTraversal && EMBEDDED_CONTROLS.has(role)) {
    return controlValue(el, role);
  }

  const label = el.getAttribute("aria-label")?.trim();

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

const accessibleName = (el: Element): NameResult => {
  const state: NameState = { unsure: false, visited: new Set() };
  const name = compute(el, state, false, false).replaceAll(/\s+/gu, " ").trim();

  return { name, unsure: state.unsure };
};

export type { NameResult };
export { accessibleName };
