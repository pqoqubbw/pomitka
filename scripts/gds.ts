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

const [source] = process.argv.slice(2);

if (source === undefined) {
  throw new Error(
    "usage: node scripts/gds.ts <clone of alphagov/accessibility-tool-audit>"
  );
}

const ROOT = path.resolve(import.meta.dirname, "..");
const TARGET = path.join(ROOT, "packages", "pomitka", "test", "gds");
const COPIED = [
  "LICENSE",
  "tests.json",
  "assets/javascript",
  "assets/stylesheets/tests.css",
  "assets/images/important.png",
  "assets/test_images",
  "example-pages",
];
const REMOTE =
  /(?<start><(?:script|link|iframe|img|video|audio|source|track|object|embed)\b[^>]*?\b(?:src|href|data|poster)=")https?:\/\/[^"]*\/(?<name>[^"/]*)"/giu;
const EXAMPLE =
  /<main>\s*(?:<p>)?\s*<a href="\.\.\/(?<page>example-pages\/[^"]+)">[^<]*<\/a>\s*(?:<\/p>)?\s*<\/main>/u;
const REMOTE_CSS = /url\(https?:\/\/[^)]*\)/giu;

const fileOf = (category: string, test: string): string =>
  [category.toLowerCase(), test.toLowerCase()]
    .join("-")
    .replace(/[^a-z0-9\- ]/u, "")
    .replace("/", " ")
    .replace(":", "-")
    .replaceAll(/\s+/gu, "-")
    .replaceAll(/-+/gu, "-");

const offline = (text: string): string =>
  text
    .replaceAll(REMOTE, (_match, start: string, name: string) => {
      const local = name === "" ? "remote" : name;

      return `${start}../assets/offline/${local}"`;
    })
    .replaceAll(REMOTE_CSS, "none");

for (const folder of ["tests", "assets", "example-pages"]) {
  rmSync(path.join(TARGET, folder), { force: true, recursive: true });
}

for (const item of COPIED) {
  mkdirSync(path.dirname(path.join(TARGET, item)), { recursive: true });
  cpSync(path.join(source, item), path.join(TARGET, item), { recursive: true });
}

const css = path.join(TARGET, "assets/stylesheets/tests.css");

writeFileSync(css, offline(readFileSync(css, "utf-8")));

for (const name of readdirSync(path.join(TARGET, "example-pages"))) {
  const file = path.join(TARGET, "example-pages", name);

  writeFileSync(file, offline(readFileSync(file, "utf-8")));
}

mkdirSync(path.join(TARGET, "tests"), { recursive: true });

const parsed: unknown = JSON.parse(
  readFileSync(path.join(source, "tests.json"), "utf-8")
);
const tests =
  typeof parsed === "object" && parsed !== null
    ? Object.entries(parsed as Record<string, Record<string, unknown>>)
    : [];
const cases: {
  category: string;
  name: string;
  file: string;
  example?: string;
  level: "aa" | "aaa";
  results: unknown;
}[] = [];

for (const [category, entries] of tests) {
  for (const [name, test] of Object.entries(entries)) {
    const file = `tests/${fileOf(category, name)}.html`;
    const from = path.join(source, file);

    if (!existsSync(from)) {
      throw new Error(`missing ${file}`);
    }

    const text = offline(readFileSync(from, "utf-8"));
    const example = EXAMPLE.exec(text)?.groups?.page;

    writeFileSync(path.join(TARGET, file), text);

    cases.push({
      category,
      ...(example === undefined ? {} : { example }),
      file,
      level: name.includes("AAA") ? "aaa" : "aa",
      name,
      results:
        typeof test === "object" && test !== null && "results" in test
          ? test.results
          : {},
    });
  }
}

writeFileSync(
  path.join(TARGET, "cases.json"),
  `${JSON.stringify(cases, null, 2)}\n`
);

console.log(`${cases.length} pages`);
