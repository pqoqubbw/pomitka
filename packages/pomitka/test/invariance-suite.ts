import { expect, it } from "vitest";

import { checkAll, TRANSFORMS } from "./invariance";
import { CERTAIN_RULES, FIXTURES } from "./invariance-fixtures";
import { writeReport } from "./report";

const SLICES = 3;

const invarianceSlice = (slice: number): void => {
  it(`keeps the certain set under wrappers, shadow roots, attribute order, classes and frames (${slice} of ${SLICES})`, async () => {
    const fixtures = FIXTURES.filter(
      (_fixture, index) => index % SLICES === slice - 1
    );
    const checked = await checkAll(fixtures);
    const outcomes = checked.flatMap((item) => item.outcomes);
    const runs = Object.fromEntries(
      TRANSFORMS.map((transform) => [
        transform,
        fixtures.filter((fixture) => fixture.skip?.includes(transform) !== true)
          .length,
      ])
    );

    await writeReport(`invariance-${slice}`, { outcomes, runs });

    expect(outcomes).toStrictEqual([]);
  }, 300_000);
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

export { invarianceCoverage, invarianceSlice };
