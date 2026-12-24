import type { RuleContext } from "../types";
import { TRANSPARENT, blend, parseColor } from "./color";
import type { Rgba } from "./color";
import { tagOf } from "./dom";
import { closestOf } from "./el";

type Fill = Rgba | null;

const CELLS: ReadonlySet<string> = new Set(["td", "th"]);

const fillOf = (el: Element, under: Fill): Fill => {
  const { backgroundColor, backgroundImage } = getComputedStyle(el);
  const parsed = parseColor(backgroundColor);

  return parsed === null ||
    under === null ||
    backgroundImage !== "none" ||
    (parsed.outOfGamut && parsed.rgba.a > 0)
    ? null
    : blend(parsed.rgba, under);
};

const repeated = (col: Element, fill: Fill): Fill[] =>
  Array.from(
    { length: col instanceof HTMLTableColElement ? col.span : 1 },
    () => fill
  );

const columnsIn = (table: HTMLTableElement): Fill[] =>
  [...table.children].flatMap((child) => {
    const { display } = getComputedStyle(child);
    const fill = fillOf(child, TRANSPARENT);

    if (display === "table-column") {
      return repeated(child, fill);
    }

    if (display !== "table-column-group") {
      return [];
    }

    const cols = [...child.children].filter(
      (col) => getComputedStyle(col).display === "table-column"
    );

    return cols.length === 0
      ? repeated(child, fill)
      : cols.flatMap((col) => repeated(col, fillOf(col, fill)));
  });

const paints = (fill: Fill): boolean => fill === null || fill.a > 0;

const alike = (a: Fill, b: Fill): boolean =>
  a !== null &&
  b !== null &&
  a.a === b.a &&
  a.r === b.r &&
  a.g === b.g &&
  a.b === b.b;

const under = (fills: readonly Fill[], from: number, span: number): Fill => {
  const all = Array.from({ length: span }, (_, index) => {
    const fill = fills[from + index];

    return fill === undefined ? TRANSPARENT : fill;
  });

  const [first = TRANSPARENT] = all;

  return all.some(paints) && !all.every((fill) => alike(fill, first))
    ? null
    : first;
};

const steady = ({
  filter,
  mixBlendMode,
  opacity,
}: CSSStyleDeclaration): boolean =>
  opacity === "1" && mixBlendMode === "normal" && filter === "none";

const bare = (el: Element | null): boolean => {
  const style = el === null ? null : getComputedStyle(el);

  return (
    style !== null &&
    parseColor(style.backgroundColor)?.rgba.a === 0 &&
    style.backgroundImage === "none" &&
    steady(style)
  );
};

const placedIn = (
  table: HTMLTableElement,
  fills: readonly Fill[]
): Map<Element, Fill> => {
  const cells = new Map<Element, Fill>();
  let left: number[] = [];
  let section: Element | null = null;

  for (const row of table.rows) {
    if (row.parentElement !== section) {
      left = [];
      section = row.parentElement;
    }

    const clear = bare(row) && bare(section);
    let at = 0;

    for (const cell of row.cells) {
      while ((left[at] ?? 0) > 0) {
        at += 1;
      }

      const fill = under(fills, at, cell.colSpan);

      if (paints(fill)) {
        cells.set(cell, clear && steady(getComputedStyle(cell)) ? fill : null);
      }

      for (let index = at; index < at + cell.colSpan; index += 1) {
        left[index] =
          cell.rowSpan === 0 ? Number.POSITIVE_INFINITY : cell.rowSpan;
      }

      at += cell.colSpan;
    }

    left = left.map((rows) => rows - 1);
  }

  return cells;
};

const newTables = (): Map<Element, Map<Element, Fill>> => new Map();

const columnFill = (cell: Element, ctx: RuleContext): Fill => {
  const table = CELLS.has(tagOf(cell)) ? closestOf(cell, "table") : null;

  if (
    !(table instanceof HTMLTableElement) ||
    getComputedStyle(cell).display !== "table-cell"
  ) {
    return TRANSPARENT;
  }

  const tables = ctx.pass("contrast:columns", newTables);
  let cells = tables.get(table);

  if (cells === undefined) {
    const fills = columnsIn(table);

    cells = fills.some(paints) ? placedIn(table, fills) : new Map();
    tables.set(table, cells);
  }

  const fill = cells.get(cell);

  return fill === undefined ? TRANSPARENT : fill;
};

export { columnFill };
