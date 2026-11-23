import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";

const EXTENSION = path.resolve(import.meta.dirname, "../apps/extension");
const DIST = path.join(EXTENSION, "dist");
const OUT = path.join(EXTENSION, "release");

const { version } = JSON.parse(
  readFileSync(path.join(DIST, "manifest.json"), "utf-8")
) as { version: string };

const file = path.join(OUT, `pomitka-${version}.zip`);

mkdirSync(OUT, { recursive: true });
rmSync(file, { force: true });
execFileSync("zip", ["-qrX", file, ".", "-x", "*.DS_Store"], { cwd: DIST });
process.stdout.write(`${file}\n`);
