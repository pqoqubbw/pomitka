import { NAME_PROHIBITED, explicitRole, implicitRole } from "../core/aria";
import { isFocusable } from "../core/dom";
import { hasAttrOf } from "../core/el";
import type { Finding, Fix, Issue, Rule } from "../types";

const PRESENTATIONAL = new Set(["none", "presentation"]);

const check = (el: Element): Finding | null => {
  if (!hasAttrOf(el, "aria-label") && !hasAttrOf(el, "aria-labelledby")) {
    return null;
  }

  const role = explicitRole(el);
  const effective =
    role === null || PRESENTATIONAL.has(role) ? implicitRole(el) : role;
  const generic = el.localName === "div" || el.localName === "span";

  if (
    (!generic && role === null) ||
    !NAME_PROHIBITED.has(effective) ||
    isFocusable(el)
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
