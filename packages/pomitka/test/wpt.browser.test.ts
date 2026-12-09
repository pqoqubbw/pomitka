import { describe, expect, it } from "vitest";

import { FRAME_CSS, pooled } from "./oracle";
import { writeReport } from "./report";
import pages from "./wpt/cases.json";

type Page = (typeof pages)[number];

type Measured = {
  kind: "label" | "role";
  testname: string;
  expected: string[];
  name: string;
  role: string;
  unsure: boolean;
  html: string;
};

type Verdict = "pass" | "fail" | "unspecified" | "error";

type Row = {
  file: string;
  folder: string;
  tentative: boolean;
  kind: "label" | "role" | "page";
  testname: string;
  expected: string[];
  actual: string;
  verdict: Verdict;
  unsure: boolean;
  html: string;
};

type Tally = { pass: number; fail: number; unspecified: number };

type FolderSummary = {
  labels: Tally;
  roles: Tally;
  tentativeLabels: Tally;
  tentativeRoles: Tally;
};

const BASE = "/packages/pomitka/test/wpt/";
const PROBE = "/__pomitka/probe/wpt-probe.js";
const PROBE_POLL_MS = 25;

const WAIT_MS = 10_000;
const ASCII_WHITESPACE = /[\t\n\f\r ]+/gu;
const ROLE_NAME = /^[a-z-]*$/u;
const EDGE_SPACE = /^ | $/gu;
const AMBIGUOUS = "SPEC_AMBIGUOUS";
const TALLY_KEYS = {
  label: ["labels", "tentativeLabels"],
  role: ["roles", "tentativeRoles"],
} as const;
const SYNONYMS: ReadonlyMap<string, string> = new Map([
  ["img", "image"],
  ["presentation", "none"],
]);

const normalise = (text: string): string =>
  text.replaceAll(ASCII_WHITESPACE, " ").replaceAll(EDGE_SPACE, "");

const computedRole = (role: string): string => SYNONYMS.get(role) ?? role;

const isUnspecified = (measured: Measured): boolean =>
  measured.kind === "role"
    ? !measured.expected.some((role) => ROLE_NAME.test(role))
    : measured.expected.some((label) => label.startsWith(AMBIGUOUS));

const verdictOf = (measured: Measured, actual: string): Verdict => {
  if (isUnspecified(measured)) {
    return "unspecified";
  }

  return measured.expected.includes(actual) ? "pass" : "fail";
};

const load = async (page: Page): Promise<Measured[]> => {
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

      frame.src = `${BASE}${page.file}`;
    });

    const win = frame.contentWindow;
    const doc = frame.contentDocument;

    if (!win || !doc) {
      throw new Error("frame did not load");
    }

    Reflect.set(win, "__wpt", { checks: page.checks });

    const script = doc.createElement("script");

    script.src = PROBE;
    (doc.head ?? doc.documentElement).append(script);

    const started = performance.now();

    for (;;) {
      const probe: unknown = Reflect.get(win, "__wpt");
      const state = typeof probe === "object" && probe !== null ? probe : {};

      if ("error" in state) {
        throw new Error(String(state.error));
      }

      if ("result" in state) {
        return structuredClone(state.result) as Measured[];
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

const emptyTally = (): Tally => ({ fail: 0, pass: 0, unspecified: 0 });

const push = (
  groups: Record<string, string[]>,
  key: string,
  line: string
): void => {
  const list = groups[key] ?? [];

  list.push(line);
  groups[key] = list;
};

const summarise = (rows: readonly Row[]) => {
  const folders: Record<string, FolderSummary> = {};
  const causes: Record<string, string[]> = {};

  for (const row of rows) {
    if (row.kind === "page") {
      push(causes, "page did not load", `${row.file}: ${row.actual}`);
      continue;
    }

    const folder = folders[row.folder] ?? {
      labels: emptyTally(),
      roles: emptyTally(),
      tentativeLabels: emptyTally(),
      tentativeRoles: emptyTally(),
    };

    folders[row.folder] = folder;

    const key = TALLY_KEYS[row.kind][row.tentative ? 1 : 0];

    if (row.verdict !== "error") {
      folder[key][row.verdict] += 1;
    }

    if (row.verdict === "fail") {
      const cause =
        row.kind === "role"
          ? `role: expected ${row.expected.join(" | ")}, got "${row.actual}"`
          : `label: ${row.file}`;

      push(
        causes,
        cause,
        `${row.testname} :: expected "${row.expected.join('" | "')}", got "${row.actual}"${row.unsure ? " (unsure)" : ""}`
      );
    }
  }

  return { causes, folders };
};

const rowsOf = async (page: Page): Promise<Row[]> => {
  const base = {
    file: page.file,
    folder: page.folder,
    tentative: page.tentative,
  };

  try {
    const measuredRows = await load(page);

    return measuredRows.map((measured) => {
      const actual =
        measured.kind === "label"
          ? normalise(measured.name)
          : computedRole(measured.role);

      return {
        ...base,
        actual,
        expected: measured.expected,
        html: measured.html,
        kind: measured.kind,
        testname: measured.testname,
        unsure: measured.unsure,
        verdict: verdictOf(measured, actual),
      };
    });
  } catch (error) {
    return [
      {
        ...base,
        actual: String(error),
        expected: [],
        html: "",
        kind: "page",
        testname: page.file,
        unsure: false,
        verdict: "error",
      },
    ];
  }
};

describe("web platform tests accname and role cases", () => {
  it("runs every vendored case and writes the report", async () => {
    const perPage = await pooled(pages, rowsOf);
    const rows = perPage.flat();

    await writeReport("wpt", rows);
    await writeReport("wpt-summary", summarise(rows));

    expect(rows.filter((row) => row.verdict !== "error")).toHaveLength(1385);
  }, 900_000);
});
