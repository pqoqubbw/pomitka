import { REQUIRED_ATTRS, explicitRole } from "../core/aria";
import { attrOf } from "../core/el";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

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

  const missing = (REQUIRED_ATTRS[role] ?? []).filter(
    (attribute) => (attrOf(el, attribute)?.trim() ?? "") === ""
  );

  if (missing.length === 0) {
    return null;
  }

  const data = { missing: missing.join(", "), role };

  return SOFT_REQUIRED.has(role)
    ? {
        data,
        reason: "assistive tech falls back to a default value",
        rule: "aria-required",
        tier: "review",
      }
    : { data, rule: "aria-required", tier: "certain" };
};

const headline = (issue: Issue): string =>
  `role ${issue.data?.role} needs ${issue.data?.missing}`;

const fix = (issue: Issue): Fix => {
  const [attribute = ""] = String(issue.data?.missing).split(", ");

  return {
    code: `${attribute}="${DEFAULTS[attribute] ?? "…"}"`,
    text: "keep it in sync with the real state",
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
    family: "aria",
    gate: { attrs: ["role"] },
    help: "this role needs the listed attribute to expose its state.",
    id: "aria-required",
    inputs: "dom",
    label: "aria missing",
    level: "a",
    local: true,
    shadow: true,
    title: "role is missing a required attribute",
    wcag: "4.1.2",
  },
  scope: "element",
};

export { ariaRequired };
