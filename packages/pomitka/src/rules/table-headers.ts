import { explicitRole } from "../core/aria";
import { describe, isAriaHidden, isRendered } from "../core/dom";
import { closestOf } from "../core/el";
import { code, note } from "../core/sheet";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

const RULE_ID = "table-headers";

const TABLE_ROLES = new Set(["table", "grid", "treegrid"]);

const HEADERS =
  'th, [role~="columnheader" i], [role~="rowheader" i], [scope], [headers]';

const STRUCTURE =
  'table, h1, h2, h3, h4, h5, h6, [role~="heading" i], ul, ol, dl, form, fieldset, iframe, video, nav, header, footer, article, section, p + p';

const FIELDS =
  'input:not([type="hidden" i], [type="checkbox" i], [type="radio" i]), select, textarea';

const EDITABLE = '[contenteditable=""], [contenteditable="true" i]';

const TEXT = /\S/u;

const MIN_ROWS = 2;

const MIN_COLUMNS = 2;

const MAX_ROWS = 50;

const filled = (cell: HTMLTableCellElement): boolean =>
  TEXT.test(cell.textContent ?? "") ||
  cell.querySelector("img[alt]:not([alt=''])") !== null;

const shape = (table: HTMLTableElement): [number, number] | null => {
  let rows = 0;
  let columns = 0;
  let withFields = 0;

  for (const row of [...table.rows].slice(0, MAX_ROWS)) {
    const cells = [...row.cells];

    if (cells.some((cell) => cell.querySelector(STRUCTURE) !== null)) {
      return null;
    }

    if (cells.some((cell) => cell.querySelector(FIELDS) !== null)) {
      withFields += 1;
    }

    const count = cells.filter(filled).length;

    if (count >= MIN_COLUMNS) {
      rows += 1;
      columns = Math.max(columns, count);
    }
  }

  if (withFields * 2 >= Math.min(table.rows.length, MAX_ROWS)) {
    return null;
  }

  return rows >= MIN_ROWS && columns >= MIN_COLUMNS ? [rows, columns] : null;
};

const isDataCandidate = (
  table: HTMLTableElement,
  ctx: RuleContext
): boolean => {
  const role = explicitRole(table);

  return (
    (role === null || TABLE_ROLES.has(role)) &&
    !ctx.isOwn(table) &&
    closestOf(table, "td, th") === null &&
    closestOf(table, EDITABLE) === null &&
    table.querySelector(HEADERS) === null &&
    !isAriaHidden(table) &&
    isRendered(table)
  );
};

const check = (root: Element, ctx: RuleContext): Finding[] =>
  [...root.querySelectorAll("table")].flatMap((table) => {
    if (!isDataCandidate(table, ctx)) {
      return [];
    }

    const size = shape(table);

    if (size === null) {
      return [];
    }

    const [rows, columns] = size;

    return [
      {
        data: { columns, rows, where: describe(table) },
        node: table,
        reason:
          "screen readers read the values without saying which row or column they belong to",
        rule: RULE_ID,
        tier: "review" as const,
      },
    ];
  });

const headline = (): string => "data table has no header cells";

const value = (issue: Issue): string =>
  `${String(issue.data?.rows)} × ${String(issue.data?.columns)}, no th`;

const fix = (): Fix => ({
  code: '<tr><th scope="col">Plan</th><th scope="col">Price</th></tr>',
  text: "mark the header row or column with th, or use css instead of a table if it only places things on screen",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["table", String(issue.data?.where)],
    ["filled rows", String(issue.data?.rows)],
    ["missing", "th, or role columnheader or rowheader"],
  ],
});

const card = (): CardCopy => ({
  line: "Cells are read with no column name",
  sheet: [
    code("+", '<th scope="col">…</th>'),
    note("fine if it only places content"),
  ],
});

const tableHeaders: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Headers?",
    family: "structure",
    help: "screen readers announce the row and column header with each cell. a data table without th leaves a stream of values with no meaning.",
    id: RULE_ID,
    label: "table headers",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "data table has no header cells",
    wcag: "1.3.1",
  },
  scope: "page",
  value,
};

export { tableHeaders };
