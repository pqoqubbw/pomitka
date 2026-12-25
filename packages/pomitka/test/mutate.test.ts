import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  EQUIVALENT,
  equivalentOf,
  mutationsOf,
} from "../../../scripts/mutate.ts";
import type { Equivalent } from "../../../scripts/mutate.ts";

const RULES = path.join(import.meta.dirname, "../src/rules");

const SOURCE = `const NAMES = new Set(["a", "b"]);

const check = (el) => {
  if (el === null) {
    return null;
  }

  if (el.hidden) {
    return null;
  }

  if (el.inert) {
    return null;
  }

  if (el.hidden) {
    return null;
  }

  return { tier: "review" };
};
`;

const GUARD: Equivalent = {
  file: "sample",
  kind: "guard",
  reason: "a later check returns null for it too",
  source: "if (el === null) { return null; }",
};

const matched = (file: string, list: readonly Equivalent[]): string[] =>
  mutationsOf(file, SOURCE)
    .filter((mutation) => equivalentOf(mutation, list) !== undefined)
    .map((mutation) => `${mutation.kind} ${mutation.line}`);

const sourceOf = (file: string): string =>
  readFileSync(path.join(RULES, `${file}.ts`), "utf-8");

describe("equivalent mutants", () => {
  it("matches a mutant by rule file, kind and full source text", () => {
    expect(matched("src/rules/sample.ts", [GUARD])).toStrictEqual(["guard 4"]);
  });

  it("ignores the same source text in another rule file", () => {
    expect(matched("src/rules/other.ts", [GUARD])).toStrictEqual([]);
  });

  it("ignores the same source text under another kind", () => {
    expect(
      matched("src/rules/sample.ts", [{ ...GUARD, kind: "drop" }])
    ).toStrictEqual([]);
  });

  it("does not match a source that only starts the same way", () => {
    expect(
      matched("src/rules/sample.ts", [
        { ...GUARD, source: "if (el.inert) { return" },
      ])
    ).toStrictEqual([]);
  });

  it("tells repeated guards apart by their order in the file", () => {
    expect(
      matched("src/rules/sample.ts", [
        { ...GUARD, source: "if (el.hidden) { return null; } #2" },
      ])
    ).toStrictEqual(["guard 16"]);
  });

  it("lists only mutants a real run still plans, each exactly once", () => {
    const planned = new Map(
      [...new Set(EQUIVALENT.map(({ file }) => file))].map((file) => [
        file,
        mutationsOf(`src/rules/${file}.ts`, sourceOf(file)),
      ])
    );
    const counts = EQUIVALENT.map((entry) => {
      const found = (planned.get(entry.file) ?? []).filter(
        (mutation) => equivalentOf(mutation, [entry]) !== undefined
      );

      return `${entry.file} ${entry.kind} ${entry.source}: ${found.length}`;
    });

    expect(counts.filter((line) => !line.endsWith(": 1"))).toStrictEqual([]);
  });

  it("gives every entry a reason", () => {
    expect(
      EQUIVALENT.filter((entry) => entry.reason.trim() === "").map(
        (entry) => `${entry.file} ${entry.source}`
      )
    ).toStrictEqual([]);
  });
});
