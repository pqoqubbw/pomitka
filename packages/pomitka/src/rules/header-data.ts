import { explicitRole } from "../core/aria";
import { describe, isUnexposed, textOf } from "../core/dom";
import { closestOf, closestUp, hasAttrOf, domIdOf } from "../core/el";
import { tokensOf } from "../core/ids";
import { TABLE_ROLES } from "../core/keywords";
import { indexed } from "../core/native";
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

type Kind = "header" | "data";

type Slots = (Element | undefined)[][];

type Grid = {
  slots: Slots;
  kinds: Map<Element, Kind>;
  starts: Map<Element, number>;
  built: number;
  total: number;
  next: (index: number) => void;
};

const RULE_ID = "headers-without-data";

const HEADER_ROLES = new Set(["columnheader", "rowheader"]);

const DATA_ROLES = new Set(["cell", "gridcell"]);

const LAYOUT_ROLES = new Set(["presentation", "none"]);

const ARIA_TABLE = '[role="table"], [role="grid"], [role="treegrid"]';

const ARIA_CELLS =
  '[role="cell"], [role="gridcell"], [role="columnheader"], [role="rowheader"]';

const headerIdsOf = (cell: Element): string[] | null =>
  hasAttrOf(cell, "headers") ? tokensOf(cell, "headers") : null;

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

const emptyGrid = (
  total: number,
  next: (grid: Grid, index: number) => void
): Grid => {
  const grid: Grid = {
    built: 0,
    kinds: new Map(),
    next: (index) => {
      next(grid, index);
    },
    slots: [],
    starts: new Map(),
    total,
  };

  return grid;
};

const addCell = (
  grid: Grid,
  index: number,
  cell: Element,
  colSpan: number,
  rowSpan: number
): void => {
  const kind = kindOf(cell);

  if (kind !== null) {
    grid.kinds.set(cell, kind);
  }

  grid.starts.set(cell, index);
  place(grid.slots, index, cell, colSpan, rowSpan);
};

const nativeGrid = (table: HTMLTableElement): Grid => {
  const { rows } = table;

  return emptyGrid(rows.length, (grid, index) => {
    const row = rows[index];

    for (const cell of row?.cells ?? []) {
      const rowSpan = cell.rowSpan === 0 ? grid.total - index : cell.rowSpan;

      addCell(
        grid,
        index,
        cell,
        Math.max(1, cell.colSpan),
        Math.max(1, rowSpan)
      );
    }
  });
};

const ariaGrid = (table: Element): Grid => {
  const rows = [...table.querySelectorAll('[role="row"]')].filter(
    (row) => closestUp(row, `${ARIA_TABLE}, table`) === table
  );

  return emptyGrid(rows.length, (grid, index) => {
    const row = rows[index];
    const cells = [...(row?.querySelectorAll(ARIA_CELLS) ?? [])].filter(
      (cell) => closestUp(cell, '[role="row"]') === row
    );

    for (const cell of cells) {
      addCell(grid, index, cell, 1, 1);
    }
  });
};

const grow = (grid: Grid): boolean => {
  if (grid.built >= grid.total) {
    return false;
  }

  grid.next(grid.built);
  grid.built += 1;

  return true;
};

const growUntil = (grid: Grid, done: () => boolean): void => {
  while (!done() && grow(grid)) {
    continue;
  }
};

const tableOf = (cell: Element): Element | null => {
  const table = closestOf(cell, `${ARIA_TABLE}, table`);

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

const positionOf = (
  grid: Grid,
  cell: Element,
  start: number
): { columns: Set<number>; rows: Set<number> } => {
  const rows = new Set<number>();
  const columns = new Set<number>();

  for (let row = start; row < grid.slots.length; row += 1) {
    const line = grid.slots[row] ?? [];
    let found = false;

    for (const [column, slot] of indexed(line)) {
      if (slot === cell) {
        rows.add(row);
        columns.add(column);
        found = true;
      }
    }

    if (!found && row > start) {
      break;
    }
  }

  return { columns, rows };
};

const highest = (values: Iterable<number>, floor: number): number => {
  let high = floor;

  for (const value of values) {
    high = Math.max(high, value);
  }

  return high;
};

const assigned = (
  grid: Grid,
  slot: Element | undefined,
  header: Element
): boolean => {
  if (slot === undefined || grid.kinds.get(slot) !== "data") {
    return false;
  }

  const ids = headerIdsOf(slot);

  return (
    ids === null || (domIdOf(header) !== "" && ids.includes(domIdOf(header)))
  );
};

const dataIn = (
  grid: Grid,
  line: (Element | undefined)[],
  after: number,
  header: Element
): boolean =>
  line.some((slot, column) => column > after && assigned(grid, slot, header));

const columnHasData = (
  grid: Grid,
  column: number,
  after: number,
  header: Element
): boolean => {
  for (let row = after + 1; ; row += 1) {
    if (row >= grid.slots.length && !grow(grid)) {
      return false;
    }

    if (assigned(grid, grid.slots[row]?.[column], header)) {
      return true;
    }
  }
};

const referencedIds = (table: Element, ctx: RuleContext): Set<string> => {
  const known = ctx.pass(
    `${RULE_ID}:referenced`,
    () => new Map<Element, Set<string>>()
  );
  const cached = known.get(table);

  if (cached) {
    return cached;
  }

  const ids = new Set<string>();

  for (const cell of table.querySelectorAll("[headers]")) {
    if (kindOf(cell) === "data") {
      for (const id of headerIdsOf(cell) ?? []) {
        ids.add(id);
      }
    }
  }

  known.set(table, ids);

  return ids;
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

const scan = (el: Element, ctx: RuleContext): Finding | null => {
  if (kindOf(el) !== "header" || textOf(el) === "") {
    return null;
  }

  const table = tableOf(el);

  if (table === null) {
    return null;
  }

  const grid = cachedGrid(table, ctx);

  growUntil(grid, () => grid.starts.has(el));

  const start = grid.starts.get(el) ?? 0;
  const { columns, rows } = positionOf(grid, el, start);
  const last = highest(rows, start);

  growUntil(grid, () => grid.built > last);

  const right = highest(columns, -Infinity);

  if (
    (domIdOf(el) !== "" && referencedIds(table, ctx).has(domIdOf(el))) ||
    [...rows].some((row) => dataIn(grid, grid.slots[row] ?? [], right, el)) ||
    [...columns].some((column) => columnHasData(grid, column, last, el))
  ) {
    return null;
  }

  growUntil(grid, () => false);

  const { kinds, slots } = grid;

  if (slots.length < 2 || ![...kinds.values()].includes("data")) {
    return null;
  }

  const width = highest(
    slots.map((line) => line.length),
    -Infinity
  );
  const rowLines = [...rows].map((row) => slots[row] ?? []);
  const columnLines = [...columns].map((column) =>
    slots.map((line) => line[column])
  );
  const full = (line: (Element | undefined)[], size: number): boolean =>
    line.length >= size &&
    [...line.keys()].every((index) => {
      const slot = line[index];

      return slot !== undefined && kinds.get(slot) === "header";
    });

  const headerRow = rowLines.every((line) => full(line, width));

  if (
    headerRow &&
    (columnLines.every((line) => full(line, slots.length)) ||
      [...columns].some((column) => columnHasData(grid, column, -1, el)))
  ) {
    return null;
  }

  return {
    data: { header: textOf(el), where: describe(el) },
    reason: "no data cell sits below it or to its right",
    rule: RULE_ID,
    tier: "review",
  };
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  const found = scan(el, ctx);

  return found === null || isUnexposed(el) ? null : found;
};

const HEADER_MAX = 24;

const headline = (): string => "no data cells under this header";

const card = (issue: Issue): CardCopy => {
  const text = String(issue.data?.header);
  const short =
    text.length > HEADER_MAX ? `${text.slice(0, HEADER_MAX - 1)}…` : text;
  const role = explicitRole(issue.el);
  const swap =
    role !== null && HEADER_ROLES.has(role)
      ? [`role="${role}"`, 'role="cell"']
      : [`<th>${short}</th>`, `<td>${short}</td>`];

  return {
    line: "No cell below it or to its right",
    sheet: [
      code("-", swap[0] ?? ""),
      code("+", swap[1] ?? ""),
      note("or add the cells it heads"),
    ],
  };
};

const value = (): string => "no cells";

const fix = (): Fix => ({
  text: "remove the empty header, add the missing cells, or use td if the cell holds data",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["header", String(issue.data?.header)],
    ["where", String(issue.data?.where)],
    ["found", "no td below it or to its right"],
  ],
});

const headerData: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "No data?",
    family: "structure",
    gate: { attrs: ["role"], tags: ["th", "td"] },
    help: "a header cell that labels nothing confuses screen reader table navigation.",
    id: RULE_ID,
    label: "empty header",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "table header has no data cells",
    wcag: "1.3.1",
  },
  scope: "element",
  value,
};

export {
  cachedGrid,
  growUntil,
  headerData,
  highest,
  kindOf,
  positionOf,
  tableOf,
};
