import type { RuleContext } from "../types";
import { NAME_FROM_CONTENT, roleOf } from "./aria";
import { contentText } from "./css-content";
import { DOC } from "./doc";
import { isRendered, tagOf, VISIBILITY_OPTIONS } from "./dom";
import {
  attrOf,
  checkVisibilityOf,
  closestOf,
  closestUp,
  domIdOf,
  flatClosestOf,
  hasAttrOf,
  isDocumentNode,
  isElementNode,
  isTextNode,
  matchesOf,
} from "./el";
import { epochMemo, inEpoch, indexIn } from "./epoch";
import { ownersById, reflectedOf } from "./ids";
import { HUMAN_TEXT } from "./keywords";
import { hasPrefix } from "./native";
import { placeholderOf } from "./placeholder";
import { spritePart, spritesLoad } from "./sprite";
import { NON_SPACE_CHAR, SPACE_RUN, SVG_NS } from "./text";

type NameState = {
  crossRoot: boolean;
  unsure: boolean;
  visited: Set<Node>;
  depth: number;
  hiddenRef: boolean;
  parked: string;
  relocated: Element | null;
  root: Element;
  sprites: Element[];
};

type NameResult = {
  name: string;
  unsure: boolean;
  crossRoot: boolean;
  parked: string;
  sprites: readonly Element[];
};

type Walk = (
  el: Element,
  state: NameState,
  inTraversal: boolean,
  inLabelledby: boolean
) => string;

type Labeled = Element & { labels?: NodeListOf<HTMLLabelElement> | null };

type IdRoot = Node & {
  getElementById?: (id: string) => HTMLElement | null;
};

const MAX_DEPTH = 200;

const OPTION_TAGS: ReadonlySet<string> = new Set(["optgroup", "option"]);

const ARIA_HIDDEN = '[aria-hidden="true" i]';

const ASCII_EDGES = /^[\t\n\f\r ]+|[\t\n\f\r ]+$/gu;

const ANY_TEXT = /\S/u;

const WORD_START = /(?<lead>^|[^\p{L}\p{N}\p{M}'’])(?<letter>\p{L})/gu;

const SHOWN_ONLY: CheckVisibilityOptions = { contentVisibilityAuto: true };

const PLAYERS: ReadonlySet<string> = new Set(["audio", "video"]);

const EMBEDDED_CONTROLS = new Set([
  "textbox",
  "searchbox",
  "combobox",
  "listbox",
  "slider",
  "spinbutton",
]);

const UNSPACED_DISPLAYS = new Set(["inline", "contents"]);

const EMPTY_CONTENT: ReadonlySet<string> = new Set([
  "",
  "none",
  "normal",
  "no-open-quote",
  "no-close-quote",
]);

const VENDOR_KEYWORD = /^-[a-z]+-[a-z-]+$/u;

const LABELED_TAGS: ReadonlySet<string> = new Set([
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

const isLabeled = (el: Element): el is Labeled => "labels" in el;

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
  if (!isLabeled(el)) {
    return [];
  }

  const root = el.getRootNode();

  if (
    !inEpoch() ||
    !el.isConnected ||
    !(isDocumentNode(root) || root instanceof ShadowRoot)
  ) {
    return [...(el.labels ?? [])];
  }

  const found: HTMLLabelElement[] = [];

  for (let label = labelUp(el); label; label = labelUp(label)) {
    if (label.control === el) {
      found.push(label);
    }
  }

  if (domIdOf(el) !== "") {
    for (const label of forLabels(root, domIdOf(el))) {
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

const asciiTrim = (text: string): string => text.replace(ASCII_EDGES, "");

const hasText = (text: string): boolean => NON_SPACE_CHAR.test(text);

const visibleIgnoringSkip = (el: Element): boolean =>
  checkVisibilityOf(el, VISIBILITY_OPTIONS);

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
    checkVisibilityOf(el, SHOWN_ONLY) &&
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
    return text.replace(
      WORD_START,
      (_match: string, lead: string, letter: string) =>
        lead + letter.toUpperCase()
    );
  }

  return text;
};

const drawsImage = (el: Element): boolean =>
  tagOf(el) === "img" || (isInputLike(el) && el.type === "image");

const UNREAD = "\uFFFD";

const pseudoText = (
  el: Element,
  pseudo: "::before" | "::after",
  state: NameState
): string => {
  if (drawsImage(el)) {
    return "";
  }

  const style = getComputedStyle(el, pseudo);
  const { content } = style;

  if (EMPTY_CONTENT.has(content) || VENDOR_KEYWORD.test(content)) {
    return "";
  }

  const resolved = contentText(el, style, content);

  if (
    (style.display === "none" || style.visibility !== "visible") &&
    getComputedStyle(el).visibility === "visible" &&
    checkVisibilityOf(el)
  ) {
    if (resolved.unsure || HUMAN_TEXT.test(resolved.text)) {
      state.parked += ` ${resolved.text}${resolved.unsure ? UNREAD : ""}`;
    }

    return "";
  }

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
    return (
      [
        el.value,
        attrOf(el, "aria-label") ?? "",
        placeholderOf(el),
        attrOf(el, "title") ?? "",
      ].find(hasText) ?? ""
    );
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

const NAMING_PARTS = "text, title, use, [aria-label], [aria-labelledby]";

const MAX_COPIES = 6;

const hrefOf = (use: Element): string =>
  attrOf(use, "href") ?? attrOf(use, "xlink:href") ?? "";

const partMayName = (target: Element, copies: number): boolean =>
  [target, ...target.querySelectorAll(NAMING_PARTS)].some(
    (part) =>
      (part.localName === "use" && referenceMayName(part, copies + 1)) ||
      (["text", "title"].includes(part.localName) &&
        NON_SPACE.test(part.textContent ?? "")) ||
      NON_SPACE.test(attrOf(part, "aria-label") ?? "") ||
      hasAttrOf(part, "aria-labelledby")
  );

const referenceMayName = (use: Element, copies = 0): boolean => {
  const href = hrefOf(use);

  if (!hasPrefix(href, "#") || copies > MAX_COPIES) {
    return href !== "";
  }

  const target = lookupById(use.getRootNode(), href.slice(1));

  return target !== null && partMayName(target, copies);
};

const spriteMayName = (use: Element): boolean => {
  const part = spritePart(use);

  return part === null || partMayName(part, 0);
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
    if (hasPrefix(hrefOf(el), "#")) {
      state.unsure = true;
    } else {
      state.sprites.push(el);
    }
  }

  return [...el.childNodes];
};

const labelsName = (el: Element, state: NameState): string => {
  const labels = labelsOf(el);

  if (labels.length === 0) {
    return "";
  }

  return labels
    .filter((label) => !hiddenForName(label, state))
    .map(
      (label) =>
        labelledbyName(label, state) || compute(label, state, true, true)
    )
    .join(" ");
};

const DEFAULT_TEXT: ReadonlyMap<string, string> = new Map([
  ["reset", "Reset"],
  ["submit", "Submit"],
]);

const buttonText = (el: HTMLInputElement): string =>
  hasAttrOf(el, "value") ? el.value : (DEFAULT_TEXT.get(el.type) ?? "");

const buttonName = (el: HTMLInputElement, state: NameState): string =>
  asciiTrim(labelsName(el, state)) || buttonText(el);

const inputName = (el: Element, state: NameState): string => {
  if (!isInputLike(el)) {
    return labelsName(el, state);
  }

  const { type } = el;

  if (type === "button" || type === "submit" || type === "reset") {
    return buttonName(el, state);
  }

  if (type === "image") {
    const labeled = asciiTrim(labelsName(el, state));
    const alt = asciiTrim(attrOf(el, "alt") ?? "");

    return labeled || alt || asciiTrim(attrOf(el, "title") ?? "");
  }

  return labelsName(el, state);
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

const nativeName = (el: Element, state: NameState): string => {
  const tag = tagOf(el);

  if (tag === "input") {
    return inputName(el, state);
  }

  if (LABELED_TAGS.has(tag)) {
    return labelsName(el, state);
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

const ownRootById = (root: Node, id: string): Element | null =>
  (isIdRoot(root) ? root.getElementById?.(id) : null) ?? null;

const outsideRoot = (root: Node, id: string): boolean => {
  if (!(root instanceof ShadowRoot)) {
    return false;
  }

  const outer = root.host.getRootNode();

  return ownRootById(outer, id) !== null || outsideRoot(outer, id);
};

const ownersIn = (root: Document | ShadowRoot): Map<Element, Element> =>
  indexIn("accname:owners", root, () => {
    const owners = new Map<Element, Element>();

    for (const [id, candidates] of ownersById(root)) {
      const target = lookupById(root, id);
      const owner =
        target === null || !isRendered(target)
          ? undefined
          : candidates.find(
              (candidate) =>
                !hiddenForName(candidate) && !target.contains(candidate)
            );

      if (target !== null && owner !== undefined && !owners.has(target)) {
        owners.set(target, owner);
      }
    }

    return owners;
  });

const ownersOf = (el: Element): Map<Element, Element> | null => {
  const root = el.getRootNode();

  return isDocumentNode(root) || root instanceof ShadowRoot
    ? ownersIn(root)
    : null;
};

const ownedElsewhere = (child: Element, parent: Element): boolean => {
  if (domIdOf(child) === "") {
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
    .split(SPACE_RUN)
    .map((id) => (id === "" ? null : lookupById(root, id)))
    .filter(
      (target): target is Element =>
        target !== null && owners.get(target) === el
    );
};

const spaced = (child: Element, part: string): string =>
  UNSPACED_DISPLAYS.has(getComputedStyle(child).display) ? part : ` ${part} `;

const walkOwned = (
  node: Element,
  state: NameState,
  inLabelledby: boolean
): string => {
  const saved = state.relocated;

  state.relocated = node;

  const text = compute(node, state, true, inLabelledby);

  state.relocated = saved;

  return text;
};

const contentName = (
  el: Element,
  state: NameState,
  inLabelledby: boolean,
  ownText: boolean
): string => {
  if (PLAYERS.has(tagOf(el))) {
    return "";
  }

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

    text += spaced(child, compute(child, state, true, inLabelledby));
  }

  for (const owned of ownedBy(el)) {
    text += spaced(owned, walkOwned(owned, state, inLabelledby));
  }

  return ownText ? text + pseudoText(el, "::after", state) : text;
};

const walkReferenced = (node: Element, state: NameState): string => {
  const { hiddenRef, relocated } = state;

  state.hiddenRef = hiddenForName(node);
  state.relocated = null;

  const text = compute(node, state, true, true);

  state.hiddenRef = hiddenRef;
  state.relocated = relocated;

  return text;
};

const labelledbyName = (el: Element, state: NameState): string => {
  const labelledby = attrOf(el, "aria-labelledby");

  if (labelledby === null) {
    return "";
  }

  if (!hasText(labelledby)) {
    const linked = reflectedOf(el, "aria-labelledby");

    if (linked === null) {
      state.unsure = true;

      return "";
    }

    return asciiTrim(
      linked.map((node) => walkReferenced(node, state)).join(" ")
    );
  }

  const root = el.getRootNode();
  const ids = labelledby.split(SPACE_RUN).filter((id) => id !== "");

  if (
    root instanceof ShadowRoot &&
    ids.some((id) => ownRootById(root, id) === null && outsideRoot(root, id))
  ) {
    state.crossRoot = true;
    state.unsure = true;
  }

  const parts = ids
    .map((id) =>
      root instanceof ShadowRoot ? ownRootById(root, id) : lookupById(root, id)
    )
    .filter((node): node is Element => node !== null)
    .map((node) => walkReferenced(node, state));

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
    return asciiTrim(placeholderOf(el));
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

  return contentName(el, state, inLabelledby, false);
};

const ownName = (
  el: Element,
  role: string,
  state: NameState,
  inTraversal: boolean,
  inLabelledby: boolean
): string => {
  if (role !== "presentation" && role !== "none") {
    const native = asciiTrim(nativeName(el, state));

    if (native) {
      return native;
    }
  }

  if (inTraversal || NAME_FROM_CONTENT.has(role)) {
    const content = contentName(el, state, inLabelledby, true);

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
    const labeled = labelledbyName(el, state);

    if (labeled) {
      return labeled;
    }
  }

  state.visited.add(el);

  const role = roleOf(el);
  const control = controlRole(el, role);
  const label = slot ? "" : asciiTrim(attrOf(el, "aria-label") ?? "");
  const labeled = ANY_TEXT.test(label);

  if (
    inTraversal &&
    EMBEDDED_CONTROLS.has(control) &&
    !(labeled && el === state.root)
  ) {
    return controlValue(el, control);
  }

  if (labeled) {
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
    crossRoot: false,
    depth: 0,
    hiddenRef: false,
    parked: "",
    relocated: null,
    root: el,
    sprites: [],
    unsure: false,
    visited: new Set(),
  };
  const name = asciiTrim(
    compute(el, state, false, false).replace(SPACE_RUN, " ")
  );
  const result = {
    crossRoot: state.crossRoot,
    name: ANY_TEXT.test(name) ? name : "",
    parked: state.parked,
    sprites: state.unsure ? [] : state.sprites,
    unsure: state.unsure || state.sprites.length > 0,
  };

  names?.set(el, result);

  return result;
};

const unsureName = (
  el: Element,
  { sprites, unsure }: NameResult,
  ctx: RuleContext
): boolean | null => {
  if (!unsure || sprites.length === 0) {
    return unsure;
  }

  return spritesLoad(sprites, el, ctx) ? null : sprites.some(spriteMayName);
};

export {
  UNREAD,
  accessibleName,
  buttonText,
  inTreeOrder,
  labelsOf,
  transformed,
  unsureName,
};
