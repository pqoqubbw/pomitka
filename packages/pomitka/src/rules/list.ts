import { explicitRole, roleOf } from "../core/aria";
import { describe, isContents, isUnexposed, tagOf } from "../core/dom";
import {
  attrOf,
  checkVisibilityOf,
  hasAttrOf,
  nextSiblingOf,
  upOf,
} from "../core/el";
import { PRESENTATIONAL, TRANSPARENT_ROLES } from "../core/keywords";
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
} from "../types";

const RULE_ID = "list";

const LIST_PARENTS = new Set(["ul", "ol", "menu", "dir"]);

const CONTAINERS = new Set(["ul", "ol", "menu"]);

const WRAPPER_REASON =
  "browsers disagree on whether a role=none wrapper keeps the item in the list";

const CONTENTS_REASON =
  "a display:contents wrapper sits between the list and its item";

const CUSTOM_LIST_REASON = "a custom element may expose a list role";

const CUSTOM_ITEM_REASON = "a custom element may expose a listitem role";

const STRAY_CONTENTS_REASON = "the wrapper uses display:contents";

const BETWEEN_REASON =
  "an element sits between the list and its item, and browsers still expose the item";

const BESIDE_REASON =
  "it sits beside real items, which screen readers still announce as a list";

const MENU_REASON = "menu is often used as a toolbar of buttons";

const LIST_CHILDREN = new Set(["li", "script", "template"]);

const LIST_ROLES = new Set(["list", "directory"]);

const isRenderedChild = (el: Element): boolean =>
  checkVisibilityOf(el, { checkVisibilityCSS: true }) || isContents(el);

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

const LISTS = "ul, ol, menu, dir, [role]";

const CONTENT =
  "a[href], audio, button, canvas, hr, iframe, img, input, object, select, svg, textarea, video, [aria-label], [aria-labelledby], [role], [tabindex]";

const ITEMS = "li, slot, [role~='listitem' i]";

const TEXT = "#text";

const WORDS = /[\p{L}\p{N}]/u;

const holdsOnlyText = (el: Element): boolean =>
  el.localName !== "menu" &&
  el.querySelector(ITEMS) === null &&
  ![...el.querySelectorAll("*")].some((node) => tagOf(node).includes("-")) &&
  [...el.childNodes].some(
    (node) =>
      node.nodeType === Node.TEXT_NODE && WORDS.test(node.nodeValue ?? "")
  ) &&
  checkVisibilityOf(el, { checkVisibilityCSS: true });

const isBlank = (el: Element): boolean =>
  !tagOf(el).includes("-") &&
  el.shadowRoot === null &&
  (el.textContent ?? "").trim() === "" &&
  !el.matches(CONTENT) &&
  el.querySelector(CONTENT) === null;

const holdsHost = (el: Element): boolean =>
  [...el.querySelectorAll("*")].some(
    (node) => tagOf(node).includes("-") || node.shadowRoot !== null
  );

const listOver = (item: Element): Element | null => {
  let node = upOf(item)?.closest(LISTS) ?? null;

  while (
    node !== null &&
    !isListLike(node) &&
    TRANSPARENT_ROLES.has(roleOf(node))
  ) {
    node = upOf(node)?.closest(LISTS) ?? null;
  }

  return node;
};

const holdsItems = (el: Element): boolean =>
  [...el.querySelectorAll("li")].some((item) => listOver(item) === el);

const contentsReason = (el: Element): string =>
  holdsItems(el) ? CONTENTS_REASON : STRAY_CONTENTS_REASON;

const isPassable = (el: Element): boolean =>
  (el.localName === "li" && !hasAttrOf(el, "role")) ||
  TRANSPARENT_ROLES.has(roleOf(el));

const listAbove = (el: Element): { list: Element; through: Element } | null => {
  let through = el;
  let node = upOf(el);

  while (node && !isListLike(node) && isPassable(node)) {
    through = node;
    node = upOf(node);
  }

  return node !== null && isListLike(node) ? { list: node, through } : null;
};

const ownsOthers = (el: Element, ctx: RuleContext): boolean =>
  (attrOf(el, "aria-owns") ?? "")
    .split(/\s+/u)
    .some((id) => id !== "" && ctx.byId(el, id) !== null);

const isStray = (child: Element): boolean =>
  !LIST_CHILDREN.has(child.localName) &&
  child.localName !== "slot" &&
  explicitRole(child) !== "listitem" &&
  attrOf(child, "aria-hidden")?.trim().toLowerCase() !== "true" &&
  isRenderedChild(child) &&
  !isBlank(child);

const wrapsItems = (child: Element, list: Element): boolean =>
  [...child.querySelectorAll("li")].some(
    (item) =>
      listAbove(item)?.list === list &&
      !hasAttrOf(item, "role") &&
      !isUnexposed(item) &&
      isRenderedChild(item)
  );

const strayIn = (el: Element, wrapping: boolean): Element | null => {
  for (let child = el.firstElementChild; child; child = nextSiblingOf(child)) {
    if (isStray(child) && (!wrapping || wrapsItems(child, el))) {
      return child;
    }
  }

  return null;
};

const checkContainer = (el: Element, ctx: RuleContext): Finding | null => {
  const recast = hasAttrOf(el, "role");

  if (
    ownsOthers(el, ctx) ||
    (recast && !LIST_ROLES.has(explicitRole(el) ?? ""))
  ) {
    return null;
  }

  const stray = strayIn(el, recast);

  if (stray === null && recast) {
    return null;
  }

  if (stray === null) {
    return holdsOnlyText(el)
      ? {
          data: {
            kind: "container",
            problem: `text directly inside <${el.localName}>`,
            role: "",
            tag: TEXT,
          },
          rule: RULE_ID,
          tier: "certain",
        }
      : null;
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
      reason: contentsReason(el),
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

  if (holdsItems(el)) {
    return {
      data,
      reason:
        stray.querySelector("li") === null ? BESIDE_REASON : BETWEEN_REASON,
      rule: RULE_ID,
      tier: "review",
    };
  }

  return { data, rule: RULE_ID, tier: "certain" };
};

const answerOf = (found: Finding | null): string =>
  found === null ? "" : [found.tier, found.reason ?? ""].join(" ");

const answersIn = (list: Element, ctx: RuleContext): string => {
  const known = ctx.slice("list:reports", () => new Map<Element, string>());
  const answer = known.get(list) ?? answerOf(checkContainer(list, ctx));

  known.set(list, answer);

  return answer;
};

const REPORTED = new WeakMap<Element, string>();

const asksFor = (list: Element, ctx: RuleContext): boolean => {
  if (!CONTAINERS.has(list.localName)) {
    return false;
  }

  const answer = answersIn(list, ctx);

  if (answer !== (REPORTED.get(list) ?? answer)) {
    ctx.recheck?.(list);
  }

  return answer !== "";
};

const isSettledAbove = (
  above: ReturnType<typeof listAbove>,
  ctx: RuleContext
): boolean =>
  above !== null &&
  CONTAINERS.has(above.list.localName) &&
  above.through.localName !== "li" &&
  ((isBlank(above.through) && !holdsHost(above.through)) ||
    asksFor(above.list, ctx));

const checkItem = (el: Element, ctx: RuleContext): Finding | null => {
  const above = listAbove(el);

  if (hasAttrOf(el, "role") || el.assignedSlot !== null || isOwned(el)) {
    if (above !== null) {
      asksFor(above.list, ctx);
    }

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
    if (isSettledAbove(above, ctx)) {
      return null;
    }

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
    return throughContents && !asksFor(parent, ctx)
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
    if (isSettledAbove(above, ctx)) {
      return null;
    }

    return {
      data: { kind: "item", problem: "li wrapped inside the list", ...around },
      reason: WRAPPER_REASON,
      rule: RULE_ID,
      tier: "review",
    };
  }

  if (above !== null) {
    return isSettledAbove(above, ctx)
      ? null
      : {
          data: {
            kind: "item",
            problem: "li wrapped inside the list",
            ...around,
          },
          reason: BETWEEN_REASON,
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

const recheckItems = (
  list: Element,
  answer: string,
  ctx: RuleContext
): void => {
  const before = REPORTED.get(list) ?? answer;

  REPORTED.set(list, answer);

  if ((before === "") === (answer === "")) {
    return;
  }

  for (const item of list.querySelectorAll("li")) {
    if (listAbove(item)?.list === list && upOf(item) !== list) {
      ctx.recheck?.(item);
    }
  }
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (isUnexposed(el)) {
    return null;
  }

  if (el.localName === "li") {
    return checkItem(el, ctx);
  }

  if (!CONTAINERS.has(el.localName)) {
    return null;
  }

  const found = checkContainer(el, ctx);

  recheckItems(el, answerOf(found), ctx);

  return found;
};

const ITEM_LIST = "<ul><li>…</li></ul>";

const CHILD_NOTES = new Map([
  [CUSTOM_ITEM_REASON, "fine if it has a listitem role"],
  [MENU_REASON, "fine if it is a toolbar"],
  [STRAY_CONTENTS_REASON, "it uses display: contents"],
]);

const CHILD_LINES = new Map([
  [BESIDE_REASON, "Screen readers may leave it out of the count"],
  [CUSTOM_ITEM_REASON, "It may act as a list item"],
  [MENU_REASON, "Menus often hold a toolbar of buttons"],
  [STRAY_CONTENTS_REASON, "Browsers may skip it in the count"],
]);

const isWrapped = (issue: Issue): boolean =>
  issue.reason === WRAPPER_REASON ||
  issue.reason === CONTENTS_REASON ||
  issue.reason === BETWEEN_REASON;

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

  if (tagIn(issue) === TEXT) {
    return "text isn't inside an <li>";
  }

  return isWrapped(issue)
    ? "extra wrapper between it and its items"
    : `child <${tagIn(issue)}> isn't <li>`;
};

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

  if (isWrapped(issue)) {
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

  if (tag === TEXT) {
    const { localName } = issue.el;

    return {
      line: "Announced as a list with no items",
      sheet: [
        code("-", `<${localName}>…</${localName}>`),
        code("+", `<${localName}><li>…</li></${localName}>`),
        note("or use a <p> or <div>"),
      ],
    };
  }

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
    : {
        text:
          tagIn(issue) === TEXT
            ? "put the text inside an li, or use a p or div instead of the list"
            : "keep only li elements as direct children of the list",
      };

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
