import {
  NAME_FROM_CONTENT,
  NAME_PROHIBITED,
  explicitRole,
  implicitRole,
  roleOf,
} from "../core/aria";
import { isFocusable } from "../core/dom";
import { attrOf, parentOf } from "../core/el";
import type { Finding, Fix, Issue, Rule } from "../types";

const PRESENTATIONAL = new Set(["none", "presentation"]);

const PHRASE_ROLES: ReadonlyMap<string, string> = new Map([
  ["caption", "caption"],
  ["code", "code"],
  ["del", "deletion"],
  ["em", "emphasis"],
  ["ins", "insertion"],
  ["p", "paragraph"],
  ["strong", "strong"],
  ["sub", "subscript"],
  ["sup", "superscript"],
]);

const LANDMARK_TAGS = new Set(["header", "footer", "section"]);

const DRAFT_TAGS: ReadonlySet<string> = new Set(["dfn", "dt", "mark", "time"]);

const HTML_NS = "http://www.w3.org/1999/xhtml";

const filled = (el: Element, attribute: string): boolean =>
  (attrOf(el, attribute)?.trim() ?? "") !== "";

const implicitOf = (el: Element): string | null => {
  if (
    el.namespaceURI !== HTML_NS ||
    LANDMARK_TAGS.has(el.localName) ||
    DRAFT_TAGS.has(el.localName)
  ) {
    return null;
  }

  const role = PHRASE_ROLES.get(el.localName) ?? implicitRole(el);

  return PRESENTATIONAL.has(role) ? null : role;
};

const WIDGET_ROLES = new Set([
  "button",
  "checkbox",
  "combobox",
  "gridcell",
  "link",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "option",
  "radio",
  "searchbox",
  "slider",
  "spinbutton",
  "switch",
  "tab",
  "textbox",
  "treeitem",
]);

const insideNamedContent = (el: Element): boolean => {
  for (let node = parentOf(el); node; node = parentOf(node)) {
    const role = roleOf(node);

    if (WIDGET_ROLES.has(role) || NAME_FROM_CONTENT.has(role)) {
      return true;
    }
  }

  return false;
};

const check = (el: Element): Finding | null => {
  if (!filled(el, "aria-label") && !filled(el, "aria-labelledby")) {
    return null;
  }

  const role = explicitRole(el);
  const effective =
    role === null || PRESENTATIONAL.has(role) ? implicitOf(el) : role;

  if (
    effective === null ||
    !NAME_PROHIBITED.has(effective) ||
    isFocusable(el) ||
    el.localName.includes("-") ||
    insideNamedContent(el)
  ) {
    return null;
  }

  return {
    data: { role: effective },
    rule: "aria-prohibited",
    tier: "certain",
  };
};

const headline = (issue: Issue): string =>
  `aria-label is ignored on ${issue.data?.role}`;

const fix = (): Fix => ({
  text: "move the label to a control, or give the element a role",
});

const ariaProhibited: Rule = {
  check,
  fix,
  headline,
  meta: {
    family: "aria",
    gate: { attrs: ["aria-label", "aria-labelledby"] },
    help: "generic elements cannot be named. move the label to a control or give the element a role.",
    id: "aria-prohibited",
    label: "label ignored",
    level: "a",
    local: true,
    shadow: true,
    title: "aria-label is not allowed on this element",
    wcag: "4.1.2",
  },
  scope: "element",
};

export { ariaProhibited };
