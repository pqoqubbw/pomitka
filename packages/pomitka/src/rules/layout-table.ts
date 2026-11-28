import { roleOf } from "../core/aria";
import { describe, isAriaHidden } from "../core/dom";
import type { CardCopy, Evidence, Finding, Fix, Issue, Rule } from "../types";

const RULE_ID = "layout-table";

const PRESENTATIONAL = new Set(["none", "presentation"]);

const TEXT = /\S/u;

const isTable = (el: Element): el is HTMLTableElement =>
  el instanceof HTMLTableElement;

const filled = (el: Element | null): boolean =>
  el !== null && TEXT.test(el.textContent ?? "");

const headerCells = (table: HTMLTableElement): number => {
  let count = 0;

  for (const row of table.rows) {
    for (const cell of row.cells) {
      if (cell.localName === "th" && filled(cell)) {
        count += 1;
      }
    }
  }

  return count;
};

const check = (el: Element): Finding | null => {
  const role = roleOf(el);

  if (!isTable(el) || !PRESENTATIONAL.has(role) || isAriaHidden(el)) {
    return null;
  }

  const caption = filled(el.caption);
  const headers = headerCells(el);

  if (!caption && headers === 0) {
    return null;
  }

  return {
    data: { caption: caption ? 1 : 0, headers, role },
    reason: "a layout table may use th only for bold text",
    rule: RULE_ID,
    tier: "review",
  };
};

const headersOf = (issue: Issue): number => Number(issue.data?.headers ?? 0);

const hasCaption = (issue: Issue): boolean =>
  Number(issue.data?.caption ?? 0) > 0;

const found = (issue: Issue): string => {
  const parts: string[] = [];
  const headers = Number(issue.data?.headers ?? 0);

  if (headers > 0) {
    parts.push(headers === 1 ? "1 header cell" : `${headers} header cells`);
  }

  if (Number(issue.data?.caption ?? 0) > 0) {
    parts.push("a caption");
  }

  return parts.join(" and ");
};

const headline = (issue: Issue): string =>
  headersOf(issue) > 0 && hasCaption(issue)
    ? "layout table has headers and a caption"
    : `layout table has ${found(issue)}`;

const card = (issue: Issue): CardCopy => {
  const headers = headersOf(issue);
  const caption = hasCaption(issue);
  const both = headers > 0 && caption;
  const one = caption || headers === 1;
  let note = "for layout, drop the caption";

  if (both) {
    note = "for layout, use css instead";
  } else if (!caption) {
    note = "if it's layout, use css, not th";
  }

  return {
    line: both
      ? "Screen readers hear neither"
      : `Screen readers never hear ${one ? "it" : "them"}`,
    sheet: [
      { kind: "code", sign: "", text: `role="${String(issue.data?.role)}"` },
      { kind: "note", text: note },
    ],
  };
};

const value = (issue: Issue): string => `role="${String(issue.data?.role)}"`;

const fix = (): Fix => ({
  text: "if the table holds data, remove the role so headers and caption are announced. if it is only layout, use css instead of th and caption",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["role", String(issue.data?.role)],
    ["found", found(issue)],
    ["where", describe(issue.el)],
  ],
});

const layoutTable: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Layout table?",
    family: "structure",
    gate: { tags: ["table"] },
    help: "role none or presentation removes table semantics, so screen readers lose the headers and caption that give the data meaning.",
    id: RULE_ID,
    inputs: "dom",
    label: "layout table",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "table with headers is marked as layout",
    wcag: "1.3.1",
  },
  scope: "element",
  value,
};

export { layoutTable };
