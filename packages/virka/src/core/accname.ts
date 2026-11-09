import { NAME_FROM_CONTENT, roleOf } from "./aria";
import { isAriaHidden, isRendered } from "./dom";

type NameState = { unsure: boolean; visited: Set<Node> };

type NameResult = { name: string; unsure: boolean };

const EMBEDDED_CONTROLS = new Set([
  "textbox",
  "searchbox",
  "combobox",
  "listbox",
  "slider",
  "spinbutton",
]);

const BLOCK_DISPLAYS = new Set(["inline", "contents"]);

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

  const alt = /\/\s*"((?:[^"\\]|\\.)*)"\s*$/.exec(content);

  if (alt) {
    return alt[1] ?? "";
  }

  const plain = /^"((?:[^"\\]|\\.)*)"$/.exec(content);

  if (plain) {
    return plain[1] ?? "";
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

  if (
    el.localName.includes("-") &&
    !el.shadowRoot &&
    customElements.get(el.localName)
  ) {
    state.unsure = true;
  }

  return [...el.childNodes];
};

const contentName = (el: Element, state: NameState, inLabelledby: boolean) => {
  let text = pseudoText(el, "::before", state);

  for (const child of childNodesOf(el, state)) {
    if (child.nodeType === Node.TEXT_NODE) {
      text += (child as Text).data;
      continue;
    }

    if (child.nodeType !== Node.ELEMENT_NODE) {
      continue;
    }

    const element = child as Element;
    const part = compute(element, state, true, inLabelledby);
    const { display } = getComputedStyle(element);

    text += BLOCK_DISPLAYS.has(display) ? part : ` ${part} `;
  }

  return text + pseudoText(el, "::after", state);
};

const labelsName = (el: Element, state: NameState) => {
  const { labels } = el as HTMLInputElement;

  if (!labels?.length) {
    return "";
  }

  return [...labels]
    .map((label) => compute(label, state, true, true))
    .join(" ");
};

const nativeName = (el: Element, state: NameState) => {
  const tag = el.localName;

  if (tag === "input") {
    const input = el as HTMLInputElement;
    const { type } = input;

    if (type === "button" || type === "submit" || type === "reset") {
      const labelled = labelsName(el, state).trim();

      if (labelled) {
        return labelled;
      }

      if (input.hasAttribute("value")) {
        return input.value;
      }

      return type === "submit" ? "Submit" : type === "reset" ? "Reset" : "";
    }

    if (type === "image") {
      return (
        input.getAttribute("alt") ?? input.getAttribute("value") ?? "Submit"
      );
    }

    return labelsName(el, state);
  }

  if (
    tag === "button" ||
    tag === "select" ||
    tag === "textarea" ||
    tag === "meter" ||
    tag === "progress" ||
    tag === "output"
  ) {
    return labelsName(el, state);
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
    return (el as HTMLTableElement).caption?.textContent ?? "";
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

  const labelledby = el.getAttribute("aria-labelledby");

  if (labelledby && !inLabelledby) {
    const root = el.getRootNode() as Document | ShadowRoot;
    const parts = labelledby
      .trim()
      .split(/\s+/)
      .map(
        (id) => root.getElementById?.(id) ?? document.querySelector(`#${id}`)
      )
      .filter((node): node is HTMLElement => node !== null)
      .map((node) => compute(node, state, true, true));
    const joined = parts.join(" ").trim();

    if (joined) {
      return joined;
    }
  }

  const role = roleOf(el);

  if (inTraversal && EMBEDDED_CONTROLS.has(role)) {
    return controlValue(el, role);
  }

  const label = el.getAttribute("aria-label")?.trim();

  if (label) {
    return label;
  }

  if (role !== "presentation" && role !== "none") {
    const native = nativeName(el, state).trim();

    if (native) {
      return native;
    }
  }

  if (inTraversal || NAME_FROM_CONTENT.has(role)) {
    const content = contentName(el, state, inLabelledby);

    if (content.trim()) {
      return content;
    }
  }

  const title = el.getAttribute("title")?.trim();

  if (title) {
    return title;
  }

  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    return el.getAttribute("placeholder")?.trim() ?? "";
  }

  return "";
};

const accessibleName = (el: Element): NameResult => {
  const state: NameState = { unsure: false, visited: new Set() };
  const name = compute(el, state, false, false).replaceAll(/\s+/g, " ").trim();

  return { name, unsure: state.unsure };
};

export type { NameResult };
export { accessibleName };
