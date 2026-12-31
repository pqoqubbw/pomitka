import { DOC } from "../core/doc";
import { styleOf, STYLE_VISIBLE } from "../core/dom";
import { attrOf, checkVisibilityOf, closestOf, matchesOf } from "../core/el";
import type { Action } from "./action";

const PROMPT_MS = 150;

const GENERIC_ROLES: ReadonlySet<string> = new Set([
  "",
  "generic",
  "none",
  "presentation",
]);

const DRAG = /drag|sortable|handle|resiz|grip|reorder/iu;

const DRAG_CURSOR = /grab|move|resize|crosshair/u;

const SPLIT = /\s+/u;

const STATE_ATTRIBUTES = new Set([
  "aria-checked",
  "aria-expanded",
  "aria-pressed",
  "aria-selected",
]);

const INTERACTION_ATTRIBUTE =
  /^data-(?:hover|hovered|focus|focused|focus-visible|focus-within|active|pressed|press|highlighted|headlessui-state)$/u;

const MODALITY =
  /focus-visible|focus-ring|modality|tabbing|keyboard-nav|using-(?:mouse|keyboard)|is-keyboard|user-is/iu;

const POPUPS =
  '[role~="dialog"], [role~="alertdialog"], [role~="tooltip"], dialog[open], [aria-expanded="true" i][aria-haspopup]:not([aria-haspopup="false" i]), [role~="combobox"][aria-expanded="true" i]';

const TOOLTIP = '[role~="tooltip"]';

const roleOf = (el: Element): string =>
  (attrOf(el, "role") ?? "").trim().split(SPLIT)[0] ?? "";

const isDragHandle = (el: Element): boolean =>
  attrOf(el, "draggable") === "true" ||
  DRAG_CURSOR.test(styleOf(el).cursor) ||
  DRAG.test(attrOf(el, "aria-roledescription") ?? "") ||
  DRAG.test(attrOf(el, "class") ?? "") ||
  [...el.attributes].some((attr) => DRAG.test(attr.name));

const isModality = (el: Element, name: string, old: string | null): boolean => {
  if (INTERACTION_ATTRIBUTE.test(name) || MODALITY.test(name)) {
    return true;
  }

  if (name !== "class") {
    return false;
  }

  const before = new Set((old ?? "").split(SPLIT).filter(Boolean));
  const after = new Set(
    (attrOf(el, "class") ?? "").split(SPLIT).filter(Boolean)
  );
  const changed = [
    ...[...before].filter((token) => !after.has(token)),
    ...[...after].filter((token) => !before.has(token)),
  ];

  return changed.length > 0 && changed.every((token) => MODALITY.test(token));
};

const attributesStill = (action: Action): boolean =>
  [...action.attributes].every(([el, names]) =>
    [...names].every(([name, old]) => isModality(el, name, old))
  );

const isStill = (action: Action): boolean =>
  !action.noisy &&
  !action.routed &&
  action.added.length === 0 &&
  action.removed.size === 0 &&
  action.texts.length === 0 &&
  attributesStill(action) &&
  action.focusAfter === action.focusBefore;

const isPrompt = (action: Action): boolean =>
  action.changes.some((at) =>
    action.times.some((from) => at >= from && at - from <= PROMPT_MS)
  );

const isTooltip = (el: Element): boolean =>
  matchesOf(el, TOOLTIP) || el.querySelector(TOOLTIP) !== null;

const attributeEffect = (action: Action, control: Element): boolean => {
  for (const [el, names] of action.attributes) {
    for (const [name, old] of names) {
      if (isModality(el, name, old) || closestOf(el, TOOLTIP)) {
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
    if (!el.contains(target) && checkVisibilityOf(el, STYLE_VISIBLE)) {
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

export { GENERIC_ROLES, hasEffect, isDragHandle, isStill, popupOpen, roleOf };
