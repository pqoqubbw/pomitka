import { explicitRole } from "../core/aria";
import { describe, isAriaHidden, tagOf } from "../core/dom";
import { attrOf, hasAttrOf, upOf } from "../core/el";
import { isOwned } from "../core/scope";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  SheetRow,
} from "../types";

const RULE_ID = "list";

const LIST_PARENTS = new Set(["ul", "ol", "menu", "dir"]);

const CONTAINERS = new Set(["ul", "ol", "menu"]);

const PRESENTATIONAL = new Set(["none", "presentation"]);

const WRAPPER_REASON =
  "browsers disagree on whether a role=none wrapper keeps the item in the list";

const CONTENTS_REASON =
  "a display:contents wrapper sits between the list and its item";

const CUSTOM_LIST_REASON = "a custom element may expose a list role";

const CUSTOM_ITEM_REASON = "a custom element may expose a listitem role";

const STRAY_CONTENTS_REASON = "the wrapper uses display:contents";

const MENU_REASON = "menu is often used as a toolbar of buttons";

const LIST_CHILDREN = new Set(["li", "script", "template"]);

const LIST_ROLES = new Set(["list", "directory"]);

const isContents = (el: Element): boolean =>
  getComputedStyle(el).display === "contents";

const isRenderedChild = (el: Element): boolean =>
  el.checkVisibility({ checkVisibilityCSS: true }) || isContents(el);

const isListLike = (el: Element): boolean =>
  LIST_PARENTS.has(el.localName) || LIST_ROLES.has(explicitRole(el) ?? "");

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

  const wrapper = upOf(el);
  const around = {
    role: wrapper ? (attrOf(wrapper, "role") ?? "") : "",
    tag: wrapper?.localName ?? parent.localName,
  };

  if (tagOf(parent).includes("-")) {
    return {
      data: {
        kind: "item",
        problem: `li inside <${parent.localName}>`,
        role: "",
        tag: parent.localName,
      },
      reason: CUSTOM_LIST_REASON,
      rule: RULE_ID,
      tier: "review",
    };
  }

  if (isListLike(parent)) {
    return throughContents
      ? {
          data: {
            kind: "item",
            problem: "li wrapped inside the list",
            ...around,
          },
          reason: CONTENTS_REASON,
          rule: RULE_ID,
          tier: "review",
        }
      : null;
  }

  if (listBehindWrappers(parent)) {
    return {
      data: { kind: "item", problem: "li wrapped inside the list", ...around },
      reason: WRAPPER_REASON,
      rule: RULE_ID,
      tier: "review",
    };
  }

  return {
    data: {
      kind: "item",
      problem: `li inside <${parent.localName}>`,
      role: "",
      tag: parent.localName,
    },
    rule: RULE_ID,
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
    role: attrOf(stray, "role") ?? "",
    tag: stray.localName,
  };

  if (isContents(stray)) {
    return {
      data,
      reason: STRAY_CONTENTS_REASON,
      rule: RULE_ID,
      tier: "review",
    };
  }

  if (tagOf(stray).includes("-")) {
    return {
      data,
      reason: CUSTOM_ITEM_REASON,
      rule: RULE_ID,
      tier: "review",
    };
  }

  if (isPresentational(stray) && stray.querySelector(":scope > li") !== null) {
    return { data, reason: WRAPPER_REASON, rule: RULE_ID, tier: "review" };
  }

  if (el.localName === "menu") {
    return {
      data,
      reason: MENU_REASON,
      rule: RULE_ID,
      tier: "review",
    };
  }

  return { data, rule: RULE_ID, tier: "certain" };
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

const ITEM_LIST = "<ul><li>…</li></ul>";

const CHILD_NOTES = new Map([
  [CUSTOM_ITEM_REASON, "fine if it has a listitem role"],
  [MENU_REASON, "fine if it is a toolbar"],
  [STRAY_CONTENTS_REASON, "it uses display: contents"],
]);

const CHILD_LINES = new Map([
  [CUSTOM_ITEM_REASON, "It may act as a list item"],
  [MENU_REASON, "Menus often hold a toolbar of buttons"],
  [STRAY_CONTENTS_REASON, "Browsers may skip it in the count"],
]);

const isWrapped = (issue: Issue): boolean =>
  issue.reason === WRAPPER_REASON || issue.reason === CONTENTS_REASON;

const tagIn = (issue: Issue): string => String(issue.data?.tag ?? "div");

const wrapperOf = (issue: Issue): string => {
  const role = String(issue.data?.role ?? "");

  if (issue.reason === CONTENTS_REASON) {
    return `<${tagIn(issue)} style="display: contents">`;
  }

  return role === "" ? `<${tagIn(issue)}>` : `<${tagIn(issue)} role="${role}">`;
};

const headline = (issue: Issue): string => {
  if (issue.data?.kind === "item") {
    return isWrapped(issue)
      ? "extra wrapper between it and the list"
      : "not inside a <ul> or <ol>";
  }

  return issue.reason === WRAPPER_REASON
    ? "extra wrapper between it and its items"
    : `child <${tagIn(issue)}> isn't <li>`;
};

const code = (sign: "+" | "-", text: string): SheetRow => ({
  kind: "code",
  sign,
  text,
});

const note = (text: string): SheetRow => ({ kind: "note", text });

const itemCard = (issue: Issue): CardCopy => {
  const tag = tagIn(issue);

  if (isWrapped(issue)) {
    return {
      line: "Browsers may drop it from the list",
      sheet: [
        code("-", wrapperOf(issue)),
        code("+", ITEM_LIST),
        note("check it with a screen reader"),
      ],
    };
  }

  if (issue.reason === CUSTOM_LIST_REASON) {
    return {
      line: `Its parent <${tag}> may act as a list`,
      sheet: [
        code("+", `<${tag} role="list">`),
        note("fine if it exposes a list role"),
      ],
    };
  }

  return {
    line: "Turned its wrapper into the list",
    sheet: [code("-", `<${tag}><li>…</li></${tag}>`), code("+", ITEM_LIST)],
  };
};

const card = (issue: Issue): CardCopy => {
  if (issue.data?.kind === "item") {
    return itemCard(issue);
  }

  if (issue.reason === WRAPPER_REASON) {
    return {
      line: "Browsers may drop them from the list",
      sheet: [
        code("-", wrapperOf(issue)),
        code("+", ITEM_LIST),
        note("check it with a screen reader"),
      ],
    };
  }

  const tag = tagIn(issue);

  return {
    line: CHILD_LINES.get(issue.reason ?? "") ?? "Left out of the item count",
    sheet: [
      code("-", `<${tag}>…</${tag}>`),
      code("+", "<li>…</li>"),
      note(CHILD_NOTES.get(issue.reason ?? "") ?? "or move it out of the list"),
    ],
  };
};

const value = (): string => "broken list";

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
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "List?",
    family: "structure",
    gate: { tags: ["li", "ul", "ol", "menu"] },
    help: "screen readers announce list size and position only when items sit directly inside the list.",
    id: RULE_ID,
    label: "list structure",
    level: "a",
    local: true,
    source: "WCAG 2.2",
    tier: "certain",
    title: "list structure is broken",
    wcag: "1.3.1",
  },
  scope: "element",
  value,
};

export { list };
