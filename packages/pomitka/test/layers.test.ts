import { describe, expect, it } from "vitest";

import { positionOf } from "../src/core/layers";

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
