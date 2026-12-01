import { autofillField } from "../core/autofill";
import { isAriaHidden } from "../core/dom";
import { attrOf, hasAttrOf } from "../core/el";
import { code } from "../core/sheet";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "input-type";

const KEYBOARD_MODES: ReadonlySet<string> = new Set([
  "decimal",
  "email",
  "none",
  "numeric",
  "search",
  "tel",
  "url",
]);

const TYPE_OF_FIELD: ReadonlyMap<string, string> = new Map([
  ["email", "email"],
  ["tel", "tel"],
  ["tel-area-code", "tel"],
  ["tel-country-code", "tel"],
  ["tel-extension", "tel"],
  ["tel-local", "tel"],
  ["tel-local-prefix", "tel"],
  ["tel-local-suffix", "tel"],
  ["tel-national", "tel"],
  ["url", "url"],
]);

const ASKS: ReadonlyMap<string, string> = new Map([
  ["email", "an email"],
  ["tel", "a phone number"],
  ["url", "a web address"],
]);

const isInput = (el: Element): el is HTMLInputElement =>
  el.localName === "input" && "type" in el;

const scan = (el: Element): Finding | null => {
  if (
    !isInput(el) ||
    el.type !== "text" ||
    hasAttrOf(el, "readonly") ||
    hasAttrOf(el, "disabled")
  ) {
    return null;
  }

  const mode = (attrOf(el, "inputmode") ?? "").trim().toLowerCase();

  if (KEYBOARD_MODES.has(mode)) {
    return null;
  }

  const field = autofillField(attrOf(el, "autocomplete") ?? "");
  const type = field === null ? undefined : TYPE_OF_FIELD.get(field);

  if (field === null || type === undefined) {
    return null;
  }

  return { data: { field, type }, rule: RULE_ID, tier: "improve" };
};

const check = (el: Element): Finding | null => {
  const found = scan(el);

  return found === null || isAriaHidden(el) ? null : found;
};

const headline = (): string => "phones open the letter keyboard";

const card = (issue: Issue): CardCopy => ({
  line: `Field asks for ${ASKS.get(String(issue.data?.type)) ?? "a special value"}`,
  sheet: [code("+", `type="${issue.data?.type}"`)],
});

const value = (): string => "wrong keyboard";

const fix = (issue: Issue): Fix => ({
  code: `type="${issue.data?.type}"`,
  text: `use type="${issue.data?.type}" so phones open the keyboard made for it`,
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["asks for", ASKS.get(String(issue.data?.type)) ?? ""],
    ["found", `autocomplete="${issue.data?.field}" with type="text"`],
  ],
});

const inputType: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "improve-input",
    gate: { attrs: ["autocomplete"] },
    help: 'the field asks for an email, phone number or web address but is type="text", so phones show the letters keyboard.',
    id: RULE_ID,
    inputs: "dom",
    label: "input type",
    level: "aa",
    local: true,
    source: "platform guideline",
    tier: "improve",
    title: "phone opens the wrong keyboard",
    wcag: "",
  },
  scope: "element",
  value,
};

export { KEYBOARD_MODES, inputType };
