import { readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

const CHANGELOG = path.resolve(import.meta.dirname, "../CHANGELOG.md");

const HEADING = /^## (?<version>\S+) \((?<date>\d{4}-\d{2}-\d{2})\)$/u;

type Entry = { version: string; date: string; notes: string[] };

const entries = (): Entry[] => {
  const found: Entry[] = [];

  for (const line of readFileSync(CHANGELOG, "utf-8").split("\n")) {
    const groups = HEADING.exec(line)?.groups;

    if (groups?.version !== undefined && groups.date !== undefined) {
      found.push({ date: groups.date, notes: [], version: groups.version });
    } else if (found.length > 0 && line.trim() !== "") {
      found.at(-1)?.notes.push(line);
    }
  }

  return found;
};

const [version, mode] = process.argv.slice(2);
const entry = entries().find((item) => item.version === version);

if (entry === undefined || entry.notes.length === 0) {
  process.stderr.write(`no CHANGELOG.md entry for ${version}\n`);
  process.exit(1);
}

process.stdout.write(
  mode === "--date"
    ? `${entry.date}\n`
    : `${entry.notes.join("\n")}\n\n[changelog](https://github.com/pqoqubbw/pomitka/blob/main/CHANGELOG.md)\n`
);
