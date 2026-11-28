import { styleOf } from "../core/dom";
import { attrOf, hasAttrOf, matchesOf } from "../core/el";
import type { CardCopy, Finding, Fix, Issue, Rule } from "../types";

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

const offBy = (el: Element): "disabled" | "aria" | null => {
  if (el.namespaceURI !== XHTML) {
    return null;
  }

  if (CONTROLS.has(el.localName) && matchesOf(el, ":disabled")) {
    return "disabled";
  }

  return (attrOf(el, "aria-disabled") ?? "").trim().toLowerCase() === "true" &&
    isAriaControl(el)
    ? "aria"
    : null;
};

const check = (el: Element): Finding | null => {
  const style = styleOf(el);

  const via =
    style.cursor !== "pointer" || style.pointerEvents === "none"
      ? null
      : offBy(el);

  return via === null
    ? null
    : { data: { via }, rule: RULE_ID, tier: "improve" };
};

const headline = (): string => "disabled but shows a pointer cursor";

const value = (): string => "pointer cursor";

const fix = (): Fix => ({
  code: "cursor: default;",
  text: 'drop the pointer while the control is disabled, for example with :disabled or [aria-disabled="true"]',
});

const card = (issue: Issue): CardCopy => ({
  line: "Dropped while it can't be used",
  sheet: [
    { kind: "code", sign: "-", text: "cursor: pointer;" },
    { kind: "code", sign: "+", text: "cursor: default;" },
    {
      kind: "note",
      text:
        issue.data?.via === "aria"
          ? 'on [aria-disabled="true"]'
          : "on :disabled",
    },
  ],
});

const cursorDisabled: Rule = {
  card,
  check,
  fix,
  headline,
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
