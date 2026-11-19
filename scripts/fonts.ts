import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const PACKAGE = path.resolve(import.meta.dirname, "..", "packages", "pomitka");
const FILES = [
  ["SANS", "pomitka-sans.woff2"],
  ["MONO", "pomitka-mono.woff2"],
] as const;

const lines = FILES.map(
  ([name, file]) =>
    `const ${name} =\n  "${readFileSync(path.join(PACKAGE, "fonts", file)).toString("base64")}";`
);

writeFileSync(
  path.join(PACKAGE, "src", "ui", "font-data.ts"),
  `${lines.join("\n\n")}\n\nexport { MONO, SANS };\n`
);
