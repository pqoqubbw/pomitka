import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterAll, describe, expect, it } from "vitest";

const SCRIPT = path.resolve(
  import.meta.dirname,
  "../../../scripts/ci-changes.sh"
);

const REPO = mkdtempSync(path.join(tmpdir(), "pomitka-ci-changes-"));

const EVERYTHING = { browser: true, unit: true };

const git = (...args: string[]): string => {
  const run = spawnSync(
    "git",
    [
      "-c",
      "user.name=ci",
      "-c",
      "user.email=ci@localhost",
      "-c",
      "commit.gpgsign=false",
      ...args,
    ],
    { cwd: REPO, encoding: "utf-8" }
  );

  if (run.status !== 0) {
    throw new Error(`git ${args.join(" ")} failed: ${run.stderr}`);
  }

  return run.stdout.trim();
};

git("init", "--quiet");
git("commit", "--quiet", "--allow-empty", "-m", "base");

const BASE = git("rev-parse", "HEAD");

const jobsOf = (...args: string[]): Record<string, boolean> => {
  const run = spawnSync("bash", [SCRIPT, ...args], {
    cwd: REPO,
    encoding: "utf-8",
  });

  expect(run.status).toBe(0);

  return Object.fromEntries(
    run.stdout
      .trim()
      .split("\n")
      .map((line) => line.split("="))
      .map(([name = "", value]) => [name, value === "true"])
  );
};

const jobsFor = (...files: string[]): Record<string, boolean> => {
  git("checkout", "--quiet", "--detach", BASE);

  for (const file of files) {
    mkdirSync(path.dirname(path.join(REPO, file)), { recursive: true });
    writeFileSync(path.join(REPO, file), file);
  }

  git("add", "--all");
  git("commit", "--quiet", "--allow-empty", "-m", "change");

  return jobsOf(BASE, "HEAD");
};

describe("ci changes", () => {
  afterAll(() => {
    rmSync(REPO, { force: true, recursive: true });
  });

  it.each([
    [["LICENSE", ".claude/skills/a/SKILL.md"], false, false],
    [["README.md"], false, true],
    [
      [".github/CONTRIBUTING.md", ".github/ISSUE_TEMPLATE/bug.yml"],
      false,
      false,
    ],
    [["apps/site/app/layout.tsx"], false, true],
    [["apps/extension/src/content.ts"], false, true],
    [["apps/site/test/a.test.ts"], false, true],
    [["apps/playground/src/app.tsx"], true, false],
    [["packages/pomitka/src/rules/alt.ts"], true, true],
    [["apps/site/package.json"], true, true],
    [["apps/site/public/a.html"], true, true],
    [[".github/workflows/ci.yml"], true, true],
    [["scripts/size.ts"], true, true],
    [["pnpm-lock.yaml"], true, true],
    [["docs/guide.md"], true, true],
    [["README.md", "vitest.config.ts"], true, true],
    [["with space/and\nnewline.md"], true, true],
  ])("%j runs browser %s and unit %s", (files, browser, unit) => {
    expect(jobsFor(...files)).toStrictEqual({ browser, unit });
  });

  it("runs nothing past static for an empty diff", () => {
    expect(jobsOf(BASE, BASE)).toStrictEqual({ browser: false, unit: false });
  });

  it("runs everything when git diff fails", () => {
    expect(
      jobsOf("0000000000000000000000000000000000000001", "HEAD")
    ).toStrictEqual(EVERYTHING);
  });

  it("runs everything without a base and head", () => {
    expect(jobsOf()).toStrictEqual(EVERYTHING);
  });
});
