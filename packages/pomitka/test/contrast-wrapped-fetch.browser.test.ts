import { afterEach, describe, expect, it } from "vitest";

const native = globalThis.fetch;

const PICTURE = "/__pomitka/hold/wrapped-striped-png";

describe("pictures on a page that wraps fetch", () => {
  afterEach(() => {
    globalThis.fetch = native;
    document.body.innerHTML = "";
  });

  it("reads a background picture without the fetch of the page", async () => {
    globalThis.fetch = async (...args) => await native(...args);

    const { contrast } = await import("../src/rules/contrast");
    const { audit, mismatches } = await import("./helpers");
    const { settle } = await import("./settle");

    await fetch("/__pomitka/release/wrapped-striped-png");

    document.body.innerHTML = `
    <div style="position: relative; isolation: isolate; width: 320px; height: 56px; padding-top: 24px; font: 16px/24px Arial">
      <i style="position: absolute; inset: 0; z-index: -1; background: url('${PICTURE}') 0 0 / 320px 80px"></i>
      <p style="margin: 0; color: rgb(255, 255, 255)" data-expect-webkit="contrast:review">Get a quote</p>
      <p style="margin: 0; color: rgb(68, 68, 68)" data-expect="contrast:certain" data-expect-webkit="contrast:review">Read more</p>
    </div>`;

    const engine = await audit("aa", [contrast]);

    await settle(engine);

    const wrong = mismatches(engine, "aa");

    engine.stop();

    expect(wrong).toStrictEqual([]);
  });
});
