import { accessibleName, labelsOf } from "../core/accname";
import { describe, isAriaHidden } from "../core/dom";
import { attrOf } from "../core/el";
import type {
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "placeholder-label";

const TEXT_TYPES = new Set([
  "text",
  "search",
  "email",
  "url",
  "tel",
  "password",
  "number",
]);

const isTextField = (
  el: Element
): el is HTMLInputElement | HTMLTextAreaElement =>
  el instanceof HTMLTextAreaElement ||
  (el instanceof HTMLInputElement && TEXT_TYPES.has(el.type));

const hasText = (el: Element): boolean =>
  accessibleName(el).name !== "" || (el.textContent ?? "").trim() !== "";

const labelledbyText = (el: Element, ctx: RuleContext): boolean =>
  (attrOf(el, "aria-labelledby") ?? "")
    .trim()
    .split(/\s+/u)
    .filter((id) => id !== "")
    .some((id) => {
      const target = ctx.byId(el, id);

      return target !== null && target !== el && hasText(target);
    });

const labelText = (el: HTMLInputElement | HTMLTextAreaElement): boolean =>
  labelsOf(el).some((label) => (label.textContent ?? "").trim() !== "");

const sourceOf = (
  el: HTMLInputElement | HTMLTextAreaElement,
  name: string
): string | null => {
  const placeholder = attrOf(el, "placeholder")?.trim() ?? "";
  const title = attrOf(el, "title")?.trim() ?? "";

  if (title !== "" && name === title) {
    return "title";
  }

  if (placeholder !== "" && name === placeholder.replaceAll(/\s+/gu, " ")) {
    return "placeholder";
  }

  return null;
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (!isTextField(el) || isAriaHidden(el)) {
    return null;
  }

  if (
    (attrOf(el, "aria-label")?.trim() ?? "") !== "" ||
    labelledbyText(el, ctx) ||
    labelText(el)
  ) {
    return null;
  }

  const { name, unsure } = accessibleName(el);

  if (name === "" || unsure) {
    return null;
  }

  const source = sourceOf(el, name);

  if (source === null) {
    return null;
  }

  return {
    data: { name, source, where: describe(el) },
    reason: `the only label is the ${source} attribute`,
    rule: RULE_ID,
    tier: "review",
  };
};

const headline = (issue: Issue): string =>
  issue.data?.source === "title"
    ? "field is labelled only by a tooltip"
    : "field is labelled only by its placeholder";

const value = (issue: Issue): string => `${issue.data?.source} only`;

const fix = (): Fix => ({
  code: '<label for="email">Email</label>',
  text: "add a visible label that stays on screen while people type",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["name", String(issue.data?.name)],
    ["comes from", String(issue.data?.source)],
    ["where", String(issue.data?.where)],
  ],
});

const placeholderLabel: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Label?",
    family: "forms",
    gate: { tags: ["input", "textarea"] },
    help: "a placeholder disappears as soon as people type and a title shows only on hover, so neither works as the label of a field.",
    id: RULE_ID,
    label: "placeholder label",
    level: "a",
    local: true,
    source: "WCAG 2.2",
    tier: "review",
    title: "field is labelled only by a placeholder or title",
    wcag: "3.3.2",
  },
  scope: "element",
  value,
};

export { placeholderLabel };
