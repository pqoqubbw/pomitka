import { accessibleName, labelsOf } from "../core/accname";
import { describe, isUnexposed } from "../core/dom";
import { attrOf, domIdOf } from "../core/el";
import { recheckQuietly } from "../core/later";
import { blankLeft, placeholderOf } from "../core/placeholder";
import { code } from "../core/sheet";
import { clip } from "../core/text";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";
import { TEXT_TYPES } from "./field-boundary";

const RULE_ID = "placeholder-label";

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
  const placeholder = placeholderOf(el).trim();
  const title = attrOf(el, "title")?.trim() ?? "";

  if (title !== "" && name === title) {
    return "title";
  }

  if (placeholder !== "" && name === placeholder.replace(/\s+/gu, " ")) {
    return "placeholder";
  }

  return null;
};

const recheckBlank = (el: Element, ctx: RuleContext): void => {
  const left = placeholderOf(el) === "" ? null : blankLeft(el);

  if (left !== null) {
    recheckQuietly(ctx, left + 1, el);
  }
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (!isTextField(el) || isUnexposed(el)) {
    return null;
  }

  recheckBlank(el, ctx);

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

const MAX_TEXT = 30;

const headline = (issue: Issue): string =>
  issue.data?.source === "title"
    ? "title attribute is the only label"
    : "placeholder is the only label";

const card = (issue: Issue): CardCopy => {
  const name = String(issue.data?.name ?? "");
  const text = clip(name, MAX_TEXT);
  const id = domIdOf(issue.el);
  const { localName } = issue.el;

  return {
    line:
      issue.data?.source === "title"
        ? "Shows only on mouse hover"
        : "Gone once people start typing",
    sheet:
      id === ""
        ? [
            code("+", "<label>"),
            code("+", `  ${text}`),
            code("+", `  <${localName} …>`),
            code("+", "</label>"),
          ]
        : [
            code("+", `<label for="${id}">`),
            code("+", `  ${text}`),
            code("+", "</label>"),
          ],
  };
};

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
  card,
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
    title: "field is labeled only by a placeholder or title",
    wcag: "3.3.2",
  },
  scope: "element",
  value,
};

export { placeholderLabel };
