import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import * as icons from "./icons.ts";
import * as tokens from "./tokens.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const OXFMT = path.join(ROOT, "node_modules", ".bin", "oxfmt");
const OUTPUTS = [icons, tokens] as const;

const format = (file: string, text: string): string => {
  const result = spawnSync(OXFMT, ["--stdin-filepath", file], {
    cwd: ROOT,
    encoding: "utf-8",
    input: text,
  });

  if (result.status !== 0) {
    throw new Error(`oxfmt failed on ${file}: ${result.stderr}`);
  }

  return result.stdout;
};

const stale = (): string[] =>
  OUTPUTS.filter(
    (output) =>
      readFileSync(output.OUT, "utf-8") !== format(output.OUT, output.build())
  ).map((output) => path.relative(ROOT, output.OUT));

const write = (): void => {
  for (const output of OUTPUTS) {
    writeFileSync(output.OUT, format(output.OUT, output.build()));
  }
};

if (import.meta.main) {
  if (process.argv.includes("--check")) {
    const files = stale();

    if (files.length > 0) {
      process.stderr.write(
        `${files.join(", ")} out of date, run pnpm design\n`
      );

      process.exitCode = 1;
    }
  } else {
    write();
  }
}

export { stale };
