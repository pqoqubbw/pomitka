import { describe, expect, it } from "vitest";

import { ACT_ACCEPTED, AXE_ACCEPTED } from "./accepted";
import { tableProblems } from "./edge-table";
import type { TableCase } from "./edge-table";
import { CERTAIN_RULES, FIXTURES } from "./invariance-fixtures";

const LINK = /^https:\/\/\S+$/u;

const GOOD: TableCase = {
  expect: { "#a": "certain" },
  html: '<h2 id="a"></h2>',
  name: "empty heading",
  why: "ACT ffd0e9 failed example",
};

const hide =
  (value: string) =>
  (root: HTMLElement): void => {
    root.setAttribute("aria-hidden", value);
  };

describe(tableProblems, () => {
  it("accepts a well formed table", () => {
    expect(tableProblems({ "empty-heading": [GOOD] })).toStrictEqual([]);
  });

  it("rejects a case without a why, html or expectations", () => {
    expect(
      tableProblems({
        "empty-heading": [{ ...GOOD, expect: {}, html: " ", why: "" }],
      })
    ).toStrictEqual([
      'empty-heading "empty heading": no why',
      'empty-heading "empty heading": no html',
      'empty-heading "empty heading": no expectations',
    ]);
  });

  it("rejects an unknown outcome", () => {
    expect(
      tableProblems({
        "empty-heading": [{ ...GOOD, expect: { "#a": "fail" } }],
      })
    ).toStrictEqual([
      'empty-heading "empty heading": unknown outcome fail for #a',
    ]);
  });

  it("rejects the same input twice, whatever it expects", () => {
    expect(
      tableProblems({
        "empty-heading": [
          GOOD,
          {
            ...GOOD,
            expect: { "#a": "none" },
            html: '<h2  id="a"></h2>',
            name: "copy",
          },
        ],
      })
    ).toStrictEqual([
      'empty-heading "copy": the same input as "empty heading"',
    ]);
  });

  it("keeps the same html apart when the level differs", () => {
    expect(
      tableProblems({
        "empty-heading": [GOOD, { ...GOOD, level: "aaa", name: "at aaa" }],
      })
    ).toStrictEqual([]);
  });

  it("tells cases apart by their setup, not its source", () => {
    const shared = hide("true");

    expect(
      tableProblems({
        "empty-heading": [
          { ...GOOD, setup: hide("true") },
          { ...GOOD, name: "other value", setup: hide("false") },
          { ...GOOD, name: "shared", setup: shared },
          { ...GOOD, name: "shared again", setup: shared },
        ],
      })
    ).toStrictEqual([
      'empty-heading "shared again": the same input as "shared"',
    ]);
  });

  it("rejects a name used twice for one rule", () => {
    expect(
      tableProblems({
        "empty-heading": [GOOD, { ...GOOD, html: '<h3 id="a"></h3>' }],
      })
    ).toStrictEqual(['empty-heading "empty heading": the name is used twice']);
  });
});

describe("accepted oracle disagreements", () => {
  it.each([
    ["act", ACT_ACCEPTED],
    ["axe", AXE_ACCEPTED],
  ] as const)("each %s entry carries a reason and a link", (_, accepted) => {
    expect(
      Object.entries(accepted).filter(
        ([, entry]) => entry.why.trim() === "" || !LINK.test(entry.link)
      )
    ).toStrictEqual([]);
  });
});

describe("invariance fixtures", () => {
  it("has one fixture per name and per html", () => {
    const names = FIXTURES.map((fixture) => fixture.name);
    const sources = FIXTURES.map((fixture) => fixture.html ?? fixture.src);

    expect({
      names: names.filter((name, index) => names.indexOf(name) !== index),
      sources: sources.filter(
        (source, index) => sources.indexOf(source) !== index
      ),
    }).toStrictEqual({ names: [], sources: [] });
  });

  it("gives every fixture a page", () => {
    expect(
      FIXTURES.filter(
        (fixture) => (fixture.html ?? fixture.src ?? "").trim() === ""
      ).map((fixture) => fixture.name)
    ).toStrictEqual([]);
  });

  it("gives a reason for every skipped transform", () => {
    expect(
      FIXTURES.filter(
        (fixture) =>
          (fixture.skip?.length ?? 0) > 0 && (fixture.why ?? "").trim() === ""
      ).map((fixture) => fixture.name)
    ).toStrictEqual([]);
  });

  it("lists each certain rule once", () => {
    expect(
      CERTAIN_RULES.filter(
        (rule, index) => CERTAIN_RULES.indexOf(rule) !== index
      )
    ).toStrictEqual([]);
  });
});
