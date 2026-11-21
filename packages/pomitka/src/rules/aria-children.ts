import { explicitRole, roleOf } from "../core/aria";
import { describe, isFocusable, isRendered, tagOf } from "../core/dom";
import { attrOf, closestOf, hasAttrOf } from "../core/el";
import { isOwned } from "../core/scope";
import type {
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
  Tier,
} from "../types";

type Wrong = { role: string; tier: Tier; reason?: string };

const RULE_ID = "aria-children";

const MENU_CHILDREN = [
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "group",
  "separator",
];

const ALLOWED: ReadonlyMap<string, readonly string[]> = new Map([
  ["feed", ["article"]],
  ["grid", ["row", "rowgroup", "caption"]],
  ["list", ["listitem"]],
  ["listbox", ["option", "group"]],
  ["menu", MENU_CHILDREN],
  ["menubar", MENU_CHILDREN],
  ["row", ["cell", "columnheader", "gridcell", "rowheader"]],
  ["rowgroup", ["row"]],
  ["table", ["row", "rowgroup", "caption"]],
  ["tablist", ["tab"]],
  ["tree", ["treeitem", "group"]],
  ["treegrid", ["row", "rowgroup", "caption"]],
]);

const GROUP_ITEMS: ReadonlyMap<string, readonly string[]> = new Map([
  ["listbox", ["option"]],
  ["menu", MENU_CHILDREN],
  ["menubar", MENU_CHILDREN],
  ["tree", ["treeitem", "group"]],
]);

const TEXT_CONTAINERS: ReadonlySet<string> = new Set([
  "grid",
  "list",
  "row",
  "rowgroup",
  "table",
  "tablist",
  "tree",
  "treegrid",
]);

const NATIVE_OPTIONS = new Set(["option", "optgroup"]);

const TEXT_REASON =
  "text sits in it outside any item, so screen readers may skip it or count it wrong";

const SELECT_REASON =
  "a select with another role still holds native options, and browsers differ in how they expose them";

const NON_SPACE = /\S/u;

const TEXT_FINDING: Wrong = {
  reason: TEXT_REASON,
  role: "text",
  tier: "review",
};

const STRUCTURAL = new Set([
  "listitem",
  "tab",
  "treeitem",
  "option",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "row",
  "cell",
  "gridcell",
  "columnheader",
  "rowheader",
]);

const INTERACTIVE = new Set([
  "link",
  "button",
  "checkbox",
  "radio",
  "switch",
  "textbox",
  "searchbox",
  "combobox",
]);

const TRANSPARENT = new Set(["", "generic", "none", "presentation"]);

const SKIPPED = new Set([
  "script",
  "template",
  "style",
  "slot",
  "col",
  "colgroup",
]);

const isContents = (el: Element): boolean =>
  getComputedStyle(el).display === "contents";

const isNativeOption = (el: Element): boolean =>
  NATIVE_OPTIONS.has(el.localName) && closestOf(el, "select") !== null;

const isHidden = (el: Element): boolean =>
  attrOf(el, "aria-hidden")?.trim().toLowerCase() === "true" ||
  (isNativeOption(el)
    ? hasAttrOf(el, "hidden")
    : !(isRendered(el) || isContents(el)));

const hasOwnText = (el: Element): boolean => {
  for (let node = el.firstChild; node; node = node.nextSibling) {
    if (
      node.nodeType === Node.TEXT_NODE &&
      NON_SPACE.test(node.nodeValue ?? "")
    ) {
      return true;
    }
  }

  return false;
};

const ownedOf = (container: Element, ctx: RuleContext): Element[] => {
  const ids = (attrOf(container, "aria-owns") ?? "")
    .split(/\s+/u)
    .filter(Boolean);
  const owned = ids.flatMap((id) => {
    const target = ctx.byId(container, id);

    return target && !target.contains(container) ? [target] : [];
  });

  return [...[...container.children].filter((el) => !isOwned(el)), ...owned];
};

const judge = (child: Element, role: string, throughLi: boolean): Wrong => {
  const strong =
    STRUCTURAL.has(role) || (INTERACTIVE.has(role) && isFocusable(child));

  if (strong && !throughLi) {
    return { role, tier: "certain" };
  }

  return {
    reason: throughLi
      ? "it sits inside an li, which may not expose a list item role here"
      : `role ${role} is not allowed here, but its effect on screen readers varies`,
    role,
    tier: "review",
  };
};

const skippedChild = (child: Element, found: Wrong[]): boolean => {
  if (SKIPPED.has(child.localName) || isHidden(child)) {
    return true;
  }

  if (!tagOf(child).includes("-")) {
    return false;
  }

  found.push({
    reason: "a custom element may expose its own role",
    role: child.localName,
    tier: "review",
  });

  return true;
};

const groupItems = (
  role: string,
  container: string
): readonly string[] | undefined =>
  role === "group" ? GROUP_ITEMS.get(container) : undefined;

const textInside = (el: Element, container: string): boolean =>
  TEXT_CONTAINERS.has(container) && hasOwnText(el);

const walk = (
  nodes: readonly Element[],
  allowed: readonly string[],
  container: string,
  throughLi: boolean,
  found: Wrong[]
): boolean => {
  let matched = false;

  for (const child of nodes) {
    if (skippedChild(child, found)) {
      continue;
    }

    const explicit = explicitRole(child);
    const isBareLi = child.localName === "li" && explicit === null;

    if (isBareLi && container === "list") {
      continue;
    }

    const role = isBareLi ? "" : roleOf(child);

    if (allowed.includes(role)) {
      matched = true;

      const items = groupItems(role, container);

      if (items !== undefined) {
        walk([...child.children], items, container, throughLi, found);
      }

      continue;
    }

    if (TRANSPARENT.has(role)) {
      const before = found.length;

      if (!isBareLi && textInside(child, container)) {
        found.push(TEXT_FINDING);
      }

      const inner = walk(
        [...child.children],
        allowed,
        container,
        throughLi || isBareLi,
        found
      );

      matched ||= inner;

      if (
        isBareLi &&
        !inner &&
        found.length === before &&
        child.textContent?.trim()
      ) {
        found.push({
          reason:
            "an li outside a list has no list item role, it may be a heading or a divider",
          role: "li",
          tier: "review",
        });
      }

      continue;
    }

    if (isNativeOption(child)) {
      found.push({ reason: SELECT_REASON, role, tier: "review" });

      continue;
    }

    found.push(judge(child, role, throughLi));
  }

  return matched;
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  const role = explicitRole(el);
  const allowed = role === null ? undefined : ALLOWED.get(role);

  if (
    role === null ||
    allowed === undefined ||
    closestOf(el, '[aria-busy="true" i]') !== null ||
    closestOf(el, '[aria-hidden="true" i]') !== null ||
    !isRendered(el)
  ) {
    return null;
  }

  const found: Wrong[] = [];

  if (textInside(el, role)) {
    found.push(TEXT_FINDING);
  }

  walk(ownedOf(el, ctx), allowed, role, false, found);

  const worst = found.find((item) => item.tier === "certain") ?? found[0];

  if (worst === undefined) {
    return null;
  }

  const data = {
    allowed: allowed.join(", "),
    child: worst.role,
    role,
  };

  return worst.tier === "certain"
    ? { data, rule: RULE_ID, tier: "certain" }
    : {
        data,
        reason: worst.reason ?? "",
        rule: RULE_ID,
        tier: "review",
      };
};

const headline = (issue: Issue): string =>
  `role ${issue.data?.role} holds a ${issue.data?.child} it does not allow`;

const value = (issue: Issue): string => String(issue.data?.child);

const fix = (issue: Issue): Fix => {
  const [first = ""] = String(issue.data?.allowed).split(", ");

  return {
    code: `role="${first}"`,
    text: `give each child of ${issue.data?.role} an allowed role, or move other content outside it`,
  };
};

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["container", `role="${issue.data?.role}"`],
    ["holds", String(issue.data?.child)],
    ["allows", String(issue.data?.allowed)],
    ["where", describe(issue.el)],
  ],
});

const ariaChildren: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "aria",
    gate: { attrs: ["role"] },
    help: "screen readers count and announce the items of this role. other children break the count or are skipped.",
    id: RULE_ID,
    label: "aria children",
    level: "a",
    local: true,
    source: "WAI-ARIA 1.2",
    tier: "certain",
    title: "role holds children it does not allow",
    wcag: "1.3.1",
  },
  scope: "element",
  value,
};

export { ariaChildren };
