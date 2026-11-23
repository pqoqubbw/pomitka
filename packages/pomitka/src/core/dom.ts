import { DOC } from "./doc";
import { closestOf, flatClosestOf, hasAttrOf, matchesOf, parentOf } from "./el";

const VISIBILITY_OPTIONS = {
  checkVisibilityCSS: true,
  contentVisibilityAuto: true,
  visibilityProperty: true,
} as CheckVisibilityOptions;

const OPAQUE_OPTIONS = {
  ...VISIBILITY_OPTIONS,
  checkOpacity: true,
  opacityProperty: true,
} as CheckVisibilityOptions;

const FOCUSABLE =
  'a[href], a[*|href], area[href], button, input:not([type="hidden"]), select, textarea, summary, iframe, [tabindex], [contenteditable=""], [contenteditable="true" i], [contenteditable="plaintext-only" i], audio[controls], video[controls]';

const tagOf = (el: Element): string => {
  const name: unknown = el.localName;

  if (typeof name === "string") {
    return name;
  }

  const native: unknown = Reflect.get(Element.prototype, "localName", el);

  return typeof native === "string" ? native : "";
};

const lastStyle: { el: Element | null; style: CSSStyleDeclaration | null } = {
  el: null,
  style: null,
};

const styleOf = (el: Element): CSSStyleDeclaration => {
  if (lastStyle.el === el && lastStyle.style) {
    return lastStyle.style;
  }

  const style = getComputedStyle(el);

  lastStyle.el = el;
  lastStyle.style = style;

  return style;
};

const hasTabIndex = (el: Element): el is HTMLElement => "tabIndex" in el;

const isRendered = (el: Element): boolean => {
  if (el.checkVisibility(VISIBILITY_OPTIONS)) {
    return true;
  }

  if (getComputedStyle(el).display === "contents") {
    const parent = parentOf(el);

    return parent ? isRendered(parent) : true;
  }

  return false;
};

const isInvisible = (el: Element): boolean =>
  !el.checkVisibility(OPAQUE_OPTIONS);

const isAriaHidden = (el: Element): boolean =>
  flatClosestOf(el, '[aria-hidden="true" i]') !== null;

const isInert = (el: Element): boolean => flatClosestOf(el, "[inert]") !== null;

const isDisabled = (el: Element): boolean =>
  matchesOf(el, ":disabled") ||
  closestOf(el, '[aria-disabled="true" i]') !== null;

const isFocusable = (el: Element): boolean => {
  if (!matchesOf(el, FOCUSABLE)) {
    return false;
  }

  if (matchesOf(el, ":disabled")) {
    return false;
  }

  if (hasAttrOf(el, "tabindex") && hasTabIndex(el) && el.tabIndex < 0) {
    return false;
  }

  if (el.localName === "summary" && parentOf(el)?.localName !== "details") {
    return false;
  }

  if (
    el.localName === "summary" &&
    parentOf(el)?.querySelector("summary") !== el
  ) {
    return false;
  }

  return true;
};

const behindModal = (el: Element): boolean => {
  const modal = DOC.querySelector(document, "dialog:modal");

  return modal !== null && !modal.contains(el);
};

const describe = (el: Element): string => {
  const tag = tagOf(el);
  const id = el.id ? `#${el.id}` : "";
  const cls = [...el.classList]
    .slice(0, 2)
    .map((c) => `.${c}`)
    .join("");

  return `${tag}${id}${cls}`;
};

const isText = (node: Node): node is Text => node.nodeType === Node.TEXT_NODE;

const textOf = (el: Element, max = 32): string => {
  let text = "";
  const walker = DOC.createTreeWalker(document, el, NodeFilter.SHOW_TEXT);

  for (
    let node = walker.nextNode();
    node && text.length <= max * 2;
    node = walker.nextNode()
  ) {
    if (isText(node)) {
      text += node.data;
    }
  }

  text = text.replaceAll(/\s+/gu, " ").trim();

  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
};

export {
  FOCUSABLE,
  behindModal,
  describe,
  isAriaHidden,
  isDisabled,
  isFocusable,
  isInert,
  isInvisible,
  isRendered,
  styleOf,
  tagOf,
  textOf,
};
