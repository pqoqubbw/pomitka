import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  utimesSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";

const ROOT = path.resolve(import.meta.dirname, "..");
const EXTENSION = path.join(ROOT, "apps/extension");
const DIST = path.join(EXTENSION, "dist");
const OUT = path.join(EXTENSION, "release");

const epoch = (): number =>
  Number(
    process.env.SOURCE_DATE_EPOCH ??
      execFileSync("git", ["log", "-1", "--format=%ct"], {
        cwd: ROOT,
        encoding: "utf-8",
      }).trim()
  );

const filesOf = (dir: string, prefix = ""): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const relative = path.join(prefix, entry.name);

    if (entry.name === ".DS_Store") {
      return [];
    }

    return entry.isDirectory()
      ? filesOf(path.join(dir, entry.name), relative)
      : [relative];
  });

const { version } = JSON.parse(
  readFileSync(path.join(DIST, "manifest.json"), "utf-8")
) as { version: string };

const file = path.join(OUT, `pomitka-${version}.zip`);
const stage = mkdtempSync(path.join(tmpdir(), "pomitka-zip-"));
const time = new Date(epoch() * 1000);
const files = filesOf(DIST).toSorted();

cpSync(DIST, stage, { recursive: true });

for (const name of files) {
  utimesSync(path.join(stage, name), time, time);
}

mkdirSync(OUT, { recursive: true });
rmSync(file, { force: true });

execFileSync("zip", ["-q", "-X", "-D", file, "-@"], {
  cwd: stage,
  env: { ...process.env, TZ: "UTC" },
  input: files.join("\n"),
});

rmSync(stage, { force: true, recursive: true });

const digest = createHash("sha256").update(readFileSync(file)).digest("hex");

process.stdout.write(`${file}\nsha256 ${digest}\n`);
