import cases from "./act/all/cases.json";
import map from "./act/map.json";
import { pooled, rowOf, withPage } from "./oracle";
import type { Row } from "./oracle";
import { writeReport } from "./report";

type Case = (typeof cases)[number];

type Result = {
  act: string;
  name: string;
  title: string;
  expected: string;
  deprecated: boolean;
  certain: Row[];
  review: string[];
  skipped?: string;
};

const BASE = "/packages/pomitka/test/act/all/";
const INTERACTION = new Set(
  Object.entries(map)
    .filter(([, entry]) => "interaction" in entry && entry.interaction)
    .map(([id]) => id)
);

const skipReason = (testcase: Case): string | undefined => {
  if (INTERACTION.has(testcase.rule)) {
    return "needs interaction";
  }

  if (testcase.network) {
    return "loads or navigates to another host";
  }

  return testcase.file.endsWith(".js") ? "not a document" : undefined;
};

const resultOf = async (testcase: Case): Promise<Result> => {
  const base = {
    act: testcase.rule,
    certain: [],
    deprecated: testcase.deprecated,
    expected: testcase.expected,
    name: testcase.ruleName,
    review: [],
    title: testcase.title,
  };
  const skipped = skipReason(testcase);

  if (skipped !== undefined) {
    return { ...base, skipped };
  }

  try {
    return await withPage(
      { level: "aa", src: `${BASE}${testcase.file}` },
      (_doc, issues) => ({
        ...base,
        certain: issues
          .filter((issue) => issue.tier === "certain")
          .map((issue) => rowOf(issue)),
        review: [
          ...new Set(
            issues
              .filter((issue) => issue.tier !== "certain")
              .map((issue) => issue.rule)
          ),
        ],
      })
    );
  } catch (error) {
    return {
      ...base,
      skipped: error instanceof Error ? error.message : String(error),
    };
  }
};

const SHARDS = 4;

const runShard = async (
  shard: number
): Promise<{ ran: number; skipped: Record<string, number> }> => {
  const size = Math.ceil(cases.length / SHARDS);
  const slice = cases.slice(shard * size, (shard + 1) * size);
  const results = await pooled(slice, resultOf);

  const suspects = results.filter(
    (result) =>
      result.expected !== "failed" &&
      result.skipped === undefined &&
      result.certain.length > 0
  );
  const ran = results.filter((result) => result.skipped === undefined);

  await writeReport(`act-all-${shard + 1}`, {
    counts: {
      cases: results.length,
      caught: ran.filter(
        (result) => result.expected === "failed" && result.certain.length > 0
      ).length,
      failed: ran.filter((result) => result.expected === "failed").length,
      ran: ran.length,
      skipped: results.length - ran.length,
      suspects: suspects.length,
    },
    results,
    suspects,
  });

  const skipped: Record<string, number> = {};

  for (const result of results) {
    if (result.skipped !== undefined) {
      skipped[result.skipped] = (skipped[result.skipped] ?? 0) + 1;
    }
  }

  return { ran: ran.length, skipped };
};

export { runShard };
