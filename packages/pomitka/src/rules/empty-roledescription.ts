import { roleOf } from "../core/aria";
import { describe, isAriaHidden } from "../core/dom";
import { attrOf } from "../core/el";
import { code, note } from "../core/sheet";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "empty-roledescription";

const ROLELESS = new Set(["", "generic", "none", "presentation"]);

const ASCII_TEXT = /[^\t\n\f\r ]/u;

const check = (el: Element): Finding | null => {
  const raw = attrOf(el, "aria-roledescription");

  if (raw === null || ASCII_TEXT.test(raw) || isAriaHidden(el)) {
    return null;
  }

  const role = roleOf(el);

  return ROLELESS.has(role)
    ? null
    : {
        data: { role },
        reason: "browsers ignore the empty value and announce the role",
        rule: RULE_ID,
        tier: "review",
      };
};

const headline = (): string => "empty aria-roledescription";

const value = (): string => 'aria-roledescription=""';

const fix = (): Fix => ({
  text: "give it a short, human-readable role name, or remove the attribute",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["role", String(issue.data?.role)],
    ["where", describe(issue.el)],
  ],
});

const card = (issue: Issue): CardCopy => ({
  line: `Browsers say ${issue.data?.role} instead`,
  sheet: [
    code("", 'aria-roledescription=""'),
    note("or give it a short role name"),
  ],
});

const emptyRoledescription: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Role text?",
    family: "aria",
    gate: { attrs: ["aria-roledescription"] },
    help: "aria-roledescription replaces the role that screen readers announce, so it should not be empty.",
    id: RULE_ID,
    inputs: "dom",
    label: "role description",
    level: "a",
    local: true,
    shadow: true,
    source: "WAI-ARIA 1.2",
    tier: "review",
    title: "aria-roledescription is empty",
    wcag: "4.1.2",
  },
  scope: "element",
  value,
};

export { emptyRoledescription };
