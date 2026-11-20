import { explicitRole, roleOf } from "../core/aria";
import { describe, isAriaHidden, tagOf } from "../core/dom";
import { attrOf, parentOf } from "../core/el";
import { isOwned } from "../core/scope";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const CONTEXTS: ReadonlyMap<string, readonly string[]> = new Map([
  ["cell", ["row"]],
  ["columnheader", ["row"]],
  ["gridcell", ["row"]],
  ["listitem", ["list", "directory"]],
  ["menuitem", ["menu", "menubar", "group"]],
  ["menuitemcheckbox", ["menu", "menubar", "group"]],
  ["menuitemradio", ["menu", "menubar", "group"]],
  ["option", ["listbox", "group"]],
  ["row", ["table", "grid", "treegrid", "rowgroup"]],
  ["rowgroup", ["table", "grid", "treegrid"]],
  ["rowheader", ["row"]],
  ["tab", ["tablist"]],
  ["treeitem", ["tree", "group"]],
]);

const TRANSPARENT = new Set(["", "generic", "none", "presentation"]);

const OPAQUE_TAGS = new Set(["select", "datalist"]);

const isTransparent = (node: Element): boolean =>
  TRANSPARENT.has(roleOf(node)) ||
  (node.localName === "li" && explicitRole(node) === null);

const check = (el: Element): Finding | null => {
  const role = explicitRole(el);
  const required = role === null ? undefined : CONTEXTS.get(role);

  if (
    role === null ||
    required === undefined ||
    el.assignedSlot !== null ||
    isOwned(el) ||
    isAriaHidden(el)
  ) {
    return null;
  }

  let last = el;

  for (let node = parentOf(el); node !== null; node = parentOf(node)) {
    if (
      tagOf(node).includes("-") ||
      OPAQUE_TAGS.has(node.localName) ||
      attrOf(node, "aria-busy") === "true"
    ) {
      return null;
    }

    last = node;

    if (isTransparent(node)) {
      if (isOwned(node)) {
        return null;
      }

      continue;
    }

    const found = roleOf(node);

    return required.includes(found)
      ? null
      : {
          data: { found, required: required.join(" or "), role },
          rule: "aria-parent",
          tier: "certain",
        };
  }

  if (last.parentNode instanceof ShadowRoot) {
    return null;
  }

  return {
    data: { found: "none", required: required.join(" or "), role },
    rule: "aria-parent",
    tier: "certain",
  };
};

const headline = (issue: Issue): string =>
  `role ${issue.data?.role} needs a ${issue.data?.required} parent`;

const value = (issue: Issue): string => String(issue.data?.role);

const fix = (issue: Issue): Fix => {
  const [first = ""] = String(issue.data?.required).split(" or ");

  return {
    code: `role="${first}"`,
    text: "wrap it in an element with the parent role, or own it with aria-owns",
  };
};

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["has", `role="${issue.data?.role}"`],
    ["nearest parent", String(issue.data?.found)],
    ["needs", String(issue.data?.required)],
    ["where", describe(issue.el)],
  ],
});

const requiredParent: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "aria",
    gate: { attrs: ["role"] },
    help: "this role only works inside a specific parent role.",
    id: "aria-parent",
    inputs: "dom",
    label: "aria parent",
    level: "a",
    local: true,
    title: "role is missing its required parent",
    wcag: "1.3.1",
  },
  scope: "element",
  value,
};

export { requiredParent };
