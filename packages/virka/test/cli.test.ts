import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { parseArgs } from "../src/cli/args";
import { findConfig, parseConfig, urlsOf } from "../src/cli/config";
import { diffRuns, exitCodeOf, formatDiff, formatRun } from "../src/cli/format";
import type { Run } from "../src/cli/format";
import type { IssueJson, Report } from "../src/report/json";

const issueOf = (patch: Partial<IssueJson>): IssueJson => ({
  component: [],
  data: {},
  element: 'button "Save"',
  fix: { text: "fix it" },
  headline: "Text contrast is 2.1:1, needs 4.5:1",
  id: "a1",
  level: "aa",
  markup: "<button>Save</button>",
  rect: { height: 10, width: 10, x: 0, y: 0 },
  rule: "contrast",
  selector: "main > button",
  tier: "certain",
  wcag: "1.4.3",
  ...patch,
});

const reportOf = (issues: IssueJson[], url = "http://x.test/"): Report => ({
  at: "2026-01-01T00:00:00.000Z",
  colorScheme: "light",
  counts: {
    certain: issues.filter((issue) => issue.tier === "certain").length,
    review: issues.filter((issue) => issue.tier === "review").length,
  },
  issues,
  level: "aa",
  schema: "virka/1",
  stats: { checked: 1, checking: false, ms: 1, passes: 1 },
  unchecked: 0,
  url,
  version: "0.0.0",
  viewport: { height: 800, width: 1280 },
});

const runOf = (issues: IssueJson[], complete = true): Run => ({
  complete,
  report: reportOf(issues),
});

describe(parseArgs, () => {
  it("parses check flags and urls", () => {
    expect(
      parseArgs([
        "check",
        "localhost:3000",
        "--level",
        "aaa",
        "--json",
        "--all",
        "--limit=5",
      ])
    ).toStrictEqual({
      all: true,
      json: true,
      kind: "check",
      level: "aaa",
      limit: 5,
      urls: ["localhost:3000"],
    });
  });

  it("parses verify and help", () => {
    expect(parseArgs(["verify", "--against", "a.json"])).toStrictEqual({
      against: "a.json",
      kind: "verify",
    });

    expect(parseArgs([])).toStrictEqual({ kind: "help" });
    expect(parseArgs(["--version"])).toStrictEqual({ kind: "version" });
  });

  it("rejects bad input", () => {
    expect(parseArgs(["nope"]).kind).toBe("error");
    expect(parseArgs(["check", "--level", "b"]).kind).toBe("error");
    expect(parseArgs(["check", "--limit", "0"]).kind).toBe("error");
  });

  it("rejects missing values, unknown flags and verify urls", () => {
    expect(parseArgs(["check", "--limit"]).kind).toBe("error");
    expect(parseArgs(["check", "--what"]).kind).toBe("error");
    expect(parseArgs(["verify", "http://x.test"]).kind).toBe("error");
  });
});

describe("config", () => {
  it("finds the config from a nested directory", () => {
    const root = mkdtempSync(path.join(tmpdir(), "virka-config-"));
    const nested = path.join(root, "a", "b");

    mkdirSync(nested, { recursive: true });

    writeFileSync(
      path.join(root, "virka.config.json"),
      JSON.stringify({ base: "http://localhost:3000", level: "aaa" })
    );

    expect(findConfig(nested)?.config).toStrictEqual({
      base: "http://localhost:3000",
      level: "aaa",
    });
  });

  it("validates fields", () => {
    expect(() => parseConfig('{"level":"b"}')).toThrow("level");
    expect(() => parseConfig('{"routes":[1]}')).toThrow("routes");

    expect(parseConfig('{"$schema":"x","all":true}')).toStrictEqual({
      all: true,
    });
  });

  it("builds urls from arguments or base and routes", () => {
    const config = { base: "localhost:3000", routes: ["/", "/pricing"] };

    expect(urlsOf(["example.test/a"], {})).toStrictEqual([
      "http://example.test/a",
    ]);

    expect(urlsOf(["/x"], config)).toStrictEqual(["http://localhost:3000/x"]);

    expect(urlsOf([], config)).toStrictEqual([
      "http://localhost:3000/",
      "http://localhost:3000/pricing",
    ]);

    expect(urlsOf([], {})).toStrictEqual([]);
  });
});

describe(formatRun, () => {
  const certain = issueOf({});
  const review = issueOf({
    headline: "Check this",
    id: "b2",
    rule: "name",
    tier: "review",
  });

  it("prints certain issues and a next step", () => {
    const text = formatRun([runOf([certain, review])], { all: false });

    expect(text).toContain(
      'contrast  Text contrast is 2.1:1, needs 4.5:1  button "Save"  main > button'
    );

    expect(text).not.toContain("Check this");
    expect(text).toContain("1 certain issue");
    expect(text).toContain("npx virka verify");
  });

  it("marks review issues with all and caps with limit", () => {
    const text = formatRun([runOf([certain, review])], {
      all: true,
      limit: 1,
    });

    expect(text).not.toContain("Check this");
    expect(text).toContain("+1 more");

    expect(formatRun([runOf([certain, review])], { all: true })).toContain(
      "~ name  Check this"
    );
  });

  it("uses the component when there is one", () => {
    const text = formatRun(
      [runOf([issueOf({ component: ["Button", "Form"] })])],
      {
        all: false,
      }
    );

    expect(text).toContain("Button in Form");
  });

  it("flags incomplete runs", () => {
    expect(formatRun([runOf([], false)], { all: false })).toContain(
      "incomplete"
    );
  });
});

describe(diffRuns, () => {
  it("sorts findings into fixed, still, new and unstable", () => {
    const old = [
      reportOf([issueOf({ id: "fixed" }), issueOf({ id: "still" })]),
    ];
    const first = [
      reportOf([
        issueOf({ id: "still" }),
        issueOf({ id: "new" }),
        issueOf({ id: "flaky" }),
      ]),
    ];
    const second = [
      reportOf([issueOf({ id: "still" }), issueOf({ id: "new" })]),
    ];
    const diff = diffRuns(old, first, second);

    expect(diff.fixed.map((entry) => entry.issue.id)).toStrictEqual(["fixed"]);
    expect(diff.still.map((entry) => entry.issue.id)).toStrictEqual(["still"]);
    expect(diff.added.map((entry) => entry.issue.id)).toStrictEqual(["new"]);

    expect(diff.unstable.map((entry) => entry.issue.id)).toStrictEqual([
      "flaky",
    ]);

    expect(formatDiff(diff, [runOf([])])).toContain("fixed 1");
  });
});

describe(exitCodeOf, () => {
  it("maps outcomes to exit codes", () => {
    expect(exitCodeOf({ certain: 0, incomplete: false })).toBe(0);
    expect(exitCodeOf({ certain: 2, incomplete: false })).toBe(1);
    expect(exitCodeOf({ certain: 0, incomplete: true })).toBe(5);
    expect(exitCodeOf({ certain: 1, incomplete: true })).toBe(1);
  });
});
