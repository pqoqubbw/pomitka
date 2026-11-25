import { REQUIRED_ATTRS, explicitRole } from "../core/aria";
import { isAriaHidden, isFocusable, isInert } from "../core/dom";
import { attrOf } from "../core/el";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "aria-required";

const NATIVE_STATE = new Set([
  "input",
  "select",
  "textarea",
  "meter",
  "progress",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
]);

const nativeState = (el: Element, role: string): boolean =>
  NATIVE_STATE.has(el.localName) &&
  !(role === "combobox" && el.localName === "input");

const SOFT_REQUIRED = new Set(["heading"]);

const DRAFT_REASON = "newer aria drafts no longer require this";

const DRAFT_DROPPED: ReadonlyMap<string, string> = new Map([
  ["scrollbar", "aria-controls"],
]);

const softReason = (
  el: Element,
  role: string,
  missing: string[]
): string | null => {
  if (isAriaHidden(el) || isInert(el)) {
    return "it's hidden from screen readers now, so the state matters only once it shows";
  }

  if (el.localName.includes("-")) {
    return "a custom element can set this through ElementInternals, which pages cannot read";
  }

  if (SOFT_REQUIRED.has(role)) {
    return "assistive tech falls back to a default value";
  }

  if (
    missing.every((attribute) => attribute === "aria-valuenow") &&
    (attrOf(el, "aria-valuetext")?.trim() ?? "") !== ""
  ) {
    return "aria-valuetext gives the value in words, check that a number is not needed";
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

  if (role === null || nativeState(el, role)) {
    return null;
  }

  const missing = requiredOf(el, role).filter(
    (attribute) => (attrOf(el, attribute)?.trim() ?? "") === ""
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

const headline = (issue: Issue): string =>
  `role ${issue.data?.role} needs ${issue.data?.missing}`;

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

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["has", `role="${issue.data?.role}"`],
    ["missing", String(issue.data?.missing)],
  ],
});

const ariaRequired: Rule = {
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
