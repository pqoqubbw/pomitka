import { isValidRole } from "../core/aria";
import { describe } from "../core/dom";
import type { Evidence, Finding, Issue, Fix, Rule } from "../types";

const WHITESPACE = /\s+/u;

const check = (el: Element): Finding | null => {
  const raw = el.getAttribute("role")?.trim() ?? "";

  if (raw === "") {
    return null;
  }

  const tokens = raw.toLowerCase().split(WHITESPACE);

  return tokens.some(isValidRole)
    ? null
    : { data: { value: raw }, rule: "role", tier: "certain" };
};

const headline = (issue: Issue): string =>
  `role="${issue.data?.value}" is not a valid role`;

const fix = (issue: Issue): Fix => ({
  code: `role="${String(issue.data?.value).split(WHITESPACE)[0]}"`,
  text: "use a role from the aria spec or the native element",
});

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
    family: "aria",
    help: "use a role from the aria spec, or remove it and use the native element.",
    id: "role",
    label: "role",
    level: "a",
    title: "role is not a valid aria role",
    wcag: "4.1.2",
  },
  scope: "element",
};

export { role };
