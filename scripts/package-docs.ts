import { copyFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const PACKAGE = path.join(ROOT, "packages", "pomitka");

for (const file of ["README.md", "LICENSE"]) {
  copyFileSync(path.join(ROOT, file), path.join(PACKAGE, file));
}
