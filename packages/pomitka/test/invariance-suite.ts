import { expect, it } from "vitest";

import { EDGE_FIXTURES } from "./edges/all";
import { checkAll, TRANSFORMS } from "./invariance";
import type { Fixture } from "./invariance";
import { CERTAIN_RULES, FIXTURES } from "./invariance-fixtures";
import { writeReport } from "./report";

const SLICES = 3;

const EDGE_SLICES = 4;

const checkSlice = (
  name: string,
  listed: readonly Fixture[],
  slice: number,
  slices: number,
  timeout: number
): void => {
  it(
    `keeps the certain set under wrappers, shadow roots, attribute order, classes, frames, scrolling and color scheme (${slice} of ${slices})`,
    async () => {
      const fixtures = listed.filter(
        (_fixture, index) => index % slices === slice - 1
      );
      const checked = await checkAll(fixtures);
      const outcomes = checked.flatMap((item) => item.outcomes);
      const runs = Object.fromEntries(
        TRANSFORMS.map((transform) => [
          transform,
          fixtures.filter(
            (fixture) => fixture.skip?.includes(transform) !== true
          ).length,
        ])
      );

      await writeReport(`${name}-${slice}`, { outcomes, runs });

      expect(outcomes).toStrictEqual([]);
    },
    timeout
  );
};

const invarianceSlice = (slice: number): void => {
  checkSlice("invariance", FIXTURES, slice, SLICES, 300_000);
};

const edgeInvarianceSlice = (slice: number): void => {
  checkSlice("invariance-all", EDGE_FIXTURES, slice, EDGE_SLICES, 1_800_000);
};

const invarianceCoverage = (): void => {
  it("has a fixture with a certain finding for every certain rule", async () => {
    const checked = await checkAll(FIXTURES, []);
    const covered = new Set(
      checked.flatMap((item) =>
        item.base
          .filter((found) => found.endsWith(" certain"))
          .map((found) => found.split(" ")[1] ?? "")
      )
    );

    expect(CERTAIN_RULES.filter((rule) => !covered.has(rule))).toStrictEqual(
      []
    );
  }, 300_000);
};

export { edgeInvarianceSlice, invarianceCoverage, invarianceSlice };
