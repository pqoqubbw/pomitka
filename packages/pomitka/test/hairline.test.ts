import { describe, expect, it } from "vitest";

import { declarations } from "../src/ui/hairline";

describe(declarations, () => {
  it("makes the hairline exactly one device pixel", () => {
    expect([1, 1 / 1.25, 1 / 1.5, 1 / 2].map(declarations)).toStrictEqual([
      ".ui{--dp:1px;--hairline:1px}",
      ".ui{--dp:0.8px;--hairline:0.8px}",
      `.ui{--dp:${1 / 1.5}px;--hairline:${1 / 1.5}px}`,
      ".ui{--dp:0.5px;--hairline:0.5px}",
    ]);
  });
});
