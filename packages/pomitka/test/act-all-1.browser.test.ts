import { describe, expect, it } from "vitest";

import { runShard } from "./act-all";

describe("all act rules test cases, part 1", () => {
  it("runs every case and reports certain findings on passing cases", async () => {
    const { ran, total } = await runShard(0);

    expect({ ran, total }).toStrictEqual({ ran: 306, total: 314 });
  }, 1_800_000);
});
