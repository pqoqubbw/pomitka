import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import { nonTextContrast } from "../src/rules/non-text-contrast";
import type { Engine } from "../src/watch/engine";
import { REPLAYS, audit, mismatches, tallWindow } from "./helpers";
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

const overBox = (box: string, color: string, verdict: string): string => `
  <div style="position: relative; height: 200px; margin: 60px 10px">
    <div style="position: absolute; left: -10px; top: -10px; width: 400px; aspect-ratio: 1.6${box}</div>
    <p style="position: absolute; left: 20px; top: 20px; margin: 0; color: ${color}" ${verdict}>Onboarding meeting</p>
  </div>`;

const railOf = (effect: string): string => `
  <style>
    .rail { overflow-x: auto; }
    .rail ul { display: flex; width: 1500px; margin: 0; padding: 0; }
    .rail ul::before { content: ""; position: absolute; inset: 0; background: rgba(0, 0, 0, 0.8); ${effect} }
    .rail li { position: relative; flex: 0 0 300px; height: 200px; list-style: none; font: 16px/24px Arial; color: #fff; }
  </style>
  <section style="background: #fff"><div style="position: relative; width: 600px"><div class="rail"><ul>
    ${["", 'data-expect-webkit="contrast:review"', "", "", ""].map((webkit) => `<li><p style="margin: 0; padding: 16px" ${PASSES} ${webkit}>Autumn collection</p></li>`).join("")}
  </ul></div></div></section>`;

const story = (frame: string, verdict: string): string => `
  <ul class="rail"><li></li><li></li><li></li><li>
    <a href="#story"><div>${frame}</div></a>
    <div class="over"><div style="position: relative; padding: 16px"><span ${verdict}>Season 2026</span><h3>The road to gold</h3></div></div>
  </li></ul>`;

const skyOf = (): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 40;
  canvas.height = 40;

  const paint = canvas.getContext("2d");

  if (paint) {
    for (let row = 0; row < 40; row += 1) {
      const shade = 140 + ((row * 7) % 25);

      paint.fillStyle = `rgb(${shade}, ${shade + 10}, ${shade + 20})`;
      paint.fillRect(0, row, 40, 1);
    }
  }

  return canvas.toDataURL();
};

const underHeader = (main: string, veil: string, verdict: string): string => `
  <div style="position: absolute; left: 0; top: 0; width: 100%; height: 1000px; background: url(${skyOf()}) 50% 0 / cover"></div>
  <div style="background: #fff">
    <main style="position: relative; overflow-x: hidden; ${main}">
      <div style="isolation: isolate"><div style="isolation: isolate; height: 2400px">
        <header style="position: fixed; left: 0; right: 0; top: 0; z-index: 10; height: 68px; background: ${veil}"><p style="margin: 0; padding: 16px 80px; font: 16px/36px Arial; color: #fff" ${verdict}>Public services</p></header>
      </div></div>
    </main>
  </div>`;

const card = (layers: string, color: string, verdict: string): string =>
  `<div style="position: relative; height: 120px; margin: 10px; background: #f6f6f6">${layers}<p style="position: relative; margin: 0; padding: 20px; color: ${color}" ${verdict}>Stop defending mobile</p></div>`;

const spread = (background: string): string =>
  `<span style="position: absolute; inset: 0; background: ${background}"></span>`;

const hero = (layers: string, own = "", words = ""): string =>
  `<div style="position: relative; margin: 10px; ${own}">${layers}<p style="position: relative; margin: 0; padding: 20px; color: #fff; ${words}" ${FAILS}>Get started</p></div>`;

const PANES = `
  <style>
    .panes { position: relative; display: flex; gap: 4px; padding: 4px; background: #030712; }
    .pane { flex: 1; height: 160px; overflow: hidden; isolation: isolate; background: rgba(255, 255, 255, 0.1); }
    .tabs { position: sticky; top: 0; left: 0; z-index: 10; display: flex; padding: 4px; background: rgba(255, 255, 255, 0.025); backdrop-filter: blur(16px); }
    .tabs button { padding: 4px 8px; border: 0; background: rgba(255, 255, 255, 0.1); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.05); color: #fff; font: 12px/20px Arial; isolation: isolate; appearance: none; }
  </style>`;

const tinted = (padding: string, verdict: string): string => `
  <a href="#plus" style="position: relative; display: inline-block; padding: ${padding}; color: lab(35.164 -9.577 -34.407); font: 14px/24px Arial" ${verdict}><span style="position: absolute; inset: 0; border: 1px dashed oklab(0.828 -0.0709 -0.0854 / 0.6); background: oklab(0.746 -0.097 -0.1272 / 0.1)"></span>Plus</a>`;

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

const DRAWINGS = "/packages/pomitka/test/drawings";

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
    await expect(
      wrong(`${RINGED}
        <div class="panel"><p style="color: #111" ${PASSES}>Browse properties</p></div>
        <div class="panel"><p style="color: #999" ${FAILS}>Browse properties</p></div>
        <div class="panel bold"><p style="color: #111" ${UNSURE}>Browse properties</p></div>`)
    ).resolves.toStrictEqual([]);
  });

  it("judges a dot pattern and a ring over it together (tailwindcss.com)", async () => {
    await expect(
      wrong(`${RINGED}
        <div class="panel" style="${DOTS}"><p style="color: #111" ${PASSES}>sky blue</p></div>
        <div class="panel" style="${DOTS}"><p style="color: #bbb" ${FAILS}>sky blue</p></div>
        <div class="panel" style="${DOTS}"><p style="color: #747474" ${UNSURE}>sky blue</p></div>
        <div class="panel bold" style="${DOTS}"><p style="color: #111" ${UNSURE}>sky blue</p></div>`)
    ).resolves.toStrictEqual([]);
  });

  it("puts the mark behind a word under the next one when both are cut by a ringed panel (tailwindcss.com)", async () => {
    await expect(
      wrong(`${RINGED}
        <style>
          .line { display: block; isolation: isolate; }
          .word { position: relative; margin-left: 280px; color: #7dd3fc; }
          .word::before { content: ""; position: absolute; inset: -1px -6px; z-index: -10; background: var(--mark); }
        </style>
        ${marked("rgb(34, 48, 58)", PASSES, PASSES)}
        ${marked("rgb(230, 240, 250)", FAILS, UNSURE)}`)
    ).resolves.toStrictEqual([]);
  });

  it("keeps sticky glass bars in separate clipped panes apart (tailwindcss.com)", async () => {
    await expect(
      wrong(`${PANES}
        <div style="overflow-x: hidden">
          <div class="panes"><div style="flex: 1">${bar("index.html", PASSES)}${bar("Terminal", PASSES)}</div><div style="flex: 1">${bar("build.css", PASSES)}</div></div>
          <div style="height: 2000px"></div>
        </div>`)
    ).resolves.toStrictEqual([]);
  });

  it("leaves out the border of a tint that stays clear of the words (tailwindcss.com)", async () => {
    await expect(
      wrong(`
        <div style="overflow-x: hidden">
          <div style="position: fixed; inset: 0 0 auto; z-index: 10"><div style="padding: 10px; background: #fff">${tinted("6px 12px", PASSES)}</div></div>
          <div style="height: 100px"></div>
          <div style="padding: 10px; background: #fff">${tinted("0", UNSURE)}</div>
          <div style="height: 2000px"></div>
        </div>`)
    ).resolves.toStrictEqual([]);
  });

  it("holds a breadcrumb bar over a long sticky sidebar by its opaque fill (developer.mozilla.org)", async () => {
    await expect(wrong(crumbs("#f7f7f8", PASSES))).resolves.toStrictEqual([]);
    engine?.stop();

    await expect(
      wrong(crumbs("rgba(247, 247, 248, 0.3)", UNSURE))
    ).resolves.toStrictEqual([]);
  });

  it.each([
    ["stays above the list", "position: sticky; top: 0", 18, PASSES],
    [
      "is pulled over the first row",
      "position: sticky; top: 0; margin-bottom: -20px",
      0,
      UNSURE,
    ],
    ["sticks lower than it rests", "position: sticky; top: 16px", 0, UNSURE],
    ["does not stick", "position: relative; margin-bottom: -20px", 18, UNSURE],
  ])(
    "judges a list row by where the filter box above it rests, which %s (developer.mozilla.org)",
    async (_name, cover, scroll, verdict) => {
      document.body.innerHTML = listed(cover, verdict);
      document.querySelector("aside")?.scrollTo(0, scroll);
      engine = await audit("aa", [contrast]);
      await settle(engine);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("affinipay.com text on the page's own background under faint noise and a box that can scroll sideways", async () => {
    document.body.innerHTML = `<section style="background: url(${DRAWINGS}/faint-noise.png); font: 16px / 24px sans-serif">
      <div style="overflow-x: hidden; padding: 20px"><p style="margin: 0; color: rgb(51, 51, 51)">Who we serve</p>
        <p data-expect="contrast:certain" style="margin: 0; color: rgb(153, 153, 153)">Accounting firms</p><div style="width: 3000px; height: 10px"></div></div>
    </section>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("asks about text over a picture of dark and light parts behind a box that can scroll sideways", async () => {
    document.body.innerHTML = `<section style="background: url(${DRAWINGS}/strong-noise.png) rgb(255, 255, 255); font: 16px / 24px sans-serif">
      <div style="overflow-x: hidden; padding: 20px"><p data-expect="contrast:review" style="margin: 0; color: rgb(51, 51, 51)">Who we serve</p><div style="width: 3000px; height: 10px"></div></div>
    </section>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("margex.com text over a detailed dark picture that the server sends without a date", async () => {
    document.body.innerHTML = `<section style="padding: 20px; background: url(${DRAWINGS}/mottled.png); transform: perspective(100px) rotateX(1deg); font: 16px / 24px sans-serif">
      <p style="margin: 0; color: rgb(255, 255, 255)">Trade with us</p>
      <p data-expect="contrast:certain" style="margin: 0; color: rgb(60, 60, 80)">Read the rules</p>
    </section>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("pulse.red text by the real outline of a tall round background, not by the square that fits inside it", async () => {
    document.body.innerHTML = `<style>
      .round { position: relative; z-index: 0; width: 400px; height: 2000px; font: 16px / 20px sans-serif; }
      .round::after { content: ""; position: absolute; z-index: -1; inset: 0; border-radius: 50%; background: rgb(208, 2, 27); }
      .round p { position: absolute; margin: 0; white-space: nowrap; }
    </style>
    <div class="round">
      <p style="top: 1900px; left: 160px; color: rgb(255, 255, 255)">Powerful</p>
      <p data-expect="contrast:certain" style="top: 100px; left: 160px; color: rgb(190, 20, 40)">Register</p>
      <p style="top: 1960px; left: 0; color: rgb(80, 80, 80)">Terms</p>
      <p data-expect="contrast:certain" style="top: 20px; left: 0; color: rgb(240, 240, 240)">Cookies</p>
      <p data-expect="contrast:review" style="top: 1600px; left: 40px; color: rgb(255, 255, 255)">Get it on Mac</p>
    </div>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    ["a solid border", "border: 60px solid #fff; background: #111"],
    [
      "a see-through border the fill stops at",
      "border: 60px solid transparent; background: #111 padding-box",
    ],
    [
      "padding the fill stops at",
      "padding: 60px; background: #111 content-box",
    ],
    [
      "a thick inset shadow",
      "background: #111; box-shadow: inset 0 0 0 60px #fff",
    ],
    [
      "a border the fill stops at, drawn at half its size",
      "inset: -200px; border: 120px solid transparent; background: #111 padding-box; transform: scale(0.5)",
    ],
  ])(
    "judges text beside the inner curve of a round background with %s",
    async (_, ring) => {
      document.body.innerHTML = `<style>
        .round { position: relative; z-index: 0; width: 400px; height: 400px; font: 16px / 24px Arial; }
        .round::before { content: ""; position: absolute; z-index: -1; inset: 0; box-sizing: border-box; border-radius: 50%; ${ring}; }
        .round p { position: absolute; margin: 0; }
      </style>
      <div class="round">
        <p data-expect-webkit="contrast:review" style="left: 64px; top: 320px; color: #111">Go</p>
        <p data-expect="contrast:certain" data-expect-webkit="contrast:review" style="left: 64px; top: 66px; color: #fefefe">Go</p>
        <p data-expect="contrast:certain" style="left: 180px; top: 180px; color: #121212">Go</p>
        <p style="left: 180px; top: 220px; color: #fff">Go</p>
      </div>`;

      engine = await audit("aa", [contrast]);
      await settle(engine);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("margex.com text over a large repeated picture whose tiles end between pixels", async () => {
    await tallWindow(2700);

    document.body.innerHTML = `<section style="position: relative; width: 401px; height: 2600px; background: url(${DRAWINGS}/tall-bands.png) 0 0 / 100% auto repeat-y; font: 16px / 24px sans-serif">
      <p data-expect-webkit="contrast:review" style="position: absolute; left: 40px; top: 2300px; margin: 0; color: rgb(255, 255, 255)">Trade with us</p>
      <p data-expect="contrast:certain" data-expect-webkit="contrast:review" style="position: absolute; left: 40px; top: 2400px; margin: 0; color: rgb(85, 85, 85)">Read the rules</p>
      <p data-expect="contrast:certain" data-expect-webkit="contrast:review" style="position: absolute; left: 40px; top: 2050px; margin: 0; color: rgb(255, 255, 255)">Open an account</p>
    </section>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("dealmaker.tech text over a moving glow whose clear end is dark", async () => {
    document.body.innerHTML = `<style>
      @keyframes glow { 50% { transform: translate(-2%, -8%) scale(1.08); } }
      .hero { position: relative; overflow: hidden; height: 570px; background: #fff; font: 16px / 24px sans-serif; }
      .glow { position: absolute; left: 0; top: 320px; width: 600px; height: 560px; background: radial-gradient(circle, rgba(204, 239, 238, 0.18) 0%, rgba(16, 26, 38, 0) 70%); opacity: 0.6; filter: blur(80px); animation: glow 26s infinite; }
      .hero p { position: relative; margin: 0; padding: 120px 20px 0; }
    </style>
    <section class="hero"><div class="glow"></div><p id="lead" style="color: #fff">Ready to raise</p></section>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    const [found] = [...engine.issues.values()];

    expect([found?.tier, found?.data?.ratio]).toStrictEqual([
      "certain",
      REPLAYS ? 1.03 : 1,
    ]);
  });

  it("huly.io light words over an empty box that gets its video on scroll", async () => {
    await tallWindow(7000);

    document.body.innerHTML = `<style>.bare::before { content: ""; } .drawn::before { content: ""; display: block; height: 9px; background: #000; }</style><section style="background: rgb(246, 246, 246); font: 18px/24px Arial">
      ${overBox('">', "#fff", UNSURE)}
      ${overBox('">', "rgb(170, 170, 170)", FAILS)}
      ${overBox('; height: 10px">', "#fff", FAILS)}
      ${overBox('; aspect-ratio: auto; height: 260px">', "#fff", FAILS)}
      ${overBox('; z-index: 1">', "#fff", FAILS)}
      ${overBox('; visibility: hidden">', "#fff", FAILS)}
      ${overBox('"></div><div style="position: relative; height: 200px; background: rgb(246, 246, 246)">', "#fff", FAILS)}
      <div style="position: relative; height: 200px; margin: 10px">
        <div style="position: absolute; inset: 0; aspect-ratio: 1.6"></div>
        <div style="overflow: auto; height: 100px"><p style="margin: 0; color: #fff" data-expect="contrast:certain">Onboarding meeting</p><div style="height: 400px"></div></div>
      </div>
      ${overBox('; background: rgb(250, 250, 250)">', "#fff", FAILS)}
      ${overBox('"><b></b>', "#fff", UNSURE)}
      ${overBox('"><b style="display: block; height: 9px; background: #000"></b>', "#fff", FAILS)}
      ${overBox('; box-shadow: inset 0 0 0 1px rgb(250, 250, 250)">', "#fff", FAILS)}
      ${overBox('" class="bare">', "#fff", UNSURE)}
      ${overBox('" class="drawn">', "#fff", FAILS)}
      ${overBox('; position: relative">', "#fff", UNSURE)}
      ${overBox('; position: relative">', "rgb(195, 195, 195)", FAILS)}
      ${overBox('; position: relative"><b>1</b>', "#fff", FAILS)}
      ${overBox('; position: relative; aspect-ratio: auto; height: 260px">', "#fff", FAILS)}
      ${overBox('; position: relative; margin-bottom: -200px">', "#fff", FAILS).replace('<p style="position: absolute', '<p style="width: 200px; position: relative')}
      ${overBox('">', "#fff; background: rgb(246, 246, 246)", FAILS)}
    </section>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("keeps failing white words over an empty layer when a fill lies under them", async () => {
    const layer = '<span style="position: absolute; inset: 0"></span>';

    document.body.innerHTML = `<style>.painted::before { content: ""; position: absolute; inset: 0; background: #f59e0b; }</style><section style="font: 600 18px/24px Arial">
      ${hero(layer, "background: linear-gradient(to right, #3b82f6, #0ea5e9)")}
      ${hero(`${spread("#f59e0b")}${layer}`)}
      ${hero(`${layer}${spread("linear-gradient(#f59e0b, #f5a50b)")}`)}
      ${hero(layer, "", "background: linear-gradient(90deg, #f5b90b, #f5b00b)")}
      ${hero(layer, "background: #f59e0b")}
      ${hero(layer, "background: #fff linear-gradient(to right, #3b82f6, #0ea5e9)")}
      ${hero(layer, "background: rgba(0, 0, 0, 0.4)")}
      ${hero(layer, "background: #fff; box-shadow: inset 0 0 0 99px #f59e0b")}
      <div class="painted" style="position: relative; background: #fff">${hero(layer)}</div>
    </section>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("iverify.io light words over a canvas that has drawn only a corner so far", async () => {
    const started =
      '<canvas width="600" height="120" style="position: absolute; inset: 0; width: 100%; height: 100%"></canvas>';

    document.body.innerHTML = `<section style="font: 600 18px/24px Arial">
      ${card(started, "#fff", UNSURE)}
      ${card(`<div style="position: absolute; inset: 0">${started}</div>`, "#fff", UNSURE)}
      ${card(started, "rgb(170, 170, 170)", FAILS)}
    </section>`;

    for (const canvas of document.querySelectorAll("canvas")) {
      canvas.getContext("2d")?.fillRect(580, 100, 20, 20);
    }

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("iverify.io light words over an empty layer that gets its canvas on scroll", async () => {
    const layer = '<div style="position: absolute; inset: 0"></div>';

    document.body.innerHTML = `<section style="font: 600 18px/24px Arial">
      ${card('<div id="layer" style="position: absolute; inset: 0; z-index: 0"><div><div style="position: absolute; inset: 0"></div></div></div>', "#fff", `id="words" ${UNSURE}`)}
      ${card(`${layer}<div style="position: absolute; inset: 0; background: rgba(22, 22, 26, 0.4)"></div>`, "#fff", UNSURE)}
      ${card(layer, "#fff", UNSURE).replace("background:", "box-shadow: inset 0 0 0 1px #ddd; background:")}
      ${card(layer, "rgb(170, 170, 170)", FAILS)}
      ${card('<div style="position: absolute; left: 0; top: 0; width: 60px; height: 60px"></div>', "#fff", FAILS)}
      ${card("", "#fff", FAILS)}
    </section>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);

    const canvas = document.createElement("canvas");
    const paint = canvas.getContext("2d");

    canvas.style.cssText = "display: block; width: 100%; height: 100%";
    paint?.fillRect(0, 0, canvas.width, canvas.height);
    document.querySelector("#layer")?.replaceChildren(canvas);
    await engine.flushNow();

    const certain = [...engine.issues.values()].filter(
      ({ el, tier }) => el.id === "words" && tier === "certain"
    );

    expect(certain).toStrictEqual([]);

    await settle(engine);

    const left = [...engine.issues.values()].some(
      ({ el }) => el.id === "words"
    );

    expect(left).toBe(!REPLAYS);
  });

  it("customerlabs.co keeps a failure when the font loader calls a font inactive on the page", async () => {
    const root = document.documentElement;

    document.body.innerHTML = `
      <p id="words" style="margin: 0; background: #ef6210; color: #fff">Book a demo</p>
      <div class="cta-inactive"><p id="off" style="margin: 0; background: #ef6210; color: #fff">Book a demo</p></div>
      <button id="icon" aria-label="Close" style="border: 0; background: #fff"><svg width="24" height="24" viewBox="0 0 24 24"><path d="M4 4h16v16H4z" fill="#ccc"/></svg></button>`;

    try {
      root.className = "wf-lato-n4-active wf-montserrat-n4-inactive wf-active";
      engine = await audit("aa", [contrast, nonTextContrast]);
      await settle(engine);

      expect(
        Object.fromEntries(
          [...engine.issues.values()].map(({ el, tier }) => [el.id, tier])
        )
      ).toStrictEqual({ icon: "certain", off: "review", words: "certain" });
    } finally {
      root.removeAttribute("class");
    }
  });

  it("interval.com header asks about a pinned canvas at any scroll offset", async () => {
    document.body.innerHTML = `
      <div style="position: relative; height: 4000px; background: #dadcec">
        <canvas id="scene" style="position: sticky; top: 0; display: block; width: 100%; height: 300px"></canvas>
        <header style="position: absolute; left: 0; top: 0; padding: 20px"><p id="words" style="margin: 0; color: #777">Request a demo</p></header>
      </div>`;

    const canvas = document.querySelector<HTMLCanvasElement>("#scene");
    const paint = canvas?.getContext("2d");

    if (paint) {
      const { height, width } = paint.canvas;
      const wash = paint.createLinearGradient(0, 0, 0, height);

      wash.addColorStop(0, "#fff");
      wash.addColorStop(1, "#222");
      paint.fillStyle = wash;
      paint.fillRect(0, 0, width, height);
    }

    engine = await audit("aa", [contrast]);
    await settle(engine);

    const tiers = (): string[] =>
      [...(engine?.issues.values() ?? [])].map(({ tier }) => tier);
    const first = tiers();

    scrollTo({ behavior: "instant", top: 2000 });
    document.querySelector("#words")?.setAttribute("class", "seen");
    await settle(engine);

    expect([first, tiers()]).toStrictEqual([["review"], ["review"]]);

    scrollTo({ behavior: "instant", top: 0 });
  });

  it("ipinfo.io shows the page colors of a failure when a wide glow under the text can only be bounded", async () => {
    document.body.innerHTML = `
      <section style="position: relative; overflow: clip; width: 1440px; height: 700px; background: #fff">
        <div style="position: absolute; left: 999px; top: 216px; width: 648px; height: 540px; opacity: 0.8"><div style="width: 820px; height: 820px; border-radius: 50%; background: linear-gradient(rgb(179, 224, 247), rgba(208, 240, 190, 0.8)); filter: blur(250px)"></div></div>
        <h2 style="position: relative; z-index: 10; margin: 0; padding: 40px 199px; color: rgb(0, 149, 229); font: 600 18px/28px Arial" ${FAILS}>Unrivaled data quality</h2>
      </section>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);

    expect(
      [...engine.issues.values()].map(({ data }) => [data?.bg, data?.ratio])
    ).toStrictEqual([["rgb(255 255 255)", 3.26]]);
  });

  it("volkskrant.nl counts the shade that rides with a card past the edge of its carousel", async () => {
    document.body.innerHTML = `
      <style>
        .rail { overflow: auto hidden; width: 600px; margin: 0; padding: 0; white-space: nowrap; }
        .rail li { position: relative; display: inline-block; overflow: hidden; width: 300px; height: 450px; vertical-align: top; }
        .rail .over { position: absolute; left: 0; right: 0; bottom: 0; font: 700 12px/14px Arial; color: #fff; }
        .rail .over::before { content: ""; position: absolute; inset: -40px 0 0; z-index: -1; background: rgba(0, 0, 0, 0.5); }
        .rail h3 { margin: 0; font: 24px/28px Arial; }
        .rail .frame { position: relative; aspect-ratio: 2 / 3; }
      </style>
      <section style="background: #fff; isolation: isolate">
        ${story('<div class="frame"></div>', UNSURE)}
        ${story('<div style="height: 450px"></div>', FAILS)}
      </section>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    const shown = (): [string[], unknown[]] => [
      engine === null ? [] : mismatches(engine, "aa"),
      [...(engine?.issues.values() ?? [])].map(({ data }) => data?.ratio),
    ];
    const first = shown();

    for (const rail of document.querySelectorAll(".rail")) {
      rail.scrollLeft = 900;
    }

    await settle(engine);

    expect([first, shown()]).toStrictEqual([
      [[], [3.97, 3.97]],
      [[], [3.97, 3.97]],
    ]);
  });

  it.each([
    [
      "nextdoor.co.uk a fixed header inside a clipped main lies over a photo outside of it",
      underHeader("top: 0", "rgba(0, 0, 0, 0.5)", REPLAYS ? PASSES : UNSURE),
    ],
    [
      "a fixed header whose main carries it through two stacking contexts",
      underHeader("top: 68px", "rgba(0, 0, 0, 0.5)", UNSURE),
    ],
    [
      "a fixed header too faint for the photo",
      underHeader("top: 0", "rgba(0, 0, 0, 0.05)", REPLAYS ? FAILS : UNSURE),
    ],
  ])("%s", async (_name, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    const first = mismatches(engine, "aa");

    scrollTo({ behavior: "instant", top: 800 });
    await settle(engine);

    const second = mismatches(engine, "aa");

    scrollTo({ behavior: "instant", top: 0 });

    expect([first, second]).toStrictEqual([[], []]);
  });

  it("counts a shade that stays over the window of a scroller while its cards move", async () => {
    document.body.innerHTML = railOf("");

    engine = await audit("aa", [contrast]);
    await settle(engine);

    const first = mismatches(engine, "aa");

    document.querySelector(".rail")?.scrollTo({ left: 900 });
    await settle(engine);

    expect([first, mismatches(engine, "aa")]).toStrictEqual([[], []]);
  });

  it.each([
    "backdrop-filter: saturate(180%) blur(20px)",
    "filter: brightness(0.9)",
    "clip-path: inset(0 round 12px)",
  ])("never fails cards under a staying shade with %s", async (effect) => {
    document.body.innerHTML = railOf(effect);

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(
      [...engine.issues.values()].filter(({ tier }) => tier === "certain")
    ).toStrictEqual([]);
  });
});
