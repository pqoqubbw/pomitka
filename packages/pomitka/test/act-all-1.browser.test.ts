import { describe, expect, it } from "vitest";

import { runShard } from "./act-all";

describe("all act rules test cases, part 1", () => {
  it("runs every case and reports certain findings on passing cases", async () => {
    await expect(runShard(0)).resolves.toStrictEqual({
      ran: 306,
      skipped: { "no body": 7, "not a document": 1 },
    });
  }, 1_800_000);
});
