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

import { TESTS, commitOf, sourceArg } from "./shared.ts";

const source = sourceArg("node scripts/apg.ts <clone of w3c/aria-practices>");
const TARGET = path.join(TESTS, "apg");
const CONTENT = path.join(source, "content");
const PATTERNS = path.join(CONTENT, "patterns");
const SHARED = ["shared/css", "shared/js", "shared/templates"];
const LOCAL_IMAGE = /\.\.\/\.\.\/\.\.\/images\/(?<name>[\w.-]+)/gu;
const BASE_CSS = "https://www.w3.org/StyleSheets/TR/2016/base.css";
const BASE_CSS_SHA256 =
  "a1dcdbf6ee9a7a6f6df9d3557e16fc4a73be2a3bec8b70376db8ccc5076365ef";
const REMOTE_CSS = /url\(https?:\/\/[^)]*\)/giu;
const ASSETS = new Set([
  ".gif",
  ".jpeg",
  ".jpg",
  ".paint",
  ".png",
  ".svg",
  ".webp",
]);
const SOURCES = new Set([".css", ".html", ".js", ".mjs"]);
const REMOTE =
  /(?<start><(?:script|link|iframe|img|video|audio|source|track|object|embed)\b[^>]*?\b(?:src|href|data|poster)=")https?:\/\/[^"]*\/(?<name>[^"/]*)"/giu;

const NOTICE = (
  commit: string,
  pages: number
): string => `# ARIA Authoring Practices examples

This folder holds the ${pages} example pages of the [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/) from [w3c/aria-practices](https://github.com/w3c/aria-practices), commit ${commit}: \`patterns/*/examples\` with their scripts, stylesheets and images, the shared scripts, stylesheets and templates in \`shared/\`, and the pattern icons in \`images/\` that the pages load. \`w3c/base.css\` is the W3C specification stylesheet (${BASE_CSS}) that every example page links to.

Changes: the pages load \`w3c/base.css\` from this folder, and its remote images are removed. Other stylesheets, scripts and frames loaded from other hosts (Font Awesome, the assistive technology support tables) point to a missing local file under \`offline/\`, so the pages load nothing from the network. \`cases.json\` lists every example page. \`node scripts/apg.ts <clone>\` refreshes the copy.

This software or document includes material copied from or derived from ARIA Authoring Practices Guide (https://www.w3.org/WAI/ARIA/apg/). Copyright © 2026 World Wide Web Consortium. https://www.w3.org/copyright/software-license-2023/

## W3C Software and Document Notice and License

This work is being provided by the copyright holders under the following license.

By obtaining and/or copying this work, you (the licensee) agree that you have read, understood, and will comply with the following terms and conditions.

Permission to copy, modify, and distribute this work, with or without modification, for any purpose and without fee or royalty is hereby granted, provided that you include the following on ALL copies of the work or portions thereof, including modifications:

- The full text of this NOTICE in a location viewable to users of the redistributed or derivative work.
- Any pre-existing intellectual property disclaimers, notices, or terms and conditions. If none exist, the W3C software and document short notice should be included.
- Notice of any changes or modifications, through a copyright statement on the new code or document such as "This software or document includes material copied from or derived from [title and URI of the W3C document]. Copyright © [$year-of-document] World Wide Web Consortium. https://www.w3.org/copyright/software-license-2023/"

THIS WORK IS PROVIDED "AS IS," AND COPYRIGHT HOLDERS MAKE NO REPRESENTATIONS OR WARRANTIES, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO, WARRANTIES OF MERCHANTABILITY OR FITNESS FOR ANY PARTICULAR PURPOSE OR THAT THE USE OF THE SOFTWARE OR DOCUMENT WILL NOT INFRINGE ANY THIRD PARTY PATENTS, COPYRIGHTS, TRADEMARKS OR OTHER RIGHTS.

COPYRIGHT HOLDERS WILL NOT BE LIABLE FOR ANY DIRECT, INDIRECT, SPECIAL OR CONSEQUENTIAL DAMAGES ARISING OUT OF ANY USE OF THE SOFTWARE OR DOCUMENT.

The name and trademarks of copyright holders may NOT be used in advertising or publicity pertaining to the work without specific, written prior permission. Title to copyright in this work will at all times remain with copyright holders.
`;

const offline = (text: string): string =>
  text.replaceAll(REMOTE, (match, start: string, name: string) => {
    if (match.includes(BASE_CSS)) {
      return `${start}../../../w3c/base.css"`;
    }

    const local = name === "" ? "remote" : name;

    return `${start}../../../offline/${local}"`;
  });

const response = await fetch(BASE_CSS);

if (!response.ok) {
  throw new Error(`couldn't fetch ${BASE_CSS}: ${response.status}`);
}

const css = await response.text();
const sha = createHash("sha256").update(css).digest("hex");

if (sha !== BASE_CSS_SHA256) {
  throw new Error(
    `${BASE_CSS} changed: sha256 ${sha}, expected ${BASE_CSS_SHA256}; check it and update BASE_CSS_SHA256`
  );
}

rmSync(TARGET, { force: true, recursive: true });

const pages: string[] = [];
const images = new Set<string>();

for (const pattern of readdirSync(PATTERNS, { withFileTypes: true })
  .filter(
    (entry) =>
      entry.isDirectory() &&
      existsSync(path.join(PATTERNS, entry.name, "examples"))
  )
  .map((entry) => entry.name)
  .toSorted()) {
  const from = path.join(PATTERNS, pattern, "examples");
  const to = path.join(TARGET, "patterns", pattern, "examples");

  cpSync(from, to, { recursive: true });

  for (const name of readdirSync(to).toSorted()) {
    if (path.extname(name) !== ".html") {
      continue;
    }

    const file = path.join(to, name);
    const text = readFileSync(file, "utf-8");

    for (const match of text.matchAll(LOCAL_IMAGE)) {
      images.add(match.groups?.name ?? "");
    }

    writeFileSync(file, offline(text));
    pages.push(`patterns/${pattern}/examples/${name}`);
  }
}

for (const folder of SHARED) {
  cpSync(path.join(CONTENT, folder), path.join(TARGET, folder), {
    recursive: true,
  });
}

const filesIn = (folder: string): string[] =>
  readdirSync(folder, { recursive: true })
    .map((entry) => path.join(folder, String(entry)))
    .filter((file) => path.extname(file) !== "");

const copied = filesIn(TARGET);
const referenced = copied
  .filter((file) => SOURCES.has(path.extname(file)))
  .map((file) => readFileSync(file, "utf-8"))
  .join("\n");

for (const file of copied) {
  if (
    ASSETS.has(path.extname(file)) &&
    !referenced.includes(path.basename(file))
  ) {
    rmSync(file);
  }
}

mkdirSync(path.join(TARGET, "w3c"), { recursive: true });

writeFileSync(
  path.join(TARGET, "w3c", "base.css"),
  css.replaceAll(REMOTE_CSS, "none")
);

mkdirSync(path.join(TARGET, "images"), { recursive: true });

for (const name of [...images].toSorted()) {
  cpSync(path.join(CONTENT, "images", name), path.join(TARGET, "images", name));
}

writeFileSync(
  path.join(TARGET, "NOTICE.md"),
  NOTICE(commitOf(source), pages.length)
);

writeFileSync(
  path.join(TARGET, "cases.json"),
  `${JSON.stringify(pages.toSorted(), null, 2)}\n`
);

console.log(`${pages.length} pages`);
