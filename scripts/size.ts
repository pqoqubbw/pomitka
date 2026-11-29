import { readFileSync } from "node:fs";
import path from "node:path";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";

type Budget = { file: string; limit: number };

type Row = Budget & { brotli: number; gzip: number; raw: number };

const DIST = path.join(import.meta.dirname, "../packages/pomitka/dist");

const BUDGETS: readonly Budget[] = [
  { file: "pomitka.iife.js", limit: 268_800 },
  { file: "pomitka.cli.iife.js", limit: 135_100 },
  { file: "pomitka.chain.iife.js", limit: 1120 },
  { file: "cli.js", limit: 39_700 },
  { file: "vite.js", limit: 3590 },
  { file: "instance.js", limit: 2160 },
  { file: "react.js", limit: 990 },
  { file: "lens.js", limit: 810 },
  { file: "index.js", limit: 330 },
  { file: "core.js", limit: 250 },
  { file: "production.js", limit: 360 },
  { file: "noop.js", limit: 520 },
  { file: "react-noop.js", limit: 100 },
];

const measure = (budget: Budget): Row => {
  const bytes = readFileSync(path.join(DIST, budget.file));
  const brotli = brotliCompressSync(bytes, {
    params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
  }).length;

  return {
    ...budget,
    brotli,
    gzip: gzipSync(bytes, { level: 9 }).length,
    raw: bytes.length,
  };
};

const rows = BUDGETS.map(measure);

for (const row of rows) {
  const mark = row.gzip > row.limit ? "over" : "ok";

  process.stdout.write(
    `${mark.padEnd(5)}${row.file.padEnd(24)}${String(row.raw).padStart(9)} raw${String(row.gzip).padStart(9)} gzip${String(row.brotli).padStart(9)} br  limit ${row.limit}\n`
  );
}

if (rows.some((row) => row.gzip > row.limit)) {
  process.exitCode = 1;
}
