import { describe, expect, it } from "vitest";

import { runShard } from "./act-all";

describe("all act rules test cases, part 4", () => {
  it("runs every case and reports certain findings on passing cases", async () => {
    await expect(runShard(3)).resolves.toStrictEqual({
      ran: 292,
      skipped: {
        "loads or navigates to another host": 4,
        "needs interaction": 17,
      },
    });
  }, 1_800_000);
});
