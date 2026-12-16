import { accessibleName } from "../core/accname";
import {
  FOCUSABLE,
  describe,
  isAriaHidden,
  isRendered,
  textOf,
} from "../core/dom";
import { HUMAN_TEXT } from "../core/keywords";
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
import {
  cachedGrid,
  growUntil,
  highest,
  kindOf,
  positionOf,
  tableOf,
} from "./header-data";

const RULE_ID = "empty-th";

const hasData = (
  cell: Element | undefined,
  kinds: ReadonlyMap<Element, string>
): cell is Element =>
  cell !== undefined &&
  kinds.get(cell) === "data" &&
  HUMAN_TEXT.test(cell.textContent ?? "") &&
  cell.querySelector(FOCUSABLE) === null;

const empty = (el: Element): boolean =>
  textOf(el) === "" &&
  el.querySelector(FOCUSABLE) === null &&
  accessibleName(el).name.trim() === "";

const firstData = (el: Element, ctx: RuleContext): Element | null => {
  const table = tableOf(el);

  if (table === null || isAriaHidden(table)) {
    return null;
  }

  const grid = cachedGrid(table, ctx);

  growUntil(grid, () => false);

  const start = grid.starts.get(el);

  if (start === undefined) {
    return null;
  }

  const { columns, rows } = positionOf(grid, el, start);
  const last = highest(rows, start);
  const right = highest(columns, -Infinity);

  for (const column of columns) {
    for (let row = last + 1; row < grid.slots.length; row += 1) {
      const slot = grid.slots[row]?.[column];

      if (hasData(slot, grid.kinds)) {
        return slot;
      }
    }
  }

  for (const row of rows) {
    for (const [column, slot] of indexed(grid.slots[row] ?? [])) {
      if (column > right && hasData(slot, grid.kinds)) {
        return slot;
      }
    }
  }

  return null;
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
  if (kindOf(el) !== "header" || !empty(el) || !isRendered(el)) {
    return null;
  }

  const cell = firstData(el, ctx);

  return cell === null
    ? null
    : {
        data: { cell: textOf(cell), where: describe(el) },
        reason:
          "data cells sit under or beside it, so screen readers announce them with no header",
        rule: RULE_ID,
        tier: "review",
      };
};

const headline = (): string => "empty header cell";

const card = (issue: Issue): CardCopy => {
  const tag = issue.el.localName;

  return {
    line: "Its cells are read with no label",
    sheet: [
      code("-", `<${tag}></${tag}>`),
      code("+", `<${tag}>…</${tag}>`),
      note(
        tag === "th"
          ? "or <td></td> if it's no header"
          : "or drop its header role if it's no header"
      ),
    ],
  };
};

const value = (): string => "empty";

const fix = (): Fix => ({
  code: '<th>Amount</th> or <th><span class="sr-only">Amount</span></th>',
  text: "name the column or row, visibly or with visually hidden text, or use td if it is not a header",
});

const evidence = (issue: Issue): Evidence => ({
  kind: "pairs",
  pairs: [
    ["header", String(issue.data?.where)],
    ["text", "none"],
    ["data cell", String(issue.data?.cell)],
  ],
});

const emptyTh: Rule = {
  card,
  check,
  evidence,
  fix,
  headline,
  meta: {
    ask: "Empty header?",
    family: "structure",
    gate: { attrs: ["role"], tags: ["th", "td"] },
    help: "screen readers read the header before each cell, and an empty header leaves the data without a label.",
    id: RULE_ID,
    label: "empty header",
    level: "a",
    source: "WCAG 2.2",
    tier: "review",
    title: "table header has no text",
    wcag: "1.3.1",
  },
  scope: "element",
  value,
};

export { emptyTh };
