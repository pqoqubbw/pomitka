import { describe, expect, it } from "vitest";

import { APG_ACCEPTED } from "./accepted";
import pages from "./apg/cases.json";
import { NARROWED, pooled, selected, withPage } from "./oracle";
import type { Found } from "./oracle";
import { writeReport } from "./report";

type Result = {
  page: string;
  certain: string[];
  review: number;
  error?: string;
};

const BASE = "/packages/pomitka/test/apg/";

const keyOf = (page: string, { el, rule, tag }: Found): string => {
  const [first] = el.classList;
  let mark = "";

  if (el.id !== "") {
    mark = `#${el.id}`;
  } else if (first !== undefined) {
    mark = `.${first}`;
  }

  return `${page} ${rule} ${tag}${mark}`;
};

const resultOf = async (page: string): Promise<Result> => {
  try {
    return await withPage(
      { level: "aa", src: `${BASE}${page}` },
      (_doc, issues) => ({
        certain: issues
          .filter((issue) => issue.tier === "certain" && selected([issue.rule]))
          .map((issue) => keyOf(page, issue)),
        page,
        review: issues.filter((issue) => issue.tier !== "certain").length,
      })
    );
  } catch (error) {
    return { certain: [], error: String(error), page, review: 0 };
  }
};

describe("aria authoring practices examples", () => {
  it("finds no certain problem on any example page", async () => {
    const results = await pooled(pages, resultOf);
    const found = results.flatMap((result) => result.certain);

    await writeReport("apg", {
      certain: found,
      errors: results.filter((result) => result.error !== undefined),
      pages: results.length,
      reviews: results.map((result) => [result.page, result.review]),
    });

    expect({
      errors: results.flatMap((result) =>
        result.error === undefined ? [] : [`${result.page} ${result.error}`]
      ),
      unexpected: [...new Set(found)].filter(
        (key) => !Object.hasOwn(APG_ACCEPTED, key)
      ),
      unused: NARROWED
        ? []
        : Object.keys(APG_ACCEPTED).filter((key) => !found.includes(key)),
    }).toStrictEqual({ errors: [], unexpected: [], unused: [] });
  }, 300_000);
});
