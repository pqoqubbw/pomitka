import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";
import { settle } from "./settle";

const FAILS = 'data-expect="contrast:certain"';

const PASSES = 'data-expect=""';

const UNSURE = 'data-expect="contrast:review"';

const DOTS =
  "background: rgba(3, 7, 18, 0.025) radial-gradient(rgba(3, 7, 18, 0.05) 1px, transparent 0) 0 0 / 10px 10px";

const RINGED = `
  <style>
    .panel { position: relative; overflow: hidden; width: 400px; height: 120px; margin: 10px; font: 16px/20px Arial; }
    .panel::after { content: ""; position: absolute; inset: 0; pointer-events: none; box-shadow: inset 0 0 0 1px rgba(3, 7, 18, 0.05); }
    .bold::after { box-shadow: inset 0 0 0 6px rgba(200, 30, 30, 0.8); }
    .panel p { margin: 110px 20px 0; }
  </style>`;

const marked = (fill: string, word: string, verdict: string): string => `
  <div class="panel" style="${DOTS}">
    <pre style="box-sizing: border-box; width: 500px; height: 120px; margin: 0; padding: 20px; background: rgb(28, 32, 42); font: 14px/20px Arial"><span class="line"><span class="word" style="--mark: ${fill}" ${word}>container</span><span style="padding-right: 400px; color: #7dd3fc" ${verdict}> object-cover</span></span></pre>
  </div>`;

const bar = (label: string, verdict = ""): string => `
  <div class="pane">
    <div class="tabs"><button ${verdict}>${label}</button></div>
    <div style="height: 300px"></div>
  </div>`;

const PANES = `
  <style>
    .panes { position: relative; display: flex; gap: 4px; padding: 4px; background: #030712; }
    .pane { flex: 1; height: 160px; overflow: hidden; isolation: isolate; background: rgba(255, 255, 255, 0.1); }
    .tabs { position: sticky; top: 0; left: 0; z-index: 10; display: flex; padding: 4px; background: rgba(255, 255, 255, 0.025); backdrop-filter: blur(16px); }
    .tabs button { padding: 4px 8px; border: 0; background: rgba(255, 255, 255, 0.1); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.05); color: #fff; font: 12px/20px Arial; isolation: isolate; appearance: none; }
  </style>`;

const tinted = (padding: string, verdict: string): string => `
  <a href="#plus" style="position: relative; display: inline-block; padding: ${padding}; color: #075985; font: 14px/24px Arial" ${verdict}><span style="position: absolute; inset: 0; border: 4px dashed rgba(125, 211, 252, 0.9); background: rgba(56, 189, 248, 0.1)"></span>Plus</a>`;

const crumbs = (fill: string, verdict: string): string => `
  <header style="position: sticky; top: 0; z-index: 100; background: ${fill}; font: 16px/20px Arial">
    <ol style="display: flex; margin: 0; padding: 4px 16px; overflow: hidden auto; list-style: none"><li><a href="#web" style="color: #111" ${verdict}>Properties</a></li></ol>
  </header>
  <aside style="position: sticky; top: 28px; width: 200px; height: 300px; overflow: auto">
    ${Array.from({ length: 220 }, (_, at) => `<div style="height: 20px; background: ${at % 2 === 0 ? "#111" : "#eee"}"></div>`).join("")}
  </aside>
  <div style="height: 2000px"></div>`;

const listed = (cover: string, verdict: string): string => `
  <aside style="position: sticky; top: 0; width: 200px; height: 160px; overflow: auto; background: #fff; font: 14px/20px Arial">
    <div style="${cover}; z-index: 1; height: 28px; background: linear-gradient(#fff 50%, transparent)"></div>
    ${Array.from({ length: 30 }, (_, at) => `<div style="color: #111" ${at === 0 ? verdict : ""}>caret ${at}</div>`).join("")}
  </aside>
  <div style="height: 2000px"></div>`;

describe("contrast on patterns reduced from real pages", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
    window.scrollTo(0, 0);
  });

  const wrong = async (html: string): Promise<string[]> => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    return mismatches(engine, "aa");
  };

  it("judges text cut by a panel whose tinted ring crosses the letters (tailwindcss.com)", async () => {
    expect(
      await wrong(`${RINGED}
        <div class="panel"><p style="color: #111" ${PASSES}>Browse properties</p></div>
        <div class="panel"><p style="color: #999" ${FAILS}>Browse properties</p></div>
        <div class="panel bold"><p style="color: #111" ${UNSURE}>Browse properties</p></div>`)
    ).toStrictEqual([]);
  });

  it("judges a dot pattern and a ring over it together (tailwindcss.com)", async () => {
    expect(
      await wrong(`${RINGED}
        <div class="panel" style="${DOTS}"><p style="color: #111" ${PASSES}>sky blue</p></div>
        <div class="panel" style="${DOTS}"><p style="color: #bbb" ${FAILS}>sky blue</p></div>
        <div class="panel" style="${DOTS}"><p style="color: #747474" ${UNSURE}>sky blue</p></div>
        <div class="panel bold" style="${DOTS}"><p style="color: #111" ${UNSURE}>sky blue</p></div>`)
    ).toStrictEqual([]);
  });

  it("puts the mark behind a word under the next one when both are cut by a ringed panel (tailwindcss.com)", async () => {
    expect(
      await wrong(`${RINGED}
        <style>
          .line { display: block; isolation: isolate; }
          .word { position: relative; margin-left: 280px; color: #7dd3fc; }
          .word::before { content: ""; position: absolute; inset: -1px -6px; z-index: -10; background: var(--mark); }
        </style>
        ${marked("rgb(34, 48, 58)", PASSES, PASSES)}
        ${marked("rgb(230, 240, 250)", FAILS, UNSURE)}`)
    ).toStrictEqual([]);
  });

  it("keeps sticky glass bars in separate clipped panes apart (tailwindcss.com)", async () => {
    expect(
      await wrong(`${PANES}
        <div class="panes">${bar("index.html", PASSES)}${bar("build.css", PASSES)}</div>
        <div style="height: 2000px"></div>`)
    ).toStrictEqual([]);
  });

  it("leaves out the border of a tint that stays clear of the words (tailwindcss.com)", async () => {
    expect(
      await wrong(`
        <div style="padding: 10px; background: #fff">${tinted("6px 12px", PASSES)}</div>
        <div style="padding: 10px; background: #fff">${tinted("0", UNSURE)}</div>`)
    ).toStrictEqual([]);
  });

  it("holds a breadcrumb bar over a long sticky sidebar by its opaque fill (developer.mozilla.org)", async () => {
    expect(await wrong(crumbs("#f7f7f8", PASSES))).toStrictEqual([]);
    engine?.stop();
    expect(
      await wrong(crumbs("rgba(247, 247, 248, 0.3)", UNSURE))
    ).toStrictEqual([]);
  });

  it("does not count a sticky filter box that a sidebar list scrolls under (developer.mozilla.org)", async () => {
    document.body.innerHTML = listed("position: sticky; top: 0", PASSES);
    document.querySelector("aside")?.scrollTo(0, 18);
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
    engine.stop();

    document.body.innerHTML = listed(
      "position: relative; margin-bottom: -20px",
      UNSURE
    );
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
