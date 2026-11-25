import { describe, isAriaHidden } from "../core/dom";
import { attrOf } from "../core/el";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "th-scope";

const VALID = new Set(["", "auto", "row", "col", "rowgroup", "colgroup"]);

const check = (el: Element): Finding | null => {
  const raw = attrOf(el, "scope");

  if (raw === null || isAriaHidden(el)) {
    return null;
  }

  const scope = raw.trim().toLowerCase();

  if (el.localName === "td") {
    return {
      data: { kind: "td", scope: raw },
      reason:
        "scope on td is obsolete in html, and browsers differ in whether the cell becomes a header",
      rule: RULE_ID,
      tier: "review",
    };
  }

  if (el.localName === "th" && !VALID.has(scope)) {
    return {
      data: { kind: "invalid", scope: raw },
      reason:
        "browsers ignore an invalid scope and guess which cells the header covers",
      rule: RULE_ID,
      tier: "review",
    };
  }

  return null;
};

const headline = (issue: Issue): string =>
  issue.data?.kind === "td"
    ? "data cell has a scope attribute"
    : "header cell has an invalid scope";

const value = (issue: Issue): string => `scope="${String(issue.data?.scope)}"`;

const fix = (issue: Issue): Fix =>
  issue.data?.kind === "td"
    ? {
        code: '<th scope="row">',
        text: "turn the cell into a th if it is a header, or remove the scope",
      }
    : {
        code: 'scope="col"',
        text: "use row, col, rowgroup or colgroup",
      };

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["scope", String(issue.data?.scope)],
    ["where", describe(issue.el)],
  ],
});

const thScope: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Scope?",
    family: "structure",
    gate: { attrs: ["scope"] },
    help: "screen readers use scope to pair headers with cells, so it belongs on a th with a valid value.",
    id: RULE_ID,
    label: "header scope",
    level: "a",
    local: true,
    shadow: true,
    source: "WCAG 2.2",
    tier: "review",
    title: "scope attribute is invalid or on a data cell",
    wcag: "1.3.1",
  },
  scope: "element",
  value,
};

export { thScope };
