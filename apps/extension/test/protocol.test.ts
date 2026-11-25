import { describe, expect, it } from "vitest";

import { tallyOf } from "../src/protocol";

describe(tallyOf, () => {
  it("sends only certain and review counts over the port", () => {
    const counts = { certain: 2, improve: 5, review: 1 };

    expect(tallyOf(counts)).toStrictEqual({
      certain: 2,
      review: 1,
    });
  });
});
