import { styleOf } from "../core/dom";
import { attrOf, closestOf, hasAttrOf, matchesOf } from "../core/el";
import { replaced } from "../core/sheet";
import type { CardCopy, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = ["cursor", "link"].join("-");

const XHTML = "http://www.w3.org/1999/xhtml";

const PLAIN = new Set(["default", "text"]);

const isCurrent = (el: Element): boolean => {
  const current = attrOf(el, "aria-current");

  return current !== null && current.trim().toLowerCase() !== "false";
};

const TOGGLE_ATTRS = [
  "aria-expanded",
  "aria-controls",
  "data-toggle",
  "data-bs-toggle",
];

const isToggle = (el: Element): boolean =>
  TOGGLE_ATTRS.some((attr) => hasAttrOf(el, attr));

const hasOtherRole = (el: Element): boolean => {
  const role = (attrOf(el, "role") ?? "").trim().toLowerCase();

  return role !== "" && role !== "link";
};

const isEditable = (el: Element): boolean => {
  if (matchesOf(el, ":read-write")) {
    return true;
  }

  const host = closestOf(el, "[contenteditable]");

  return (
    host !== null &&
    (attrOf(host, "contenteditable") ?? "").trim().toLowerCase() !== "false"
  );
};

const check = (el: Element): Finding | null => {
  if (
    el.localName !== "a" ||
    el.namespaceURI !== XHTML ||
    !hasAttrOf(el, "href")
  ) {
    return null;
  }

  const style = styleOf(el);
  const { cursor } = style;

  if (
    !PLAIN.has(cursor) ||
    style.pointerEvents === "none" ||
    isCurrent(el) ||
    isToggle(el) ||
    hasOtherRole(el) ||
    closestOf(el, '[aria-disabled="true" i]') !== null ||
    isEditable(el)
  ) {
    return null;
  }

  return { data: { cursor }, rule: RULE_ID, tier: "improve" };
};

const headline = (): string => "no pointer cursor";

const value = (): string => "no pointer";

const card = (issue: Issue): CardCopy => ({
  line: "Now reads as something to click",
  sheet: replaced(`cursor: ${issue.data?.cursor};`, "cursor: pointer;"),
});

const fix = (): Fix => ({
  code: "cursor: pointer;",
  text: "give the link the pointer cursor so it reads as something to click",
});

const cursorLink: Rule = {
  card,
  check,
  fix,
  headline,
  meta: {
    family: "improve-pointer",
    gate: { tags: ["a"] },
    help: "the cursor on this link is not a pointer, so it reads as plain text.",
    id: RULE_ID,
    label: "link cursor",
    level: "aa",
    local: true,
    source: "platform guideline",
    tier: "improve",
    title: "link has the wrong cursor",
    wcag: "",
  },
  scope: "element",
  value,
};

export { cursorLink };
