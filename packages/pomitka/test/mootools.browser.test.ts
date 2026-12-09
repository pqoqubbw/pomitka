import { describe, expect, it } from "vitest";

import type { Instance } from "../src/instance";

const MOOTOOLS_DOCUMENT = { prototype: {} };

const GRAY = `<p style="margin: 0; color: #999; background: #fff; font: 16px sans-serif">Gray nine nine nine on white fails</p>`;

const withDocument = async (run: () => Promise<void>): Promise<void> => {
  const native = Object.getOwnPropertyDescriptor(window, "Document");

  Object.defineProperty(window, "Document", {
    configurable: true,
    value: MOOTOOLS_DOCUMENT,
    writable: true,
  });

  try {
    await run();
  } finally {
    if (native) {
      Object.defineProperty(window, "Document", native);
    }

    document.body.replaceChildren();
  }
};

const restyled = async (instance: Instance): Promise<void> => {
  const late = document.createElement("p");
  const style = document.createElement("style");
  const tiersOf = (el: Element): string[] =>
    instance
      .issues()
      .filter((issue) => issue.el === el && issue.rule === "contrast")
      .map((issue) => issue.tier);

  late.className = "late";
  late.textContent = "Dark until a stylesheet fades it";
  late.style.cssText = "margin: 0; background: #fff; font: 16px sans-serif";
  document.body.append(late);
  await instance.settled();

  const before = tiersOf(late);

  style.textContent = ".late { color: #bbb; }";
  document.head.append(style);

  try {
    await instance.settled();

    expect([before, tiersOf(late)]).toStrictEqual([[], ["certain"]]);
  } finally {
    style.remove();
    late.remove();
  }

  await instance.settled();
};

const contrastTiers = (instance: Instance): string[] =>
  instance
    .issues()
    .filter((issue) => issue.rule === "contrast")
    .map((issue) => issue.tier);

describe("hosts that replace the global Document", () => {
  it("starts on a page whose MooTools 1.6 replaced the global Document", async () => {
    await withDocument(async () => {
      document.body.innerHTML = GRAY;

      const { createPomitka } = await import("../src");
      const { contrast } = await import("../src/rules/contrast");
      const instance = createPomitka({ rules: [contrast] });

      await instance.settled();

      const tiers = contrastTiers(instance);

      instance.destroy();

      expect(tiers).toStrictEqual(["certain"]);
    });
  });

  it("runs every rule over ids, labels and skip links without failing", async () => {
    await withDocument(async () => {
      document.body.innerHTML = `<a href="#main">Skip to content</a>
        <main id="main" tabindex="-1">
          <label for="field">Name</label><input id="field">
          <div role="region" aria-labelledby="field" tabindex="0" style="overflow: auto; height: 40px"><div style="height: 200px"></div></div>
          ${GRAY}
        </main>`;

      const { createPomitka } = await import("../src");
      const failures: string[] = [];
      const instance = createPomitka();

      instance.subscribe((event) => {
        if (event.type === "error") {
          failures.push(event.type);
        }
      });

      await instance.settled();
      await restyled(instance);

      const tiers = contrastTiers(instance);

      instance.destroy();

      expect([failures, tiers]).toStrictEqual([[], ["certain"]]);
    });
  });
});

describe("pages whose form shadows document.nodeType", () => {
  it("keeps a certain finding after a stylesheet changes", async () => {
    document.body.innerHTML = `<form name="nodeType"><input name="q" aria-label="Search"></form>${GRAY}`;

    const { createPomitka } = await import("../src");
    const { contrast } = await import("../src/rules/contrast");
    const instance = createPomitka({ rules: [contrast] });

    try {
      await instance.settled();
      await restyled(instance);

      expect(contrastTiers(instance)).toStrictEqual(["certain"]);
    } finally {
      instance.destroy();
      document.body.replaceChildren();
    }
  });
});
