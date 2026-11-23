import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

type Expectations = {
  rule?: string;
  description?: string;
  passes?: unknown[];
  violations?: unknown[];
  incomplete?: unknown[];
};

const [source] = process.argv.slice(2);

if (source === undefined) {
  throw new Error("usage: node scripts/axe.ts <clone of dequelabs/axe-core>");
}

const ROOT = path.resolve(import.meta.dirname, "..");
const TARGET = path.join(ROOT, "packages", "pomitka", "test", "axe");
const FROM = path.join(source, "test", "integration", "rules");
const HEADER = `The files in this folder are copied from axe-core
(https://github.com/dequelabs/axe-core, test/integration/rules).

Copyright (c) 2015 - 2026 Deque Systems, Inc.

Exhibit A - Source Code Form License Notice

      This Source Code Form is subject to the
      terms of the Mozilla Public License, v.
      2.0. If a copy of the MPL was not
      distributed with this file, You can
      obtain one at
      http://mozilla.org/MPL/2.0/.

The full text of the Mozilla Public License, version 2.0, follows.

`;

const isExpectations = (value: unknown): value is Expectations =>
  typeof value === "object" && value !== null && "rule" in value;

rmSync(path.join(TARGET, "rules"), { force: true, recursive: true });

const cases: {
  rule: string;
  description: string;
  html: string;
  passes: unknown[];
  violations: unknown[];
  incomplete: unknown[];
}[] = [];

for (const entry of readdirSync(FROM, { recursive: true })
  .map(String)
  .toSorted((a, b) => a.localeCompare(b))) {
  const file = entry;
  const extension = path.extname(file);

  if (extension !== ".html" && extension !== ".json") {
    continue;
  }

  const to = path.join(TARGET, "rules", file);

  mkdirSync(path.dirname(to), { recursive: true });
  cpSync(path.join(FROM, file), to);

  if (extension !== ".json") {
    continue;
  }

  const parsed: unknown = JSON.parse(
    readFileSync(path.join(FROM, file), "utf-8")
  );
  const html = file.replace(/\.json$/u, ".html");

  if (!isExpectations(parsed) || !existsSync(path.join(FROM, html))) {
    continue;
  }

  cases.push({
    description: parsed.description ?? "",
    html: path.join("rules", html),
    incomplete: parsed.incomplete ?? [],
    passes: parsed.passes ?? [],
    rule: parsed.rule ?? "",
    violations: parsed.violations ?? [],
  });
}

writeFileSync(
  path.join(TARGET, "LICENSE"),
  `${HEADER}${readFileSync(path.join(source, "LICENSE"), "utf-8")}`
);

writeFileSync(
  path.join(TARGET, "cases.json"),
  `${JSON.stringify(cases, null, 2)}\n`
);

console.log(`${cases.length} fixtures`);
