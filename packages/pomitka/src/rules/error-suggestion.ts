import { describe, isAriaHidden, isInert, isRendered } from "../core/dom";
import { attrOf, hasAttrOf, matchesOf } from "../core/el";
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

const RULE_ID = "error-suggestion";

const FORMAT_TYPES = new Set([
  "date",
  "datetime-local",
  "email",
  "month",
  "number",
  "tel",
  "time",
  "url",
  "week",
]);

const LIMITS = ["pattern", "minlength", "maxlength", "min", "max", "step"];

const REFS = ["aria-errormessage", "aria-describedby"];

const SPACE = /\s+/u;

const SPACES = /\s+/gu;

const EDGES = /^[\s!*.:;\-–—!]+|[\s!*.:;\-–—!]+$/gu;

const LEAD = /^(?:error|warning)\s*:\s*/u;

const GENERIC: ReadonlySet<string> = new Set([
  "bad value",
  "check this field",
  "enter a valid value",
  "error",
  "error in this field",
  "field is invalid",
  "fix this field",
  "format is invalid",
  "incorrect",
  "incorrect format",
  "incorrect value",
  "input is invalid",
  "invalid",
  "invalid data",
  "invalid entry",
  "invalid field",
  "invalid format",
  "invalid input",
  "invalid value",
  "not valid",
  "please check this field",
  "please correct this field",
  "please enter a valid value",
  "please fix this field",
  "the value is invalid",
  "this field is invalid",
  "this field is not valid",
  "this value is invalid",
  "this value is not valid",
  "value is invalid",
  "wrong",
  "wrong format",
  "wrong value",
]);

const constraintOf = (el: Element): string | null => {
  if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) {
    return null;
  }

  const type = (attrOf(el, "type") ?? "").trim().toLowerCase();

  if (el instanceof HTMLInputElement && FORMAT_TYPES.has(type)) {
    return `type="${type}"`;
  }

  const limit = LIMITS.find((name) => hasAttrOf(el, name));

  return limit === undefined ? null : `${limit}="${attrOf(el, limit) ?? ""}"`;
};

const normalize = (text: string): string =>
  text
    .replaceAll(SPACES, " ")
    .trim()
    .toLowerCase()
    .replaceAll(EDGES, "")
    .replace(LEAD, "");

const messageOf = (el: Element, ctx: RuleContext): string =>
  REFS.flatMap((name) => (attrOf(el, name) ?? "").trim().split(SPACE))
    .filter((id) => id !== "")
    .map((id) => ctx.byId(el, id))
    .filter((node): node is Element => node !== null && isRendered(node))
    .map((node) => node.textContent ?? "")
    .join(" ")
    .replaceAll(SPACES, " ")
    .trim();

const scan = (el: Element, ctx: RuleContext): Finding | null => {
  if (
    attrOf(el, "aria-invalid")?.trim().toLowerCase() !== "true" ||
    matchesOf(el, ":disabled") ||
    isInert(el)
  ) {
    return null;
  }

  const constraint = constraintOf(el);

  if (constraint === null) {
    return null;
  }

  const message = messageOf(el, ctx);

  if (message === "" || !GENERIC.has(normalize(message))) {
    return null;
  }

  return {
    data: { constraint, message, where: describe(el) },
    reason:
      "the field expects a known format, but the error doesn't say what it is",
    rule: RULE_ID,
    tier: "review",
  };
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  const found = scan(el, ctx);

  return found === null || isAriaHidden(el) ? null : found;
};

const PATTERN = "a set format";

const KINDS: Record<string, string> = {
  date: "a date",
  "datetime-local": "a date and time",
  email: "an email",
  month: "a month",
  number: "a number",
  tel: "a phone number",
  time: "a time",
  url: "a web address",
  week: "a week",
};

const LIMITS_SAID: Record<string, (value: string) => string> = {
  max: (value) => `a value up to ${value}`,
  maxlength: (value) => `at most ${value} characters`,
  min: (value) => `a value from ${value}`,
  minlength: (value) => `at least ${value} characters`,
  pattern: () => PATTERN,
  step: (value) => `a multiple of ${value}`,
};

const CONSTRAINT = /^(?<name>[\w-]+)="(?<value>.*)"$/su;

const MESSAGE_MAX = 30;

const expectedOf = (issue: Issue): string => {
  const { name = "", value = "" } =
    CONSTRAINT.exec(String(issue.data?.constraint))?.groups ?? {};

  return name === "type"
    ? (KINDS[value] ?? `a ${value}`)
    : (LIMITS_SAID[name]?.(value) ?? PATTERN);
};

const clip = (text: string): string =>
  text.length > MESSAGE_MAX ? `${text.slice(0, MESSAGE_MAX - 1)}…` : text;

const headline = (): string => "error doesn't say what to enter";

const card = (issue: Issue): CardCopy => {
  const expected = expectedOf(issue);
  const name = CONSTRAINT.exec(String(issue.data?.constraint))?.groups?.name;
  const said = expected === PATTERN ? "Name the format" : `Enter ${expected}`;
  const example = expected === PATTERN || name === "type";

  return {
    line: `Field expects ${expected}`,
    sheet: [
      code("-", clip(String(issue.data?.message))),
      code("+", example ? `${said}, for example …` : said),
      note("fine if a hint nearby shows it"),
    ],
  };
};

const value = (issue: Issue): string => `“${String(issue.data?.message)}”`;

const fix = (): Fix => ({
  code: '<p id="date-error">Enter the date as dd/mm/yyyy, for example 21/11/2026</p>',
  text: "say what the field expects, with an example when the format is not obvious",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["field", String(issue.data?.where)],
    ["expects", String(issue.data?.constraint)],
    ["message", String(issue.data?.message)],
  ],
});

const errorSuggestion: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Suggestion?",
    family: "forms",
    gate: { attrs: ["aria-invalid", "aria-describedby", "aria-errormessage"] },
    help: "when the page knows what a field expects, the error should say it, so people can fix the entry instead of guessing.",
    id: RULE_ID,
    label: "error suggestion",
    level: "aa",
    local: true,
    source: "WCAG 2.2",
    tier: "review",
    title: "error message doesn't suggest a fix",
    wcag: "3.3.3",
  },
  scope: "element",
  value,
};

export { errorSuggestion };
