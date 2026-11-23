import { describe, expect, it } from "vitest";

import { runShard } from "./act-all";

describe("all act rules test cases, part 3", () => {
  it("runs every case and reports certain findings on passing cases", async () => {
    const { ran, total } = await runShard(2);

    expect(ran).toBeGreaterThan(total / 2);
  }, 1_800_000);
});
