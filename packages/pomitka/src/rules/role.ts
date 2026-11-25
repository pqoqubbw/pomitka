import { ROLES, isValidRole, roleTokens } from "../core/aria";
import { closest } from "../core/closest";
import { describe, isAriaHidden, isInert } from "../core/dom";
import { attrOf } from "../core/el";
import type { Evidence, Finding, Issue, Fix, Rule } from "../types";

const RULE_ID = "role";

const WHITESPACE = /\s+/u;

const KNOWN_EXTRA = new Set(["text", "image"]);

const KNOWN_EXTRA_REASON =
  "not in wai-aria 1.2, but some screen readers and newer drafts know it";

const HIDDEN_REASON =
  "it's hidden from screen readers now, so the role matters only once it shows";

const check = (el: Element): Finding | null => {
  const raw = attrOf(el, "role")?.trim() ?? "";

  if (raw === "") {
    return null;
  }

  const tokens = roleTokens(el);

  if (tokens.some(isValidRole)) {
    return null;
  }

  if (tokens.some((token) => KNOWN_EXTRA.has(token))) {
    return {
      data: { value: raw },
      reason: KNOWN_EXTRA_REASON,
      rule: RULE_ID,
      source: "ARIA 1.3 ED",
      tier: "review",
    };
  }

  return isAriaHidden(el) || isInert(el)
    ? {
        data: { value: raw },
        reason: HIDDEN_REASON,
        rule: RULE_ID,
        tier: "review",
      }
    : { data: { value: raw }, rule: RULE_ID, tier: "certain" };
};

const value = (): string => "invalid role";

const headline = (issue: Issue): string =>
  `role="${issue.data?.value}" is not a valid role`;

const fix = (issue: Issue): Fix => {
  const [first = ""] = String(issue.data?.value)
    .toLowerCase()
    .split(WHITESPACE);
  const guess = closest(first, ROLES);
  const text = "use a role from the aria spec or the native element";

  return guess === null ? { text } : { code: `role="${guess}"`, text };
};

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["found", `role="${issue.data?.value}"`],
    ["where", describe(issue.el)],
  ],
});

const role: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Role?",
    family: "aria",
    gate: { attrs: ["role"] },
    help: "use a role from the aria spec, or remove it and use the native element.",
    id: RULE_ID,
    inputs: "dom",
    label: "role",
    level: "a",
    local: true,
    shadow: true,
    source: "WAI-ARIA 1.2",
    tier: "certain",
    title: "role is not a valid aria role",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { role };
