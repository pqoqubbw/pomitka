import { roleOf } from "../core/aria";
import { describe, isAriaHidden, isRendered } from "../core/dom";
import { closestOf } from "../core/el";
import { indexIn } from "../core/epoch";
import { tokensOf } from "../core/ids";
import type {
  CardCopy,
  Evidence,
  Finding,
  Fix,
  Issue,
  Rule,
  RuleContext,
} from "../types";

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

const offOf = (el: Element, token: string | undefined, ctx: RuleContext) => {
  const target = token === undefined ? null : ctx.byId(el, token);

  if (target === null) {
    return {};
  }

  const cell = CELLS.has(target.localName) ? null : closestOf(target, "td, th");

  return { off: target.localName, offCell: cell?.localName ?? "" };
};

const check = (el: Element, ctx: RuleContext): Finding | null => {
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
    ...offOf(el, missing[0], ctx),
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

const onlySelf = (issue: Issue): boolean =>
  String(issue.data?.missing ?? "") === "";

const headline = (issue: Issue): string => {
  if (issue.tier === "review") {
    return "some headers ids match no header cell";
  }

  return onlySelf(issue)
    ? "headers points at the cell itself"
    : "headers ids match no header cell";
};

const offLine = (issue: Issue): string => {
  const off = String(issue.data?.off ?? "");

  if (off === "") {
    return "No element on the page has that id";
  }

  return CELLS.has(off)
    ? "The id sits on a cell in another table"
    : `The id sits on a ${off}, not a cell`;
};

const card = (issue: Issue): CardCopy => {
  const value = String(issue.data?.value ?? "");
  const tokens = value.split(" ");
  const bad = new Set(
    `${issue.data?.missing ?? ""} ${issue.data?.self ?? ""}`.split(" ")
  );
  const kept = tokens.filter((token) => !bad.has(token));
  const was = { kind: "code", sign: "-", text: `headers="${value}"` } as const;

  if (issue.tier === "review") {
    return {
      line:
        kept.length === 1
          ? "One id still points to a header"
          : `${kept.length} ids still point to headers`,
      sheet: [
        was,
        { kind: "code", sign: "+", text: `headers="${kept.join(" ")}"` },
        { kind: "note", text: "or fix it if it's a typo" },
      ],
    };
  }

  if (onlySelf(issue)) {
    return {
      line: "A cell can't be its own header",
      sheet: [
        was,
        { kind: "code", sign: "+", text: 'headers="…"' },
        { kind: "note", text: "or drop it, use th with scope" },
      ],
    };
  }

  const id = String(issue.data?.missing).split(" ")[0] ?? "";
  const off = String(issue.data?.off ?? "");
  const cell = String(issue.data?.offCell ?? "");

  return {
    line: offLine(issue),
    sheet:
      off === "" || CELLS.has(off)
        ? [was, { kind: "code", sign: "+", text: 'headers="…"' }]
        : [
            {
              kind: "code",
              sign: "-",
              text: `${cell === "" ? "" : `<${cell}>`}<${off} id="${id}">`,
            },
            { kind: "code", sign: "+", text: `<th id="${id}">` },
          ],
  };
};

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
  card,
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
