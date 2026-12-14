import { execFileSync } from "node:child_process";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const PACKAGE = path.join(ROOT, "packages", "pomitka");
const TESTS = path.join(PACKAGE, "test");
const ORACLE_FILE =
  /^(?:act|act-all-\d+|apg|axe|gds|ibm|wpt|contrast-oracle|non-text-contrast-oracle|colour-oracle|replay-oracle|invariance-coverage)\.browser\.test\.ts$/u;

const sourceArg = (usage: string): string => {
  const [source] = process.argv.slice(2);

  if (source === undefined) {
    throw new Error(`usage: ${usage}`);
  }

  return source;
};

const commitOf = (source: string): string =>
  execFileSync("git", ["-C", source, "rev-parse", "HEAD"], {
    encoding: "utf-8",
  }).trim();

const escapeRegExp = (value: string): string =>
  value.replaceAll(/[.*+?^${}()|[\]\\]/gu, "\\$&");

export { ORACLE_FILE, PACKAGE, ROOT, TESTS, commitOf, escapeRegExp, sourceArg };
