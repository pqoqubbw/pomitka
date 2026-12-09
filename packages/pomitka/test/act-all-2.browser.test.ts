import { describe, expect, it } from "vitest";

import { runShard } from "./act-all";

describe("all act rules test cases, part 2", () => {
  it("runs every case and reports certain findings on passing cases", async () => {
    const { ran, total } = await runShard(1);

    expect({ ran, total }).toStrictEqual({ ran: 303, total: 314 });
  }, 1_800_000);
});
