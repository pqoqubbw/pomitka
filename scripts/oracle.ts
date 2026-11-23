import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";

import { ORACLE_FILE, ROOT, TESTS } from "./shared.ts";

const filters = process.argv.slice(2);

const files = readdirSync(TESTS)
  .filter((name) => ORACLE_FILE.test(name))
  .filter(
    (name) =>
      filters.length === 0 || filters.some((filter) => name.includes(filter))
  )
  .toSorted()
  .map((name) => path.join("packages/pomitka/test", name));

const failed: string[] = [];

for (const file of files) {
  process.stdout.write(`\noracle ${file}\n`);

  const run = spawnSync(
    "pnpm",
    ["exec", "vitest", "run", "--project", "oracle", file],
    { cwd: ROOT, stdio: "inherit" }
  );

  if (run.status !== 0) {
    failed.push(file);
  }
}

process.stdout.write(
  failed.length === 0
    ? `\nall ${files.length} oracle files passed\n`
    : `\nfailed: ${failed.join(", ")}\n`
);

if (failed.length > 0) {
  process.exitCode = 1;
}
