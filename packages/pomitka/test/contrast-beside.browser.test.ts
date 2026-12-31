import { afterEach, describe, expect, it, vi } from "vitest";
import { server } from "vitest/browser";

import { OPEN_MS } from "../src/core/opening";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, REPLAYS, sleep } from "./helpers";
import { replayed } from "./replayed";
import { settle } from "./settle";

const svg = (shape: string): string =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8">${shape}</svg>`)}")`;

const cardNear = (id: string, left: number, inside: string): string =>
  `<main><p id="${id}">Text beside it</p><div class="card" style="left: ${left}px"><div><i>x</i>${inside}</div></div></main>`;

const GRAIN = svg('<rect width="4" height="4" fill="#ddd"/>');

const tile = (fill: string, dot: string, size: number): string => {
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d");

  canvas.width = 8;
  canvas.height = 8;

  if (pen !== null) {
    pen.fillStyle = fill;
    pen.fillRect(0, 0, 8, 8);
    pen.fillStyle = dot;
    pen.fillRect(2, 2, size, size);
  }

  return `url("${canvas.toDataURL()}")`;
};

const DASHES =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Cpath fill='%23ccd' d='M0 0h24v2H0z'/%3E%3C/svg%3E\")";

const SHARP = server.browser === "chromium" ? "pass" : "review";

const glassBar = (id: string, gap: string, ink: string): string =>
  `<div class="page"><header><i style="margin-right: ${gap}"></i><a id="${id}" style="color: ${ink}">Sign in</a></header><div class="dots"></div></div>`;

const priceItem = (id: string): string =>
  `<li><a id="${id}">$1,568.40</a></li>`;

const PLATE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><rect width="80" height="40" fill="#eee"/></svg>')}`;

const SPLIT = ((): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 80;
  canvas.height = 8;
  canvas.getContext("2d")?.fillRect(0, 0, 40, 8);

  return `url(${canvas.toDataURL()})`;
})();

const TEETH = svg('<rect width="4" height="8"/>');

const BASE = `body { margin: 0; background: #fff; font: 16px/24px Arial, sans-serif; color: #12151d; }
  .paper { background: #eef0e9 ${GRAIN}; background-blend-mode: overlay; }`;

const PROVEN = REPLAYS ? "pass" : "review";

const FAILS = REPLAYS ? "certain" : "review";

const revealed = (id: string, sheet: string): string =>
  `<div><main class="paper sheet" style="${sheet}"></main>
    <footer class="paper"><p id="${id}">Every price is public.</p></footer></div>`;

const pill = (id: string, kind: string): string =>
  `<p><a class="pill ${kind}"><u class="rim"><i class="beam"></i></u><span id="${id}">Build with agents</span></a></p>`;

const ring = (id: string, ink: string, width: number): string =>
  `<div class="ring"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" stroke="#e5e5e5" stroke-width="${width}"/><circle cx="32" cy="32" r="28" stroke="#000" stroke-width="${width}" stroke-dasharray="60 200"/></svg><span id="${id}" style="color: ${ink}">58%</span></div>`;

const stage = (id: string, pin: string, ink: string): string =>
  `<div class="stage"><img alt="" src="${PLATE}" class="plate"><div class="pin" style="${pin}"><p id="${id}" style="color: ${ink}">Summary</p></div><div style="height: 800px"></div></div>`;

const title = (id: string, height: number, ink: string): string =>
  `<h3 style="line-height: ${height}px"><span id="${id}" style="color: ${ink}">Case study:</span> <strong>Getting CJ.com ad network reports</strong></h3>`;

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

const arrowLink = (id: string, kind: string, ink: string): string =>
  `<p class="paper"><a id="${id}" class="${kind}" style="color: ${ink}">New books</a></p>`;

const menuRow = (id: string, kind: string): string =>
  `<div class="row ${kind}"><a id="${id}">New Arrivals</a><button></button></div>`;

const barAbove = (id: string, words = ""): string =>
  `<div class="page paper ${id}"><button aria-label="Menu">${words}</button><p id="${id}">New arrivals</p></div>`;

const fadedBar = (id: string, color: string, kids: string, look = ""): string =>
  `<section><div class="fade" style="${look}">${kids}</div><nav><a id="${id}" href="/${id}" style="color: ${color}">Pricing</a></nav></section>`;

describe("contrast of text beside decoration that never reaches it", () => {
  afterEach(() => {
    for (const engine of engines.splice(0)) {
      engine.stop();
    }

    window.scrollTo(0, 0);
    document.body.innerHTML = "";
  });

  it("a play mark set a little below the baseline stays in its line, one dropped further may reach the next (lrt.lt)", async () => {
    await expect(
      verdicts(
        `h3 { width: 200px; margin: 0 0 40px; font: 700 18px/20px Arial; }
        h3::before { content: ""; display: inline-block; position: relative; top: 3px; width: 18px; height: 18px; margin-right: 6px; background: #4258ff; }
        .far::before { top: 9px; }
        .sunk::before { margin-bottom: -3px; }`,
        `<h3><a id="near">A long headline that takes three lines</a></h3>
        <h3 class="far"><a id="far">A long headline that takes three lines</a></h3>
        <h3 class="sunk"><a id="sunk">A long headline that takes three lines</a></h3>`
      )
    ).resolves.toStrictEqual({ far: "review", near: "pass", sunk: "review" });
  });

  it("a rule shifted sideways leaves the words alone while it has a line to itself (hokkoku.co.jp)", async () => {
    await expect(
      verdicts(
        `.page { display: flex; flex-wrap: wrap; width: 600px; margin: 0 0 20px; }
        .page p { flex: none; width: 240px; margin: 0; }
        .page::before { content: ""; position: relative; left: 24px; width: 580px; height: 1px; border-top: 1px solid #444; }
        .short::before { width: 200px; }
        .low::before { top: 12px; }
        .turned p { order: -1; }
        .block { width: 600px; }
        .block::before { content: ""; display: block; position: relative; left: 24px; height: 1px; background: #444; }`,
        `<div class="page"><p id="own">Local news</p></div>
        <div class="page short"><p id="shared">Local news</p></div>
        <div class="page low"><p id="low">Local news</p></div>
        <div class="page turned"><p id="turned">Local news</p></div>
        <div class="block"><p id="block" style="margin: 0">Local news</p></div>`
      )
    ).resolves.toStrictEqual({
      block: "pass",
      low: "review",
      own: "pass",
      shared: "review",
      turned: "review",
    });
  });

  it("a band widened by a shadow and cut by its own clip-path counts only for the text on it (colcci.com.br)", async () => {
    await expect(
      verdicts(
        `p { margin: 0; color: #767676; }
        .page { position: relative; width: 200px; margin: 0 auto 40px; }
        .bar { display: flex; flex-direction: column; }
        .bar::after { content: ""; display: block; height: 40px; margin-top: 45px; background: #000; box-shadow: 0 0 0 100vmax #000; clip-path: inset(0 -100vmax); }
        .sheet::before { content: ""; position: absolute; z-index: -1; inset: 0; background: #ddd; box-shadow: 0 0 0 100vmax #ddd; clip-path: inset(0 -100vmax); }
        .out { position: absolute; left: -90px; }`,
        `<p id="before">Over the band</p>
        <div class="page bar"><p id="near">Winter sale</p><p id="faint" style="color: #999">Summer sale</p></div>
        <div class="page sheet" style="height: 80px"><p id="on" style="color: #333">Winter sale</p><p id="weak">Summer sale</p><p class="out" id="wide" style="top: 40px">Autumn</p><p class="out" id="edge" style="top: -12px">Spring</p></div>
        <p id="after">Under the band</p>`
      )
    ).resolves.toStrictEqual({
      after: "pass",
      before: "pass",
      edge: "review",
      faint: "certain",
      near: "pass",
      on: "pass",
      weak: "certain",
      wide: FAILS,
    });
  });

  it("a band cut by its own clip-path still counts where a flip or a shift moves the cut", async () => {
    await expect(
      verdicts(
        `p { margin: 0; color: #333; }
        .page { position: relative; width: 200px; height: 40px; margin: 60px auto; }
        .page p { position: absolute; left: 0; }
        .flip::before { content: ""; position: absolute; z-index: -1; inset: 0; box-shadow: 0 0 0 100vmax #000; clip-path: inset(0 0 -100vmax); transform: scaleY(-1); }
        .turn::before { content: ""; position: absolute; z-index: -1; inset: 0; box-shadow: 0 0 0 100vmax #000; clip-path: inset(0 0 -100vmax); rotate: 180deg; }
        .lift::before { content: ""; display: block; height: 30px; box-shadow: 0 0 0 100vmax #000; clip-path: inset(0 -100vmax); transform: translateY(-40px); }`,
        `<div style="height: 160px; overflow: hidden"><div class="page flip"><p id="flip" style="top: -30px">Winter sale</p></div></div>
        <div style="height: 160px; overflow: hidden"><div class="page turn"><p id="turn" style="top: -30px">Winter sale</p></div></div>
        <div style="height: 160px; overflow: hidden"><div class="page lift"><p id="lift" style="left: -90px; top: -32px">Winter sale</p></div></div>`
      )
    ).resolves.toStrictEqual({ flip: FAILS, lift: "review", turn: FAILS });
  });

  it("top wins over bottom when a relative arrow after the text sets both, as on orico.co.jp", async () => {
    await expect(
      verdicts(
        `p { display: block; width: max-content; margin: 20px 0; color: #333; font: 16px/27px Arial; }
        p::after { content: ""; display: inline-block; position: relative; width: 6px; height: 5px; margin-left: 5px; background: #000; }
        #near::after { inset: -2px 0 0; }
        #over::after { width: 90px; height: 20px; margin-left: -80px; inset: -2px 0 0; }`,
        `<p id="near">Credit cards</p><p id="over">Credit cards</p>`
      )
    ).resolves.toStrictEqual({ near: "pass", over: "review" });
  });

  it("a block after the text with both offsets set asks, because engines pick a different one for a percentage", async () => {
    await expect(
      verdicts(
        `p { margin: 20px 0; color: #333; }
        p::after { content: ""; display: block; position: relative; width: 120px; height: 20px; background: #000; top: 50%; bottom: 20px; }`,
        `<p id="half">Credit cards</p>`
      )
    ).resolves.toStrictEqual({ half: "review" });
  });

  it("a line above a wrapping footer row may use the row gap for its negative margin (gjensidige.no)", async () => {
    await expect(
      verdicts(
        `p { margin: 0; color: #333; }
        footer { display: flex; flex-wrap: wrap; padding-top: 20px; }
        footer::before { content: ""; flex: 0 1 100%; height: 16px; margin: -8px 0; background: #000; }
        .tall { width: 200px; height: 200px; padding: 0; row-gap: 40px; writing-mode: vertical-rl; }
        .tall::before { flex: none; width: 200px; height: 30px; margin: 0 0 -20px; }`,
        `<footer style="row-gap: 40px"><p id="clear">Contact</p></footer>
        <footer style="row-gap: 2px"><p id="met">Contact</p></footer>
        <footer style="flex-wrap: nowrap; row-gap: 40px"><p id="row">Contact</p></footer>
        <footer class="tall"><p id="turned">Contact</p></footer>`
      )
    ).resolves.toStrictEqual({
      clear: "pass",
      met: "review",
      row: "pass",
      turned: "review",
    });
  });

  it("a turned arrow beside a menu link leaves the submenu below it alone", async () => {
    await expect(
      verdicts(
        `ul { margin: 0; padding: 0; list-style: none; }
        .menu { display: flex; gap: 30px; margin-bottom: 90px; color: #333; }
        .menu > li { position: relative; }
        .menu > li::after { content: ""; display: inline-block; width: 7px; height: 7px; margin-left: 6px; background: #333; transform: rotate(45deg); }
        .menu ul { position: absolute; top: 28px; left: 0; width: 160px; padding: 8px; background: #fff; }`,
        `<ul class="menu"><li><span id="link">Brands</span><ul><li id="sub">Shoes</li></ul></li></ul>`
      )
    ).resolves.toStrictEqual({ link: "pass", sub: "pass" });
  });

  it("a pseudo-element moved out of its host by a transform, an offset or a shadow counts for a label placed under it", async () => {
    const moved: readonly [string, string][] = [
      ["fill", "background: #000; transform: translateY(-40px)"],
      ["slide", "background: #000; translate: 0 -40px"],
      ["offset", "background: #000; position: relative; top: -40px"],
      ["cast", "box-shadow: 0 -40px #000"],
      ["still", "background: #000"],
    ];

    await expect(
      verdicts(
        `p { margin: 0; color: #333; }
        .page { position: relative; width: 200px; height: 40px; padding-top: 1px; margin-top: 60px; }
        .page p { position: absolute; left: 10px; top: -32px; }
        ${moved.map(([id, css]) => `.${id}::before { content: ""; display: block; height: 30px; ${css}; }`).join(" ")}`,
        moved
          .map(
            ([id]) =>
              `<div class="page ${id}"><p id="${id}">Winter sale</p></div>`
          )
          .join("")
      )
    ).resolves.toStrictEqual({
      cast: "review",
      fill: "review",
      offset: "review",
      slide: "review",
      still: "pass",
    });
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

  it("a bar at the end of the page is left to a person when anything of the page still reaches it there", async () => {
    const base = `.sheet { position: relative; z-index: 1; height: 1600px; background: rgba(0, 0, 0, 0.6); }
      footer { position: sticky; bottom: 0; height: 200px; }
      footer p { margin: 0; padding: 10px 40px; }`;
    const looks = [
      ".sheet::after { content: ''; position: absolute; top: 100%; left: 0; right: 0; height: 60px; background: rgba(0, 0, 0, 0.6); }",
      ".sheet { box-shadow: 0 30px 40px rgba(0, 0, 0, 0.8); }",
      ".sheet { filter: drop-shadow(0 30px 20px rgba(0, 0, 0, 0.9)); }",
      ".sheet { outline: 60px solid rgba(0, 0, 0, 0.6); }",
      "footer { bottom: 80px; }",
      "footer { transform: translateY(-100px); }",
      "footer p { margin-top: -100px; height: 60px; }",
      ".sheet { height: auto; } .sheet div { height: 1600px; margin-bottom: -120px; }",
    ];
    const seen: string[] = [];

    for (const look of looks) {
      const { price = "" } = await verdicts(
        `${base} ${look}`,
        `<div><main class="sheet"><div></div></main><footer class="paper"><p id="price">Every price is public.</p></footer></div>`
      );

      seen.push(price);
    }

    expect(seen).toStrictEqual(looks.map(() => "review"));
  });

  it("a soft edge counts as far as it reaches", async () => {
    const seen: string[] = [];

    for (const [gap, blur] of [
      [40, 10],
      [10, 10],
      [4, 0.00001],
    ]) {
      const { price = "" } = await verdicts(
        `.sheet { position: relative; z-index: 1; height: 1600px; }
        .sheet i { position: absolute; bottom: ${gap}px; left: 0; width: 100%; height: 60px; background: #000; filter: blur(${blur}px); }
        footer { position: sticky; bottom: 0; height: 200px; }
        footer p { margin: 0; padding: 10px 40px; }`,
        `<div><main class="sheet"><i></i></main><footer class="paper"><p id="price">Every price is public.</p></footer></div>`
      );

      seen.push(price);
    }

    expect(seen).toStrictEqual([PROVEN, "review", PROVEN]);
  });

  it("what a box draws past its own edge counts for a bar at the end of the page", async () => {
    const base = `.sheet { position: relative; z-index: 1; height: 1600px; }
      .sheet > * { position: absolute; bottom: 0; left: 0; }
      footer { position: sticky; bottom: 0; height: 200px; }
      footer p { margin: 0; padding: 0 40px; }`;
    const wave = `<svg viewBox="0 0 400 40" preserveAspectRatio="none" class="wave"><path d="M0 0H400V100H0Z" fill="rgba(0,0,0,.6)"/></svg>`;
    const looks = [
      [".wave { width: 100%; height: 40px; }", wave],
      [".wave { width: 100%; height: 40px; overflow: visible; }", wave],
      [
        ".big { left: 40px; font: 700 120px/0.6 Arial; }",
        `<div class="big">ggg</div>`,
      ],
      [
        ".note { left: 40px; width: 120px; height: 24px; }",
        `<div class="note">Several words that wrap onto more lines here and there</div>`,
      ],
      [
        ".rim { width: 100%; height: 40px; border: 1px solid; border-image: linear-gradient(#0009, #0009) 1 / 60px / 60px; }",
        `<div class="rim"></div>`,
      ],
    ] as const;
    const seen: string[] = [];

    for (const [look, art] of looks) {
      const { price = "" } = await verdicts(
        `${base} ${look}`,
        `<div><main class="paper sheet">${art}</main><footer class="paper"><p id="price">Every price is public.</p></footer></div>`
      );

      seen.push(price);
    }

    const [clipped, ...past] = seen;

    expect(clipped).toBe(PROVEN);
    expect(past).toStrictEqual(past.map(() => "review"));
  });

  it("a see-through card is not taken for the solid floor over the art behind it", async () => {
    await expect(
      verdicts(
        `.art::before { content: ""; display: block; height: 120px; background: #000; }
        .card { position: relative; margin-top: -80px; padding: 20px; background: #fff; }
        .sheer { opacity: 0.5; }
        .card p { margin: 0; }`,
        `<div class="art"><div class="card"><p id="solid">Card title</p></div></div>
        <div class="art"><div class="card sheer"><p id="sheer">Card title</p></div></div>
        <div class="art"><div class="sheer"><div class="card"><p id="wrapped">Card title</p></div></div></div>`
      )
    ).resolves.toStrictEqual({
      sheer: "review",
      solid: "pass",
      wrapped: "review",
    });
  });

  it("decoration in a reordered or overfull row may sit on the words", async () => {
    await expect(
      verdicts(
        `.box { width: 200px; }
        .box::before { content: ""; position: relative; top: -24px; height: 24px; background: #000; }
        .back { display: flex; flex-direction: column-reverse; }
        .last { display: flex; flex-direction: column; }
        .last::before { order: 1; }
        .grid { display: grid; }
        .grid::before { order: 1; }
        .row { display: flex; width: 60px; gap: 8px; }
        .row span { min-width: 0; white-space: nowrap; }
        .row::after { content: ""; flex: none; width: 20px; height: 20px; background: #000; }
        .turned::after { transform: rotate(45deg); }`,
        `<div class="box back"><span id="back">Products</span></div>
        <div class="box last"><span id="last">Products</span></div>
        <div class="box grid"><span id="grid">Products</span></div>
        <div class="row"><span id="over">Products and more</span></div>
        <div class="row turned"><span id="turned">Products and more</span></div>`
      )
    ).resolves.toStrictEqual({
      back: "review",
      grid: "review",
      last: "review",
      over: "review",
      turned: "review",
    });
  });

  it("rows counted from the end and glass that darkens what is behind it are not guessed", async () => {
    await expect(
      verdicts(
        `.tracks { display: grid; grid-template: 40px 40px / 200px; grid-auto-rows: 40px; }
        .tracks::before { content: ""; grid-area: 1 / 1; background: #000; }
        .tracks i { grid-area: -4 / 1; }
        .tracks span { grid-area: 1 / 1; }
        .glass { position: relative; z-index: 0; }
        .glass::before { content: ""; position: absolute; inset: 0; z-index: -1; background: rgba(255, 255, 255, 0.3); backdrop-filter: brightness(0.2); }`,
        `<div class="tracks"><i></i><span id="tracks">Ending</span></div>
        <div class="glass"><span id="glass">Dimmed</span></div>`
      )
    ).resolves.toStrictEqual({ glass: "review", tracks: "review" });
  });

  it("a line that fills the row after a label leaves the label alone, a label pulled over the line does not", async () => {
    await expect(
      verdicts(
        `.rule { display: flex; align-items: center; gap: 8px; width: 300px; color: #606373; }
        .rule::after { content: ""; flex-grow: 1; height: 1px; background: #ccc; }
        .chip { display: flex; margin: 0 -4px; padding: 0 4px; }
        .far { display: flex; margin: 0 -40px 0 40px; }`,
        `<div class="rule"><div><div class="chip"><span id="label">In progress</span></div></div></div>
        <div class="rule"><div><div class="chip"><span id="dim" style="color: #999">In progress</span></div></div></div>
        <div class="rule"><div><div class="far"><span id="pulled">In progress</span></div></div></div>`
      )
    ).resolves.toStrictEqual({
      dim: "certain",
      label: "pass",
      pulled: "review",
    });
  });

  it("ignores a beam that a mask keeps on the border, wherever it runs", async () => {
    await expect(
      verdicts(
        `.pill { position: relative; display: inline-flex; padding: 8px 16px; border: 1px solid #ddd; border-radius: 99px; overflow: hidden; background: #eef; }
        .rim { position: absolute; inset: 0; border: 1px solid transparent; border-radius: inherit; mask-image: linear-gradient(transparent, transparent), linear-gradient(#000, #000); mask-clip: padding-box, border-box; -webkit-mask-composite: source-in; mask-composite: intersect; }
        .beam { position: absolute; width: 44px; aspect-ratio: 1; background: linear-gradient(to left, #ff7ad9, #67e8f9, transparent); animation: run 2s linear infinite; }
        .cut .rim { padding: 1px; border: 0; mask-image: linear-gradient(#000, #000), linear-gradient(#000, #000); mask-clip: content-box, border-box; -webkit-mask-composite: xor; mask-composite: exclude; }
        .faint { color: #aaa; }
        .thick .rim { border-width: 14px; }
        .open .rim { -webkit-mask-composite: source-over; mask-composite: add; }
        .slid .rim { animation: slide 2s linear infinite; }
        .thick .beam, .open .beam, .slid .beam { width: 200px; }
        @keyframes run { to { transform: translateX(120px); } }
        @keyframes slide { to { transform: translateX(120px); } }`,
        `${pill("ring", "")}${pill("cut", "cut")}${pill("faint", "faint")}${pill("thick", "thick")}${pill("open", "open")}${pill("slid", "slid")}`
      )
    ).resolves.toStrictEqual({
      cut: "pass",
      faint: "certain",
      open: "review",
      ring: "pass",
      slid: "review",
      thick: "review",
    });
  });

  it("does not let a sticky box travel where nothing can move it", async () => {
    await expect(
      verdicts(
        `.stage { position: relative; width: 600px; height: 300px; overflow: hidden; background: #222 ${svg('<rect width="4" height="8" fill="#333"/>')}; }
        .pin { position: sticky; width: 200px; }
        .pin p { margin: 0; padding: 10px; }
        .plate { position: absolute; z-index: 1; left: 0; top: 160px; width: 250px; height: 60px; }
        .beside .plate { left: 300px; top: 0; }`,
        `${stage("loose", "", "#ddd")}${stage("faint", "", "#777")}${stage("stuck", "top: 0", "#ddd")}<div class="beside">${stage("dull", "top: 0", "#777")}</div>`
      )
    ).resolves.toStrictEqual({
      dull: "certain",
      faint: "certain",
      loose: "pass",
      stuck: "pass",
    });
  });

  it("reads a label under rules that a grid keeps in their own row", async () => {
    await expect(
      verdicts(
        `body { background: #fafafa; }
        .label { display: grid; grid-template-columns: auto 1fr; gap: 20px 0; color: #737373; }
        .label::before, .label::after { content: ""; grid-row: 1; height: 1px; background: #000; }
        .pulled::before { height: 70px; margin-bottom: -60px; background: #737373; }
        .tinted { position: relative; }
        .tint { position: absolute; inset: 0; background: rgba(0, 0, 0, 0.01); }
        .tinted .label { position: relative; }`,
        `<div class="label" id="ruled">Acquisition</div>
        <div class="label" id="faint" style="color: #aaa">Acquisition</div>
        <div class="label pulled" id="pulled">Acquisition</div>
        <div class="tinted"><div class="tint"></div><div class="label" id="tinted">Acquisition</div></div>`
      )
    ).resolves.toStrictEqual({
      faint: FAILS,
      pulled: "review",
      ruled: PROVEN,
      tinted: "review",
    });
  });

  it("gives a faint shadow of a tab indicator less doubt than a dark one", async () => {
    await expect(
      verdicts(
        `.tabs { position: relative; display: inline-flex; padding: 4px; background: #eee; }
        .tabs i { position: absolute; left: 4px; top: 4px; width: 100px; height: 36px; background: rgb(70, 122, 137); box-shadow: 0 0 transparent, 0 1px 2px 0 rgba(0, 0, 0, 0.05); }
        .tabs span { position: relative; width: 100px; overflow: hidden; text-overflow: ellipsis; font: 14px/36px Arial, sans-serif; text-align: center; color: #fff; }
        .faint i { background: rgb(77, 130, 146); }
        .dark i { box-shadow: 0 1px 2px 0 #000; }`,
        `<div class="tabs"><i></i><span id="tab">Summary</span></div>
        <div class="tabs faint"><i></i><span id="faint">Summary</span></div>
        <div class="tabs dark"><i></i><span id="dark">Summary</span></div>`
      )
    ).resolves.toStrictEqual({
      dark: "review",
      faint: "certain",
      tab: PROVEN,
    });
  });

  it("reads text over a drawing on a page with a border, except beside the border", async () => {
    const plate = "<i></i>";

    await expect(
      verdicts(
        `html { border-top: 12px solid #000; }
        .row { position: relative; height: 40px; }
        .row i { position: absolute; inset: 0; background: #222 ${tile("#222", "#333", 4)}; opacity: 0.9; }
        .row p { position: relative; margin: 0; color: #ddd; }`,
        `<div class="row" style="margin-top: -12px">${plate}<p id="near">Read more</p></div>
        <div class="row">${plate}<p id="far">Read more</p></div>`
      )
    ).resolves.toStrictEqual({ far: PROVEN, near: "review" });
  });

  it("ignores a chart that its clip-path has shut, with room above and below", async () => {
    await expect(
      verdicts(
        `.chart { position: relative; height: 40px; }
        .chart i { position: absolute; inset: 0; background: ${GRAIN}; }`,
        `<div class="chart"><i style="clip-path: inset(-40px 100% -40px 0)"></i><span id="shut" style="color: #666">Alert</span></div>
        <div class="chart"><i style="clip-path: inset(-40px 100% -40px 0)"></i><span id="faint" style="color: #aaa">Alert</span></div>`
      )
    ).resolves.toStrictEqual({ faint: "certain", shut: "pass" });
  });

  it("ignores an icon beside a link in a glass header, not one under it", async () => {
    await expect(
      verdicts(
        `.page { position: relative; height: 300px; background: #f6f8fb; }
        .dots { position: absolute; inset: 0; background: ${DASHES}; }
        header { position: sticky; top: 0; z-index: 1; display: flex; align-items: center; height: 60px; background: rgba(246, 248, 251, 0.82); backdrop-filter: blur(24px); }
        header i { width: 16px; height: 16px; background: #5b6b80; mask: ${TEETH}; }
        header a { position: relative; }`,
        `${glassBar("beside", "8px", "#5b6b80")}${glassBar("faint", "8px", "#aaa")}${glassBar("under", "-16px", "#5b6b80")}`
      )
    ).resolves.toStrictEqual({
      beside: SHARP,
      faint: "certain",
      under: "review",
    });
  });

  it("asks about a link beside a logo that paints past its own box or pulses, in a glass header", async () => {
    const wide = "M0 0h24v24H0zM30 2h64v20H30z";

    await expect(
      verdicts(
        `header { position: sticky; top: 0; display: flex; align-items: center; height: 60px; padding: 0 20px; background: rgba(246, 248, 251, 0.82); backdrop-filter: blur(24px); }
        svg { display: block; }
        .open svg { overflow: visible; }
        .dashes { height: 200px; background: #f6f8fb ${DASHES}; }
        .pulse { width: 16px; height: 16px; animation: pulse 60s infinite; }
        @keyframes pulse { 50% { box-shadow: 0 0 0 80px #000; } }
        header a + a, header b + a { margin-left: 12px; position: relative; color: #465266; }`,
        `<header class="open"><a><svg viewBox="0 0 24 24" width="24" height="24"><path d="${wide}" fill="#345"/></svg></a><a id="open">Sign in now</a></header>
        <header><a><svg viewBox="0 0 24 24" width="24" height="24"><path d="${wide}" fill="#345"/></svg></a><a id="shut">Sign in now</a></header>
        <div class="dashes"><header><b class="pulse"></b><a id="pulse">Sign in now</a></header></div>`
      )
    ).resolves.toStrictEqual({
      open: "review",
      pulse: "review",
      shut: "pass",
    });
  });

  it("judges a glass bar over a glow that turns inside a faded wrapper", async () => {
    const glow = '<div class="glow"></div>';

    await expect(
      verdicts(
        `section { position: relative; height: 120px; overflow: hidden; background: #fff; }
        .fade { position: absolute; inset: -100px 0 auto; height: 300px; opacity: 0.5; }
        .glow { position: absolute; inset: 0; border-radius: 50%; filter: blur(40px); background: conic-gradient(#c7d2fe, #fbcfe8, #c7d2fe); animation: turn 60s linear infinite; }
        .glow + .glow { background: #ddd6fe; }
        .fade i { position: absolute; inset: 0; background: #000; }
        nav { position: relative; padding: 10px; background: rgba(255, 255, 255, 0.3); backdrop-filter: blur(8px); }
        @keyframes turn { to { transform: rotate(360deg); } }`,
        `${fadedBar("dark", "#475569", glow)}${fadedBar("two", "#475569", glow + glow)}${fadedBar("pale", "#94a3b8", glow)}${fadedBar("near", "#64748b", glow)}${fadedBar("written", "#475569", `Glow${glow}`)}${fadedBar("filled", "#475569", glow, "background-image: linear-gradient(#000, #000)")}${fadedBar("beside", "#475569", `<i></i>${glow}`)}${fadedBar("masked", "#64748b", glow, "opacity: 0.8; mask-image: linear-gradient(transparent 60%, #000)")}${fadedBar("clipped", "#64748b", glow, "opacity: 0.8; clip-path: inset(0 0 0 60%)")}${fadedBar("mid", "#5b687c", glow)}`
      )
    ).resolves.toStrictEqual({
      beside: "review",
      clipped: PROVEN,
      dark: PROVEN,
      filled: "review",
      masked: PROVEN,
      mid: PROVEN,
      near: "review",
      pale: "certain",
      two: PROVEN,
      written: "review",
    });
  });

  it("reads a number inside a progress ring turned to start at the top", async () => {
    await expect(
      verdicts(
        `.ring { position: relative; width: 64px; height: 64px; margin: 10px; }
        svg { display: block; width: 100%; height: 100%; fill: none; transform: rotate(-90deg); }
        span { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 14px; }`,
        `${ring("dark", "#333", 6)}${ring("faint", "#aaa", 6)}${ring("thick", "#333", 40)}`
      )
    ).resolves.toStrictEqual({
      dark: PROVEN,
      faint: FAILS,
      thick: "review",
    });
  });

  it.each(["height: 0; overflow: hidden", "height: 0; overflow: clip"])(
    "asks about the answer of an accordion (%s) only once it is open",
    async (shut) => {
      document.body.innerHTML = `<style>${BASE}
        .answer { ${shut} }
        .open { height: auto }
        svg { display: block; position: relative }</style>
        <div class="answer"><p id="answer" style="margin: 0; height: 60px">With one account you connect every service.</p></div>
        <svg width="300" height="200"><path d="M0 0h300v200z" fill="#12151d"/></svg>`;

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);
      await replayed(engine);

      const closed = verdictsOf(engine);
      const art = document.querySelector("svg");

      document.querySelector(".answer")?.classList.add("open");
      art?.style.setProperty("margin-top", "-60px");
      await settle(engine);
      await replayed(engine);

      expect([closed, verdictsOf(engine)]).toStrictEqual([
        { answer: "pass" },
        { answer: "review" },
      ]);
    }
  );

  it.each([
    ["a checkbox", ".answer { height: 0 }", ".answer { height: auto }"],
    [
      "a checkbox that also fades it in",
      ".answer { max-height: 0; opacity: 0 }",
      ".answer { max-height: 200px; opacity: 1 }",
    ],
    [
      "a read more toggle",
      ".answer { max-height: 30px }",
      ".answer { max-height: none }",
    ],
    ["an animation", ".answer { height: 0 }", ""],
  ])("judges text %s opens without a mutation", async (_name, shut, open) => {
    document.body.innerHTML = `<style>${BASE}
      .answer { overflow: hidden } ${shut} ${open && `#toggle:checked ~ ${open}`}</style>
      <input type="checkbox" id="toggle" aria-label="Open" />
      <div class="answer"><p style="margin: 0; height: 30px">Can I pay every month?</p><p id="answer" style="margin: 0; height: 60px; color: #aaa">With one account you connect every service.</p></div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    const closed = verdictsOf(engine);

    if (open === "") {
      document
        .querySelector(".answer")
        ?.animate([{ height: "0px" }, { height: "90px" }], {
          duration: 100,
          fill: "forwards",
        });
    } else {
      document.querySelector<HTMLInputElement>("#toggle")?.click();
    }

    await vi.waitFor(() => {
      expect(verdictsOf(engine).answer).toBe("certain");
    });

    expect(closed.answer).toBe("pass");
  });

  it.each([
    [
      "opens",
      "header { position: sticky } .menu { height: 0; overflow: hidden } #toggle:checked ~ .menu { height: auto }",
    ],
    [
      "grows",
      "header { position: sticky; height: 30px; overflow: hidden } header:has(#toggle:checked) { height: 200px } .menu { padding-top: 20px }",
    ],
    [
      "grows in a fixed bar",
      "header { position: fixed; height: 30px; overflow: hidden } header:has(#toggle:checked) { height: 200px } .menu { padding-top: 20px }",
    ],
  ])(
    "judges a menu that %s in a header while the page is scrolled",
    async (_name, css) => {
      document.body.innerHTML = `<style>${BASE}
      header { top: 0; z-index: 5; background: #fff } #toggle { display: block; margin: 0; height: 24px } ${css}</style>
      <header><input type="checkbox" id="toggle" aria-label="Open" /><div class="menu"><p id="item" style="margin: 0; color: #aaa">Pricing and plans</p></div></header>
      <div style="height: 3000px"></div>`;

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);
      scrollTo(0, 500);
      await settle(engine);
      document.querySelector<HTMLInputElement>("#toggle")?.click();

      await vi.waitFor(() => {
        expect(verdictsOf(engine).item).toBe("certain");
      });

      scrollTo(0, 0);
    }
  );

  it("follows a menu every time it opens and closes", async () => {
    document.body.innerHTML = `<style>${BASE}
      .menu { height: 0; overflow: hidden }
      #toggle:checked ~ .menu { height: auto }</style>
      <input type="checkbox" id="toggle" aria-label="Open" /><div class="menu"><p id="item" style="margin: 0; color: #aaa">Pricing and plans</p></div>`;

    const engine = await audit("aa", [contrast]);
    const toggle = document.querySelector<HTMLInputElement>("#toggle");

    engines.push(engine);
    await settle(engine);

    for (let turn = 0; turn < 4; turn += 1) {
      for (const verdict of ["certain", "pass"]) {
        toggle?.click();

        await vi.waitFor(() => {
          expect(verdictsOf(engine).item).toBe(verdict);
        });
      }
    }
  });

  it("holds one answer for a line that types itself in a loop", async () => {
    document.body.innerHTML = `<style>${BASE}
      #typed { margin: 0; overflow: hidden; white-space: nowrap; color: #999 }</style>
      <p id="typed"><span id="words">Type and ship</span></p>`;

    const typing = document.querySelector("#typed")?.animate(
      [
        { offset: 0, width: "0px" },
        { offset: 0.2, width: "0px" },
        { offset: 0.4, width: "200px" },
        { offset: 1, width: "200px" },
      ],
      { duration: 8000, iterations: Number.POSITIVE_INFINITY }
    );

    typing?.pause();

    const engine = await audit("aa", [contrast]);
    const seen: unknown[] = [];

    engines.push(engine);

    for (const at of [0, 5000, 8000, 13_000]) {
      if (typing) {
        typing.currentTime = at;
      }

      await sleep(OPEN_MS * 2);
      await settle(engine);
      seen.push(verdictsOf(engine).words);
    }

    expect(seen).toStrictEqual(["pass", "certain", "certain", "certain"]);
  });

  it("keeps the answer when a line that types itself changes its words at no width", async () => {
    document.body.innerHTML = `<style>${BASE}
      #typed { margin: 0; overflow: hidden; white-space: nowrap; color: #999 }</style>
      <p id="typed"><span id="words">Type and ship</span></p>`;

    const typing = document
      .querySelector("#typed")
      ?.animate([{ width: "0px" }, { width: "200px" }], {
        duration: 8000,
        iterations: Number.POSITIVE_INFINITY,
      });

    typing?.pause();

    const engine = await audit("aa", [contrast]);
    const words = document.querySelector("#words");
    const seen: unknown[] = [];

    engines.push(engine);

    for (const [at, text] of [
      [6000, "Type and ship"],
      [8000, "Type and rest"],
      [14_000, "Type and rest"],
      [16_000, "Type and test"],
    ] as const) {
      if (typing && words) {
        typing.currentTime = at;
        words.textContent = text;
      }

      await sleep(OPEN_MS * 2);
      await settle(engine);
      seen.push(verdictsOf(engine).words);
    }

    expect(seen).toStrictEqual(["certain", "certain", "certain", "certain"]);
  });

  it.each(["bottom", "outlineWidth", "marginBottom"])(
    "follows a menu in a widget whose %s moves forever",
    async (name) => {
      document.body.innerHTML = `<style>${BASE}
      #widget { position: fixed; right: 20px; bottom: 20px; width: 260px; background: #fff }
      .menu { height: 0; overflow: hidden } #toggle:checked ~ .menu { height: auto }</style>
      <div id="widget"><input type="checkbox" id="toggle" aria-label="Open" /><div class="menu"><p id="item" style="margin: 0; color: #aaa">Pricing and plans</p></div></div>`;

      document
        .querySelector("#widget")
        ?.animate([{ [name]: "20px" }, { [name]: "26px" }], {
          direction: "alternate",
          duration: 2000,
          iterations: Number.POSITIVE_INFINITY,
        });

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);

      for (const verdict of ["certain", "pass", "certain"]) {
        document.querySelector<HTMLInputElement>("#toggle")?.click();

        await vi.waitFor(() => {
          expect(verdictsOf(engine).item).toBe(verdict);
        });
      }
    }
  );

  it.each([
    ["at the top", "", "", 0],
    ["mid-page", "", "", 500],
    ["mid-page after a bar", ".bar { position: relative }", "Offer", 500],
    [
      "mid-page in a column",
      "body { display: flex; flex-direction: column }",
      "Offer",
      500,
    ],
    ["mid-page in a grid", "body { display: grid }", "Offer", 500],
    [
      "mid-page under a gap",
      "header { top: 16px; margin: 16px } #skip { top: -60px }",
      "",
      500,
    ],
    [
      "mid-page on a page that cuts its width",
      "body { overflow-x: hidden }",
      "",
      500,
    ],
    [
      "mid-page on a page with a fixed scroll bar",
      "html { overflow-y: scroll }",
      "",
      500,
    ],
    [
      "mid-page in a grid",
      "body { display: grid; grid-template-rows: auto 1fr }",
      "",
      500,
    ],
    [
      "mid-page as a shifted link",
      "#skip { top: -20px; transform: translateY(-100%) }",
      "",
      500,
    ],
  ])(
    "skips a link kept above a sticky header when the check starts %s",
    async (_, css, bar, start) => {
      document.body.innerHTML = `<style>${BASE} body { margin: 0 }
      header { position: sticky; top: 0; height: 60px; z-index: 5; background: #fff }
      #skip { position: absolute; top: -40px; left: 8px; color: #aaa; background: #fff } ${css}</style>
      ${bar === "" ? "" : `<div class="bar" style="height: 10px; font-size: 8px">${bar}</div>`}
      <header><a id="skip" href="#main">Skip to content</a></header>
      <main id="main" style="height: 3000px"></main>`;

      scrollTo(0, start);

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);
      scrollTo(0, 500);
      document.querySelector("header")?.classList.add("scrolled");
      await settle(engine);

      expect(verdictsOf(engine).skip).toBe("pass");

      scrollTo(0, 0);
    }
  );

  it("skips a link kept above a sticky header in an app shell", async () => {
    document.body.innerHTML = `<style>${BASE} body { margin: 0 }
      #shell { height: 300px; overflow: auto }
      header { position: sticky; top: 0; height: 60px; z-index: 5; background: #fff }
      #skip { position: absolute; top: -40px; left: 8px; color: #aaa; background: #fff }</style>
      <div id="shell"><header><a id="skip" href="#main">Skip to content</a></header>
      <main id="main" style="height: 3000px"></main></div>`;

    document.querySelector("#shell")?.scrollTo(0, 500);

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(verdictsOf(engine).skip).toBe("pass");
  });

  it.each([
    ["at its top", 0],
    ["scrolled", 200],
  ])(
    "judges links in a sticky sidebar that scrolls itself and starts %s",
    async (_, start) => {
      document.body.innerHTML = `<style>${BASE} body { margin: 0 }
      #side { position: sticky; top: 0; height: 200px; overflow-y: auto; background: #fff }
      #side a { display: block; height: 60px; color: #aaa }</style>
      <div style="display: flex"><aside id="side"><a id="first" href="#a">Install</a>${'<a href="#b">Guide</a>'.repeat(9)}</aside>
      <main style="height: 3000px"></main></div>`;

      document.querySelector("#side")?.scrollTo(0, start);

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);

      expect(verdictsOf(engine).first).toBe("certain");

      document.querySelector("#side")?.scrollTo(0, 200);
      document.querySelector("#first")?.classList.add("seen");
      await settle(engine);

      expect(verdictsOf(engine).first).toBe("certain");
    }
  );

  it.each([
    ["transform", "transform: translateY(-100%)", ""],
    ["translate", "translate: 0 -100%", ""],
    ["top", "top: -60px", ""],
    [
      "transform in a grid",
      "transform: translateY(-100%)",
      "display: grid; grid-template-rows: auto 1fr",
    ],
    [
      "top in a grid",
      "top: -60px",
      "display: grid; grid-template-rows: auto 1fr",
    ],
    [
      "transform on a page that cuts its width",
      "transform: translateY(-100%)",
      "overflow-x: hidden",
    ],
  ])(
    "keeps the verdicts of a sticky header that hides by its %s",
    async (_, hidden, page) => {
      document.body.innerHTML = `<style>${BASE} body { margin: 0; ${page} }
      header { position: sticky; top: 0; height: 60px; background: #fff }
      header.hide { ${hidden} }
      #skip { position: absolute; top: -40px; color: #aaa; background: #fff }
      #nav { color: #aaa }</style>
      <header><a id="skip" href="#main">Skip to content</a><a id="nav" href="#shop">Shop</a></header>
      <main id="main" style="height: 3000px"></main>`;

      scrollTo(0, 500);

      const engine = await audit("aa", [contrast]);
      const seen: unknown[] = [];

      engines.push(engine);

      for (const hide of [false, true, false]) {
        document.querySelector("header")?.classList.toggle("hide", hide);
        // eslint-disable-next-line no-await-in-loop
        await settle(engine);

        const { nav, skip } = verdictsOf(engine);

        seen.push([nav, skip]);
      }

      expect(seen).toStrictEqual([
        ["certain", "pass"],
        ["certain", "pass"],
        ["certain", "pass"],
      ]);

      scrollTo(0, 0);
    }
  );

  it.each([
    [
      "a sticky header under a banner",
      '<div style="height: 200px"></div>',
      "top: -40px",
      "",
    ],
    [
      "a sticky header in a column",
      "",
      "top: -40px",
      "body { display: flex; flex-direction: column; gap: 8px }",
    ],
    [
      "a sticky header under another one",
      '<div style="position: sticky; top: 0; height: 30px"></div>',
      "top: -40px",
      "",
    ],
    [
      "a sticky header under a relative banner",
      '<div style="position: relative; height: 40px"></div>',
      "top: -40px",
      "",
    ],
    ["a sticky header after bare words", "Sale", "top: -40px", ""],
    [
      "a sticky header in a grid",
      "",
      "top: -40px",
      "body { display: grid; grid-template-rows: auto 1fr }",
    ],
    [
      "a stacked card",
      '<section style="height: 500px">Plans</section>',
      "top: -400px; height: 600px",
      "",
    ],
  ])(
    "judges the row %s scrolls away when the check starts mid-page",
    async (_, before, css, page) => {
      document.body.innerHTML = `<style>${BASE} body { margin: 0 } ${page}
      #bar { position: sticky; background: #fff; ${css} }
      #row { height: 40px; margin: 0; color: #aaa }</style>
      ${before}<div id="bar"><p id="row">Free shipping</p><nav>Shop</nav></div>
      <main style="height: 3000px"></main>`;

      scrollTo(0, 900);

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await settle(engine);

      expect(verdictsOf(engine).row).toBe("certain");

      scrollTo(0, 0);
    }
  );

  it.each([
    [
      "hidden overflow",
      "body { overflow: hidden }",
      "position: absolute; top: 0; right: -300px; width: 300px",
    ],
    [
      "clipped overflow",
      "body { overflow: clip }",
      "position: absolute; top: 0; right: 0; width: 300px; transform: translateX(100%)",
    ],
    [
      "one screen of height",
      "html { height: 100%; overflow: hidden } body { height: 100vh }",
      "position: absolute; top: 100%; width: 300px",
    ],
  ])("skips a closed drawer beside a page with %s", async (_, page, css) => {
    document.body.innerHTML = `<style>${BASE} body { margin: 0; position: relative } ${page}
      #drawer { background: #fff; ${css} }
      #row { margin: 0; color: #aaa }</style>
      <div id="drawer"><p id="row">Pricing and plans</p></div>
      <main style="height: 3000px"></main>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(verdictsOf(engine).row).toBe("pass");
  });

  it.each([
    [
      "an absolute drawer",
      "body { overflow-x: hidden }",
      "position: absolute; top: 0; right: -300px",
    ],
    [
      "a fixed drawer",
      "",
      "position: fixed; top: 0; right: 0; transform: translateX(100%)",
    ],
  ])(
    "judges %s past the right edge only while it is open",
    async (_, page, css) => {
      document.body.innerHTML = `<style>${BASE} body { margin: 0 } ${page}
      #drawer { width: 300px; background: #fff; ${css} }
      #drawer.open { right: 0; transform: none }
      #row { margin: 0; color: #aaa }</style>
      <div id="drawer"><p id="row">Pricing and plans</p></div>
      <main style="height: 3000px"></main>`;

      const engine = await audit("aa", [contrast]);
      const seen: unknown[] = [];

      engines.push(engine);

      for (const open of [false, true, false]) {
        document.querySelector("#drawer")?.classList.toggle("open", open);
        // eslint-disable-next-line no-await-in-loop
        await settle(engine);
        seen.push(verdictsOf(engine).row);
      }

      expect(seen).toStrictEqual(["pass", "certain", "pass"]);
    }
  );

  it.each([
    ["the page can scroll to it", "", "left: 100vw"],
    [
      "an animation carries it in",
      "body { overflow-x: hidden } @keyframes ride { to { transform: translateX(-200vw) } }",
      "left: 100vw; animation: ride 60s linear infinite",
    ],
  ])("judges text past the right edge when %s", async (_, page, css) => {
    document.body.innerHTML = `<style>${BASE} body { margin: 0 } ${page}
      #slide { position: absolute; top: 0; width: 300px; background: #fff; ${css} }
      #row { margin: 0; color: #aaa }</style>
      <div id="slide"><p id="row">Pricing and plans</p></div>
      <main style="height: 3000px"></main>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(verdictsOf(engine).row).toBe("certain");
  });

  it.each([
    ["the panels of a track that scrolling moves", "", ""],
    [
      "an absolute panel in a track that a script moved",
      "transform: translateX(0)",
      "position: absolute; left: 100vw; top: 0",
    ],
    [
      "absolute text in the panels of a track at rest",
      "",
      "position: relative; height: 200px",
    ],
  ])("judges %s before they come in", async (_, track, panel) => {
    document.body.innerHTML = `<style>${BASE} body { margin: 0; overflow-x: clip }
      #track { display: flex; width: max-content; background: #fff; ${track} }
      section { flex: none; width: 100vw; ${panel} }
      #row { margin: 0; color: #aaa }
      section[style] ~ section > #row { ${track === "" && panel !== "" ? "position: absolute; left: 40px" : ""} }</style>
      <div id="track"><section style="position: static">First</section><section><p id="row">Pricing and plans</p></section></div>
      <main style="height: 3000px"></main>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(verdictsOf(engine).row).toBe("certain");
  });

  it("passes a button over the hidden skeleton it replaced, which still pulses (polygon.io)", async () => {
    document.body.innerHTML = `<style>${BASE}
      @keyframes pulse { 50% { opacity: 0.5 } }
      #cell { display: grid; width: 300px; font: 14px/20px Arial }
      #cell > div { grid-area: 1 / 1 }
      span { display: inline-block; padding: 8px 12px; border-radius: 6px; background: #eee; animation: pulse 2s infinite }
      #button { display: inline-block; margin: 0; padding: 8px 12px; background: #155dfc; color: #fff }</style>
      <div id="cell"><div style="visibility: hidden"><span>Create account</span></div><div><p id="button">Create account</p></div></div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);
    await sleep(OPEN_MS * 2);
    document.querySelector("#button")?.setAttribute("class", "ready");
    await settle(engine);

    expect(verdictsOf(engine).button).toBe("pass");
  });

  it("passes the label beside a hidden checkbox that draws its box with ::before", async () => {
    document.body.innerHTML = `<style>${BASE}
      label { position: relative; display: block; width: 300px; padding-left: 28px; background: #fff; color: #222; font: 14px/20px Arial }
      input { position: absolute; left: 0; top: 0; width: 100%; height: 20px; margin: 0; visibility: hidden }
      input::before { content: ""; position: absolute; left: 0; top: 2px; width: 16px; height: 16px; visibility: visible; background: #155dfc }</style>
      <label><input type="checkbox"><span id="label">Send me updates</span></label>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(verdictsOf(engine).label).toBe("pass");
  });

  it("counts a pseudo-element that shows over the text while its host is hidden and pulses", async () => {
    document.body.innerHTML = `<style>${BASE}
      @keyframes pulse { 50% { opacity: 0.5 } }
      @keyframes show { from { visibility: visible } to { visibility: visible } }
      .box { position: relative; width: 300px; margin: 20px; font: 14px/20px Arial }
      .box p { margin: 0; padding: 8px 12px; background: #155dfc; color: #fff }
      i { position: absolute; inset: 0; visibility: hidden }
      i::after { content: ""; position: absolute; inset: 0; background: linear-gradient(#fff, #155dfc) }
      #still { animation: pulse 2s infinite }
      #still::after { visibility: visible }
      #moves::after { animation: show 2s infinite }</style>
      <div class="box"><p id="under">Create account</p><i id="still"></i></div>
      <div class="box"><p id="below">Create account</p><i id="moves"></i></div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);
    await sleep(OPEN_MS * 2);

    for (const text of document.querySelectorAll("p")) {
      text.setAttribute("class", "ready");
    }

    await settle(engine);

    const { below, under } = verdictsOf(engine);

    expect([below, under]).toStrictEqual(["review", "review"]);
  });

  it("keeps one verdict for prices that scroll under an arrow button (decrypt.co)", async () => {
    document.body.innerHTML = `<style>${BASE}
      #list { position: relative; width: 600px; margin: 20px; background: #fff; font: 16px/24px Arial }
      ul { display: flex; overflow-x: auto; margin: 0; padding: 0; list-style: none }
      li { flex: none; width: 200px }
      a { display: block; padding: 10px 40px; background: #fff; color: #555 }
      button { position: absolute; z-index: 2; top: 8px; left: -10px; width: 28px; height: 28px; padding: 0; border: 1px solid #000; background: #fff; opacity: 0.35 }
      #last { padding: 10px 0 10px 120px }</style>
      <div id="list"><ul>${["one", "two", "three", "four", "last"].map(priceItem).join("")}</ul>
      <button aria-label="Back"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M10 3L5 8l5 5" stroke="#000" fill="none"/></svg></button></div>`;

    const list = document.querySelector("ul");
    const engine = await audit("aa", [contrast]);
    const seen: unknown[] = [];

    engines.push(engine);

    for (const x of [0, 180, 230, 400, 0]) {
      list?.scrollTo(x, 0);
      // eslint-disable-next-line no-await-in-loop
      await settle(engine);
      seen.push(new Set(Object.values(verdictsOf(engine))));
    }

    expect(seen).toStrictEqual(
      Array.from({ length: 5 }, () => new Set(["pass"]))
    );
  });

  it.runIf(REPLAYS)("reads an empty image as no image", async () => {
    document.body.innerHTML = `<style>${BASE}
      main { padding: 40px 40px 40px 55%; background: #fff ${SPLIT} 0 0 / 100% 100% }
      header { background-image: url("") }
      #row { margin: 0; color: #aaa }</style>
      <main><header><p id="row">Log in</p></header></main>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(verdictsOf(engine).row).toBe("certain");
  });

  it.each([
    ["body", "body.locked { overflow: hidden }"],
    ["root", "html:has(body.locked) { overflow: hidden }"],
    [
      "body moved up",
      "body.locked { position: fixed; top: -1300px; width: 100%; overflow: hidden }",
    ],
  ])(
    "keeps the verdict of text on screen while a dialog locks the %s",
    async (_, css) => {
      document.body.innerHTML = `<style>${BASE} html, body { height: 100%; margin: 0 } ${css}
      #row { margin: 0; color: #aaa }</style>
      <div style="height: 1500px"></div><p id="row">Pricing and plans</p>
      <main style="height: 3000px"></main>`;

      scrollTo(0, 1300);

      const engine = await audit("aa", [contrast]);
      const seen: unknown[] = [];

      engines.push(engine);

      for (const locked of [false, true]) {
        document.body.classList.toggle("locked", locked);
        // eslint-disable-next-line no-await-in-loop
        await settle(engine);
        seen.push(verdictsOf(engine).row);
      }

      document.body.className = "";
      scrollTo(0, 0);

      expect(seen).toStrictEqual(["certain", "certain"]);
    }
  );

  it("judges a label above a sticky bar that follows an empty box", async () => {
    document.body.innerHTML = `<style>${BASE} body { margin: 0 }
      header { position: sticky; top: 0; height: 48px; background: #fff }
      #row { position: absolute; bottom: 100%; margin: 0; color: #aaa }</style>
      <div style="height: 300px"></div><div></div>
      <header><p id="row">Pricing and plans</p></header>
      <main style="height: 3000px"></main>`;

    scrollTo(0, 600);

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(verdictsOf(engine).row).toBe("certain");

    scrollTo(0, 0);
  });

  it("judges text in a contained body that scrolls itself", async () => {
    document.body.innerHTML = `<style>${BASE} html { height: 100% }
      body { margin: 0; height: 100%; overflow: auto; container-type: inline-size }
      #row { margin: 0; color: #aaa }</style>
      <p id="row">Pricing and plans</p><main style="height: 3000px"></main>`;

    document.body.scrollTo(0, 500);

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(verdictsOf(engine).row).toBe("certain");
  });

  it("skips a link kept above a sticky header after an empty box", async () => {
    document.body.innerHTML = `<style>${BASE} body { margin: 0 }
      header { position: sticky; top: 16px; margin: 16px auto 0; height: 48px; background: #fff }
      #skip { position: absolute; top: -44px; color: #aaa; background: #fff }</style>
      <div id="toasts"></div>
      <header><a id="skip" href="#main">Skip to content</a></header>
      <main id="main" style="height: 3000px"></main>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    scrollTo(0, 500);
    document.querySelector("header")?.classList.add("scrolled");
    await settle(engine);

    expect(verdictsOf(engine).skip).toBe("pass");

    scrollTo(0, 0);
  });

  it("tells a hidden link from a row that scrolls away in a padded app shell", async () => {
    document.body.innerHTML = `<style>${BASE} body { margin: 0 }
      #shell { height: 300px; padding: 24px; overflow: auto }
      header { position: sticky; top: -40px; background: #fff }
      #row { height: 40px; margin: 0; color: #aaa }
      #skip { position: absolute; top: -60px; color: #aaa; background: #fff }</style>
      <div id="shell"><header><a id="skip" href="#main">Skip to content</a><p id="row">Free shipping</p>Shop</header>
      <main id="main" style="height: 3000px"></main></div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    document.querySelector("#shell")?.scrollTo(0, 500);
    document.querySelector("header")?.classList.add("scrolled");
    await settle(engine);

    const { row, skip } = verdictsOf(engine);

    expect([row, skip]).toStrictEqual(["certain", "pass"]);
  });

  it("passes a see-through skip link parked above a frosted bar at every scroll position (hypersolutions.co)", async () => {
    document.body.innerHTML = `<style>${BASE}
      #skip { position: fixed; top: 10px; left: 10px; translate: 0 -200%; z-index: 1000; padding: 10px }
      nav { position: fixed; inset: 0 0 auto; z-index: 100 }
      nav div { height: 60px; backdrop-filter: blur(8px) }
      section { height: 700px; background: #eee }</style>
      <a id="skip" href="#main">Skip to content</a><nav><div>Bar</div></nav>
      <main id="main">${"<section>Words</section>".repeat(4)}</main>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);

    const seen: (string | undefined)[] = [];

    for (const top of [0, 500, 1000, 0]) {
      scrollTo(0, top);
      document.querySelector("#skip")?.classList.toggle("scrolled");
      await settle(engine);
      seen.push(verdictsOf(engine).skip);
    }

    expect(seen).toStrictEqual(["pass", "pass", "pass", "pass"]);
  });

  it("judges a label above a sticky bar that starts below the top of the page", async () => {
    document.body.innerHTML = `<style>${BASE} body { margin: 0 }
      body::before { content: ""; display: block; height: 32px }
      #bar { position: sticky; top: 0; height: 40px; background: #fff }
      #label { position: absolute; top: -24px; margin: 0; color: #aaa; background: #fff }</style>
      <div id="bar"><p id="label">Pricing and plans</p>Nav</div>
      <main style="height: 3000px"></main>`;

    scrollTo(0, 500);

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);
    scrollTo(0, 0);

    await vi.waitFor(() => {
      expect(verdictsOf(engine).label).toBe("certain");
    });

    scrollTo(0, 500);
    document.querySelector("#bar")?.classList.add("scrolled");
    await settle(engine);

    expect(verdictsOf(engine).label).toBe("certain");

    scrollTo(0, 0);
  });

  it.each([
    [
      "a header",
      "#panel { position: fixed; top: 0; left: 0; right: 0; height: 60px; transform: translateY(-100%) }",
    ],
    [
      "a drawer with a sticky title",
      "#panel { position: fixed; top: 0; bottom: 0; left: 0; width: 300px; transform: translateX(-100%) } #title { position: sticky; top: 0 }",
    ],
  ])("judges the text of %s that slides in mid-page", async (_, css) => {
    document.body.innerHTML = `<style>${BASE} body { margin: 0 }
      #panel { background: #fff } ${css} #panel.open { transform: none }</style>
      <div id="panel"><div id="title"><a id="link" href="#main" style="color: #aaa">Pricing and plans</a></div></div>
      <main id="main" style="height: 3000px"></main>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);
    scrollTo(0, 600);
    document.querySelector("#panel")?.classList.add("open");

    await vi.waitFor(() => {
      expect(verdictsOf(engine).link).toBe("certain");
    });

    scrollTo(0, 0);
  });

  it("drops the finding of a closed menu whose width pulses", async () => {
    document.body.innerHTML = `<style>${BASE}
      @keyframes pulse { from { width: 260px } to { width: 268px } }
      .menu { height: 0; overflow: hidden; animation: pulse 2s infinite alternate }
      #toggle:checked ~ .menu { height: auto }</style>
      <input type="checkbox" id="toggle" aria-label="Open" /><div class="menu"><p id="item" style="margin: 0; color: #aaa">Pricing and plans</p></div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    for (const verdict of ["certain", "pass"]) {
      document.querySelector<HTMLInputElement>("#toggle")?.click();

      await vi.waitFor(() => {
        expect(verdictsOf(engine).item).toBe(verdict);
      });
    }
  });

  it("judges a line that types itself without a pause", async () => {
    document.body.innerHTML = `<style>${BASE}
      @keyframes typing { from { width: 0 } to { width: 200px } }
      #typed { margin: 0; overflow: hidden; white-space: nowrap; color: #999; animation: typing 2s linear infinite }</style>
      <p id="typed"><span id="words">Type and ship</span></p>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);

    await vi.waitFor(() => {
      expect(verdictsOf(engine).words).toBe("certain");
    });
  });

  it("asks about floated text in a body of no height that lends its overflow", async () => {
    await expect(
      verdicts(
        `body { height: 0; min-height: 0; margin: 0; overflow: hidden }
        .card { float: left; width: 500px }
        svg { position: absolute; left: 0; top: 0 }`,
        `<div class="card"><p id="story" style="margin: 0; height: 60px; color: #555">With one account you connect every service.</p></div>
        <svg width="600" height="200"><path d="M0 0h600v200z" fill="#12151d"/></svg>`
      )
    ).resolves.toStrictEqual({ story: "review" });
  });

  it("finds the box of a pseudo-element in a link that wraps", async () => {
    await expect(
      verdicts(
        `.wrap { position: relative; width: 240px; font: 16px/24px sans-serif }
        .wrap a { position: relative; color: #333 }
        .wrap a::before { content: ""; position: absolute; top: 100%; left: 0; width: 200px; height: 30px; background: #333 }
        .far { position: absolute; left: 0; top: 48px; margin: 0; width: 60px; overflow: hidden; color: #333 }`,
        `<div class="wrap" style="padding-left: 0"><span style="display: inline-block; width: 150px">Lead</span><a href="#a">Read the whole long story about it</a><p class="far" id="far">Next</p></div>`
      )
    ).resolves.toMatchObject({ far: "pass" });
  });

  it("judges a label whose next line stands close below it, and asks when the letters of the two lines overlap (wrapapi.com)", async () => {
    await expect(
      verdicts(
        `h3 { margin: 0 0 20px; width: 240px; font-size: 18px; font-weight: 400; }
        strong { font-weight: 400; }`,
        `${title("close", 18, "#999")}${title("dark", 18, "#444")}${title("crossed", 9, "#999")}`
      )
    ).resolves.toStrictEqual({
      close: FAILS,
      crossed: "review",
      dark: "pass",
    });
  });

  it("seats an arrow drawn with borders beside a link when only its top margin is negative (kadokawa.co.jp)", async () => {
    await expect(
      verdicts(
        `p { padding: 7px; margin: 0 }
        a::after { content: ""; display: inline-block; position: relative; width: 0; height: 0; margin: -5px 0 0 9px; border: 5px solid transparent; border-left-color: #0095cb }
        a.over::after { margin-left: -30px }
        a.tall::after { border-width: 20px; margin-top: -30px }`,
        `${arrowLink("dark", "", "#323276")}${arrowLink("faint", "", "#aaa")}${arrowLink("over", "over", "#323276")}${arrowLink("tall", "tall", "#323276")}`
      )
    ).resolves.toStrictEqual({
      dark: PROVEN,
      faint: FAILS,
      over: "review",
      tall: "review",
    });
  });

  it("fails gray text just below the threshold in a section whose inner shadow stays away from it (cmoran.cl)", async () => {
    await expect(
      verdicts(
        `section { padding: 40px; background: #fdfdfd; box-shadow: #fff 0 0 20px inset }
        section.tight { padding: 0 }
        p { margin: 0; color: #767676 }`,
        `<section><p id="inside">Published last week</p></section>
        <section class="tight"><p id="rim">Published last week</p></section>
        <section style="height: 60px; overflow: auto"><p id="moves">Published last week</p><div style="height: 300px"></div></section>`
      )
    ).resolves.toStrictEqual({
      inside: "certain",
      moves: "review",
      rim: "review",
    });
  });

  it("asks when tails of a capitalized line hang over the next line", async () => {
    await expect(
      verdicts(
        "h2 { margin: 20px; font: 700 40px/0.8 Arial, sans-serif; text-transform: capitalize; }",
        `<h2><span id="tails" style="color: #999">typography gypsy</span><br /><span style="color: #222">bold hhhh dddd</span></h2>`
      )
    ).resolves.toStrictEqual({ tails: "review" });
  });

  it("a dropped shadow counts by how far it reaches from everything the box paints (edia.app)", async () => {
    await expect(
      verdicts(
        `main { position: relative; width: 700px; height: 120px; background: #fff; }
        main p { position: absolute; left: 10px; top: 40px; margin: 0; font: 16px/20px Arial, sans-serif; color: #666; }
        #faint { color: #999; }
        .card { position: absolute; top: 10px; width: 200px; height: 100px; filter: drop-shadow(0 8px 12px rgba(0, 0, 0, 0.6)) drop-shadow(0 2px 4px rgba(0, 0, 0, 0.4)); }
        .card div { position: relative; width: 100%; height: 100%; background: #eee; }
        .card i { position: absolute; left: 50%; font: 12px Arial, sans-serif; }
        .card b { position: absolute; left: -40px; top: 0; width: 60px; height: 90px; background: #eee; }
        .card b.casts { left: 0; box-shadow: -40px 0 0 #000; }`,
        [
          cardNear("clear", 170, ""),
          cardNear("faint", 170, ""),
          cardNear("near", 114, ""),
          cardNear("child", 130, "<b></b>"),
          cardNear("shadow", 130, '<b class="casts"></b>'),
        ].join("")
      )
    ).resolves.toStrictEqual({
      child: "review",
      clear: "pass",
      faint: "certain",
      near: "review",
      shadow: "review",
    });
  });

  it("skips screen reader text that a pseudo-element clips away (ticketplus.cl)", async () => {
    await expect(
      verdicts(
        `p { position: relative; margin: 0; width: 300px; text-align: center; }
        p::after { content: "Toggle Date and Time Screens"; position: absolute; left: 50%; top: 50%; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); }`,
        `<div class="paper"><p id="dark">January 2027</p><p id="faint" style="color: #ccc">January 2027</p></div>`
      )
    ).resolves.toStrictEqual({ dark: PROVEN, faint: FAILS });
  });

  it("clip hides a pseudo-element only when it is absolute or fixed", async () => {
    await expect(
      verdicts(
        `p { margin: 0; width: 300px; color: #ccc; }
        div > div { position: relative; z-index: 0; }
        div > div::before { content: ""; position: sticky; top: 0; z-index: -1; display: block; height: 24px; margin: 0 0 -24px; background: #000; clip: rect(0, 0, 0, 0); }`,
        `<div class="paper"><div><p id="stuck">Contact us</p></div></div>`
      )
    ).resolves.toStrictEqual({ stuck: "review" });
  });

  it("skips a page loader that keeps spinning after it is hidden (frigelar.com.br)", async () => {
    await expect(
      verdicts(
        `@keyframes spin { to { transform: rotate(360deg); } }
        @keyframes blink { to { opacity: 1; } }
        .page { position: relative; width: 300px; height: 90px; }
        .page::after { content: ""; position: absolute; inset: 0; z-index: 99; margin: auto; width: 60px; height: 60px; border: 4px solid #155dfc; border-radius: 50%; opacity: 0; visibility: hidden; animation: spin 1s linear infinite; }
        .shown::after { visibility: visible; animation: blink 1s linear infinite; }
        .bar { position: fixed; top: 0; left: 0; z-index: 10; margin: 0; width: 300px; line-height: 60px; text-align: center; }`,
        `<div class="page"><p id="pinned" class="bar" style="background: #fff; color: #333">Contact us</p></div>
        <div class="page paper"><p id="spun" style="color: #ccc; padding-top: 36px; text-align: center">Contact us</p></div>
        <div class="page paper shown"><p id="blinks" style="color: #ccc; padding-top: 36px; text-align: center">Contact us</p></div>`
      )
    ).resolves.toStrictEqual({
      blinks: "review",
      pinned: "pass",
      spun: FAILS,
    });
  });

  it("asks about text under the solid end of a fade, where nobody sees it (finanzero.com.br)", async () => {
    await expect(
      verdicts(
        `.card { position: relative; width: 300px; height: 160px; background: #f6f6f6; }
        .card::after { content: ""; position: absolute; inset: 0; z-index: 1; background: linear-gradient(to top, #fff 50%, rgba(255, 255, 255, 0) 100%); }
        .card > p { position: absolute; margin: 0; color: #05bcb4; }`,
        `<div class="card"><p id="gone" style="top: 110px">Read the story</p></div>
        <div class="card"><p id="faded" style="top: 20px">Read the story</p></div>`
      )
    ).resolves.toStrictEqual({ faded: "certain", gone: "review" });
  });

  it("keeps a failure that scrolls out from under the solid end of a fade", async () => {
    await expect(
      verdicts(
        `.shell { position: relative; width: 300px; background: #f6f6f6; }
        .shell::after, .held::after { content: ""; position: absolute; inset: auto 0 0; height: 60px; background: linear-gradient(to top, #fff 60%, transparent); }
        .list { height: 140px; overflow: auto; }
        .held::after { position: fixed; }
        .strays { overflow: visible; height: auto; }
        .strays .list::after { content: ""; position: absolute; inset: auto 0 0; height: 60px; background: linear-gradient(to top, #fff 60%, transparent); }
        .bare::after { content: none; }
        p { margin: 0; color: #05bcb4; line-height: 24px; }`,
        `<div class="shell"><div class="list">${"<p>Read the story</p>".repeat(5)}<p id="inside">Read the story</p>${"<p>Read the story</p>".repeat(6)}</div></div>
        <div class="shell bare strays"><div class="list">${"<p>Read the story</p>".repeat(5)}<p id="outside">Read the story</p>${"<p>Read the story</p>".repeat(6)}</div></div>
        <div class="held" style="background: #f6f6f6"><p id="under">Read the story</p></div>`
      )
    ).resolves.toStrictEqual({
      inside: "certain",
      outside: "certain",
      under: "certain",
    });
  });

  it("asks about a hidden loader that a custom property or a new position can show", async () => {
    await expect(
      verdicts(
        `@property --shown { syntax: "<number>"; inherits: true; initial-value: 0; }
        @keyframes show { to { --shown: 1; } }
        @keyframes turn { to { --shown: 1; transform: rotate(360deg); } }
        @keyframes place { to { position: relative; } }
        @media print { @keyframes turn { to { transform: rotate(90deg); } } }
        @property --angle { syntax: "<angle>"; inherits: false; initial-value: 0deg; }
        @keyframes glow { to { --angle: 360deg; } }
        .page { position: relative; width: 300px; }
        .page::after { content: ""; position: absolute; inset: 0; z-index: 9; background: #155dfc; opacity: var(--shown); animation: show 60s steps(2, jump-none) infinite; }
        .turns::after { animation-name: turn; }
        .cut::after { height: 40px; opacity: 1; clip: rect(0, 0, 0, 0); animation-name: place; }
        .glows::after { opacity: 0; background: conic-gradient(from var(--angle), #f00, #00f, #f00); animation-name: glow; }
        p { color: #333; }`,
        `<div class="page paper"><p id="variable">Contact us</p></div>
        <div class="page glows"><p id="glowing">Contact us</p></div>
        <div class="page paper turns"><p id="mixed">Contact us</p></div>
        <div class="page paper cut"><p id="placed">Contact us</p></div>`
      )
    ).resolves.toStrictEqual({
      glowing: "pass",
      mixed: "review",
      placed: "review",
      variable: "review",
    });
  });

  it("passes a menu link beside a button that draws a turned arrow, as on sassyclassy.de", async () => {
    await expect(
      verdicts(
        `.row { position: relative; display: flex; align-items: center; width: max-content; padding: 0 30px; background: #fff; }
        .row a { position: relative; z-index: 1; padding: 12px 0; color: #211c15; font: 500 13px/14px Arial; }
        button { display: flex; align-items: center; width: 24px; height: 24px; margin: 0 -24px 0 4px; padding: 0 0 0 3px; border: 0; background: none; }
        button::before { content: ""; position: absolute; inset: 0; }
        button::after { content: ""; width: 6px; height: 6px; margin-top: 2px; border: solid #211c15; border-width: 0 1px 1px 0; opacity: 0.7; transform: rotate(45deg); }
        .big button::after { transform: rotate(45deg) scale(6); }
        .pulled button::after { margin-left: -30px; }`,
        `${menuRow("beside", "")}${menuRow("big", "big")}${menuRow("pulled", "pulled")}`
      )
    ).resolves.toStrictEqual({
      beside: PROVEN,
      big: "review",
      pulled: "review",
    });
  });

  it("asks about text under a bar that a hidden line, a blur or a float moves out of a button", async () => {
    await expect(
      verdicts(
        `.page { position: relative; width: 300px; margin-bottom: 40px; }
        .page p { position: relative; z-index: 3; margin: 0; padding-top: 4px; font: 16px/20px Arial; color: #222; }
        button { display: block; width: 30px; height: 20px; padding: 0; border: 0; background: none; font: 14px/20px Arial; }
        button::before { content: ""; position: absolute; inset: -30px; pointer-events: none; }
        button::after { content: ""; display: block; width: 30px; height: 16px; background: #111; }
        .kept button { white-space: pre-wrap; }
        .glow button { filter: blur(12px); }`,
        `${barAbove("inside")}${barAbove("space", "&nbsp;")}${barAbove("kept", "\n\n")}${barAbove("glow")}`
      )
    ).resolves.toStrictEqual({
      glow: "review",
      inside: PROVEN,
      kept: "review",
      space: "review",
    });
  });
});
