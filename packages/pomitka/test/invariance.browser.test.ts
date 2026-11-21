import { describe, expect, it } from "vitest";

import { checkAll, TRANSFORMS } from "./invariance";
import { CERTAIN_RULES, FIXTURES } from "./invariance-fixtures";
import { writeReport } from "./report";

describe("invariance of certain findings", () => {
  it("keeps the certain set under wrappers, shadow roots, attribute order, classes and frames", async () => {
    const checked = await checkAll(FIXTURES);
    const outcomes = checked.flatMap((item) => item.outcomes);
    const covered = new Set(
      checked.flatMap((item) =>
        item.base
          .filter((found) => found.endsWith(" certain"))
          .map((found) => found.split(" ")[1] ?? "")
      )
    );
    const runs = Object.fromEntries(
      TRANSFORMS.map((transform) => [
        transform,
        FIXTURES.filter((fixture) => fixture.skip?.includes(transform) !== true)
          .length,
      ])
    );

    await writeReport("invariance", { outcomes, runs });

    expect(outcomes).toStrictEqual([]);

    expect(CERTAIN_RULES.filter((rule) => !covered.has(rule))).toStrictEqual(
      []
    );
  }, 300_000);
});
