import { describe, expect, it } from "vitest";

import { declarations } from "../src/ui/hairline";

describe(declarations, () => {
  it("rounds the hairline up to the 1/64 px layout grid", () => {
    expect(
      [1, 1 / 1.25, 1 / 1.5, 1 / 2, 1 / 3].map(declarations)
    ).toStrictEqual([
      ".ui{--dp:1px;--hairline:1px}",
      ".ui{--dp:0.8px;--hairline:0.8125px}",
      `.ui{--dp:${1 / 1.5}px;--hairline:0.671875px}`,
      ".ui{--dp:0.5px;--hairline:0.5px}",
      `.ui{--dp:${1 / 3}px;--hairline:0.34375px}`,
    ]);
  });
});
