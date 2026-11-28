import { explicitRole, roleOf } from "../core/aria";
import { describe, isAriaHidden, tagOf } from "../core/dom";
import { attrOf, hasAttrOf, upOf } from "../core/el";
import { isOwned } from "../core/scope";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "aria-parent";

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

const EXPOSING_ATTRS = [
  "aria-live",
  "aria-atomic",
  "aria-relevant",
  "aria-describedby",
  "aria-details",
  "aria-roledescription",
  "aria-keyshortcuts",
];

const EXPOSED_REASON =
  "a wrapper with global aria attributes sits between them, and browsers may expose it as the parent";

const exposes = (node: Element): boolean =>
  EXPOSING_ATTRS.some((name) => hasAttrOf(node, name));

const isSlotted = (node: Element): boolean =>
  "assignedSlot" in node && node.assignedSlot !== null;

const GROUP_CONTEXTS: ReadonlyMap<string, readonly string[]> = new Map([
  ["menuitem", ["menu", "menubar"]],
  ["menuitemcheckbox", ["menu", "menubar"]],
  ["menuitemradio", ["menu", "menubar"]],
  ["option", ["listbox"]],
]);

const GROUP_REASON =
  "its group sits in no menu or listbox. ARIA 1.2 lists group alone, the ARIA 1.3 draft asks for group inside a menu or listbox";

const isTransparent = (node: Element): boolean =>
  TRANSPARENT.has(roleOf(node)) ||
  (node.localName === "li" && explicitRole(node) === null);

const contextOf = (group: Element): string => {
  for (let node = upOf(group); node !== null; node = upOf(node)) {
    if (
      tagOf(node).includes("-") ||
      OPAQUE_TAGS.has(node.localName) ||
      attrOf(node, "aria-busy")?.toLowerCase() === "true" ||
      isSlotted(node) ||
      isOwned(node)
    ) {
      return "";
    }

    if (!isTransparent(node)) {
      return roleOf(node);
    }
  }

  return "none";
};

const outsideGroupContext = (role: string, group: Element): boolean => {
  const contexts = GROUP_CONTEXTS.get(role);

  if (contexts === undefined || isOwned(group)) {
    return false;
  }

  const context = contextOf(group);

  return context !== "" && context !== "group" && !contexts.includes(context);
};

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

  let exposed = false;

  for (let node = upOf(el); node !== null; node = upOf(node)) {
    if (
      tagOf(node).includes("-") ||
      OPAQUE_TAGS.has(node.localName) ||
      attrOf(node, "aria-busy")?.toLowerCase() === "true" ||
      isSlotted(node)
    ) {
      return null;
    }

    if (isTransparent(node)) {
      if (isOwned(node)) {
        return null;
      }

      exposed ||= exposes(node);

      continue;
    }

    const found = roleOf(node);
    const data = { found, required: required.join(" or "), role };

    if (!required.includes(found)) {
      return { data, rule: RULE_ID, tier: "certain" };
    }

    if (found === "group" && outsideGroupContext(role, node)) {
      return {
        data,
        reason: GROUP_REASON,
        rule: RULE_ID,
        source: "ARIA 1.3 ED",
        tier: "review",
      };
    }

    return exposed
      ? { data, reason: EXPOSED_REASON, rule: RULE_ID, tier: "review" }
      : null;
  }

  return {
    data: { found: "none", required: required.join(" or "), role },
    rule: RULE_ID,
    tier: "certain",
  };
};

const requiredOf = (issue: Issue): string[] =>
  String(issue.data?.required).split(" or ");

const parentOf = (issue: Issue): string => {
  const [first = ""] = requiredOf(issue);

  return first;
};

const isGroupCase = (issue: Issue): boolean =>
  issue.tier === "review" && issue.source === "ARIA 1.3 ED";

const missingOf = (issue: Issue): string => {
  const [first = "", second = "", ...rest] = requiredOf(issue);

  if (second === "") {
    return `no ${first} parent`;
  }

  return rest.length === 0
    ? `no ${first} or ${second} parent`
    : `no ${first}, ${second} or other allowed parent`;
};

const headline = (issue: Issue): string => {
  if (isGroupCase(issue)) {
    return "group sits in no menu or listbox";
  }

  return issue.tier === "review"
    ? `a wrapper may hide the ${issue.data?.found} parent`
    : missingOf(issue);
};

const card = (issue: Issue): CardCopy => {
  if (isGroupCase(issue)) {
    return {
      line: "The ARIA 1.3 draft asks for one",
      sheet: [
        { kind: "code", sign: "+", text: '<div role="menu">' },
        { kind: "note", text: "or listbox, around the group" },
      ],
    };
  }

  if (issue.tier === "review") {
    return {
      line: "Its ARIA attributes may expose it",
      sheet: [{ kind: "note", text: "move them off the wrapper" }],
    };
  }

  const [first = "", ...rest] = requiredOf(issue);
  const found = String(issue.data?.found);

  return {
    line:
      found === "none"
        ? "Nothing around it has a role"
        : `The nearest role around it is ${found}`,
    sheet: [
      { kind: "code", sign: "+", text: `<div role="${first}">` },
      {
        kind: "note",
        text:
          rest.length === 0
            ? `wrap every ${issue.data?.role} in it`
            : `or ${rest.join(", ")}`,
      },
    ],
  };
};

const value = (issue: Issue): string => `no ${parentOf(issue)}`;

const fix = (issue: Issue): Fix => {
  const first = parentOf(issue);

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
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Parent?",
    family: "aria",
    gate: { attrs: ["role"] },
    help: "this role only works inside a specific parent role.",
    id: RULE_ID,
    inputs: "dom",
    label: "aria parent",
    level: "a",
    local: true,
    source: "WAI-ARIA 1.2",
    tier: "certain",
    title: "role is missing its required parent",
    wcag: "1.3.1",
  },
  scope: "element",
  value,
};

export { requiredParent };
