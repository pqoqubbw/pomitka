import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { PACKAGE, ROOT, TESTS, escapeRegExp } from "./shared.ts";

type Counts = Record<string, number>;

type Entry = {
  certain: boolean;
  fixtures: { expectations: number; edges: number; invariance: number };
  oracle: Record<string, Counts>;
  mutation:
    | "not run"
    | {
        total: number;
        killed: number;
        equivalent: number;
        survived: number;
        score: number;
        survivors: string[];
      };
};

type MutationResult = {
  id: string;
  before: string;
  rules: string[];
  status: string;
};

type RuleMeta = { meta: { id: string; tier?: string } };

const REPORTS = path.join(ROOT, ".vitest");
const OUT = path.join(TESTS, "ledger.json");
const ENGINE = process.env.POMITKA_LEDGER_ENGINE ?? "chromium";

const read = (file: string): unknown =>
  existsSync(file) ? JSON.parse(readFileSync(file, "utf-8")) : null;

const CORE = path.join(PACKAGE, "dist/core.js");

const rules = async (): Promise<Map<string, boolean>> => {
  if (!existsSync(CORE)) {
    throw new Error("run pnpm build first: the ledger reads RULES from dist");
  }

  const { RULES } = (await import(pathToFileURL(CORE).href)) as {
    RULES: readonly RuleMeta[];
  };

  return new Map(
    RULES.map((rule) => [rule.meta.id, rule.meta.tier === "certain"])
  );
};

const tables = (text: string): Map<string, number> => {
  const sizes = new Map<string, number>();

  for (const match of text.matchAll(
    /const (?<name>[A-Z][A-Z0-9_]*)[^=]*=\s*\[/gu
  )) {
    const end = text.indexOf("\n];", match.index);
    const block = text.slice(match.index, end === -1 ? undefined : end);
    const cases =
      (block.match(/\bwhy:/gu)?.length ?? 0) +
      (block.match(/\bedge\(/gu)?.length ?? 0);

    sizes.set(match.groups?.name ?? "", cases);
  }

  return sizes;
};

const fixtures = (ids: readonly string[]): Map<string, Entry["fixtures"]> => {
  const result = new Map<string, Entry["fixtures"]>(
    ids.map((id) => [id, { edges: 0, expectations: 0, invariance: 0 }])
  );
  const files = readdirSync(TESTS).filter((name) => name.endsWith(".ts"));

  for (const name of files) {
    const text = readFileSync(path.join(TESTS, name), "utf-8");
    const sizes = tables(text);

    for (const id of ids) {
      const entry = result.get(id);

      if (!entry) {
        continue;
      }

      const pattern = new RegExp(
        `(?<![\\w-])${escapeRegExp(id)}:(?:certain|review)\\b`,
        "gu"
      );
      const hits = text.match(pattern)?.length ?? 0;

      if (name.startsWith("invariance")) {
        entry.invariance +=
          text.match(new RegExp(`name: "${escapeRegExp(id)}:`, "gu"))?.length ??
          0;

        continue;
      }

      entry.expectations += hits;

      for (const match of text.matchAll(
        new RegExp(
          `(?:^\\s+|[{,]\\s*)"?${escapeRegExp(id)}"?: (?<table>[A-Z][A-Z0-9_]*\\b|\\[[^\\]]*\\])`,
          "gmu"
        )
      )) {
        for (const table of (match.groups?.table ?? "").match(
          /[A-Z][A-Z0-9_]*/gu
        ) ?? []) {
          entry.edges += sizes.get(table) ?? 0;
        }
      }
    }
  }

  return result;
};

type Add = (rule: string, source: string, key: string) => void;

type ActRow = { act: string; expected: string; verdict: string };

type AxeCheck = {
  axe: string;
  list: string;
  verdict: string;
  certain: { rule: string }[];
};

const fromAct = (add: Add): void => {
  const map = (read(path.join(TESTS, "act/map.json")) ?? {}) as Record<
    string,
    { rules: string[] }
  >;
  const rows = (read(path.join(REPORTS, `act-${ENGINE}.json`)) ??
    []) as ActRow[];

  for (const row of rows) {
    for (const rule of map[row.act]?.rules ?? []) {
      add(rule, "act", row.verdict === "skipped" ? "skipped" : row.expected);

      if (row.verdict === "false-positive") {
        add(rule, "act", "certain where the oracle passes");
      }
    }
  }
};

const fromAxe = (add: Add): void => {
  const map = (read(path.join(TESTS, "axe-map.json")) ?? {}) as Record<
    string,
    { rules: string[] }
  >;
  const report = (read(path.join(REPORTS, `axe-${ENGINE}.json`)) ?? {
    checks: [],
  }) as { checks: AxeCheck[] };

  for (const check of report.checks) {
    for (const rule of map[check.axe]?.rules ?? []) {
      add(rule, "axe", check.verdict === "skipped" ? "skipped" : check.list);

      if (
        check.verdict === "false-positive" &&
        check.certain.some((row) => row.rule === rule)
      ) {
        add(rule, "axe", "certain where the oracle passes");
      }
    }
  }
};

const ibmLabel = (key: string): string => {
  const [value, verdict] = key.split(" ");

  return verdict === "skipped" || verdict === "not-judged"
    ? "skipped"
    : (value ?? "").toLowerCase();
};

const fromIbm = (add: Add): void => {
  const map = (read(path.join(TESTS, "ibm-map.json")) ?? {}) as Record<
    string,
    string[]
  >;
  const report = (read(path.join(REPORTS, `ibm-${ENGINE}.json`)) ?? {
    falsePositives: {},
    perRule: {},
  }) as {
    falsePositives: Record<string, unknown[]>;
    perRule: Record<string, Counts>;
  };

  for (const [ibmRule, counts] of Object.entries(report.perRule)) {
    for (const rule of map[ibmRule] ?? []) {
      for (const [key, count] of Object.entries(counts)) {
        for (let index = 0; index < count; index += 1) {
          add(rule, "ibm", ibmLabel(key));
        }
      }
    }
  }

  for (const [rule, rows] of Object.entries(report.falsePositives)) {
    for (const _row of rows) {
      add(rule, "ibm", "certain where the oracle passes");
    }
  }
};

const oracle = (
  ids: readonly string[]
): Map<string, Record<string, Counts>> => {
  const result = new Map<string, Record<string, Counts>>(
    ids.map((id) => [id, {}])
  );

  const add: Add = (rule, source, key) => {
    const entry = result.get(rule);

    if (entry) {
      entry[source] ??= {};
      entry[source][key] = (entry[source][key] ?? 0) + 1;
    }
  };

  fromAct(add);
  fromAxe(add);
  fromIbm(add);

  return result;
};

const mutation = (
  id: string,
  results: readonly MutationResult[]
): Entry["mutation"] => {
  const own = results.filter(
    (result) => result.rules.includes(id) && result.status !== "invalid"
  );
  const killed = own.filter(
    (result) => result.status === "killed" || result.status === "timeout"
  ).length;
  const survivors = own.filter((result) => result.status === "survived");
  const equivalent = own.filter(
    (result) => result.status === "equivalent"
  ).length;
  const total = killed + survivors.length;

  if (total + equivalent === 0) {
    return "not run";
  }

  return {
    equivalent,
    killed,
    score: total === 0 ? 1 : Math.round((killed / total) * 100) / 100,
    survived: survivors.length,
    survivors: survivors.map((result) => `${result.id} ${result.before}`),
    total,
  };
};

const main = async (): Promise<void> => {
  const all = await rules();
  const ids = [...all.keys()];
  const fixtureCounts = fixtures(ids);
  const oracleCounts = oracle(ids);
  const mutations = readdirSync(REPORTS)
    .filter((name) => /^mutate-\d+\.json$/u.test(name))
    .flatMap(
      (name) =>
        (
          read(path.join(REPORTS, name)) as {
            results: MutationResult[];
          } | null
        )?.results ?? []
    );
  const ledger: Record<string, Entry> = {};

  for (const id of ids.toSorted()) {
    ledger[id] = {
      certain: all.get(id) ?? false,
      fixtures: fixtureCounts.get(id) ?? {
        edges: 0,
        expectations: 0,
        invariance: 0,
      },
      mutation: mutation(id, mutations),
      oracle: oracleCounts.get(id) ?? {},
    };
  }

  writeFileSync(
    OUT,
    `${JSON.stringify(
      {
        engine: ENGINE,
        note: "oracle: cases (act) or nodes (axe, ibm) per expected outcome from the last pnpm oracle run in this engine; 'certain where the oracle passes' is a raw disagreement, the strict act and axe gates fail on unaccepted ones and ibm runs as a report. fixtures: data-expect and expectation strings, edge-table cases, invariance fixtures. mutation: pnpm mutate results (killed includes timeouts, equivalent counts mutants listed in scripts/mutate-equivalent.json and stays out of the score, survivors lists each mutant no test caught), or 'not run' when no mutant of the rule ran.",
        rules: ledger,
      },
      null,
      2
    )}\n`
  );

  spawnSync("pnpm", ["exec", "oxfmt", OUT], { cwd: ROOT, stdio: "ignore" });

  process.stdout.write(
    `wrote ${path.relative(ROOT, OUT)} for ${ids.length} rules\n`
  );
};

await main();
