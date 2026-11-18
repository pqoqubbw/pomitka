import { describe, expect, it } from "vitest";

describe("entries", () => {
  it("load on a server without touching browser globals", async () => {
    const entries = await Promise.all([
      import("../src/index"),
      import("../src/adapters/react/index"),
      import("../src/production"),
      import("../src/embed"),
      import("../src/adapters/react/noop"),
    ]);

    expect(entries.map((entry) => Object.keys(entry).length > 0)).toStrictEqual(
      [true, true, true, true, true]
    );
  });
});
