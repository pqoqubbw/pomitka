import { styleOf } from "../core/dom";
import { attrOf, hasAttrOf, matchesOf } from "../core/el";
import type { Finding, Fix, Rule } from "../types";

const RULE_ID = ["cursor", "disabled"].join("-");

const XHTML = "http://www.w3.org/1999/xhtml";

const CONTROLS = new Set(["button", "input", "select", "textarea"]);

const ARIA_ROLES = new Set(["button", "link"]);

const isAriaControl = (el: Element): boolean => {
  const [role = ""] = (attrOf(el, "role") ?? "")
    .trim()
    .toLowerCase()
    .split(/\s+/u);

  if (role !== "") {
    return ARIA_ROLES.has(role);
  }

  return (
    el.localName === "button" || (el.localName === "a" && hasAttrOf(el, "href"))
  );
};

const isOff = (el: Element): boolean => {
  if (el.namespaceURI !== XHTML) {
    return false;
  }

  if (CONTROLS.has(el.localName) && matchesOf(el, ":disabled")) {
    return true;
  }

  return (
    (attrOf(el, "aria-disabled") ?? "").trim().toLowerCase() === "true" &&
    isAriaControl(el)
  );
};

const check = (el: Element): Finding | null => {
  const style = styleOf(el);

  if (
    style.cursor !== "pointer" ||
    style.pointerEvents === "none" ||
    !isOff(el)
  ) {
    return null;
  }

  return { rule: RULE_ID, tier: "improve" };
};

const value = (): string => "pointer cursor";

const fix = (): Fix => ({
  code: "cursor: default;",
  text: 'drop the pointer while the control is disabled, for example with :disabled or [aria-disabled="true"]',
});

const cursorDisabled: Rule = {
  check,
  fix,
  meta: {
    family: "improve-pointer",
    gate: { attrs: ["aria-disabled"], tags: [...CONTROLS] },
    help: "the pointer promises a click that does nothing.",
    id: RULE_ID,
    label: "disabled cursor",
    level: "aa",
    local: true,
    source: "platform guideline",
    tier: "improve",
    title: "disabled control shows a pointer",
    wcag: "",
  },
  scope: "element",
  value,
};

export { cursorDisabled };
