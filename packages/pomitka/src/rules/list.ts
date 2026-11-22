import { explicitRole } from "../core/aria";
import { describe, isAriaHidden, tagOf } from "../core/dom";
import { attrOf, hasAttrOf, parentOf } from "../core/el";
import { isOwned } from "../core/scope";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const LIST_PARENTS = new Set(["ul", "ol", "menu", "dir"]);

const CONTAINERS = new Set(["ul", "ol", "menu"]);

const PRESENTATIONAL = new Set(["none", "presentation"]);

const WRAPPER_REASON =
  "browsers disagree on whether a role=none wrapper keeps the item in the list";

const LIST_CHILDREN = new Set(["li", "script", "template"]);

const LIST_ROLES = new Set(["list", "directory"]);

const isContents = (el: Element): boolean =>
  getComputedStyle(el).display === "contents";

const isRenderedChild = (el: Element): boolean =>
  el.checkVisibility({ checkVisibilityCSS: true }) || isContents(el);

const isListLike = (el: Element): boolean =>
  LIST_PARENTS.has(el.localName) || LIST_ROLES.has(explicitRole(el) ?? "");

const upOf = (el: Element): Element | null => {
  const parent = parentOf(el);

  if (parent !== null) {
    return parent;
  }

  const root = el.parentNode;

  return root instanceof ShadowRoot ? root.host : null;
};

const listParent = (el: Element) => {
  let parent = upOf(el);
  let throughContents = false;

  while (parent && !isListLike(parent) && isContents(parent)) {
    throughContents = true;
    parent = upOf(parent);
  }

  return { parent, throughContents };
};

const isPresentational = (el: Element): boolean =>
  PRESENTATIONAL.has(explicitRole(el) ?? "");

const listBehindWrappers = (el: Element): boolean => {
  let node: Element | null = el;

  while (node && isPresentational(node)) {
    node = upOf(node);
  }

  return node !== null && node !== el && isListLike(node);
};

const checkItem = (el: Element): Finding | null => {
  if (hasAttrOf(el, "role") || el.assignedSlot !== null || isOwned(el)) {
    return null;
  }

  const { parent, throughContents } = listParent(el);

  if (parent === null) {
    return null;
  }

  if (tagOf(parent).includes("-")) {
    return {
      data: { kind: "item", problem: `li inside <${parent.localName}>` },
      reason: "a custom element may expose a list role",
      rule: "list",
      tier: "review",
    };
  }

  if (isListLike(parent)) {
    return throughContents
      ? {
          data: { kind: "item", problem: "li wrapped inside the list" },
          reason:
            "a display:contents wrapper sits between the list and its item",
          rule: "list",
          tier: "review",
        }
      : null;
  }

  if (listBehindWrappers(parent)) {
    return {
      data: { kind: "item", problem: "li wrapped inside the list" },
      reason: WRAPPER_REASON,
      rule: "list",
      tier: "review",
    };
  }

  return {
    data: { kind: "item", problem: `li inside <${parent.localName}>` },
    rule: "list",
    tier: "certain",
  };
};

const checkContainer = (el: Element): Finding | null => {
  if (hasAttrOf(el, "role")) {
    return null;
  }

  let stray: Element | undefined;

  for (
    let child = el.firstElementChild;
    child;
    child = child.nextElementSibling
  ) {
    if (
      !LIST_CHILDREN.has(child.localName) &&
      child.localName !== "slot" &&
      explicitRole(child) !== "listitem" &&
      attrOf(child, "aria-hidden")?.trim().toLowerCase() !== "true" &&
      isRenderedChild(child)
    ) {
      stray = child;
      break;
    }
  }

  if (stray === undefined) {
    return null;
  }

  const data = {
    kind: "container",
    problem: `<${stray.localName}> directly inside <${el.localName}>`,
  };

  if (isContents(stray)) {
    return {
      data,
      reason: "the wrapper uses display:contents",
      rule: "list",
      tier: "review",
    };
  }

  if (tagOf(stray).includes("-")) {
    return {
      data,
      reason: "a custom element may expose a listitem role",
      rule: "list",
      tier: "review",
    };
  }

  if (isPresentational(stray) && stray.querySelector(":scope > li") !== null) {
    return { data, reason: WRAPPER_REASON, rule: "list", tier: "review" };
  }

  if (el.localName === "menu") {
    return {
      data,
      reason: "menu is often used as a toolbar of buttons",
      rule: "list",
      tier: "review",
    };
  }

  return { data, rule: "list", tier: "certain" };
};

const check = (el: Element): Finding | null => {
  if (isAriaHidden(el)) {
    return null;
  }

  if (el.localName === "li") {
    return checkItem(el);
  }

  return CONTAINERS.has(el.localName) ? checkContainer(el) : null;
};

const headline = (issue: Issue): string => String(issue.data?.problem);

const fix = (issue: Issue): Fix =>
  issue.data?.kind === "item"
    ? {
        code: "<ul><li>…</li></ul>",
        text: "put the item directly inside a ul, ol or menu",
      }
    : { text: "keep only li elements as direct children of the list" };

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["found", String(issue.data?.problem)],
    ["where", describe(issue.el)],
  ],
});

const list: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "structure",
    gate: { tags: ["li", "ul", "ol", "menu"] },
    help: "screen readers announce list size and position only when items sit directly inside the list.",
    id: "list",
    label: "list structure",
    level: "a",
    local: true,
    source: "WCAG 2.2",
    tier: "certain",
    title: "list and items are not structured as a list",
    wcag: "1.3.1",
  },
  scope: "element",
};

export { list };
