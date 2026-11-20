import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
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

const ROOT = path.resolve(import.meta.dirname, "..");
const ACT = path.join(ROOT, "packages", "pomitka", "test", "act");
const ASSET_REF = /\/test-assets\/[^"')\s]+/gu;
const EXAMPLE =
  /^#### (?<kind>Passed|Failed|Inapplicable) Example (?<number>\d+)\s*$[\s\S]*?^```(?<language>\w*)\n(?<code>[\s\S]*?)\n```/gmu;
const NETWORK = [
  /http-equiv=["']?refresh[^>]*(?:url=|https?:)/iu,
  /<(?:script|link|iframe|img|video|audio|source|track|object|embed)\b[^>]*\b(?:src|href|data|poster)=["']?https?:/iu,
];
const EXTENSION: Record<string, string> = {
  js: "js",
  svg: "svg",
  xhtml: "xhtml",
  xml: "xml",
};

const documentOf = (code: string, title: string, language: string): string => {
  if (
    (language !== "" && language !== "html") ||
    /^\s*<!doctype/iu.test(code)
  ) {
    return code;
  }

  if (/^\s*<html/iu.test(code)) {
    return `<!DOCTYPE html>\n${code}`;
  }

  if (/^\s*<head/iu.test(code)) {
    return `<!DOCTYPE html>\n<html lang="en">\n${code}\n</html>\n`;
  }

  const body = code
    .split("\n")
    .map((line) => (line.trim() === "" ? line : `\t${line}`))
    .join("\n");

  return `<!DOCTYPE html>\n<html lang="en">\n<head>\n\t<title>${title}</title>\n</head>\n<body>\n${body}\n</body>\n</html>\n`;
};

const isTestcase = (value: unknown): value is Testcase =>
  typeof value === "object" &&
  value !== null &&
  "ruleId" in value &&
  "testcaseId" in value &&
  "url" in value;

const field = (front: string, key: string): string =>
  new RegExp(`^${key}: *(.*)$`, "mu").exec(front)?.[1]?.trim() ?? "";

const vendor = (
  target: string,
  assetRoot: string,
  cases: { rule: string; name: string; text: string }[]
): { files: string[]; assets: number } => {
  rmSync(path.join(target, "cases"), { force: true, recursive: true });
  rmSync(path.join(target, "test-assets"), { force: true, recursive: true });

  const assets = new Set<string>();
  const files = cases.map((testcase) => {
    const file = path.join("cases", testcase.rule, testcase.name);
    let { text } = testcase;

    for (const ref of text.match(ASSET_REF) ?? []) {
      assets.add(ref.split(/[?#]/u)[0] ?? ref);
    }

    text = text
      .replaceAll(
        "/WAI/content-assets/wcag-act-rules/test-assets/",
        "/test-assets/"
      )
      .replaceAll("/test-assets/", "../../test-assets/");

    mkdirSync(path.dirname(path.join(target, file)), { recursive: true });
    writeFileSync(path.join(target, file), text);

    return file;
  });

  for (const ref of assets) {
    const from = path.join(assetRoot, ref);

    if (existsSync(from)) {
      const to = path.join(target, ref);

      mkdirSync(path.dirname(to), { recursive: true });
      cpSync(from, to, { recursive: true });

      if (path.extname(to) !== "") {
        shrink(to);
      }
    }
  }

  return { assets: assets.size, files };
};

const vendorMapped = (source: string): void => {
  const assetRoot = path.join(source, "content-assets", "wcag-act-rules");
  const mapped: unknown = JSON.parse(
    readFileSync(path.join(ACT, "map.json"), "utf-8")
  );
  const listed: unknown = JSON.parse(
    readFileSync(path.join(assetRoot, "testcases.json"), "utf-8")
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
  const cases = testcases
    .filter(isTestcase)
    .filter((testcase) => map.has(testcase.ruleId));
  const { files, assets } = vendor(
    ACT,
    assetRoot,
    cases.map((testcase) => ({
      name: path.basename(testcase.url),
      rule: testcase.ruleId,
      text: readFileSync(
        path.join(
          assetRoot,
          "testcases",
          testcase.ruleId,
          path.basename(testcase.url)
        ),
        "utf-8"
      ),
    }))
  );
  const manifest = cases.map((testcase, index) => ({
    expected: testcase.expected,
    file: files[index],
    id: testcase.testcaseId,
    rule: testcase.ruleId,
    title: testcase.testcaseTitle,
  }));

  writeFileSync(
    path.join(ACT, "cases.json"),
    `${JSON.stringify(manifest, null, 2)}\n`
  );

  console.log(`${manifest.length} cases, ${assets} assets`);
};

const vendorAll = (source: string): void => {
  const target = path.join(ACT, "all");
  const rulesDir = path.join(source, "_rules");
  const examples: {
    rule: string;
    ruleName: string;
    deprecated: boolean;
    expected: string;
    title: string;
    id: string;
    name: string;
    text: string;
    network: boolean;
  }[] = [];

  for (const entry of readdirSync(rulesDir).toSorted()) {
    if (!entry.endsWith(".md")) {
      continue;
    }

    const markdown = readFileSync(path.join(rulesDir, entry), "utf-8");
    const front = markdown.split(/^---$/mu)[1] ?? "";
    const rule = field(front, "id");

    for (const match of markdown.matchAll(EXAMPLE)) {
      const {
        kind = "",
        number = "",
        language = "",
        code = "",
      } = match.groups ?? {};
      const id = createHash("sha1").update(code).digest("hex");
      const title = `${kind} Example ${number}`;

      examples.push({
        deprecated: /^deprecated:/mu.test(front),
        expected: kind.toLowerCase(),
        id,
        name: `${id}.${EXTENSION[language] ?? "html"}`,
        network: NETWORK.some((pattern) => pattern.test(code)),
        rule,
        ruleName: field(front, "name"),
        text: documentOf(code, title, language),
        title,
      });
    }
  }

  const { files, assets } = vendor(
    target,
    source,
    examples.map((example) => ({
      name: example.name,
      rule: example.rule,
      text: example.text,
    }))
  );
  const manifest = examples.map((example, index) => ({
    deprecated: example.deprecated,
    expected: example.expected,
    file: files[index],
    id: example.id,
    network: example.network,
    rule: example.rule,
    ruleName: example.ruleName,
    title: example.title,
  }));

  writeFileSync(
    path.join(target, "cases.json"),
    `${JSON.stringify(manifest, null, 2)}\n`
  );

  console.log(
    `${manifest.length} cases of ${new Set(examples.map((item) => item.rule)).size} rules, ${assets} assets`
  );
};

const [first, second] = process.argv.slice(2);

if (first === "--all" && second !== undefined) {
  vendorAll(second);
} else if (first !== undefined && first !== "--all") {
  vendorMapped(first);
} else {
  throw new Error(
    "usage: node scripts/act.ts <clone of w3c/wcag-act-rules>\n       node scripts/act.ts --all <clone of act-rules/act-rules.github.io>"
  );
}
