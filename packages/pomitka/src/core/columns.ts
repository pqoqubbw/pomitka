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

const OUT: ReadonlySet<string> = new Set(["absolute", "fixed"]);

const SECTIONS: ReadonlySet<string> = new Set([
  "table-footer-group",
  "table-header-group",
  "table-row-group",
]);

const plain = (row: HTMLTableRowElement): boolean =>
  getComputedStyle(row).display === "table-row" &&
  row.parentElement !== null &&
  SECTIONS.has(getComputedStyle(row.parentElement).display) &&
  [...row.cells].every((cell) => {
    const { display, position } = getComputedStyle(cell);

    return display === "table-cell" || display === "none" || OUT.has(position);
  });

const unseen = (row: Element): boolean =>
  row.getClientRects().length === 0 &&
  (getComputedStyle(row).display === "none" ||
    (row.parentElement !== null &&
      getComputedStyle(row.parentElement).display === "none"));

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
    if (unseen(row)) {
      continue;
    }

    if (row.parentElement !== section) {
      left = [];
      section = row.parentElement;
    }

    const clear = plain(row) && bare(row) && bare(section);
    let at = 0;

    for (const cell of row.cells) {
      const style = getComputedStyle(cell);

      if (style.display === "none") {
        continue;
      }

      if (OUT.has(style.position)) {
        cells.set(cell, null);

        continue;
      }

      while ((left[at] ?? 0) > 0) {
        at += 1;
      }

      const fill = at < fills.length ? (fills[at] ?? null) : TRANSPARENT;

      if (paints(fill)) {
        cells.set(cell, clear && steady(style) ? fill : null);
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

  if (!(table instanceof HTMLTableElement)) {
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
