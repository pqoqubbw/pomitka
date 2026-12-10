import { describe, expect, it } from "vitest";

import map from "./axe-map.json";
import cases from "./axe/cases.json";
import { NARROWED, pooled, rowOf, selected, withPage } from "./oracle";
import type { Found, Row } from "./oracle";
import { writeReport } from "./report";

type Fixture = (typeof cases)[number];

type Target = { kind: "node"; node: Element | null } | { kind: "frame" };

type Check = {
  axe: string;
  fixture: string;
  list: "passes" | "violations" | "incomplete";
  selector: unknown;
  verdict:
    | "ok"
    | "false-positive"
    | "noise"
    | "caught"
    | "review"
    | "missed"
    | "unmapped"
    | "skipped";
  related?: boolean;
  certain: Row[];
  review: Row[];
  note?: string;
};

const BASE = "/packages/pomitka/test/axe/";
const MAPPING = new Map<string, { rules: string[]; level: "aa" | "aaa" }>(
  Object.entries(map).map(([id, entry]) => [
    id,
    { level: entry.level === "aaa" ? "aaa" : "aa", rules: entry.rules },
  ])
);

const hostOf = (fixture: Fixture): string => {
  const folder = fixture.html.slice(0, fixture.html.lastIndexOf("/") + 1);

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><base href="${BASE}${folder}"><title>${fixture.rule}</title></head><body><div id="fixture"></div></body></html>`;
};

const resolve = (doc: Document, selector: unknown): Target => {
  const parts = Array.isArray(selector)
    ? selector.map(String)
    : [String(selector)];
  let scope: Document | ShadowRoot = doc;
  let node: Element | null = null;

  for (const [index, part] of parts.entries()) {
    node = scope.querySelector(part);

    if (index === parts.length - 1) {
      break;
    }

    if (node?.localName === "iframe" || node?.localName === "frame") {
      return { kind: "frame" };
    }

    if (!node?.shadowRoot) {
      return { kind: "node", node: null };
    }

    scope = node.shadowRoot;
  }

  return { kind: "node", node };
};

const checkOf = (
  fixture: Fixture,
  list: Check["list"],
  selector: unknown,
  doc: Document,
  issues: readonly Found[]
): Check => {
  const base = {
    axe: fixture.rule,
    certain: [],
    fixture: fixture.html,
    list,
    review: [],
    selector,
  };
  const target = resolve(doc, selector);

  if (target.kind === "frame") {
    return { ...base, note: "inside an iframe", verdict: "skipped" };
  }

  if (!target.node) {
    return { ...base, note: "selector matched nothing", verdict: "skipped" };
  }

  const { node } = target;
  const rules = MAPPING.get(fixture.rule)?.rules ?? [];

  if (list === "passes") {
    const own = issues.filter((issue) => issue.el === node);
    const certain = own.filter((issue) => issue.tier === "certain");
    const review = own.filter((issue) => issue.tier !== "certain");
    let verdict: Check["verdict"] = "ok";

    if (certain.length > 0) {
      verdict = "false-positive";
    } else if (review.length > 0) {
      verdict = "noise";
    }

    return {
      ...base,
      certain: certain.map((issue) => rowOf(issue)),
      related: certain.some((issue) => rules.includes(issue.rule)),
      review: review.map((issue) => rowOf(issue)),
      verdict,
    };
  }

  if (rules.length === 0) {
    return { ...base, verdict: "unmapped" };
  }

  const near = issues.filter(
    (issue) =>
      rules.includes(issue.rule) &&
      (issue.el === node || node.contains(issue.el) || issue.el.contains(node))
  );
  const certain = near.filter((issue) => issue.tier === "certain");
  const review = near.filter((issue) => issue.tier !== "certain");
  let verdict: Check["verdict"] = "missed";

  if (certain.length > 0) {
    verdict = "caught";
  } else if (review.length > 0) {
    verdict = "review";
  }

  return {
    ...base,
    certain: certain.map((issue) => rowOf(issue)),
    review: review.map((issue) => rowOf(issue)),
    verdict,
  };
};

const checksOf = async (fixture: Fixture): Promise<Check[]> => {
  const response = await fetch(`${BASE}${fixture.html}`);
  const text = await response.text();
  const html = text.replaceAll("/integration/rules/", `${BASE}rules/`);
  const lists = [
    ["passes", fixture.passes],
    ["violations", fixture.violations],
    ["incomplete", fixture.incomplete],
  ] as const;

  try {
    return await withPage(
      {
        fixture: html,
        level: MAPPING.get(fixture.rule)?.level ?? "aa",
        srcdoc: hostOf(fixture),
      },
      (doc, issues) =>
        lists.flatMap(([list, selectors]) =>
          selectors.map((selector) =>
            checkOf(fixture, list, selector, doc, issues)
          )
        )
    );
  } catch (error) {
    return lists.flatMap(([list, selectors]) =>
      selectors.map((selector) => ({
        axe: fixture.rule,
        certain: [],
        fixture: fixture.html,
        list,
        note: String(error),
        review: [],
        selector,
        verdict: "skipped" as const,
      }))
    );
  }
};

const ACCEPTED = new Set([
  "rules/aria-allowed-attr/passes.html #pass65",
  "rules/aria-allowed-attr/passes.html #pass66",
  "rules/aria-allowed-attr/passes.html #pass92",
  "rules/aria-allowed-attr/passes.html #pass93",
  "rules/aria-allowed-attr/passes.html #pass94",
  "rules/aria-allowed-attr/passes.html #pass95",
  "rules/aria-deprecated-role/aria-deprecated-role.html #pass5",
  "rules/aria-deprecated-role/aria-deprecated-role.html #pass6",
  "rules/aria-deprecated-role/aria-deprecated-role.html #pass7",
  "rules/nested-interactive/nested-interactive.html #pass8",
  "rules/nested-interactive/nested-interactive.html #pass10",
]);

describe("axe-core rule integration fixtures", () => {
  it("runs every fixture and reports findings on passing nodes", async () => {
    const perFixture = await pooled(
      cases.filter((item) => selected(MAPPING.get(item.rule)?.rules ?? [])),
      checksOf
    );
    const checks: Check[] = perFixture.flat();

    const counts: Record<string, number> = {};

    for (const check of checks) {
      const key = `${check.list} ${check.verdict}`;

      counts[key] = (counts[key] ?? 0) + 1;
    }

    await writeReport("axe", {
      checks,
      counts,
      falsePositives: checks.filter(
        (check) => check.verdict === "false-positive"
      ),
    });

    const skipped: Record<string, number> = {};

    for (const check of checks.filter((item) => item.verdict === "skipped")) {
      const reason = check.note ?? "";

      skipped[reason] = (skipped[reason] ?? 0) + 1;
    }

    expect(
      NARROWED || {
        ran: checks.filter((check) => check.verdict !== "skipped").length,
        skipped,
      }
    ).toStrictEqual(
      NARROWED || { ran: 2319, skipped: { "inside an iframe": 10 } }
    );

    const unexpected = checks
      .filter(
        (check) =>
          check.verdict === "false-positive" &&
          check.related === true &&
          !ACCEPTED.has(`${check.fixture} ${String(check.selector)}`)
      )
      .map((check) => `${check.fixture} ${String(check.selector)}`);

    expect(unexpected).toStrictEqual([]);
  }, 900_000);
});
