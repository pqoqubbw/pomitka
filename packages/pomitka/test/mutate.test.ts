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

  return { tier: "review" };
};
`;

const LIST: readonly Equivalent[] = [
  {
    file: "sample",
    kind: "guard",
    reason: "a later check returns null for it too",
    source: "if (el === null) { return null; }",
  },
];

describe("equivalent mutants", () => {
  it("matches a mutant by rule file, kind and source text", () => {
    const found = mutationsOf("src/rules/sample.ts", SOURCE, true).map(
      (mutation) => equivalentOf(mutation, LIST)?.reason ?? mutation.kind
    );

    expect(found.toSorted()).toStrictEqual([
      "a later check returns null for it too",
      "exclusion",
      "exclusion",
      "flip",
    ]);
  });

  it("ignores the same source text in another rule file", () => {
    const found = mutationsOf("src/rules/other.ts", SOURCE, true).map(
      (mutation) => equivalentOf(mutation, LIST)?.reason ?? mutation.kind
    );

    expect(found.toSorted()).toStrictEqual([
      "exclusion",
      "exclusion",
      "flip",
      "guard",
    ]);
  });

  it("lists only mutants that still exist in the rule sources", () => {
    const stale = EQUIVALENT.filter((entry) => {
      const text = readFileSync(path.join(RULES, `${entry.file}.ts`), "utf-8");

      return !mutationsOf(`src/rules/${entry.file}.ts`, text, true).some(
        (mutation) => equivalentOf(mutation, [entry]) !== undefined
      );
    }).map((entry) => `${entry.file} ${entry.kind} ${entry.source}`);

    expect(stale).toStrictEqual([]);
  });

  it("gives every entry a reason", () => {
    expect(
      EQUIVALENT.filter((entry) => entry.reason.trim() === "").map(
        (entry) => `${entry.file} ${entry.source}`
      )
    ).toStrictEqual([]);
  });
});
