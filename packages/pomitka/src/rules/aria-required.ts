import { REQUIRED_ATTRS, explicitRole, inputType } from "../core/aria";
import { isAriaHidden, isFocusable, isInert } from "../core/dom";
import { attrOf, hasAttrOf } from "../core/el";
import { code, note } from "../core/sheet";
import { capitalize } from "../core/text";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "aria-required";

const INPUT_STATE: Readonly<Record<string, string>> = {
  checkbox: "aria-checked",
  number: "aria-valuenow",
  radio: "aria-checked",
  range: "aria-valuenow",
};

const TAG_STATE: Readonly<Record<string, string>> = {
  h1: "aria-level",
  h2: "aria-level",
  h3: "aria-level",
  h4: "aria-level",
  h5: "aria-level",
  h6: "aria-level",
  meter: "aria-valuenow",
  progress: "aria-valuenow",
  select: "aria-expanded",
  summary: "aria-expanded",
};

const nativeState = (el: Element): string | undefined =>
  el.localName === "input"
    ? INPUT_STATE[inputType(el)]
    : TAG_STATE[el.localName];

const FIELD_TAGS = new Set(["input", "select", "textarea"]);

const hasFieldValue = (el: Element): boolean =>
  FIELD_TAGS.has(el.localName) &&
  !(el.localName === "input" && INPUT_STATE[inputType(el)] === "aria-checked");

const hasSuggestions = (el: Element): boolean =>
  el.localName === "input" && hasAttrOf(el, "list");

const SOFT_REQUIRED = new Set(["heading"]);

const DRAFT_REASON = "newer aria drafts no longer require this";

const HIDDEN_REASON =
  "it's hidden from screen readers now, so the state matters only once it shows";

const CUSTOM_REASON =
  "a custom element can set this through ElementInternals, which pages cannot read";

const DEFAULT_REASON = "assistive tech falls back to a default value";

const FIELD_REASON =
  "no spec says whether this field's own value counts as aria-valuenow";

const SUGGEST_REASON =
  "an input with a suggestion list may expose its open state itself";

const VALUETEXT_REASON =
  "aria-valuetext gives the value in words, check that a number is not needed";

const DRAFT_DROPPED: ReadonlyMap<string, string> = new Map([
  ["scrollbar", "aria-controls"],
]);

const softReason = (
  el: Element,
  role: string,
  missing: string[]
): string | null => {
  if (isAriaHidden(el) || isInert(el)) {
    return HIDDEN_REASON;
  }

  if (el.localName.includes("-")) {
    return CUSTOM_REASON;
  }

  if (SOFT_REQUIRED.has(role)) {
    return DEFAULT_REASON;
  }

  if (
    missing.every((attribute) => attribute === "aria-valuenow") &&
    (attrOf(el, "aria-valuetext")?.trim() ?? "") !== ""
  ) {
    return VALUETEXT_REASON;
  }

  if (
    missing.every((attribute) => attribute === "aria-valuenow") &&
    hasFieldValue(el)
  ) {
    return FIELD_REASON;
  }

  if (
    missing.every((attribute) => attribute === "aria-expanded") &&
    hasSuggestions(el)
  ) {
    return SUGGEST_REASON;
  }

  if (missing.every((attribute) => DRAFT_DROPPED.get(role) === attribute)) {
    return DRAFT_REASON;
  }

  return null;
};

const FOCUSABLE_REQUIRED: Record<string, string[]> = {
  separator: ["aria-valuenow"],
};

const requiredOf = (el: Element, role: string): readonly string[] =>
  REQUIRED_ATTRS[role] ??
  (isFocusable(el) ? (FOCUSABLE_REQUIRED[role] ?? []) : []);

const DEFAULTS: Record<string, string> = {
  "aria-checked": "false",
  "aria-controls": "…",
  "aria-expanded": "false",
  "aria-level": "2",
  "aria-valuenow": "0",
};

const check = (el: Element): Finding | null => {
  const role = explicitRole(el);

  if (role === null) {
    return null;
  }

  const native = nativeState(el);
  const missing = requiredOf(el, role).filter(
    (attribute) =>
      attribute !== native && (attrOf(el, attribute)?.trim() ?? "") === ""
  );

  if (missing.length === 0) {
    return null;
  }

  const data = { missing: missing.join(", "), role };

  const reason = softReason(el, role, missing);

  return reason === null
    ? { data, rule: RULE_ID, tier: "certain" }
    : {
        data,
        reason,
        rule: RULE_ID,
        ...(reason === DRAFT_REASON ? { source: "ARIA 1.3 ED" as const } : {}),
        tier: "review",
      };
};

const headline = (issue: Issue): string => `missing ${issue.data?.missing}`;

const firstMissing = (issue: Issue): string => {
  const [attribute = ""] = String(issue.data?.missing).split(", ");

  return attribute;
};

const value = (issue: Issue): string => `no ${firstMissing(issue)}`;

const fix = (issue: Issue): Fix => {
  const attribute = firstMissing(issue);

  return {
    code: `${attribute}="${DEFAULTS[attribute] ?? "…"}"`,
    text: `add ${attribute} and keep it in sync with the real state`,
  };
};

const SAYS: Record<string, string> = {
  "aria-controls": "what it controls",
  "aria-expanded": "if it's open",
  "aria-level": "its level",
  "aria-valuenow": "its value",
};

const REVIEW_LINES: ReadonlyMap<string, string> = new Map([
  [HIDDEN_REASON, "Hidden now, it matters once it shows"],
  [CUSTOM_REASON, "It may set it through ElementInternals"],
  [DEFAULT_REASON, "Screen readers fall back to a default"],
  [FIELD_REASON, "Its field value may count as the value"],
  [SUGGEST_REASON, "Its suggestion list may give the state"],
  [VALUETEXT_REASON, "Aria-valuetext gives the value in words"],
  [DRAFT_REASON, "Newer ARIA drafts no longer require it"],
]);

const saysOf = (role: string, attribute: string): string => {
  if (attribute === "aria-checked") {
    return role === "switch" ? "if it's on" : "if it's checked";
  }

  return SAYS[attribute] ?? `its ${attribute.replace("aria-", "")}`;
};

const card = (issue: Issue): CardCopy => {
  const role = String(issue.data?.role);
  const attribute = firstMissing(issue);
  const line =
    issue.tier === "certain"
      ? `${capitalize(role)} can't say ${saysOf(role, attribute)}`
      : (REVIEW_LINES.get(issue.reason ?? "") ?? "");

  return {
    line,
    sheet: [
      code("+", String(fix(issue).code)),
      note("keep it in sync with the state"),
    ],
  };
};

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["has", `role="${issue.data?.role}"`],
    ["missing", String(issue.data?.missing)],
  ],
});

const ariaRequired: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "ARIA state?",
    family: "aria",
    gate: { attrs: ["role"] },
    help: "this role needs the listed attribute to expose its state.",
    id: RULE_ID,
    inputs: "dom",
    label: "aria missing",
    level: "a",
    local: true,
    shadow: true,
    source: "WAI-ARIA 1.2",
    tier: "certain",
    title: "role is missing a required attribute",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { ariaRequired };
