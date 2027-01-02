import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync } from "node:fs";

import { ORACLE_FILE, ROOT } from "./shared.ts";

const MAX_WEIGHT = 40;

const ORACLE_WEIGHT = 4;

const REPEATS = 4;

const BROWSER_FILE = ".browser.test.ts";

const NOT_PER_PR: readonly { test: RegExp; why: string }[] = [
  {
    test: /-bench\.browser\.test\.ts$/u,
    why: "they are timing benchmarks that only run in the manual bench project",
  },
  {
    test: /\/invariance-all-\d+\.browser\.test\.ts$/u,
    why: "they run every edge case under every transform in the nightly invariance-all project",
  },
];

const TESTS = ["packages/*/test/*.test.ts", "apps/*/test/*.test.ts"];

const git = (...rest: string[]): string => {
  const run = spawnSync("git", rest, { cwd: ROOT, encoding: "utf-8" });

  if (run.status !== 0) {
    throw new Error(
      `git ${rest.join(" ")} failed: ${run.stderr.trim() || run.error?.message}`
    );
  }

  return run.stdout.trim();
};

const isCommit = (ref: string): boolean =>
  spawnSync("git", ["cat-file", "-e", `${ref}^{commit}`], { cwd: ROOT })
    .status === 0;

const changedTests = (base: string): string[] => {
  const from = isCommit(base) ? git("merge-base", base, "HEAD") : base;

  return git(
    "diff",
    "--name-only",
    "--diff-filter=AMR",
    from,
    "HEAD",
    "--",
    ...TESTS
  )
    .split("\n")
    .filter(Boolean)
    .toSorted();
};

const weightOf = (file: string): number =>
  ORACLE_FILE.test(file.split("/").at(-1) ?? "") ? ORACLE_WEIGHT : 1;

const rank = (file: string): string =>
  createHash("sha1").update(file).digest("hex");

const capped = (files: readonly string[]): string[] => {
  const picked: string[] = [];
  let weight = 0;

  for (const file of files.toSorted((a, b) => rank(a).localeCompare(rank(b)))) {
    if (weight + weightOf(file) <= MAX_WEIGHT) {
      picked.push(file);
      weight += weightOf(file);
    }
  }

  return picked.toSorted();
};

const summarize = (lines: readonly string[]): void => {
  process.stdout.write(`${lines.join("\n")}\n`);

  const summary = process.env.GITHUB_STEP_SUMMARY;

  if (summary !== undefined && summary !== "") {
    appendFileSync(summary, `### Flake check\n\n${lines.join("\n\n")}\n`);
  }
};

const repeat = (files: readonly string[]): number =>
  files.length === 0
    ? 0
    : (spawnSync(
        "pnpm",
        [
          "exec",
          "vitest",
          "run",
          "--repeats",
          String(REPEATS),
          "--retry",
          "0",
          ...files,
        ],
        { cwd: ROOT, stdio: "inherit" }
      ).status ?? 1);

const main = (): void => {
  const [base, mode] = process.argv.slice(2);

  if (base === undefined || base === "" || base.startsWith("-")) {
    throw new Error(
      "usage: node scripts/flake.ts <base commit or tree> [--dry]"
    );
  }

  const changed = changedTests(base);
  const all = changed.filter(
    (file) => !NOT_PER_PR.some(({ test }) => test.test(file))
  );
  const skipped = NOT_PER_PR.flatMap(({ test, why }) => {
    const out = changed.filter((file) => test.test(file));

    return out.length > 0 ? [`Left out because ${why}: ${out.join(", ")}`] : [];
  });

  if (all.length === 0) {
    summarize(["No test file that CI runs was added or changed.", ...skipped]);

    return;
  }

  const files = capped(all);
  const left = all.filter((file) => !files.includes(file));

  summarize([
    `Running ${files.length} of ${all.length} new or changed test files ${REPEATS + 1} times without retries.`,
    ...skipped,
    ...(left.length > 0
      ? [
          `Over the cap of ${MAX_WEIGHT} (an oracle file counts ${ORACLE_WEIGHT}), so these were left out: ${left.join(", ")}`,
        ]
      : []),
  ]);

  if (mode === "--dry") {
    process.stdout.write(`${files.join("\n")}\n`);

    return;
  }

  const inBrowser = files.filter((file) => file.endsWith(BROWSER_FILE));
  const inNode = files.filter((file) => !file.endsWith(BROWSER_FILE));

  process.exitCode = Math.max(repeat(inNode), repeat(inBrowser));
};

main();
