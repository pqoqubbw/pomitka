import { execFileSync } from "node:child_process";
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

type Check =
  | { kind: "label" | "role"; selector: string }
  | { kind: "roles"; selector: string; roles: string[] }
  | { kind: "assign"; roles: string[] }
  | { kind: "name"; selector: string; expected: string[] };

type Page = {
  file: string;
  folder: string;
  tentative: boolean;
  checks: Check[];
  labels: number;
  roles: number;
};

const [source] = process.argv.slice(2);

if (source === undefined) {
  throw new Error(
    "usage: node scripts/wpt.ts <path to a clone of web-platform-tests/wpt>"
  );
}

const ROOT = path.resolve(import.meta.dirname, "..");
const TARGET = path.join(ROOT, "packages", "pomitka", "test", "wpt");
const FOLDERS = [
  "accname",
  "core-aam",
  "dpub-aam",
  "graphics-aria-aam",
  "html-aam",
  "svg-aam",
  "wai-aria",
];
const MANUAL = path.join("accname", "manual");
const MANUAL_CASE = /^name_test_case_\d+[a-z]?-manual\.html$/u;
const MANUAL_ASSETS = ["foo.jpg"];
const GENERIC = ["generic", "", "none"];
const HARNESS =
  /<script[^>]*\bsrc="\/(?:resources|wai-aria\/scripts)\/[^"]*"[^>]*><\/script>[ \t]*\n?/gu;
const MANUAL_CSS =
  /<link[^>]*href="\/wai-aria\/scripts\/manual\.css"[^>]*>\s*/gu;
const INLINE_SCRIPT =
  /<script(?![^>]*\bsrc=)[^>]*>(?<code>[\s\S]*?)<\/script>/gu;
const ATTACOMM_SCRIPT =
  /<script(?![^>]*\bsrc=)[^>]*>(?:(?!<\/script>)[\s\S])*new ATTAcomm\([\s\S]*?<\/script>\s*/u;
const ATTACOMM = /new ATTAcomm\(\s*(?<json>\{[\s\S]*\})\s*\)\s*;/u;
const CALL = /AriaUtils\.(?<method>\w+)\((?<args>[\s\S]*?)\)\s*;/gu;
const STRING = /(?<quote>["'])(?<text>(?:(?!\k<quote>)[^\\]|\\.)*)\k<quote>/gu;
const BLOCK_COMMENT = /\/\*[\s\S]*?\*\//gu;
const LINE_COMMENT = /(?<lead>^|[^:])\/\/.*$/gmu;
const STUB =
  "<script>var AriaUtils = new Proxy({}, { get: function () { return function () {}; } }); function promise_test() {} function test() {} function setup() {}</script>\n";

const stripComments = (code: string): string =>
  code.replaceAll(BLOCK_COMMENT, "").replaceAll(LINE_COMMENT, "$<lead>");

const stringsOf = (code: string): string[] =>
  [...code.matchAll(STRING)].map((match) => match.groups?.text ?? "");

const arrayOf = (code: string, args: string): string[] => {
  const literal = /^\s*\[(?<items>[\s\S]*)\]\s*$/u.exec(args);

  if (literal) {
    return stringsOf(literal.groups?.items ?? "");
  }

  const name = args.trim();
  const declared = new RegExp(
    `(?:let|const|var)\\s+${name}\\s*=\\s*\\[(?<items>[\\s\\S]*?)\\]`,
    "u"
  ).exec(code);

  return declared ? stringsOf(declared.groups?.items ?? "") : [];
};

const checksOf = (html: string): Check[] => {
  const checks: Check[] = [];

  for (const script of html.matchAll(INLINE_SCRIPT)) {
    const code = stripComments(script.groups?.code ?? "");

    for (const call of code.matchAll(CALL)) {
      const method = call.groups?.method ?? "";
      const args = call.groups?.args ?? "";
      const selector = stringsOf(args)[0] ?? "";

      switch (method) {
        case "verifyLabelsBySelector": {
          checks.push({ kind: "label", selector });
          break;
        }

        case "verifyRolesBySelector": {
          checks.push({ kind: "role", selector });
          break;
        }

        case "verifyRolesAndLabelsBySelector": {
          checks.push({ kind: "label", selector }, { kind: "role", selector });
          break;
        }

        case "verifyGenericRolesBySelector": {
          checks.push({ kind: "roles", roles: GENERIC, selector });
          break;
        }

        case "verifyRoleOrVariantRolesBySelector": {
          const list = args.slice(args.indexOf(","));

          checks.push({
            kind: "roles",
            roles: arrayOf(code, list.slice(1)),
            selector,
          });

          break;
        }

        case "assignAndVerifyRolesByRoleNames": {
          checks.push({ kind: "assign", roles: arrayOf(code, args) });
          break;
        }

        default: {
          break;
        }
      }
    }
  }

  return checks;
};

const count = (html: string, attribute: string): number =>
  html.split(`${attribute}=`).length - 1;

const walk = (dir: string): string[] =>
  readdirSync(path.join(source, dir), { withFileTypes: true }).flatMap(
    (entry) => {
      const rel = path.join(dir, entry.name);

      if (entry.isDirectory()) {
        return rel === MANUAL ? [] : walk(rel);
      }

      return entry.name.endsWith(".html") ? [rel] : [];
    }
  );

const write = (rel: string, html: string): string => {
  const file = path.join("pages", rel);

  mkdirSync(path.dirname(path.join(TARGET, file)), { recursive: true });
  writeFileSync(path.join(TARGET, file), html);

  return file.split(path.sep).join("/");
};

const clean = (html: string): string => {
  let inserted = false;

  return html.replaceAll(HARNESS, () => {
    if (inserted) {
      return "";
    }

    inserted = true;

    return STUB;
  });
};

const valuesOf = (rows: unknown, property: string): string[] =>
  Array.isArray(rows)
    ? rows
        .filter(
          (row): row is string[] =>
            Array.isArray(row) && row[1] === property && row[2] === "is"
        )
        .map((row) => String(row[3]))
    : [];

const expectedName = (html: string): string[] => {
  const json = ATTACOMM.exec(html)?.groups?.json;

  if (json === undefined) {
    return [];
  }

  const parsed: unknown = JSON.parse(json);
  const steps =
    typeof parsed === "object" &&
    parsed !== null &&
    "steps" in parsed &&
    Array.isArray(parsed.steps)
      ? (parsed.steps as unknown[])
      : [];
  const [step] = steps;
  const tests =
    typeof step === "object" && step !== null && "test" in step
      ? (step.test as Record<string, unknown>)
      : {};

  return [
    ...new Set([
      ...valuesOf(tests.AXAPI, "AXDescription"),
      ...valuesOf(tests.UIA, "Name"),
    ]),
  ];
};

rmSync(path.join(TARGET, "pages"), { force: true, recursive: true });

const pages: Page[] = [];

for (const folder of FOLDERS) {
  if (!existsSync(path.join(source, folder))) {
    continue;
  }

  for (const rel of walk(folder).toSorted()) {
    const html = readFileSync(path.join(source, rel), "utf-8");
    const checks = checksOf(html);

    if (checks.length === 0) {
      continue;
    }

    pages.push({
      checks,
      file: write(rel, clean(html)),
      folder,
      labels: count(html, "data-expectedlabel"),
      roles: count(html, "data-expectedrole"),
      tentative: rel.includes(".tentative."),
    });
  }
}

const manual = readdirSync(path.join(source, MANUAL))
  .filter((name) => MANUAL_CASE.test(name))
  .toSorted();

for (const name of manual) {
  const rel = path.join(MANUAL, name);
  const html = readFileSync(path.join(source, rel), "utf-8");
  const expected = expectedName(html);

  if (expected.length === 0) {
    continue;
  }

  const stripped = html.replace(ATTACOMM_SCRIPT, "").replaceAll(MANUAL_CSS, "");

  pages.push({
    checks: [{ expected, kind: "name", selector: "#test" }],
    file: write(rel, clean(stripped)),
    folder: "accname/manual",
    labels: 0,
    roles: 0,
    tentative: false,
  });
}

for (const asset of MANUAL_ASSETS) {
  cpSync(
    path.join(source, MANUAL, asset),
    path.join(TARGET, "pages", MANUAL, asset)
  );
}

writeFileSync(
  path.join(TARGET, "cases.json"),
  `${JSON.stringify(pages, null, 2)}\n`
);

const commit = execFileSync("git", ["-C", source, "rev-parse", "HEAD"], {
  encoding: "utf-8",
}).trim();
const labels = pages.reduce((sum, page) => sum + page.labels, 0);
const roles = pages.reduce((sum, page) => sum + page.roles, 0);

console.log(
  `${pages.length} pages, ${labels} expected labels, ${roles} expected roles, ${manual.length} manual name cases, wpt ${commit}`
);
