import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, REPLAYS } from "./helpers";
import { replayed } from "./replayed";
import { settle } from "./settle";

const svg = (shape: string): string =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8">${shape}</svg>`)}")`;

const GRAIN = svg('<rect width="4" height="4" fill="#ddd"/>');

const TEETH = svg('<rect width="4" height="8"/>');

const BASE = `body { margin: 0; background: #fff; font: 16px/24px Arial, sans-serif; color: #12151d; }
  .paper { background: #eef0e9 ${GRAIN}; background-blend-mode: overlay; }`;

const PROVEN = REPLAYS ? "pass" : "review";

const FAILS = REPLAYS ? "certain" : "review";

const revealed = (id: string, sheet: string): string =>
  `<div><main class="paper sheet" style="${sheet}"></main>
    <footer class="paper"><p id="${id}">Every price is public.</p></footer></div>`;

const engines: Engine[] = [];

const verdictsOf = (engine: Engine): Record<string, string> =>
  Object.fromEntries(
    [...document.querySelectorAll("[id]")].map(({ id }) => [
      id,
      [...engine.issues.values()].find((issue) => issue.el.id === id)?.tier ??
        "pass",
    ])
  );

const verdicts = async (
  css: string,
  html: string
): Promise<Record<string, string>> => {
  document.body.innerHTML = `<style>${BASE} ${css}</style>${html}`;

  const engine = await audit("aa", [contrast]);

  engines.push(engine);
  await settle(engine);
  await replayed(engine);

  return verdictsOf(engine);
};

describe("contrast of text beside decoration that never reaches it", () => {
  afterEach(() => {
    for (const engine of engines.splice(0)) {
      engine.stop();
    }

    window.scrollTo(0, 0);
    document.body.innerHTML = "";
  });

  it("a legend dash raised above its line leaves the label alone, one pushed down or sideways may not", async () => {
    await expect(
      verdicts(
        `.key { color: #606373; }
        .key::before { content: ""; display: inline-block; position: relative; top: -4px; width: 8px; height: 2px; margin-right: 8px; background: #1b1e2d; }
        .low::before { top: 8px; }
        .side::before { left: 20px; }`,
        `<div><span class="key" id="raised">Historical</span></div>
        <div><span class="key" id="faint" style="color: #999">Historical</span></div>
        <div style="width: 80px"><span class="key low" id="low">Historical words</span></div>
        <div><span class="key side" id="side">Historical</span></div>`
      )
    ).resolves.toStrictEqual({
      faint: "certain",
      low: "review",
      raised: "pass",
      side: "review",
    });
  });

  it("a chevron turned beside a flex label is clear of it while the gap holds the corners", async () => {
    await expect(
      verdicts(
        `.menu { display: flex; justify-content: center; width: max-content; gap: 8px; }
        .menu::after { content: ""; width: 6px; height: 6px; border: solid #000; border-width: 0 1px 1px 0; transform: rotate(45deg) translate(-1px, -1px); }
        .menu span { position: relative; top: 1px; bottom: -1px; }
        .tight { gap: 0; }
        .back::after { margin-left: -30px; }
        .plain::after { transform: none; }`,
        `<div class="menu"><span id="spaced">Products</span></div>
        <div class="menu"><span id="faint" style="color: #999">Products</span></div>
        <div class="menu tight"><span id="tight">Products</span></div>
        <div class="menu back"><span id="back">Products</span></div>
        <div class="menu"><span id="shoved" style="left: 14px">Products</span></div>
        <div class="menu plain"><span id="pushed" style="left: 14px">Products</span></div>`
      )
    ).resolves.toStrictEqual({
      back: "review",
      faint: "certain",
      pushed: "review",
      shoved: "review",
      spaced: "pass",
      tight: "review",
    });
  });

  it("a rule in another grid row than the title is out of the picture, one in the same row is not", async () => {
    await expect(
      verdicts(
        `.row { display: grid; grid-template: auto auto / repeat(4, 60px); width: 300px; padding-bottom: 20px; }
        .row::before { content: ""; grid-area: 1 / 2 / 2 / 5; height: 1px; margin-bottom: 17px; background: #000; }
        .row span { grid-area: 2 / 2 / 3 / 5; }
        .same::before { grid-row: 2; margin: 12px 0 0; }`,
        `<div class="paper">
          <div class="row"><span id="under">Ending</span></div>
          <div class="row"><span id="faint" style="color: #ccc">Ending</span></div>
          <div class="row same"><span id="crossed">Ending</span></div>
        </div>`
      )
    ).resolves.toStrictEqual({
      crossed: "review",
      faint: FAILS,
      under: PROVEN,
    });
  });

  it("a torn edge masked onto the end of a section counts only for the text on it", async () => {
    await expect(
      verdicts(
        `.torn { position: relative; padding-bottom: 40px; mask: linear-gradient(#000, #000) top / 100% calc(100% - 22px) no-repeat, ${TEETH} bottom / 100% 23px no-repeat; }
        .meet { mask-composite: intersect; }`,
        `<div class="paper torn"><span id="clear">About</span><div style="position: absolute; bottom: 0"><span id="edge">Torn</span></div></div>
        <div class="paper torn meet"><span id="cut">About</span></div>`
      )
    ).resolves.toStrictEqual({ clear: PROVEN, cut: "review", edge: "review" });
  });

  it("a line box taller than its clipping title is judged by its letters", async () => {
    await expect(
      verdicts(
        `.word { overflow: hidden; padding: 4px 0; font: 700 60px/0.86 Arial, sans-serif; color: #eef0e9; }
        .dark { background-color: #12151d; }`,
        `<div class="paper dark"><div class="word"><span id="whole">PUBLIC</span></div></div>
        <div class="paper dark"><div class="word"><span id="faint" style="color: #333">PUBLIC</span></div></div>`
      )
    ).resolves.toStrictEqual({ faint: FAILS, whole: PROVEN });
  });

  it("a bar frosted by a pseudo-element is judged over anything that can pass under it", async () => {
    await expect(
      verdicts(
        `.stage { position: relative; background-image: linear-gradient(#fff, #fff); }
        .noise { position: absolute; inset: 0; background: ${GRAIN}; }
        .bar { position: relative; z-index: 1; }
        .bar::before { content: ""; position: absolute; inset: 0; z-index: -1; background: rgba(255, 255, 255, 0.91); backdrop-filter: blur(3px); }
        .thin::before { background: rgba(255, 255, 255, 0.2); }`,
        `<div class="stage"><div class="noise"></div>
          <div class="bar"><span id="strong">Initiatives</span></div>
          <div class="bar"><span id="faint" style="color: #aaa">Initiatives</span></div>
          <div class="bar thin"><span id="thin" style="color: #666">Initiatives</span></div>
        </div>`
      )
    ).resolves.toStrictEqual({
      faint: "certain",
      strong: "pass",
      thin: "review",
    });
  });

  it("a photo that a solid pinned bar has scrolled past never counts under its labels", async () => {
    const css = `.top { position: fixed; inset: 0 0 auto; z-index: 3; }
      .solid { position: absolute; inset: 0 0 auto; padding: 16px; background: #0a3235; color: #faf2e9; filter: drop-shadow(0 20px 50px rgba(0, 0, 0, 0.33)); }
      .glass { background: rgba(10, 50, 53, 0.4); }
      canvas, video { display: block; width: 100%; height: 700px; }
      .rest { height: 3000px; }`;
    const seen: Record<string, string>[] = [];

    for (const look of ["solid", "solid glass"]) {
      document.body.innerHTML = `<style>${BASE} ${css}</style>
        <div class="top"><div class="${look}"><span id="label">Open models</span></div></div>
        <main><video></video><div class="rest"></div></main>`;

      window.scrollTo(0, 2000);

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);
      await replayed(engine);
      seen.push(verdictsOf(engine));
    }

    expect(seen).toStrictEqual([{ label: "pass" }, { label: "review" }]);
  });

  it("a footer with words of its own that passes behind the page counts as any color", async () => {
    const css = `.sheet { position: relative; z-index: 2; height: 1600px; }
      .sheet::before { content: ""; position: absolute; inset: 0; background: #fff; }
      .open::before { background: rgba(255, 255, 255, 0.2); }
      .sheet p { position: absolute; margin: 0; top: calc(100vh - 60px); }
      footer { position: sticky; bottom: 0; z-index: 1; height: 100px; background: #12151d; color: #fff; }
      footer p { margin: 0; padding: 40px 0; }`;
    const seen: Record<string, string>[] = [];

    for (const look of ["", "open"]) {
      seen.push(
        await verdicts(
          css,
          `<main class="sheet ${look}"><p id="date">June 17, 2026</p></main><footer><p>Every price is public.</p></footer>`
        )
      );
    }

    expect(seen).toStrictEqual([{ date: "pass" }, { date: "review" }]);
  });

  it("a footer revealed from under the page is judged where the page has left it, at any scroll", async () => {
    const css = `.sheet { position: relative; z-index: 1; height: 1600px; }
      footer { position: sticky; bottom: 0; height: 200px; }
      p { margin: 0; padding: 40px; }`;
    const seen: Record<string, string>[] = [];

    for (const sheet of ["", "margin-bottom: -120px"]) {
      seen.push(await verdicts(css, revealed("price", sheet)));

      const engine = engines.at(-1);

      for (const top of [900, 5000, 0]) {
        window.scrollTo(0, top);

        await new Promise((resolve) => {
          setTimeout(resolve, 300);
        });

        if (engine !== undefined) {
          await engine.flushNow();
          await settle(engine);
          await replayed(engine);
          seen.push(verdictsOf(engine));
        }
      }
    }

    expect(seen).toStrictEqual([
      ...Array.from({ length: 4 }, () => ({ price: PROVEN })),
      ...Array.from({ length: 4 }, () => ({ price: "review" })),
    ]);
  });
});
