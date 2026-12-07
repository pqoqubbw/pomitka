import { describe, expect, it } from "vitest";

const MOOTOOLS_DOCUMENT = { prototype: {} };

describe("hosts that replace the global Document", () => {
  it("starts on a page whose MooTools 1.6 replaced the global Document", async () => {
    const native = Object.getOwnPropertyDescriptor(window, "Document");

    Object.defineProperty(window, "Document", {
      configurable: true,
      value: MOOTOOLS_DOCUMENT,
      writable: true,
    });

    document.body.innerHTML = `<p style="margin: 0; color: #999; background: #fff; font: 16px sans-serif">Gray nine nine nine on white fails</p>`;

    try {
      const { createPomitka } = await import("../src");
      const { contrast } = await import("../src/rules/contrast");
      const instance = createPomitka({ rules: [contrast] });

      await instance.settled();

      const tiers = instance.issues().map((issue) => issue.tier);

      instance.destroy();

      expect(tiers).toStrictEqual(["certain"]);
    } finally {
      if (native) {
        Object.defineProperty(window, "Document", native);
      }

      document.body.replaceChildren();
    }
  });
});
