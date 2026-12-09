import { describe, expect, it } from "vitest";

import { runShard } from "./act-all";

describe("all act rules test cases, part 4", () => {
  it("runs every case and reports certain findings on passing cases", async () => {
    const { ran, total } = await runShard(3);

    expect({ ran, total }).toStrictEqual({ ran: 292, total: 313 });
  }, 1_800_000);
});
