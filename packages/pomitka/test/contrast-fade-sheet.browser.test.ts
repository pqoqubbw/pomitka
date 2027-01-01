import { afterEach, describe, expect, it, vi } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, REPLAYS } from "./helpers";

const CODE = "rgb(247, 247, 247)";

const line = (words: string): string =>
  `<div style="height: 26px">${words
    .split(" ")
    .map((word) => `<span style="color: rgb(36, 41, 46)">${word} </span>`)
    .join("")}</div>`;

const listing = (rows: number): string =>
  Array.from({ length: rows }, () => line("const total = items.length")).join(
    ""
  );

const verdicts = (engine: Engine): string[] =>
  [...engine.issues.values()].map(
    ({ el, tier }) => `${tier} ${(el.textContent ?? "").trim()}`
  );

const asked = async (found: Engine, count: number): Promise<string[]> => {
  await vi.waitUntil(async () => {
    await found.flushNow();

    return verdicts(found).length === count;
  });

  return verdicts(found);
};

const masked = (button: string): string => `
  <div style="position: relative; height: 104px; overflow: clip">
    <div style="height: 104px; mask-image: linear-gradient(to bottom, rgb(0, 0, 0) 40%, rgba(0, 0, 0, 0.3) 70%, rgba(0, 0, 0, 0.2))"><code>${listing(9)}</code></div>
    ${button}
  </div>`;

const below = (gap: number): string => `
  ${masked("")}
  <button type="button" style="display: block; margin-top: ${gap}px; width: 600px; height: 32px; border: 0; background: rgb(17, 17, 17); color: rgb(255, 255, 255)">Show more</button>`;

describe("contrast under a sheet that fades text out", () => {
  let engine: Engine | null = null;

  const check = async (html: string): Promise<Engine> => {
    document.body.innerHTML = `<section style="width: 600px; background: rgb(255, 255, 255); font: 14px/26px monospace">${html}</section>`;
    engine = await audit("aa", [contrast]);

    return engine;
  };

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("shadcn.com code preview under a gradient asks once, on the first word it hides", async () => {
    const found = await check(`
      <div style="position: relative; overflow: hidden; background: ${CODE}">
        ${listing(3)}
        <div style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center">
          <div style="position: absolute; inset: 0; background: linear-gradient(to top, ${CODE}, rgba(247, 247, 247, 0.6), transparent)"></div>
          <button style="position: relative; border: 0; background: rgb(17, 17, 17); color: rgb(255, 255, 255)">View Code</button>
        </div>
      </div>`);

    await expect(asked(found, 1)).resolves.toStrictEqual(["review const"]);
  });

  it("radix-ui.com fade drawn by a pseudo-element beside the scroller asks once", async () => {
    const found = await check(`
      <style>.fade::before { content: ""; position: absolute; inset: -80px 0 0; background: linear-gradient(transparent, rgba(255, 255, 255, 0.9) 70%) }</style>
      <div style="position: relative">
        <div style="height: 104px; overflow: hidden">${listing(9)}</div>
        <div class="fade" style="position: absolute; inset: auto 0 0; height: 40px"></div>
      </div>`);

    await expect(asked(found, 1)).resolves.toHaveLength(1);
  });

  it("react-aria.adobe.com code cut short under a mask asks once when an Expand code button sits on the fade, and fails without the button", async () => {
    const place = "position: absolute; left: 200px; bottom: 8px; height: 24px";
    const folded = await check(
      masked(
        `<button style="${place}; border: 0; background: rgb(17, 17, 17); color: rgb(255, 255, 255)">Expand code</button>`
      )
    );

    await expect(asked(folded, 1)).resolves.toStrictEqual(["review const"]);

    folded.stop();

    const cut = verdicts(await check(masked("")));

    expect(cut).toContain("certain const");
  });

  it("kurz-mal-weg.de text cut short under a mask asks once when its Show more button stands a little below, and fails when the next button stands far below", async () => {
    const near = await check(below(8));

    await expect(asked(near, 1)).resolves.toStrictEqual(["review const"]);

    near.stop();

    const far = await check(below(80));

    expect(verdicts(far)).toContain("certain const");
  });

  it("atlassian.design code under a mask asks once when the code inside scrolls sideways", async () => {
    const found = await check(`
      <div style="max-height: 104px; overflow: hidden; background: ${CODE}; mask-image: linear-gradient(rgb(41, 42, 46) 25%, rgba(0, 0, 0, 0))">
        <div style="overflow-x: auto; white-space: nowrap">
          <div style="height: 26px"><span style="color: rgb(110, 110, 110)">import </span><span style="color: rgb(110, 110, 110)">from</span></div>
          <div style="height: 26px"><span style="color: rgb(110, 110, 110)">first </span><span style="color: rgb(110, 110, 110)">second</span></div>
          ${listing(4)}
        </div>
      </div>
      <button type="button" style="display: block; width: 600px; height: 32px; border: 0; background: rgb(17, 17, 17); color: rgb(255, 255, 255)">Show more</button>`);

    await expect(asked(found, 1)).resolves.toHaveLength(1);
  });

  it("a word that fails without the fade stays its own failure", async () => {
    const found = await check(`
      <div style="position: relative; background: ${CODE}">
        ${listing(2)}
        <p data-low style="margin: 0; color: rgb(150, 150, 150)">Low before the fade</p>
        <div style="position: absolute; inset: 0; background: linear-gradient(to top, ${CODE}, transparent)"></div>
      </div>`);

    await expect(asked(found, 2)).resolves.toContain(
      "certain Low before the fade"
    );
  });

  it("two previews with their own fades ask twice", async () => {
    const preview = `
      <div style="position: relative; margin-bottom: 40px; background: ${CODE}">
        ${listing(3)}
        <div style="position: absolute; inset: 0; background: linear-gradient(to top, ${CODE}, transparent)"></div>
      </div>`;
    const found = await check(preview + preview);

    await expect(asked(found, 2)).resolves.toHaveLength(2);
  });

  it("the next word asks once the first one leaves", async () => {
    const found = await check(`
      <div style="position: relative; background: ${CODE}">
        ${listing(3)}
        <div style="position: absolute; inset: 0; background: linear-gradient(to top, ${CODE}, rgba(247, 247, 247, 0.8), transparent)"></div>
      </div>`);

    await expect(asked(found, 1)).resolves.toHaveLength(1);

    const [first] = found.issues.values();

    first?.el.closest("div")?.remove();

    await vi.waitFor(async () => {
      await found.flushNow();
      expect([...found.issues.values()][0]?.el.isConnected).toBe(true);
    });

    await expect(asked(found, 1)).resolves.toHaveLength(1);
  });

  it("tremor.so code that scrolls under a gradient with a glass button on it asks once", async () => {
    const found = await check(`
      <div style="position: relative; height: 104px">
        <div style="height: 104px; overflow-y: auto; background: ${CODE}">${listing(20)}</div>
        <div style="position: absolute; inset: 0; background: linear-gradient(transparent, ${CODE})"></div>
        <button style="position: absolute; inset: auto auto 16px 0; width: 240px; border: 0; background: rgba(0, 0, 0, 0.04); backdrop-filter: blur(2px); color: rgb(17, 17, 17)">Show code</button>
      </div>`);

    await expect(asked(found, REPLAYS ? 1 : 2)).resolves.toStrictEqual([
      "review const",
      ...(REPLAYS ? [] : ["review Show code"]),
    ]);
  });

  it.each([
    [
      "an element",
      "",
      '<div style="position: absolute; inset: auto 0 0; height: 60px; background: linear-gradient(transparent, rgb(255, 255, 255))"></div>',
    ],
    [
      "a pseudo-element",
      '<style>.list::after { content: ""; position: absolute; inset: auto 0 0; height: 60px; background: linear-gradient(transparent, rgb(255, 255, 255)); pointer-events: none }</style>',
      "",
    ],
  ])(
    "asks about each row that another layer covers, and once about the fade that %s draws at the foot",
    async (_name, style, sheet) => {
      const rows = Array.from({ length: 20 }, (_, at) => {
        const cover = [3, 9].includes(at)
          ? '<i style="position: absolute; left: 0; top: 0; width: 200px; height: 20px; background: rgba(0, 0, 0, 0.4)"></i>'
          : "";

        return `<p style="position: relative; height: 30px; margin: 0; color: rgb(102, 102, 102)">Row ${at}${cover}</p>`;
      }).join("");

      const found = await check(
        `${style}<div class="list" style="position: relative"><div style="height: 200px; overflow-y: auto">${rows}</div>${sheet}</div>`
      );

      await expect(asked(found, 3)).resolves.toStrictEqual([
        "review Row 3",
        "review Row 9",
        "review Row 18",
      ]);
    }
  );
});
