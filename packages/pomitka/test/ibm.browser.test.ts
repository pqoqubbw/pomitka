import { describe, expect, it } from "vitest";

import map from "./ibm-map.json";
import cases from "./ibm/cases.json";
import { pooled, rowOf, withPage } from "./oracle";
import type { Found, Row } from "./oracle";
import { writeReport } from "./report";

type Page = (typeof cases)[number];

type Expected = Page["results"][number];

type Verdict =
  | "ok"
  | "false-positive"
  | "noise"
  | "caught"
  | "review"
  | "missed"
  | "unmapped"
  | "not-judged"
  | "skipped";

type Check = {
  page: string;
  ibm: string;
  reason: string;
  level: string;
  value: string;
  dom: string;
  verdict: Verdict;
  related?: boolean;
  html?: string;
  certain: Row[];
  review: Row[];
  note?: string;
};

type Extra = Row & { page: string; dom: string };

type Outcome = { checks: Check[]; extra: Extra[] };

const BASE = "/packages/pomitka/test/ibm/";
const STEP = /^(?<name>[^[]+)(?:\[(?<index>\d+)\])?$/u;
const FLAGGED = new Set(["FAIL", "POTENTIAL", "MANUAL"]);
const MAPPING: ReadonlyMap<string, string[]> = new Map(Object.entries(map));

const pathOf = (el: Element): string => {
  const steps: string[] = [];
  let node: Element | null = el;

  while (node) {
    const name = node.localName;
    const parent: Element | null = node.parentElement;
    const index = parent
      ? [...parent.children]
          .filter((child) => child.localName === name)
          .indexOf(node) + 1
      : 1;

    steps.unshift(`${name}[${index}]`);
    node = parent;
  }

  return `/${steps.join("/")}`;
};

const elementOf = (node: Node): Element | null =>
  node.nodeType === Node.ELEMENT_NODE ? (node as Element) : null;

const locate = (doc: Document, dom: string): Element | null => {
  const steps = dom.split("/").filter((step) => step !== "");
  let scope: Node & ParentNode = doc;

  for (const step of steps) {
    const match = STEP.exec(step);
    const name = (match?.groups?.name ?? "").toLowerCase();
    const index = Number(match?.groups?.index ?? "1");

    if (name === "#document-fragment") {
      const root = elementOf(scope)?.shadowRoot;

      if (!root) {
        return null;
      }

      scope = root;
      continue;
    }

    const host = elementOf(scope);

    if (
      (host?.localName === "iframe" || host?.localName === "frame") &&
      name === "html"
    ) {
      const inner = (host as HTMLIFrameElement).contentDocument;

      if (!inner) {
        return null;
      }

      scope = inner;
    }

    const next: Element | undefined = [...scope.children].filter(
      (child) => child.localName.toLowerCase() === name
    )[index - 1];

    if (!next) {
      return null;
    }

    scope = next;
  }

  return elementOf(scope);
};

const snippet = (el: Element): string => {
  const html = el.outerHTML.replaceAll(/\s+/gu, " ");
  const open = html.indexOf(">") + 1;

  return open > 0 && open < 200 ? html.slice(0, open) : html.slice(0, 200);
};

const judge = (
  page: Page,
  expected: Expected,
  doc: Document,
  issues: readonly Found[]
): Check => {
  const base = {
    certain: [],
    dom: expected.dom,
    ibm: expected.rule,
    level: expected.level,
    page: page.page,
    reason: expected.reason,
    review: [],
    value: expected.value,
  };
  const node = locate(doc, expected.dom);

  if (!node) {
    return { ...base, note: "xpath matched nothing", verdict: "skipped" };
  }

  const rules = MAPPING.get(expected.rule) ?? [];
  const html = snippet(node);

  if (expected.value === "PASS") {
    const own = issues.filter((issue) => issue.el === node);
    const certain = own.filter((issue) => issue.tier === "certain");
    const review = own.filter((issue) => issue.tier !== "certain");
    let verdict: Verdict = "ok";

    if (certain.length > 0) {
      verdict = "false-positive";
    } else if (review.length > 0) {
      verdict = "noise";
    }

    return {
      ...base,
      certain: certain.map((issue) => rowOf(issue)),
      html,
      related: certain.some((issue) => rules.includes(issue.rule)),
      review: review.map((issue) => rowOf(issue)),
      verdict,
    };
  }

  if (expected.value !== "FAIL" || expected.level !== "violation") {
    return { ...base, html, verdict: "not-judged" };
  }

  if (rules.length === 0) {
    return { ...base, html, verdict: "unmapped" };
  }

  const near = issues.filter(
    (issue) =>
      rules.includes(issue.rule) &&
      (issue.el === node || node.contains(issue.el) || issue.el.contains(node))
  );
  const certain = near.filter((issue) => issue.tier === "certain");
  const review = near.filter((issue) => issue.tier !== "certain");
  let verdict: Verdict = "missed";

  if (certain.length > 0) {
    verdict = "caught";
  } else if (review.length > 0) {
    verdict = "review";
  }

  return {
    ...base,
    certain: certain.map((issue) => rowOf(issue)),
    html,
    review: review.map((issue) => rowOf(issue)),
    verdict,
  };
};

const extrasOf = (
  page: Page,
  doc: Document,
  issues: readonly Found[]
): Extra[] => {
  const flagged = new Set(
    page.results
      .filter((result) => FLAGGED.has(result.value))
      .map((result) => locate(doc, result.dom))
      .filter((node) => node !== null)
  );

  return issues
    .filter(
      (issue) =>
        issue.tier === "certain" &&
        ![...flagged].some(
          (node) => node === issue.el || node.contains(issue.el)
        )
    )
    .map((issue) => ({
      ...rowOf(issue),
      dom: pathOf(issue.el),
      page: page.page,
    }));
};

const outcomeOf = async (page: Page): Promise<Outcome> => {
  try {
    return await withPage(
      { level: "aa", src: `${BASE}${page.page}` },
      (doc, issues) => ({
        checks: page.results.map((expected) =>
          judge(page, expected, doc, issues)
        ),
        extra: extrasOf(page, doc, issues),
      })
    );
  } catch (error) {
    return {
      checks: page.results.map((expected) => ({
        certain: [],
        dom: expected.dom,
        ibm: expected.rule,
        level: expected.level,
        note: String(error),
        page: page.page,
        reason: expected.reason,
        review: [],
        value: expected.value,
        verdict: "skipped" as const,
      })),
      extra: [],
    };
  }
};

const groupBy = <T>(
  rows: readonly T[],
  key: (row: T) => string
): Record<string, T[]> => {
  const groups: Record<string, T[]> = {};

  for (const row of rows) {
    const name = key(row);

    groups[name] = [...(groups[name] ?? []), row];
  }

  return groups;
};

const tally = (rows: readonly Check[]): Record<string, number> => {
  const counts: Record<string, number> = {};

  for (const row of rows) {
    const key = `${row.value} ${row.verdict}`;

    counts[key] = (counts[key] ?? 0) + 1;
  }

  return counts;
};

describe("ibm equal access rule test pages", () => {
  it("runs every page and reports pomitka against ibm expectations", async () => {
    const checks: Check[] = [];
    const extra: Extra[] = [];

    for (const outcome of await pooled(cases, outcomeOf)) {
      checks.push(...outcome.checks);
      extra.push(...outcome.extra);
    }

    const falsePositives = checks.filter(
      (check) => check.verdict === "false-positive"
    );
    const missed = checks.filter((check) => check.verdict === "missed");

    await writeReport("ibm", {
      counts: tally(checks),
      extra: groupBy(extra, (row) => row.rule),
      falsePositives: groupBy(
        falsePositives.flatMap((check) =>
          check.certain.map((row) => ({ ...check, pomitka: row.rule }))
        ),
        (row) => row.pomitka
      ),
      missed: groupBy(missed, (check) => check.ibm),
      pages: cases.length,
      perRule: Object.fromEntries(
        Object.entries(groupBy(checks, (check) => check.ibm)).map(
          ([rule, rows]) => [rule, tally(rows)]
        )
      ),
      skipped: checks.filter((check) => check.verdict === "skipped"),
    });

    expect({
      checks: checks.length,
      judged: checks.filter((check) => check.verdict !== "skipped").length,
      pages: cases.length,
    }).toStrictEqual({ checks: 2221, judged: 2219, pages: 631 });
  }, 1_800_000);
});
