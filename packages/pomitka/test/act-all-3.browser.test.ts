import { describe, expect, it } from "vitest";

import { runShard } from "./act-all";

describe("all act rules test cases, part 3", () => {
  it("runs every case and reports certain findings on passing cases", async () => {
    await expect(runShard(2)).resolves.toStrictEqual({
      ran: 294,
      skipped: { "loads or navigates to another host": 17, "no body": 3 },
    });
  }, 1_800_000);
});
