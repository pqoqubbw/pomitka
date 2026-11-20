import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

type Testcase = {
  ruleId: string;
  ruleName: string;
  testcaseId: string;
  testcaseTitle: string;
  expected: "passed" | "failed" | "inapplicable";
  relativePath: string;
  url: string;
};

const SHRINK: Record<string, string[]> = {
  ".mp3": ["-ac", "1", "-ar", "8000", "-b:a", "8k"],
  ".mp4": [
    "-vf",
    "scale=64:-2,fps=5",
    "-c:v",
    "libx264",
    "-crf",
    "40",
    "-c:a",
    "aac",
    "-ac",
    "1",
    "-ar",
    "16000",
    "-b:a",
    "8k",
  ],
  ".webm": [
    "-vf",
    "scale=64:-2,fps=5",
    "-c:v",
    "libvpx-vp9",
    "-crf",
    "55",
    "-b:v",
    "0",
    "-c:a",
    "libopus",
    "-ac",
    "1",
    "-b:a",
    "6k",
  ],
};

const shrink = (file: string): void => {
  const options = SHRINK[path.extname(file)];

  if (options === undefined) {
    return;
  }

  const temporary = `${file}.small${path.extname(file)}`;

  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-y",
    "-i",
    file,
    ...options,
    temporary,
  ]);

  rmSync(file);
  cpSync(temporary, file);
  rmSync(temporary);
};

const [source] = process.argv.slice(2);

if (source === undefined) {
  throw new Error(
    "usage: node scripts/act.ts <path to a clone of w3c/wcag-act-rules>"
  );
}

const ROOT = path.resolve(import.meta.dirname, "..");
const TARGET = path.join(ROOT, "packages", "pomitka", "test", "act");
const ASSETS = path.join(source, "content-assets", "wcag-act-rules");
const ASSET_REF = /\/test-assets\/[^"')\s]+/gu;
const isTestcase = (value: unknown): value is Testcase =>
  typeof value === "object" &&
  value !== null &&
  "ruleId" in value &&
  "testcaseId" in value &&
  "url" in value;

const mapped: unknown = JSON.parse(
  readFileSync(path.join(TARGET, "map.json"), "utf-8")
);
const listed: unknown = JSON.parse(
  readFileSync(path.join(ASSETS, "testcases.json"), "utf-8")
);
const map = new Set(
  typeof mapped === "object" && mapped !== null ? Object.keys(mapped) : []
);
const testcases: unknown[] =
  typeof listed === "object" &&
  listed !== null &&
  "testcases" in listed &&
  Array.isArray(listed.testcases)
    ? listed.testcases
    : [];
const all = { testcases: testcases.filter(isTestcase) };

rmSync(path.join(TARGET, "cases"), { force: true, recursive: true });
rmSync(path.join(TARGET, "test-assets"), { force: true, recursive: true });

const cases = all.testcases.filter((testcase) => map.has(testcase.ruleId));
const assets = new Set<string>();
const manifest = cases.map((testcase) => {
  const name = path.basename(testcase.url);
  const from = path.join(ASSETS, "testcases", testcase.ruleId, name);
  const file = path.join("cases", testcase.ruleId, name);
  let text = readFileSync(from, "utf-8");

  for (const ref of text.match(ASSET_REF) ?? []) {
    assets.add(ref.split(/[?#]/u)[0] ?? ref);
  }

  text = text
    .replaceAll(
      "/WAI/content-assets/wcag-act-rules/test-assets/",
      "/test-assets/"
    )
    .replaceAll("/test-assets/", "../../test-assets/");

  mkdirSync(path.dirname(path.join(TARGET, file)), { recursive: true });
  writeFileSync(path.join(TARGET, file), text);

  return {
    expected: testcase.expected,
    file,
    id: testcase.testcaseId,
    rule: testcase.ruleId,
    title: testcase.testcaseTitle,
  };
});

for (const ref of assets) {
  const from = path.join(ASSETS, ref);

  if (existsSync(from)) {
    const to = path.join(TARGET, ref);

    mkdirSync(path.dirname(to), { recursive: true });
    cpSync(from, to, { recursive: true });

    if (path.extname(to) !== "") {
      shrink(to);
    }
  }
}

writeFileSync(
  path.join(TARGET, "cases.json"),
  `${JSON.stringify(manifest, null, 2)}\n`
);

console.log(`${manifest.length} cases, ${assets.size} assets`);
