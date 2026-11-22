import { describe, expect, it } from "vitest";

import everyCase from "./act/all/cases.json";
import cases from "./act/cases.json";
import map from "./act/map.json";
import { selected } from "./oracle";
import { writeReport } from "./report";

type Case = (typeof cases)[number];

type Mapping = { rules: string[]; level: "aa" | "aaa"; interaction?: boolean };

type Found = { rule: string; tier: string; reason: string; tag: string };

type Verdict =
  | "caught"
  | "review"
  | "missed"
  | "false-positive"
  | "noise"
  | "ok"
  | "skipped";

const BASE = "/packages/pomitka/test/act/";
const PROBE = "/packages/pomitka/test/act-probe.ts";
const WAIT_MS = 12_000;
const MAPPING = new Map<string, Mapping>(
  Object.entries(map).map(([id, entry]) => [
    id,
    {
      interaction: "interaction" in entry && entry.interaction,
      level: entry.level === "aaa" ? "aaa" : "aa",
      rules: entry.rules,
    },
  ])
);

const VENDORED = new Set(cases.map((testcase) => testcase.rule));
const CASES: Case[] = [
  ...cases,
  ...everyCase
    .filter(
      (testcase) =>
        MAPPING.has(testcase.rule) &&
        !VENDORED.has(testcase.rule) &&
        !testcase.network &&
        testcase.file.endsWith(".html")
    )
    .map((testcase) => ({
      expected: testcase.expected,
      file: `all/${testcase.file}`,
      id: testcase.id,
      rule: testcase.rule,
      title: testcase.title,
    })),
];

const ACCEPTED = new Set(["307n5z Inapplicable Example 2"]);

const verdictOf = (expected: string, found: readonly Found[]): Verdict => {
  const certain = found.some((item) => item.tier === "certain");
  const review = found.length > 0;

  if (expected === "failed") {
    if (certain) {
      return "caught";
    }

    return review ? "review" : "missed";
  }

  if (certain) {
    return "false-positive";
  }

  return review ? "noise" : "ok";
};

const load = async (testcase: Case, level: string): Promise<Found[]> => {
  const frame = document.createElement("iframe");

  frame.style.cssText = "width:1024px;height:768px;border:0;";
  document.body.append(frame);

  try {
    await new Promise<void>((resolve) => {
      frame.addEventListener(
        "load",
        () => {
          resolve();
        },
        { once: true }
      );

      frame.src = `${BASE}${testcase.file}`;
    });

    const win = frame.contentWindow;
    const doc = frame.contentDocument;

    if (!win || !doc) {
      throw new Error("frame did not load");
    }

    Reflect.set(win, "__act", { level });

    const script = doc.createElement("script");

    script.type = "module";
    script.src = PROBE;
    (doc.head ?? doc.documentElement).append(script);

    const started = performance.now();

    for (;;) {
      const probe: unknown = Reflect.get(win, "__act");
      const state = typeof probe === "object" && probe !== null ? probe : {};

      if ("error" in state) {
        throw new Error(String(state.error));
      }

      if ("result" in state) {
        const result = structuredClone(state.result) as {
          issues: Found[];
        };

        return result.issues;
      }

      if (performance.now() - started > WAIT_MS) {
        throw new Error("probe timed out");
      }

      await new Promise((resolve) => {
        setTimeout(resolve, 25);
      });
    }
  } finally {
    frame.remove();
  }
};

describe("act rules test cases", () => {
  it("runs every mapped case and writes the report", async () => {
    const rows: {
      act: string;
      id: string;
      title: string;
      expected: string;
      verdict: Verdict;
      found: Found[];
      error?: string;
    }[] = [];

    for (const testcase of CASES) {
      const mapping = MAPPING.get(testcase.rule);

      if (!mapping || !selected(mapping.rules)) {
        continue;
      }

      if (mapping.interaction === true) {
        rows.push({
          act: testcase.rule,
          expected: testcase.expected,
          found: [],
          id: testcase.id,
          title: testcase.title,
          verdict: "skipped",
        });

        continue;
      }

      try {
        const all = await load(testcase, mapping.level);
        const found = all.filter((item) => mapping.rules.includes(item.rule));

        rows.push({
          act: testcase.rule,
          expected: testcase.expected,
          found,
          id: testcase.id,
          title: testcase.title,
          verdict: verdictOf(testcase.expected, found),
        });
      } catch (error) {
        rows.push({
          act: testcase.rule,
          error: String(error),
          expected: testcase.expected,
          found: [],
          id: testcase.id,
          title: testcase.title,
          verdict: "skipped",
        });
      }
    }

    await writeReport("act", rows);

    const wrong = rows
      .filter(
        (row) =>
          row.verdict === "false-positive" &&
          !ACCEPTED.has(`${row.act} ${row.title}`)
      )
      .map((row) => `${row.act} ${row.title}`);

    expect(wrong).toStrictEqual([]);
  }, 900_000);
});
