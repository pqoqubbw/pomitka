import {
  describe,
  isContents,
  isRendered,
  isUnexposed,
  tagOf,
} from "../core/dom";
import { attrOf, hasAttrOf, parentOf } from "../core/el";
import { indexIn } from "../core/epoch";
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

const RULE_ID = "dl";

const TERMS = new Set(["dt", "dd"]);

const DL_CHILDREN = new Set(["dt", "dd", "div", "script", "template"]);

const GROUP_ROLES = new Set(["", "presentation", "none"]);

const REASON =
  "HTML allows dt and dd only inside a dl, and screen readers differ in how they read them elsewhere";

const isRenderedChild = (el: Element): boolean =>
  isRendered(el) || isContents(el);

const finding = (kind: string, problem: string, tag: string): Finding => ({
  data: { kind, problem, tag },
  reason: REASON,
  rule: RULE_ID,
  tier: "review",
});

const isLoose = (el: Element, ctx: RuleContext): boolean =>
  TERMS.has(el.localName) &&
  !hasAttrOf(el, "role") &&
  el.assignedSlot === null &&
  !ctx.isOwn(el) &&
  !isOwned(el) &&
  isRendered(el) &&
  !isUnexposed(el);

const firstLoose = (parent: Element, ctx: RuleContext): Element | null =>
  indexIn("dl:first", parent, () => {
    for (const child of parent.children) {
      if (isLoose(child, ctx)) {
        return child;
      }
    }

    return null;
  });

const checkTerm = (el: Element, ctx: RuleContext): Finding | null => {
  if (!isLoose(el, ctx)) {
    return null;
  }

  const parent = parentOf(el);

  if (parent === null || tagOf(parent).includes("-")) {
    return null;
  }

  if (parent.localName === "dl") {
    return null;
  }

  if (
    parent.localName === "div" &&
    GROUP_ROLES.has(attrOf(parent, "role")?.trim().toLowerCase() ?? "") &&
    parentOf(parent)?.localName === "dl"
  ) {
    return null;
  }

  if (firstLoose(parent, ctx) !== el) {
    return null;
  }

  return finding(
    "term",
    `${el.localName} inside <${parent.localName}>`,
    el.localName
  );
};

const checkList = (el: Element): Finding | null => {
  if (hasAttrOf(el, "role") || !isRendered(el)) {
    return null;
  }

  const stray = [...el.children].find(
    (child) =>
      !DL_CHILDREN.has(child.localName) &&
      child.localName !== "slot" &&
      isRenderedChild(child)
  );

  return stray === undefined
    ? null
    : finding(
        "list",
        `<${stray.localName}> directly inside <dl>`,
        stray.localName
      );
};

const scan = (el: Element, ctx: RuleContext): Finding | null => {
  if (TERMS.has(el.localName)) {
    return checkTerm(el, ctx);
  }

  return el.localName === "dl" ? checkList(el) : null;
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  const found = scan(el, ctx);

  return found === null || isUnexposed(el) ? null : found;
};

const headline = (issue: Issue): string =>
  issue.data?.kind === "term"
    ? "not inside a <dl>"
    : `child <${String(issue.data?.tag)}> isn't <dt> or <dd>`;

const card = (issue: Issue): CardCopy =>
  issue.data?.kind === "term"
    ? {
        line: `Some screen readers drop the ${issue.data.tag === "dd" ? "description" : "term"}`,
        sheet: [code("+", "<dl><dt>…</dt><dd>…</dd></dl>")],
      }
    : {
        line: "A dl holds only dt, dd and div",
        sheet: [
          code(
            "",
            `<${String(issue.data?.tag)}>…</${String(issue.data?.tag)}>`
          ),
          note("or move it out of the list"),
        ],
      };

const value = (issue: Issue): string =>
  issue.data?.kind === "term" ? "outside dl" : "stray child";

const fix = (issue: Issue): Fix =>
  issue.data?.kind === "term"
    ? {
        code: "<dl><dt>…</dt><dd>…</dd></dl>",
        text: "put dt and dd directly inside a dl, or inside one div in a dl",
      }
    : {
        text: "keep only dt, dd and div groups of them as direct children of the dl",
      };

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["found", String(issue.data?.problem)],
    ["where", describe(issue.el)],
  ],
});

const dl: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "List?",
    family: "structure",
    gate: { tags: ["dl", "dt", "dd"] },
    help: "terms and descriptions are announced as a group only when they sit in a dl.",
    id: RULE_ID,
    label: "description list",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "description list structure is broken",
    wcag: "1.3.1",
  },
  scope: "element",
  value,
};

export { dl };
