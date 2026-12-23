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

const RULE_ID = "button-type";

const TYPES = new Set(["button", "reset", "submit"]);

const TYPED = "button[type], input[type]";

const SUBMITS = new Set(["image", "submit"]);

const STATES = [
  "popovertarget",
  "aria-haspopup",
  "aria-expanded",
  "aria-pressed",
];

const ROLES = new Set([
  "checkbox",
  "combobox",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "option",
  "radio",
  "switch",
  "tab",
]);

const COMMANDS = ["command", "commandfor"];

const SENDS = ["name", "value", "formaction", "formmethod", "formnovalidate"];

const typeOf = (el: Element): string =>
  (attrOf(el, "type") ?? "").trim().toLowerCase();

const isButton = (el: Element): el is HTMLButtonElement =>
  el.localName === "button" && "form" in el;

const stateOf = (el: Element): string | null => {
  const state = STATES.find(
    (name) =>
      hasAttrOf(el, name) &&
      (name === "popovertarget" ||
        !["", "false"].includes(attrOf(el, name) ?? "") ||
        name !== "aria-haspopup")
  );

  if (state !== undefined) {
    return state;
  }

  const role = (attrOf(el, "role") ?? "").trim().toLowerCase();

  return ROLES.has(role) ? `role="${role}"` : null;
};

const newForms = (): Map<Element, boolean> => new Map();

const hasSubmit = (form: HTMLFormElement, ctx: RuleContext): boolean => {
  const known = ctx.pass(`${RULE_ID}:forms`, newForms);
  const has =
    known.get(form) ??
    [...form.querySelectorAll(TYPED)].some((el) => SUBMITS.has(typeOf(el)));

  known.set(form, has);

  return has;
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (
    !isButton(el) ||
    TYPES.has(typeOf(el)) ||
    el.form === null ||
    COMMANDS.some((name) => hasAttrOf(el, name))
  ) {
    return null;
  }

  const state = stateOf(el);

  if (
    state === null &&
    (SENDS.some((name) => hasAttrOf(el, name)) || !hasSubmit(el.form, ctx))
  ) {
    return null;
  }

  return {
    data: { type: typeOf(el), why: state ?? "" },
    rule: RULE_ID,
    tier: "improve",
  };
};

const headline = (): string => "without a type, a click submits the form";

const value = (): string => "no type";

const fix = (): Fix => ({
  code: 'type="button"',
  text: 'add type="button", or type="submit" if it should send the form',
});

const card = (): CardCopy => ({
  line: "Kept from submitting the form",
  sheet: [code("+", 'type="button"'), note("or submit, if it sends the form")],
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    [
      "type",
      issue.data?.type === ""
        ? "not set"
        : `"${issue.data?.type}" is not valid`,
    ],
    ["browser default", "submit"],
    issue.data?.why === ""
      ? ["submit button", "the form already has one"]
      : ["not a submit", String(issue.data?.why)],
  ],
});

const buttonType: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "improve-input",
    gate: { tags: ["button"] },
    help: "a button in a form submits it unless its type says otherwise.",
    id: RULE_ID,
    label: "button type",
    level: "aa",
    source: "platform guideline",
    tier: "improve",
    title: "button submits the form by default",
    wcag: "",
  },
  scope: "element",
  value,
};

export { buttonType };
