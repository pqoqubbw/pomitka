import { labelsOf } from "../core/accname";
import { DOC } from "../core/doc";
import { describe, isAriaHidden, isRendered } from "../core/dom";
import { attrOf, hasAttrOf } from "../core/el";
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

const RULE_ID = "required-marker";

const SKIPPED_TYPES = new Set(["button", "hidden", "image", "reset", "submit"]);

const CONTROLS = new Set(["select", "textarea", "input", "option", "button"]);

const ASTERISK = /[*＊✱]\s*:?$/u;

const REQUIRED_WORD = /\(\s*required\s*\)/iu;

const WHITESPACE = /\s+/u;

const isField = (
  el: Element
): el is HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement =>
  el instanceof HTMLInputElement ||
  el instanceof HTMLSelectElement ||
  el instanceof HTMLTextAreaElement;

const labelText = (label: Element, ctx: RuleContext): string => {
  let text = "";
  const walker = DOC.createTreeWalker(
    ctx.doc,
    label,
    NodeFilter.SHOW_ELEMENT + NodeFilter.SHOW_TEXT,
    {
      acceptNode: (node) =>
        node instanceof Element && CONTROLS.has(node.localName)
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT,
    }
  );

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === Node.TEXT_NODE) {
      text += node.nodeValue ?? "";
    }
  }

  return text.trim();
};

const labelNodes = (
  el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
  ctx: RuleContext
): Element[] => {
  const found: Element[] = labelsOf(el);

  for (const id of (attrOf(el, "aria-labelledby") ?? "").split(WHITESPACE)) {
    const target = id === "" ? null : ctx.byId(el, id);

    if (target !== null) {
      found.push(target);
    }
  }

  return found;
};

const marked = (text: string): boolean =>
  ASTERISK.test(text) || REQUIRED_WORD.test(text);

const isRequired = (el: Element): boolean =>
  hasAttrOf(el, "required") ||
  (attrOf(el, "aria-required") ?? "").trim().toLowerCase() === "true";

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (
    !isField(el) ||
    SKIPPED_TYPES.has((attrOf(el, "type") ?? "").trim().toLowerCase()) ||
    isRequired(el) ||
    el.disabled ||
    hasAttrOf(el, "readonly") ||
    isAriaHidden(el)
  ) {
    return null;
  }

  const label = labelNodes(el, ctx)
    .map((node) => labelText(node, ctx))
    .find(marked);

  if (label === undefined || !isRendered(el)) {
    return null;
  }

  return {
    data: { label: label.slice(0, 80), where: describe(el) },
    reason:
      "the label says required, but the field doesn't, so screen readers don't announce it",
    rule: RULE_ID,
    tier: "review",
  };
};

const headline = (): string => "required in the label only";

const card = (issue: Issue): CardCopy => ({
  line: "Not announced to screen readers",
  sheet: [
    code("+", `<${issue.el.localName} required>`),
    note('or aria-required="true"'),
  ],
});

const value = (issue: Issue): string => `"${String(issue.data?.label)}"`;

const fix = (): Fix => ({
  code: "<input required>",
  text: 'add required, or aria-required="true" when the browser\'s own validation is not wanted',
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["label", String(issue.data?.label)],
    ["required", "missing"],
    ["aria-required", "missing"],
    ["where", String(issue.data?.where)],
  ],
});

const requiredMarker: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Required?",
    family: "forms",
    gate: { tags: ["input", "select", "textarea"] },
    help: "a visual asterisk only helps people who can see it, so the field itself has to be marked required.",
    id: RULE_ID,
    label: "required field",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "field is marked required only visually",
    wcag: "3.3.2",
  },
  scope: "element",
  value,
};

export { requiredMarker };
