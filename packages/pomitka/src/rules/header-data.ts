import { explicitRole } from "../core/aria";
import { describe, textOf } from "../core/dom";
import type {
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

type Kind = "header" | "data";

type Grid = { slots: (Element | undefined)[][]; kinds: Map<Element, Kind> };

const RULE_ID = "headers-without-data";

const HEADER_ROLES = new Set(["columnheader", "rowheader"]);

const DATA_ROLES = new Set(["cell", "gridcell"]);

const TABLE_ROLES = new Set(["table", "grid", "treegrid"]);

const LAYOUT_ROLES = new Set(["presentation", "none"]);

const ARIA_TABLE = '[role="table"], [role="grid"], [role="treegrid"]';

const ARIA_CELLS =
  '[role="cell"], [role="gridcell"], [role="columnheader"], [role="rowheader"]';

const kindOf = (cell: Element): Kind | null => {
  const role = explicitRole(cell);

  if (role !== null) {
    if (HEADER_ROLES.has(role)) {
      return "header";
    }

    return DATA_ROLES.has(role) ? "data" : null;
  }

  if (cell.localName === "th") {
    return "header";
  }

  return cell.localName === "td" ? "data" : null;
};

const place = (
  slots: (Element | undefined)[][],
  row: number,
  cell: Element,
  colSpan: number,
  rowSpan: number
): void => {
  const line = slots[row] ?? [];

  slots[row] = line;

  let column = 0;

  while (line[column] !== undefined) {
    column += 1;
  }

  for (let r = row; r < row + rowSpan; r += 1) {
    const target = slots[r] ?? [];

    slots[r] = target;

    for (let c = column; c < column + colSpan; c += 1) {
      target[c] = cell;
    }
  }
};

const nativeGrid = (table: HTMLTableElement): Grid => {
  const slots: (Element | undefined)[][] = [];
  const kinds = new Map<Element, Kind>();
  const rows = [...table.rows];

  for (const [index, row] of rows.entries()) {
    for (const cell of row.cells) {
      const kind = kindOf(cell);

      if (kind !== null) {
        kinds.set(cell, kind);
      }

      const rowSpan = cell.rowSpan === 0 ? rows.length - index : cell.rowSpan;

      place(
        slots,
        index,
        cell,
        Math.max(1, cell.colSpan),
        Math.max(1, rowSpan)
      );
    }
  }

  return { kinds, slots };
};

const ariaGrid = (table: Element): Grid => {
  const slots: (Element | undefined)[][] = [];
  const kinds = new Map<Element, Kind>();
  const rows = [...table.querySelectorAll('[role="row"]')].filter(
    (row) => row.parentElement?.closest(`${ARIA_TABLE}, table`) === table
  );

  for (const [index, row] of rows.entries()) {
    const cells = [...row.querySelectorAll(ARIA_CELLS)].filter(
      (cell) => cell.parentElement?.closest('[role="row"]') === row
    );

    for (const cell of cells) {
      const kind = kindOf(cell);

      if (kind !== null) {
        kinds.set(cell, kind);
      }

      place(slots, index, cell, 1, 1);
    }
  }

  return { kinds, slots };
};

const tableOf = (cell: Element): Element | null => {
  const table = cell.closest(`${ARIA_TABLE}, table`);

  if (table === null) {
    return null;
  }

  const role = explicitRole(table);

  if (role !== null && LAYOUT_ROLES.has(role)) {
    return null;
  }

  if (role !== null && !TABLE_ROLES.has(role)) {
    return null;
  }

  return table;
};

const gridOf = (table: Element): Grid =>
  table instanceof HTMLTableElement ? nativeGrid(table) : ariaGrid(table);

const positionOf = (slots: (Element | undefined)[][], cell: Element) => {
  const rows = new Set<number>();
  const columns = new Set<number>();

  for (const [row, line] of slots.entries()) {
    for (const [column, slot] of line.entries()) {
      if (slot === cell) {
        rows.add(row);
        columns.add(column);
      }
    }
  }

  return { columns, rows };
};

const cachedGrid = (table: Element, ctx: RuleContext): Grid => {
  const grids = ctx.pass(`${RULE_ID}:grids`, () => new Map<Element, Grid>());
  const known = grids.get(table);

  if (known) {
    return known;
  }

  const grid = gridOf(table);

  grids.set(table, grid);

  return grid;
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (kindOf(el) !== "header" || textOf(el) === "") {
    return null;
  }

  const table = tableOf(el);

  if (table === null) {
    return null;
  }

  const { kinds, slots } = cachedGrid(table, ctx);

  if (slots.length < 2 || ![...kinds.values()].includes("data")) {
    return null;
  }

  const { columns, rows } = positionOf(slots, el);
  const width = Math.max(...slots.map((line) => line.length));
  const rowLines = [...rows].map((row) => slots[row] ?? []);
  const columnLines = [...columns].map((column) =>
    slots.map((line) => line[column])
  );
  const hasData = (line: (Element | undefined)[]): boolean =>
    line.some((slot) => slot !== undefined && kinds.get(slot) === "data");
  const full = (line: (Element | undefined)[], size: number): boolean =>
    line.length >= size &&
    [...line.keys()].every((index) => {
      const slot = line[index];

      return slot !== undefined && kinds.get(slot) === "header";
    });

  if (rowLines.some(hasData) || columnLines.some(hasData)) {
    return null;
  }

  if (
    rowLines.every((line) => full(line, width)) &&
    columnLines.every((line) => full(line, slots.length))
  ) {
    return null;
  }

  return {
    data: { header: textOf(el), where: describe(el) },
    reason: "no data cell shares its row or column",
    rule: RULE_ID,
    tier: "review",
  };
};

const headline = (issue: Issue): string =>
  `header “${issue.data?.header}” has no data cells`;

const value = (): string => "no cells";

const fix = (): Fix => ({
  text: "remove the empty header, add the missing cells, or use td if the cell holds data",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["header", String(issue.data?.header)],
    ["where", String(issue.data?.where)],
    ["found", "no td in its row or column"],
  ],
});

const headerData: Rule = {
  check,
  evidence,
  fix,
  headline,
  meta: {
    family: "structure",
    help: "a header cell that labels nothing confuses screen reader table navigation.",
    id: RULE_ID,
    label: "empty header",
    level: "a",
    title: "table header has no data cells",
    wcag: "1.3.1",
  },
  scope: "element",
  value,
};

export { headerData };
