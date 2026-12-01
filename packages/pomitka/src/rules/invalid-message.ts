import { labelsOf } from "../core/accname";
import { explicitRole } from "../core/aria";
import { describe, isAriaHidden, isInert, isRendered } from "../core/dom";
import { attrOf, hasAttrOf, matchesOf } from "../core/el";
import { tokensOf } from "../core/ids";
import { code, note } from "../core/sheet";
import type {
  CardCopy,
  Data,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "invalid-without-message";

const NATIVE_CONTROLS = new Set(["input", "select", "textarea"]);

const CONTROL_ROLES = new Set([
  "checkbox",
  "combobox",
  "listbox",
  "radio",
  "radiogroup",
  "searchbox",
  "slider",
  "spinbutton",
  "switch",
  "textbox",
]);

const ERROR_WORDS =
  /\b(?:error|invalid|required|must|incorrect|wrong|missing|too (?:short|long)|not (?:valid|allowed)|please|enter a|try again)\b/iu;

const isControl = (el: Element): boolean => {
  const role = explicitRole(el);

  if (role !== null) {
    return CONTROL_ROLES.has(role);
  }

  if (!NATIVE_CONTROLS.has(el.localName)) {
    return false;
  }

  return attrOf(el, "type")?.trim().toLowerCase() !== "hidden";
};

const visibleText = (el: Element): string =>
  isRendered(el) && el instanceof HTMLElement ? el.textContent.trim() : "";

const referenced = (el: Element, attr: string, ctx: RuleContext): boolean =>
  tokensOf(el, attr).some((id) => {
    const target = ctx.byId(el, id);

    return target !== null && visibleText(target) !== "";
  });

const hiddenTarget = (el: Element, ctx: RuleContext): Element | null => {
  for (const attr of ["aria-errormessage", "aria-describedby"]) {
    for (const id of tokensOf(el, attr)) {
      const target = ctx.byId(el, id);

      if (target !== null && !isRendered(target)) {
        return target;
      }
    }
  }

  return null;
};

const labelMentionsError = (el: Element, ctx: RuleContext): boolean => {
  const labels = labelsOf(el);
  const labelledby = tokensOf(el, "aria-labelledby")
    .map((id) => ctx.byId(el, id))
    .filter((node): node is Element => node !== null);

  return [...labels, ...labelledby].some((label) =>
    ERROR_WORDS.test(visibleText(label))
  );
};

const scan = (el: Element, ctx: RuleContext): Finding | null => {
  if (
    attrOf(el, "aria-invalid")?.trim().toLowerCase() !== "true" ||
    !isControl(el) ||
    matchesOf(el, ":disabled") ||
    isInert(el)
  ) {
    return null;
  }

  if (
    referenced(el, "aria-errormessage", ctx) ||
    referenced(el, "aria-describedby", ctx) ||
    labelMentionsError(el, ctx)
  ) {
    return null;
  }

  const data: Data = {
    field: el.id || (attrOf(el, "name") ?? "") || "field",
    where: describe(el),
  };
  const hidden = hiddenTarget(el, ctx);

  if (hidden !== null) {
    data.ref = hidden.id;
    data.refTag = hidden.localName;
    data.refHidden = hasAttrOf(hidden, "hidden") ? "yes" : "no";
  }

  return {
    data,
    reason: "the field is marked invalid but no visible message is tied to it",
    rule: RULE_ID,
    tier: "review",
  };
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  const found = scan(el, ctx);

  return found === null || isAriaHidden(el) ? null : found;
};

const headline = (): string => "marked invalid with no error message";

const card = (issue: Issue): CardCopy => {
  const ref = issue.data?.ref;

  if (typeof ref === "string") {
    const open = `<${issue.data?.refTag} id="${ref}"`;

    return {
      line: "Its linked message is hidden",
      sheet:
        issue.data?.refHidden === "yes"
          ? [
              code("-", `${open} hidden>`),
              code("+", `${open}>`),
              note("show it while it's invalid"),
            ]
          : [code("", `${open}>`), note("show it while it's invalid")],
    };
  }

  const id = `${issue.data?.field ?? "field"}-error`;

  return {
    line: "No visible text is linked to it",
    sheet: [
      code("+", `aria-describedby="${id}"`),
      code("+", `<p id="${id}">…</p>`),
    ],
  };
};

const value = (): string => "no message";

const fix = (): Fix => ({
  code: 'aria-describedby="field-error"',
  text: "show the error as text next to the field and point aria-describedby or aria-errormessage at it",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["field", String(issue.data?.where)],
    ["found", 'aria-invalid="true"'],
    ["missing", "visible text linked by aria-errormessage or aria-describedby"],
  ],
});

const invalidMessage: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Error text?",
    family: "forms",
    gate: { attrs: ["aria-invalid"] },
    help: "when a field is marked invalid, people need a text message that says what went wrong, not only a color or icon.",
    id: RULE_ID,
    label: "error message",
    level: "a",
    local: true,
    source: "WCAG 2.2",
    tier: "review",
    title: "invalid field has no error message",
    wcag: "3.3.1",
  },
  scope: "element",
  value,
};

export { invalidMessage };
