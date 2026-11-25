import { roleOf } from "../core/aria";
import { describe, isAriaHidden, isRendered } from "../core/dom";
import { closestOf } from "../core/el";
import { indexIn } from "../core/epoch";
import { tokensOf } from "../core/ids";
import type { Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "td-headers";

const TABLE_ROLES = new Set(["table", "grid", "treegrid"]);

const CELLS = new Set(["td", "th"]);

const cellsOf = (table: Element): Map<string, Element> =>
  indexIn("td-headers:cells", table, () => {
    const cells = new Map<string, Element>();

    for (const cell of table.querySelectorAll("td[id], th[id]")) {
      if (closestOf(cell, "table") === table && !cells.has(cell.id)) {
        cells.set(cell.id, cell);
      }
    }

    return cells;
  });

const check = (el: Element): Finding | null => {
  if (!CELLS.has(el.localName)) {
    return null;
  }

  const tokens = tokensOf(el, "headers");
  const table = closestOf(el, "table");

  if (
    tokens.length === 0 ||
    table === null ||
    !TABLE_ROLES.has(roleOf(table)) ||
    isAriaHidden(table) ||
    !isRendered(table) ||
    !isRendered(el)
  ) {
    return null;
  }

  const cells = cellsOf(table);
  const self = tokens.filter((token) => cells.get(token) === el);
  const missing = tokens.filter((token) => !cells.has(token));
  const valid = tokens.length - self.length - missing.length;

  if (self.length === 0 && missing.length === 0) {
    return null;
  }

  const data = {
    missing: missing.join(" "),
    self: self.join(" "),
    value: tokens.join(" "),
  };

  return valid === 0
    ? { data, rule: RULE_ID, tier: "certain" }
    : {
        data,
        reason:
          "some header ids resolve and others do not, so part of the header list still reaches screen readers",
        rule: RULE_ID,
        tier: "review",
      };
};

const problemOf = (issue: Issue): string => {
  const missing = String(issue.data?.missing ?? "");
  const self = String(issue.data?.self ?? "");
  const parts = [
    missing === "" ? "" : `${missing} is not a cell in this table`,
    self === "" ? "" : `${self} is the cell itself`,
  ];

  return parts.filter(Boolean).join(", ");
};

const headline = (issue: Issue): string =>
  issue.tier === "certain"
    ? `headers="${issue.data?.value}" points to no header cell`
    : `some ids in headers="${issue.data?.value}" do not point to a header cell`;

const value = (issue: Issue): string =>
  issue.tier === "certain" ? "broken headers" : "bad header id";

const fix = (): Fix => ({
  code: '<th id="price">…</th> … <td headers="price">…</td>',
  text: "list the ids of header cells in the same table, or remove headers and use th with scope",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["found", `headers="${issue.data?.value}"`],
    ["problem", problemOf(issue)],
    ["where", describe(issue.el)],
  ],
});

const tdHeaders: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Headers?",
    family: "structure",
    gate: { tags: ["td", "th"] },
    help: "screen readers read the cells named in headers when moving through a table. ids that point nowhere leave the cell without headers.",
    id: RULE_ID,
    label: "table headers",
    level: "a",
    local: true,
    source: "WCAG 2.2",
    tier: "certain",
    title: "cell headers point to no header cell",
    wcag: "1.3.1",
  },
  scope: "element",
  value,
};

export { tdHeaders };
