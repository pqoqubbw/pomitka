import { autofillField } from "../core/autofill";
import { isAriaHidden } from "../core/dom";
import { attrOf, hasAttrOf, parentOf } from "../core/el";
import { code } from "../core/sheet";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";
import { KEYBOARD_MODES } from "./input-type";

const RULE_ID = "spellcheck-codes";

const CODE_FIELDS: ReadonlySet<string> = new Set([
  "email",
  "one-time-code",
  "username",
]);

const CHECKED_TYPES: ReadonlySet<string> = new Set(["search", "text"]);

const DIGIT_PATTERN = /^(?:\[0-9\]|\\d)(?:[*+]|\{\d+(?:,\d*)?\})?$/u;

const isInput = (el: Element): el is HTMLInputElement =>
  el.localName === "input" && "type" in el;

const spellchecked = (el: Element): boolean => {
  for (let node: Element | null = el; node; node = parentOf(node)) {
    const raw = attrOf(node, "spellcheck");

    if (raw !== null) {
      const token = raw.trim().toLowerCase();

      if (token === "false") {
        return false;
      }

      if (token === "" || token === "true") {
        return true;
      }
    }
  }

  return true;
};

const coveredByType = (el: HTMLInputElement, field: string): boolean =>
  field === "email" &&
  el.type === "text" &&
  !KEYBOARD_MODES.has((attrOf(el, "inputmode") ?? "").trim().toLowerCase());

const digitsOnly = (el: Element, field: string): boolean =>
  field === "one-time-code" &&
  ((attrOf(el, "inputmode") ?? "").trim().toLowerCase() === "numeric" ||
    DIGIT_PATTERN.test((attrOf(el, "pattern") ?? "").trim()));

const scan = (el: Element): Finding | null => {
  const tag = el.localName;

  if (
    (tag !== "textarea" && !isInput(el)) ||
    (isInput(el) && !CHECKED_TYPES.has(el.type)) ||
    hasAttrOf(el, "readonly") ||
    hasAttrOf(el, "disabled")
  ) {
    return null;
  }

  const field = autofillField(attrOf(el, "autocomplete") ?? "");

  if (
    field === null ||
    !CODE_FIELDS.has(field) ||
    (isInput(el) && coveredByType(el, field)) ||
    digitsOnly(el, field) ||
    !spellchecked(el)
  ) {
    return null;
  }

  return { data: { field }, rule: RULE_ID, tier: "improve" };
};

const check = (el: Element): Finding | null => {
  const found = scan(el);

  return found === null || isAriaHidden(el) ? null : found;
};

const value = (): string => "spellchecked";

const headline = (): string => "spellcheck underlines codes as typos";

const card = (): CardCopy => ({
  line: "Turned off, a code isn't a word",
  sheet: [code("+", 'spellcheck="false"')],
});

const fix = (): Fix => ({
  code: 'spellcheck="false"',
  text: "turn spellcheck off so codes, emails and usernames are not marked as typos",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["found", `autocomplete="${issue.data?.field}"`],
    ["missing", 'spellcheck="false" on the field or a parent'],
  ],
});

const spellcheckCodes: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "improve-input",
    gate: { attrs: ["autocomplete"] },
    help: "the browser underlines codes, emails and usernames as typos.",
    id: RULE_ID,
    inputs: "dom",
    label: "spellcheck on codes",
    level: "aa",
    local: true,
    source: "platform guideline",
    tier: "improve",
    title: "spellcheck marks a code",
    wcag: "",
  },
  scope: "element",
  value,
};

export { spellcheckCodes };
