import { DOC } from "../core/doc";
import { clippedAway, isAriaHidden, isInert, styleOf } from "../core/dom";
import { closestOf, flatParentOf, isTextNode, parentOf } from "../core/el";
import { code, note } from "../core/sheet";
import { truncate } from "../core/text";
import type { CardCopy, Finding, Fix, Rule } from "../types";

const RULE_ID = "user-select";

const MIN_CHARS = 20;

const SPACE = /\s+/gu;

const INTERACTIVE = [
  "a[href]",
  "button",
  "input",
  "select",
  "textarea",
  "label",
  "summary",
  "option",
  "[draggable='true' i]",
  "[contenteditable]:not([contenteditable='false' i])",
  ...[
    "button",
    "checkbox",
    "link",
    "menuitem",
    "menuitemcheckbox",
    "menuitemradio",
    "option",
    "radio",
    "slider",
    "switch",
    "tab",
    "treeitem",
  ].map((role) => `[role~='${role}' i]`),
].join(", ");

const selectOf = (style: CSSStyleDeclaration): string =>
  style.userSelect || style.getPropertyValue("-webkit-user-select") || "auto";

const startsHere = (el: Element): boolean => {
  for (let up = flatParentOf(el); up; up = flatParentOf(up)) {
    const value = selectOf(getComputedStyle(up));

    if (value !== "auto") {
      return value !== "none";
    }
  }

  return true;
};

const hiddenText = (el: Element, style: CSSStyleDeclaration): boolean => {
  if (clippedAway(style)) {
    return true;
  }

  if (style.overflow === "visible") {
    return false;
  }

  if (el instanceof HTMLElement) {
    return el.offsetWidth <= 1 || el.offsetHeight <= 1;
  }

  const rect = el.getBoundingClientRect();

  return rect.width <= 1 || rect.height <= 1;
};

const skipped = (from: Element, top: Element): boolean => {
  for (let up: Element | null = from; up; up = parentOf(up)) {
    const style = styleOf(up);

    if (hiddenText(up, style)) {
      return true;
    }

    if (up === top) {
      return false;
    }

    const value = selectOf(style);

    if (value !== "auto" && value !== "none") {
      return true;
    }
  }

  return false;
};

const longText = (el: Element): string | null => {
  const walker = DOC.createTreeWalker(
    el.ownerDocument,
    el,
    NodeFilter.SHOW_TEXT
  );

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!isTextNode(node)) {
      continue;
    }

    const text = node.data.replaceAll(SPACE, "");
    const holder = parentOf(node);

    if (
      text.length >= MIN_CHARS &&
      holder !== null &&
      closestOf(holder, INTERACTIVE) === null &&
      !isAriaHidden(holder) &&
      !isInert(holder) &&
      holder.checkVisibility({ checkVisibilityCSS: true }) &&
      !skipped(holder, el)
    ) {
      return node.data.replaceAll(SPACE, " ").trim();
    }
  }

  return null;
};

const check = (el: Element): Finding | null => {
  if (
    selectOf(styleOf(el)) !== "none" ||
    closestOf(el, INTERACTIVE) ||
    isAriaHidden(el) ||
    isInert(el)
  ) {
    return null;
  }

  if (!startsHere(el)) {
    return null;
  }

  const text = longText(el);

  if (text === null) {
    return null;
  }

  return {
    data: { text: truncate(text, 40) },
    rule: RULE_ID,
    tier: "improve",
  };
};

const headline = (): string => "text can't be selected or copied";

const value = (): string => "unselectable";

const card = (): CardCopy => ({
  line: "Turned back on for the text",
  sheet: [
    code("-", "user-select: none;"),
    code("+", "user-select: text;"),
    note("keep none on the controls in it"),
  ],
});

const fix = (): Fix => ({
  code: "user-select: text;",
  text: "remove user-select: none here, or keep it only on the controls inside",
});

const userSelect: Rule = {
  card,
  check,
  fix,
  headline,
  meta: {
    family: "improve-pointer",
    help: "people may want to copy this text, but user-select: none blocks it",
    id: RULE_ID,
    label: "unselectable text",
    level: "aa",
    source: "platform guideline",
    tier: "improve",
    title: "text can't be selected",
    wcag: "",
  },
  scope: "element",
  value,
};

export { userSelect };
