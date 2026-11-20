import { describe, expect, it } from "vitest";

import cases from "./gds/cases.json";
import { rowOf, withPage } from "./oracle";
import type { Row } from "./oracle";
import { writeReport } from "./report";

type Page = (typeof cases)[number];

type Outcome = "certain" | "review" | "none" | "skipped";

type Result = {
  category: string;
  name: string;
  file: string;
  audited: string;
  level: string;
  pomitka: Outcome;
  found: Row[];
  tools: Record<string, string>;
  error?: string;
};

const BASE = "/packages/pomitka/test/gds/";
const FOUND = new Set(["error", "error_paid"]);
const NOTICED = new Set(["warning", "manual", "identified"]);

const toolsOf = (page: Page): Record<string, string> =>
  Object.fromEntries(
    Object.entries(page.results).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string"
    )
  );

const resultOf = async (page: Page): Promise<Result> => {
  const audited = "example" in page ? page.example : page.file;
  const level = page.level === "aaa" ? "aaa" : "aa";
  const base = {
    audited,
    category: page.category,
    file: page.file,
    level,
    name: page.name,
    tools: toolsOf(page),
  };

  try {
    return await withPage(
      { level, src: `${BASE}${audited}` },
      (_doc, issues) => {
        let pomitka: Outcome = "none";

        if (issues.some((issue) => issue.tier === "certain")) {
          pomitka = "certain";
        } else if (issues.length > 0) {
          pomitka = "review";
        }

        return {
          ...base,
          found: issues.map((issue) => rowOf(issue)),
          pomitka,
        };
      }
    );
  } catch (error) {
    return { ...base, error: String(error), found: [], pomitka: "skipped" };
  }
};

const tableOf = (results: readonly Result[]) => {
  const tools = [
    ...new Set(results.flatMap((result) => Object.keys(result.tools))),
  ];
  const rows = tools.map((tool) => ({
    found: results.filter((result) => FOUND.has(result.tools[tool] ?? ""))
      .length,
    noticed: results.filter((result) => NOTICED.has(result.tools[tool] ?? ""))
      .length,
    tool,
  }));

  rows.push({
    found: results.filter((result) => result.pomitka === "certain").length,
    noticed: results.filter((result) => result.pomitka === "review").length,
    tool: "pomitka",
  });

  return rows.toSorted((a, b) => b.found - a.found || b.noticed - a.noticed);
};

describe("gds accessibility tool audit", () => {
  it("runs every test page and compares with the audited tools", async () => {
    const results: Result[] = [];

    for (const page of cases) {
      results.push(await resultOf(page));
    }

    const ran = results.filter((result) => result.pomitka !== "skipped");

    await writeReport("gds", {
      pages: results.length,
      ran: ran.length,
      results,
      table: tableOf(results),
    });

    expect(ran.length).toBeGreaterThan(cases.length / 2);
  }, 900_000);
});
