import { describe, expect, it } from "vitest";
import { server } from "vitest/browser";

import { ACT_ACCEPTED } from "./accepted";
import everyCase from "./act/all/cases.json";
import cases from "./act/cases.json";
import map from "./act/map.json";
import { FRAME_CSS, NARROWED, pooled, selected } from "./oracle";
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
const PROBE = "/__pomitka/probe/act-probe.js";
const XHTML = "http://www.w3.org/1999/xhtml";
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

const PROBE_POLL_MS = 25;

const INSTANT_REFRESH = new Set([
  "24a98a3ff6a69e073f768bb198671ea6a1c4568a",
  "49d79a4e4e4a994a8eb7cf2eaf59c99d2251cac5",
  "6a414a1455a58e4505d7c550486d628f0fd80fdd",
  "d48be8e9b638b9c27714cb3118a335376ed65f0f",
]);

const FIREFOX_REFRESH =
  "firefox cancels the probe script when a zero-delay meta refresh starts";

const ENGINE_SKIPS: Readonly<Record<string, Record<string, number>>> = {
  firefox: { [FIREFOX_REFRESH]: INSTANT_REFRESH.size },
};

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

  frame.style.cssText = FRAME_CSS;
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

    const script = doc.createElementNS(XHTML, "script");

    script.setAttribute("src", PROBE);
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
        setTimeout(resolve, PROBE_POLL_MS);
      });
    }
  } finally {
    frame.remove();
  }
};

type Row = {
  act: string;
  id: string;
  title: string;
  expected: string;
  verdict: Verdict;
  found: Found[];
  error?: string;
};

const rowOf = async (testcase: Case): Promise<Row> => {
  const mapping = MAPPING.get(testcase.rule) ?? { level: "aa", rules: [] };
  const { expected, id, rule: act, title } = testcase;

  if (mapping.interaction === true) {
    return { act, expected, found: [], id, title, verdict: "skipped" };
  }

  if (server.browser === "firefox" && INSTANT_REFRESH.has(id)) {
    return {
      act,
      error: FIREFOX_REFRESH,
      expected,
      found: [],
      id,
      title,
      verdict: "skipped",
    };
  }

  try {
    const all = await load(testcase, mapping.level);
    const found = all.filter((item) => mapping.rules.includes(item.rule));

    return {
      act,
      expected,
      found,
      id,
      title,
      verdict: verdictOf(expected, found),
    };
  } catch (error) {
    return {
      act,
      error: error instanceof Error ? error.message : String(error),
      expected,
      found: [],
      id,
      title,
      verdict: "skipped",
    };
  }
};

describe("act rules test cases", () => {
  it("runs every mapped case and writes the report", async () => {
    const rows = await pooled(
      CASES.filter((testcase) => {
        const mapping = MAPPING.get(testcase.rule);

        return mapping !== undefined && selected(mapping.rules);
      }),
      rowOf
    );

    await writeReport("act", rows);

    const found = rows
      .filter((row) => row.verdict === "false-positive")
      .flatMap((row) =>
        row.found
          .filter((item) => item.tier === "certain")
          .map((item) => `${row.act} ${row.title} ${item.rule}:${item.tier}`)
      );

    expect({
      unexpected: [...new Set(found)].filter(
        (key) => !Object.hasOwn(ACT_ACCEPTED, key)
      ),
      unused: NARROWED
        ? []
        : Object.keys(ACT_ACCEPTED).filter((key) => !found.includes(key)),
    }).toStrictEqual({ unexpected: [], unused: [] });

    const skipped: Record<string, number> = {};

    for (const row of rows.filter((item) => item.verdict === "skipped")) {
      const reason = row.error ?? "needs interaction";

      skipped[reason] = (skipped[reason] ?? 0) + 1;
    }

    expect(
      NARROWED || {
        ran: rows.filter((row) => row.verdict !== "skipped").length,
        skipped,
      }
    ).toStrictEqual(
      NARROWED || {
        ran: 863 - INSTANT_REFRESH.size * Number(server.browser === "firefox"),
        skipped: {
          "needs interaction": 19,
          "no body": 8,
          ...ENGINE_SKIPS[server.browser],
        },
      }
    );
  }, 900_000);
});
