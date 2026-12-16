import { describe, expect, it } from "vitest";

describe("rules", () => {
  it("load in node without a dom, as the docs site imports them", async () => {
    const before = { document: typeof document, window: typeof window };
    const { RULES } = await import("../src/rules/index");

    expect({
      before,
      unique: new Set(RULES.map((rule) => rule.meta.id)).size === RULES.length,
    }).toStrictEqual({
      before: { document: "undefined", window: "undefined" },
      unique: true,
    });
  });
});
