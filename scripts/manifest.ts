import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.join(import.meta.dirname, "..");
const PACKAGE = path.join(ROOT, "packages/pomitka/package.json");
const SOURCE = path.join(ROOT, "apps/extension/static/manifest.json");
const TARGET = path.join(ROOT, "apps/extension/dist/manifest.json");

const { version } = JSON.parse(readFileSync(PACKAGE, "utf-8")) as {
  version: string;
};
const manifest = JSON.parse(readFileSync(SOURCE, "utf-8")) as Record<
  string,
  unknown
>;

writeFileSync(TARGET, `${JSON.stringify({ ...manifest, version }, null, 2)}\n`);
