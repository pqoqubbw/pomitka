import { isValidRole } from "../core/aria";
import { describe, isRendered } from "../core/dom";
import { attrOf, hasAttrOf } from "../core/el";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "deprecated-aria";

const WHITESPACE = /\s+/u;

const ROLES: ReadonlyMap<string, string> = new Map([
  ["directory", 'role="list"'],
  ["doc-biblioentry", 'role="listitem"'],
  ["doc-endnote", 'role="listitem"'],
]);

const ATTRIBUTES: readonly string[] = ["aria-dropeffect", "aria-grabbed"];

const REASON =
  "aria in html asks checkers to warn about deprecated features. they still work, but assistive tech may stop supporting them";

const deprecatedRole = (el: Element): string | null => {
  const role = (attrOf(el, "role") ?? "")
    .trim()
    .toLowerCase()
    .split(WHITESPACE)
    .find(isValidRole);

  return role !== undefined && ROLES.has(role) ? role : null;
};

const check = (el: Element): Finding | null => {
  const role = deprecatedRole(el);
  const found = [
    ...(role === null ? [] : [`role="${role}"`]),
    ...ATTRIBUTES.filter((name) => hasAttrOf(el, name)),
  ];

  if (found.length === 0 || !isRendered(el)) {
    return null;
  }

  return {
    data: { features: found.join(", "), role: role ?? "" },
    reason: REASON,
    rule: RULE_ID,
    tier: "review",
  };
};

const headline = (issue: Issue): string =>
  `${issue.data?.features} is deprecated`;

const value = (issue: Issue): string => String(issue.data?.features);

const fix = (issue: Issue): Fix => {
  const replacement = ROLES.get(String(issue.data?.role ?? ""));

  return replacement === undefined
    ? {
        text: "remove aria-grabbed and aria-dropeffect, and describe drag and drop with instructions and live announcements",
      }
    : { code: replacement, text: "use the role that replaced it" };
};

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["deprecated", String(issue.data?.features)],
    ["where", describe(issue.el)],
  ],
});

const deprecatedAria: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "aria",
    gate: { attrs: ["role", ...ATTRIBUTES] },
    help: "wai-aria 1.2 deprecated these roles and attributes. they still pass, but support may go away.",
    id: RULE_ID,
    label: "deprecated aria",
    level: "a",
    local: true,
    shadow: true,
    source: "WAI-ARIA 1.2",
    tier: "review",
    title: "deprecated aria role or attribute",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { deprecatedAria };
