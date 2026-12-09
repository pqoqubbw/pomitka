import { describe, expect, it } from "vitest";

import { runShard } from "./act-all";

describe("all act rules test cases, part 2", () => {
  it("runs every case and reports certain findings on passing cases", async () => {
    await expect(runShard(1)).resolves.toStrictEqual({
      ran: 303,
      skipped: { "no body": 11 },
    });
  }, 1_800_000);
});
