import { DOC } from "../core/doc";
import { attrOf, closestOf, matchesOf } from "../core/el";
import type { Action } from "./action";

const PROMPT_MS = 150;

const SPLIT = /\s+/u;

const STATE_ATTRIBUTES = new Set([
  "aria-checked",
  "aria-expanded",
  "aria-pressed",
  "aria-selected",
]);

const INTERACTION_ATTRIBUTE =
  /^data-(?:hover|hovered|focus|focused|focus-visible|focus-within|active|pressed|press|highlighted|headlessui-state)$/u;

const POPUPS =
  '[role~="menu"], [role~="listbox"], [role~="dialog"], [role~="alertdialog"], [role~="tooltip"], dialog[open]';

const TOOLTIP = '[role~="tooltip"]';

const VISIBLE: CheckVisibilityOptions = {
  checkVisibilityCSS: true,
  visibilityProperty: true,
};

const roleOf = (el: Element): string =>
  (attrOf(el, "role") ?? "").trim().split(SPLIT)[0] ?? "";

const isStill = (action: Action): boolean =>
  !action.noisy &&
  !action.routed &&
  action.added.length === 0 &&
  action.removed.size === 0 &&
  action.texts.length === 0 &&
  action.attributes.size === 0 &&
  action.focusAfter === action.focusBefore;

const isPrompt = (action: Action): boolean =>
  action.changes.some((at) =>
    action.times.some((from) => at >= from && at - from <= PROMPT_MS)
  );

const isTooltip = (el: Element): boolean =>
  matchesOf(el, TOOLTIP) || el.querySelector(TOOLTIP) !== null;

const attributeEffect = (action: Action, control: Element): boolean => {
  for (const [el, names] of action.attributes) {
    for (const name of names.keys()) {
      if (INTERACTION_ATTRIBUTE.test(name) || closestOf(el, TOOLTIP)) {
        continue;
      }

      if (
        !control.contains(el) ||
        (el === control && STATE_ATTRIBUTES.has(name))
      ) {
        return true;
      }
    }
  }

  return false;
};

const focusEffect = (action: Action, control: Element): boolean => {
  const after = action.focusAfter;

  return (
    after !== null &&
    after !== action.focusBefore &&
    after.localName !== "body" &&
    after.localName !== "html" &&
    !control.contains(after)
  );
};

const hasEffect = (action: Action, control: Element): boolean => {
  if (action.noisy) {
    return false;
  }

  if (action.routed || focusEffect(action, control)) {
    return true;
  }

  if (!isPrompt(action)) {
    return false;
  }

  return (
    action.added.some((el) => !control.contains(el) && !isTooltip(el)) ||
    [...action.removed].some(
      ([el, from]) => !control.contains(from) && !isTooltip(el)
    ) ||
    action.texts.some(
      (el) => !control.contains(el) && !closestOf(el, TOOLTIP)
    ) ||
    attributeEffect(action, control)
  );
};

const popupOpen = (doc: Document, target: Element): boolean => {
  for (const el of DOC.querySelectorAll(doc, POPUPS)) {
    if (!el.contains(target) && el.checkVisibility(VISIBLE)) {
      return true;
    }
  }

  try {
    for (const el of DOC.querySelectorAll(doc, ":popover-open")) {
      if (!el.contains(target)) {
        return true;
      }
    }
  } catch {
    return false;
  }

  return false;
};

export { hasEffect, isStill, popupOpen, roleOf };
