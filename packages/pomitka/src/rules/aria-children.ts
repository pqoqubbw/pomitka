import { explicitRole, roleOf } from "../core/aria";
import {
  describe,
  hasOwnText,
  isFocusable,
  isRendered,
  tagOf,
  isContents,
} from "../core/dom";
import { attrOf, closestOf, hasAttrOf, matchesOf, nodeAfter } from "../core/el";
import { tokensOf } from "../core/ids";
import { TRANSPARENT_ROLES } from "../core/keywords";
import { isOwned } from "../core/scope";
import { code, note } from "../core/sheet";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
  Tier,
} from "../types";

type Wrong = {
  role: string;
  tier: Tier;
  reason?: string;
  tag?: string;
  text?: string;
};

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

const CUSTOM_REASON = "a custom element may expose its own role";

const THROUGH_LI_REASON =
  "it sits inside an li, which may not expose a list item role here";

const BARE_LI_REASON =
  "an li outside a list has no list item role, it may be a heading or a divider";

const EXTRA_REASON =
  "it sits beside items this role allows, and ARIA 1.2 only asks for at least one of them";

const ACTION_REASON =
  "it is an action of an item through aria-actions, which the ARIA 1.3 draft allows here and ARIA 1.2 does not";

const MAX_TEXT = 24;

const SPACES = /\s+/gu;

const LIST_TAGS = new Set(["ol", "ul", "menu"]);

const LINES: ReadonlyMap<string, string> = new Map([
  [TEXT_REASON, "Screen readers may skip loose text"],
  [SELECT_REASON, "Browsers expose its options differently"],
  [CUSTOM_REASON, "It may set its own role inside"],
  [THROUGH_LI_REASON, "An li in between may hide its role"],
  [BARE_LI_REASON, "It may be a heading or a divider"],
  [EXTRA_REASON, "Screen readers may count it as an item or skip it"],
  [ACTION_REASON, "Only the ARIA 1.3 draft allows item actions here"],
]);

const looseText = (el: Element): string => {
  for (let node = el.firstChild; node; node = nodeAfter(node)) {
    const text =
      node.nodeType === Node.TEXT_NODE
        ? (node.nodeValue ?? "").replace(SPACES, " ").trim()
        : "";

    if (text !== "") {
      return text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT - 1)}…` : text;
    }
  }

  return "";
};

const textFinding = (el: Element): Wrong => ({
  reason: TEXT_REASON,
  role: "text",
  text: looseText(el),
  tier: "review",
});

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

const SKIPPED = new Set([
  "script",
  "template",
  "style",
  "slot",
  "col",
  "colgroup",
]);

const isNativeOption = (el: Element): boolean =>
  NATIVE_OPTIONS.has(el.localName) && closestOf(el, "select") !== null;

const isHidden = (el: Element): boolean =>
  attrOf(el, "aria-hidden")?.trim().toLowerCase() === "true" ||
  (isNativeOption(el)
    ? hasAttrOf(el, "hidden")
    : !(isRendered(el) || isContents(el)));

const ownedOf = (container: Element, ctx: RuleContext): Element[] => {
  const owned = tokensOf(container, "aria-owns").flatMap((id) => {
    const target = ctx.byId(container, id);

    return target && !target.contains(container) ? [target] : [];
  });

  return [...[...container.children].filter((el) => !isOwned(el)), ...owned];
};

const judge = (
  child: Element,
  role: string,
  throughLi: boolean,
  actions: ReadonlySet<Element>
): Wrong => {
  if (actions.has(child)) {
    return { reason: ACTION_REASON, role, tier: "review" };
  }

  const strong =
    STRUCTURAL.has(role) || (INTERACTIVE.has(role) && isFocusable(child));

  if (strong && !throughLi) {
    return { role, tag: child.localName, tier: "certain" };
  }

  return {
    reason: throughLi
      ? THROUGH_LI_REASON
      : `role ${role} is not allowed here, but its effect on screen readers varies`,
    role,
    tag: child.localName,
    tier: "review",
  };
};

const bareLi = (child: Element): boolean =>
  child.localName === "li" && explicitRole(child) === null;

const skippedChild = (child: Element, container: string): boolean =>
  SKIPPED.has(child.localName) ||
  isHidden(child) ||
  (container === "list" && bareLi(child));

const ownsRole = (child: Element): boolean =>
  tagOf(child).includes("-") && explicitRole(child) === null;

const groupItems = (
  role: string,
  container: string
): readonly string[] | undefined =>
  role === "group" ? GROUP_ITEMS.get(container) : undefined;

const textInside = (el: Element, container: string): boolean =>
  TEXT_CONTAINERS.has(container) && hasOwnText(el);

const actionsIn = (
  container: Element,
  ctx: RuleContext
): ReadonlySet<Element> => {
  const actions = new Set<Element>();

  for (const item of container.querySelectorAll("[aria-actions]")) {
    for (const id of tokensOf(item, "aria-actions")) {
      const action = ctx.byId(item, id);

      if (action) {
        actions.add(action);

        for (const controlled of tokensOf(action, "aria-controls")) {
          const popup = ctx.byId(action, controlled);

          if (popup) {
            actions.add(popup);
          }
        }
      }
    }
  }

  return actions;
};

const hasWords = (el: Element): boolean => (el.textContent ?? "").trim() !== "";

const throughShell = (
  child: Element,
  container: string,
  found: Wrong[],
  into: (inside: Wrong[]) => boolean
): boolean => {
  const inside: Wrong[] = [];
  const holds =
    !matchesOf(child, ":defined") &&
    !textInside(child, container) &&
    into(inside) &&
    inside.length === 0;

  if (!holds) {
    found.push({
      reason: CUSTOM_REASON,
      role: child.localName,
      tier: "review",
    });
  }

  return holds;
};

const walk = (
  nodes: readonly Element[],
  allowed: readonly string[],
  container: string,
  throughLi: boolean,
  found: Wrong[],
  actions: ReadonlySet<Element>
): boolean => {
  let matched = false;

  for (const child of nodes) {
    if (skippedChild(child, container)) {
      continue;
    }

    if (ownsRole(child)) {
      const holds = throughShell(child, container, found, (inside) =>
        walk(
          [...child.children],
          allowed,
          container,
          throughLi,
          inside,
          actions
        )
      );

      matched ||= holds;

      continue;
    }

    const isBareLi = bareLi(child);
    const role = isBareLi ? "" : roleOf(child);

    if (allowed.includes(role)) {
      matched = true;

      const items = groupItems(role, container);

      if (items !== undefined) {
        walk([...child.children], items, container, throughLi, found, actions);
      }

      continue;
    }

    if (TRANSPARENT_ROLES.has(role)) {
      const before = found.length;

      if (!isBareLi && textInside(child, container)) {
        found.push(textFinding(child));
      }

      const inner = walk(
        [...child.children],
        allowed,
        container,
        throughLi || isBareLi,
        found,
        actions
      );

      matched ||= inner;

      if (isBareLi && !inner && found.length === before && hasWords(child)) {
        found.push({
          reason: BARE_LI_REASON,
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

    found.push(judge(child, role, throughLi, actions));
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
    found.push(textFinding(el));
  }

  const matched = walk(
    ownedOf(el, ctx),
    allowed,
    role,
    false,
    found,
    actionsIn(el, ctx)
  );
  const worst = found.find((item) => item.tier === "certain") ?? found[0];

  if (worst === undefined) {
    return null;
  }

  const data = {
    allowed: allowed.join(", "),
    child: worst.role,
    noun: LIST_TAGS.has(el.localName) ? "list" : role,
    role,
    ...(worst.tag === undefined ? {} : { tag: worst.tag }),
    ...(worst.text === undefined ? {} : { text: worst.text }),
  };

  return worst.tier === "certain" && !matched
    ? { data, rule: RULE_ID, tier: "certain" }
    : {
        data,
        reason: worst.reason ?? EXTRA_REASON,
        rule: RULE_ID,
        tier: "review",
      };
};

const article = (word: string): string =>
  `${/^[aeiou]/u.test(word) ? "an" : "a"} ${word}`;

const childOf = (child: string): string => {
  if (child === "text") {
    return "bare text";
  }

  return child.includes("-") || child === "li" ? `<${child}>` : article(child);
};

const headline = (issue: Issue): string =>
  `can't contain ${childOf(String(issue.data?.child))}`;

const firstAllowed = (issue: Issue): string => {
  const [first = ""] = String(issue.data?.allowed).split(", ");

  return first;
};

const card = (issue: Issue): CardCopy => {
  const child = String(issue.data?.child);
  const first = firstAllowed(issue);
  const each: CardCopy["sheet"] = [
    code("+", `role="${first}"`),
    note(
      `on each ${String(issue.data?.tag ?? child)} in the ${String(issue.data?.noun ?? issue.data?.role)}`
    ),
  ];

  if (issue.tier === "certain") {
    return { line: "Screen readers skip or miscount it", sheet: each };
  }

  const line =
    LINES.get(issue.reason ?? "") ?? "Screen readers may skip or miscount it";

  if (child === "text") {
    return {
      line,
      sheet: [
        code(
          "+",
          `<div role="${first}">${String(issue.data?.text ?? "…")}</div>`
        ),
        note(`inside the ${String(issue.data?.role)}, around the text`),
      ],
    };
  }

  if (child.includes("-")) {
    return {
      line,
      sheet: [
        code("", `<${child}>`),
        note(`fine if it acts as ${article(first)}`),
      ],
    };
  }

  return { line, sheet: each };
};

const value = (): string => "invalid child";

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
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Children?",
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
