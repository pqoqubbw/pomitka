import { explicitRole } from "../core/aria";
import { describe, isInert, isRendered } from "../core/dom";
import type {
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

type Labelled = Element & { labels: NodeListOf<HTMLLabelElement> | null };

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

  return el.getAttribute("type")?.trim().toLowerCase() !== "hidden";
};

const visibleText = (el: Element): string =>
  isRendered(el) && el instanceof HTMLElement ? el.textContent.trim() : "";

const referenced = (el: Element, attr: string, ctx: RuleContext): boolean =>
  (el.getAttribute(attr) ?? "")
    .trim()
    .split(/\s+/u)
    .filter((id) => id !== "")
    .some((id) => {
      const target = ctx.byId(el, id);

      return target !== null && visibleText(target) !== "";
    });

const hasLabels = (el: Element): el is Labelled => "labels" in el;

const labelMentionsError = (el: Element, ctx: RuleContext): boolean => {
  const labels = hasLabels(el) && el.labels ? [...el.labels] : [];
  const labelledby = (el.getAttribute("aria-labelledby") ?? "")
    .trim()
    .split(/\s+/u)
    .filter((id) => id !== "")
    .map((id) => ctx.byId(el, id))
    .filter((node): node is Element => node !== null);

  return [...labels, ...labelledby].some((label) =>
    ERROR_WORDS.test(visibleText(label))
  );
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (
    el.getAttribute("aria-invalid")?.trim().toLowerCase() !== "true" ||
    !isControl(el) ||
    el.matches(":disabled") ||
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

  return {
    data: { where: describe(el) },
    reason: "the field is marked invalid but no visible message is tied to it",
    rule: RULE_ID,
    tier: "review",
  };
};

const headline = (): string => "invalid field has no linked error message";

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
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "forms",
    help: "when a field is marked invalid, people need a text message that says what went wrong, not only a colour or icon.",
    id: RULE_ID,
    label: "error message",
    level: "a",
    title: "invalid field without an error message",
    wcag: "3.3.1",
  },
  scope: "element",
  value,
};

export { invalidMessage };
