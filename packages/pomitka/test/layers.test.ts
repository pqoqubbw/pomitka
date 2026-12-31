import { describe, expect, it } from "vitest";

import { argsOfList, positionOf, wordsOf } from "../src/core/layers";

describe(positionOf, () => {
  it("resolves lengths, percentages and calc with min, max and clamp", () => {
    expect(
      [
        "40px",
        "12%",
        "calc(0% + min(12%, 40px))",
        "calc(100% - min(12%, 40px))",
        "clamp(10px, 50%, 20px)",
        "calc((100% - 20px) / 2)",
        "max(1px, 2px)",
      ].map((value) => positionOf(value, 640))
    ).toStrictEqual([40, 76.8, 40, 600, 20, 310, 2]);
  });

  it("refuses what it can't read", () => {
    expect(
      ["auto", "1em", "calc(1em + 2px)", "min(10px"].map((value) =>
        Number.isNaN(positionOf(value, 640))
      )
    ).toStrictEqual([true, true, true, true]);
  });
});

describe(argsOfList, () => {
  it("splits at commas outside brackets and strings", () => {
    expect(
      argsOfList(
        String.raw`linear-gradient(rgb(0, 0, 0), red), url("data:image/svg+xml,<path d=\"M0,0\"/>"), none`
      )
    ).toStrictEqual([
      "linear-gradient(rgb(0, 0, 0), red)",
      String.raw`url("data:image/svg+xml,<path d=\"M0,0\"/>")`,
      "none",
    ]);
  });

  it("does not count a bracket in the name of a picture", () => {
    expect(argsOfList('url("a(1.png"), url("b)2.png"), none')).toStrictEqual([
      'url("a(1.png")',
      'url("b)2.png")',
      "none",
    ]);
  });

  it("ends a string at the first quote that is not escaped", () => {
    expect(argsOfList(String.raw`url("a\"(b\\"), url("c"), red`)).toStrictEqual(
      [String.raw`url("a\"(b\\")`, 'url("c")', "red"]
    );
  });
});

describe(wordsOf, () => {
  it("splits at spaces outside brackets", () => {
    expect(wordsOf("calc(1px + 2%)  center 10px")).toStrictEqual([
      "calc(1px + 2%)",
      "center",
      "10px",
    ]);
  });
});
