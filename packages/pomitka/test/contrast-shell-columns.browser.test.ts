import { afterEach, describe, expect, it, vi } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, REPLAYS } from "./helpers";
import { settle } from "./settle";

const FLOOR = "#0b0f0c";

const picture = (left: string, right: string): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 400;
  canvas.height = 300;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    paint.fillStyle = left;
    paint.fillRect(0, 0, 200, 300);
    paint.fillStyle = right;
    paint.fillRect(200, 0, 200, 300);
  }

  return canvas.toDataURL("image/png");
};

const plate = (color: string, more = ""): string =>
  `<div style="position: absolute; inset: 0; background: ${color}; ${more}"></div>`;

const link = (top: number, expects: string): string =>
  `<a href="#p${top}" style="position: absolute; left: 12px; top: ${top}px; font: 14px/20px Arial; color: #9ea3a2" ${expects}>Checkbox</a>`;

const column = (art: string, expects: string): string => `
  <main style="position: relative; height: 1600px; background: ${FLOOR}">
    <div style="position: absolute; left: 0; top: 0; width: 400px; height: 300px; overflow: hidden">${art}</div>
    <aside style="position: sticky; top: 0; width: 180px; height: 200px; overflow-y: auto">
      <div style="position: relative; height: 700px">${link(20, expects)}${link(500, expects)}</div>
    </aside>
  </main>`;

const art = (left: string, right: string, style = ""): string =>
  `<img alt="" src="${picture(left, right)}" style="position: absolute; left: 0; top: 0; width: 400px; height: 300px; ${style}">`;

const PASSES = 'data-expect="" data-expect-webkit="contrast:review"';

const PLAIN = 'data-expect=""';

const ASKS = 'data-expect="contrast:review"';

const BLUR = "blur(8px)";

const page = (side: string, expects: string): string => `
  <header style="position: fixed; left: 0; top: 0; width: 400px; height: 57px; z-index: 5; background: rgba(255, 255, 255, 0.8); -webkit-backdrop-filter: ${BLUR}; backdrop-filter: ${BLUR}">
    <button type="button" style="position: absolute; left: 250px; top: 18px; margin: 0; padding: 0; border: 0; background: none; font: 13px/20px Arial; color: #576375" ${expects}>Search</button>
  </header>
  <main style="display: flex; height: 1600px; background: #fff"><div style="flex: none; width: 200px"></div>${side}</main>`;

const side = (style: string, inside = ""): string =>
  `<nav style="position: sticky; top: 57px; box-sizing: border-box; width: 200px; height: 400px; margin-top: 57px; ${style}"><div style="height: 900px">${inside}</div></nav>`;

const code = (inner: string, expects: string): string => `
  <div style="box-sizing: border-box; width: 300px; border: 1px solid #c6c6cd; background: #fff">
    <div style="${inner}">
      <pre style="width: 700px; margin: 0; overflow: auto; font: 14px/20px monospace"><span style="color: #6b6b6b" ${expects}>navigation</span></pre>
    </div>
  </div>`;

const DARK = '<div style="height: 100%; background: #111"></div>';

const FADE =
  "height: 100px; background: #fff; pointer-events: none; -webkit-mask-image: linear-gradient(rgb(0 0 0 / 0.6), #000); mask-image: linear-gradient(rgb(0 0 0 / 0.6), #000)";

const rows = (asked: readonly number[]): string =>
  Array.from({ length: 20 }, (_row, at) => {
    const expects = asked.includes(at) ? ASKS : 'data-expect=""';

    return `<li style="height: 30px"><a href="#r${at}" style="font: 14px/30px Arial; color: #333" ${expects}>Drawer</a></li>`;
  }).join("");

const listed = (fade: string, asked: readonly number[] = []): string => `
  <div style="position: sticky; top: 0; width: 200px; height: 300px; overflow-y: auto">
    <div style="position: relative; background: #fff">
      <ul style="margin: 0; padding: 0; list-style: none">${rows(asked)}</ul>
      <div style="${FADE}; ${fade}"></div>
    </div>
  </div>
  <div style="height: 1500px"></div>`;

const found = (running: Engine | null): string[] =>
  [...(running?.issues.values() ?? [])]
    .map(({ el, tier }) => `${el.id}:${tier}`)
    .toSorted();

const scrollBy = async (el: Element | null, top: number): Promise<void> => {
  el?.scrollTo(0, top);

  await new Promise((resolve) => {
    requestAnimationFrame(resolve);
  });
};

describe("text in the columns and bars of a docs page", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
    window.scrollTo(0, 0);
  });

  it.each([
    [
      "passes a menu over a faint picture (reka-ui.com)",
      column(art("rgba(20, 90, 70, 0.08)", "rgba(255, 255, 255, 0.1)"), PASSES),
    ],
    [
      "passes code whose own box is cut before the border of its card (cloudscape.design)",
      code("overflow-x: auto", PLAIN),
    ],
    [
      "passes a menu over the dark half of a picture",
      column(art("rgb(10, 10, 10)", "rgb(255, 255, 255)"), PASSES),
    ],
    [
      "passes a menu over a dark picture drawn at half strength",
      column(art("rgb(10, 10, 10)", "rgb(10, 10, 10)", "opacity: 0.5"), PASSES),
    ],
    [
      "asks about a menu over a light picture",
      column(art("rgb(255, 255, 255)", "rgb(255, 255, 255)"), ASKS),
    ],
    [
      "asks about a menu over a picture with a filter",
      column(
        art("rgb(10, 10, 10)", "rgb(10, 10, 10)", "filter: invert(1)"),
        ASKS
      ),
    ],
    [
      "asks about a menu over a picture in a box with a filter",
      column(
        `<div style="filter: invert(1)">${art("rgb(10, 10, 10)", "rgb(10, 10, 10)")}</div>`,
        ASKS
      ),
    ],
    [
      "asks about a menu over a mirrored picture",
      column(
        `<div style="position: absolute; inset: 0; transform: scaleX(-1)">${art("rgb(10, 10, 10)", "rgb(255, 255, 255)")}</div>`,
        ASKS
      ),
    ],
  ])("%s", async (_name, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    [
      "passes a menu under the fade at the bottom of its column (daisyui.com)",
      listed("position: sticky; bottom: 0"),
    ],
    [
      "asks about the rows under a fade that scrolls with them",
      listed(
        "position: absolute; left: 0; right: 0; top: 210px; height: 90px",
        [7, 8, 9]
      ),
    ],
  ])("%s", async (_name, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    const top = mismatches(engine, "aa");

    await scrollBy(document.querySelector("body > div"), 180.5);
    await settle(engine);

    expect([top, mismatches(engine, "aa")]).toStrictEqual([[], []]);
  });

  it.each([
    [
      "passes a link past the slides a carousel clips (shoelace.style)",
      210,
      "",
    ],
    ["asks about a link over the slide in view", 40, "contrast:review"],
  ])("%s", async (_name, left, expects) => {
    document.body.innerHTML = `
      <main style="position: relative; height: 400px; background: #fff">
        <div class="slides" style="position: absolute; left: 0; top: 0; width: 200px; height: 120px">${[
          0, 1,
        ]
          .map(
            () =>
              `<img alt="" src="${picture("#111", "#eee")}" style="display: block; width: 200px; height: 120px">`
          )
          .join("")}</div>
        <a href="#1" style="position: absolute; left: ${left}px; top: 40px; font: 14px/20px Arial; color: #555" data-expect="${expects}" data-expect-webkit="${expects}">Scroll hint</a>
      </main>`;

    document
      .querySelector(".slides")
      ?.attachShadow({ mode: "open" })
      .append(
        document
          .createRange()
          .createContextualFragment(
            '<div style="display: grid; grid-auto-flow: column; grid-auto-columns: 100%; height: 120px; overflow: auto hidden"><slot></slot></div>'
          )
      );

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    [
      "keeps a pulsing badge in one sticky box away from the menu in another (webawesome.com)",
      "to { box-shadow: 0 0 0 8px transparent; }",
      "",
    ],
    [
      "asks about a menu a sliding badge can reach",
      "to { transform: translateX(-160px); }",
      "contrast:review",
    ],
  ])("%s", async (_name, frame, expects) => {
    document.body.innerHTML = `
      <style>@keyframes nudge { from { box-shadow: 0 0 0 0 #c94; } ${frame} } .badge { animation: nudge 1.5s infinite; }</style>
      <main style="display: flex; height: 1600px; background: #fff">
        <nav style="position: sticky; top: 0; z-index: 4; flex: none; width: 150px; height: 300px"><div style="height: 100%; overflow: auto"><div style="height: 900px"><a href="#1" style="font: 14px/20px Arial; color: #555" data-expect="${expects}">Installation</a></div></div></nav>
        <div style="flex: 1"><div style="position: sticky; top: 0; height: 200px; background: #111"><span class="badge" style="position: absolute; left: 40px; top: 0; width: 60px; height: 20px; background: #06c"></span></div></div>
      </main>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("skips a label its component hides while it loads (webawesome.com)", async () => {
    document.body.innerHTML =
      '<div class="host" style="background: #fff; color: #222">Save</div><div class="host" style="background: #fff; color: #222">Send</div>';

    for (const [at, host] of [
      ...document.querySelectorAll(".host"),
    ].entries()) {
      host
        .attachShadow({ mode: "open" })
        .append(
          document
            .createRange()
            .createContextualFragment(
              `<div style="background: #0071ec; color: #6ab0ff"><slot style="display: block; opacity: ${at}"></slot></div>`
            )
        );
    }

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(
      [...engine.issues.values()].map(
        ({ el, tier }) => `${el.textContent}:${tier}`
      )
    ).toStrictEqual(["Send:certain"]);
  });

  it.each([
    [
      "at the end of a grid",
      "display: grid",
      "align-self: end; margin-bottom: 40px",
      "",
    ],
    [
      "in the second row of a grid",
      "display: grid",
      "",
      '<div style="height: 300px"></div>',
    ],
    [
      "under the padding of its section",
      "box-sizing: border-box; padding-top: 320px",
      "",
      "",
    ],
    [
      "below the margin of a paragraph inside the block before it",
      "",
      "",
      '<div><p style="height: 100px; margin: 0 0 220px"></p></div>',
    ],
    [
      "below a margin in a flex row",
      "display: flex; align-items: flex-start",
      "margin-top: 320px",
      "",
    ],
  ])(
    "judges a sticky caption %s on the banner it rests on (nerogiardini.it)",
    async (_name, wrap, place, before) => {
      document.body.innerHTML = `
        <div style="background: #fff; height: 2600px">
          <section style="position: relative; height: 600px; ${wrap}">
            ${before}
            <div style="position: absolute; inset: 300px 0 0; background: #111"></div>
            <div style="position: sticky; top: 40px; height: 40px; ${place}"><p style="margin: 0; font: 16px/24px Arial; color: #fff">Borse Donna</p><p style="margin: 0; font: 16px/24px Arial; color: #444">Acquista</p></div>
          </section>
        </div>`;

      engine = await audit("aa", [contrast]);

      const verdicts: string[][] = [];

      for (const top of [0, 380, 1400]) {
        window.scrollTo(0, top);
        // eslint-disable-next-line no-await-in-loop
        await settle(engine);

        verdicts.push(
          [...engine.issues.values()].map(
            ({ el, tier }) => `${el.textContent}:${tier}`
          )
        );
      }

      window.scrollTo(0, 0);

      const want = REPLAYS
        ? ["Acquista:certain"]
        : ["Borse Donna:review", "Acquista:review"];

      expect(verdicts).toStrictEqual([want, want, want]);
    }
  );

  it.each([
    [
      "a block of fixed height that keeps a margin inside",
      "position: relative",
      '<div style="height: 200px"><p style="height: 24px; margin: 0 0 48px"></p></div>',
    ],
    [
      "a clearfix row that ends in a paragraph",
      "position: relative",
      '<style>.row::after { content: ""; display: table; }</style><div class="row"><p style="height: 152px; margin: 0 0 48px"></p></div>',
    ],
    [
      "a block that its last child fills",
      "position: relative",
      '<div style="height: 200px"><p style="height: 100%; margin: 0 0 48px"></p></div>',
    ],
    [
      "a list whose last paragraph has a margin",
      "position: relative",
      '<ul style="margin: 0"><li><p style="height: 140px; margin: 0 0 60px"></p></li></ul>',
    ],
    [
      "a header whose floats hang out",
      "position: relative",
      '<div><div style="float: left; width: 90px; height: 200px"></div></div>',
      "0; clear: both",
    ],
    [
      "a column on the flex line above",
      "position: relative; display: flex; flex-wrap: wrap; align-content: flex-start; align-items: flex-start",
      '<div style="flex: 0 0 50%; height: 200px"></div>',
      "0; flex: 0 0 50%; margin-left: 50%",
    ],
    [
      "the padding of its own scroller, held below it",
      "position: relative; box-sizing: border-box; height: 400px; padding-top: 100px; overflow: auto",
      "",
      "100px",
    ],
    [
      "nothing, held below the top from the start",
      "position: relative",
      "",
      "200px",
    ],
    [
      "the padding of its own scroller",
      "position: relative; box-sizing: border-box; height: 400px; padding-top: 200px; overflow: auto",
      "",
    ],
  ])(
    "never passes a failing sticky caption after %s, wherever the check starts",
    async (_name, wrap, before, top = "0") => {
      document.body.innerHTML = `
        <div style="background: #fff; height: 3000px">
          <section style="height: 1400px; ${wrap}">
            <div style="position: absolute; inset: 180px 0 auto; height: 65px; background: #111"></div>
            ${before}
            <div style="position: sticky; top: ${top}"><p style="margin: 0; font: 16px/24px Arial; color: #444">Acquista</p></div>
            <div style="height: 1000px"></div>
          </section>
        </div>`;

      const caught: boolean[] = [];

      for (const y of [0, 700]) {
        window.scrollTo(0, y);
        document.querySelector("section")?.scrollTo(0, y);
        // eslint-disable-next-line no-await-in-loop
        engine = await audit("aa", [contrast]);
        // eslint-disable-next-line no-await-in-loop
        await settle(engine);

        caught.push(
          [...engine.issues.values()].some(
            ({ el }) => el.textContent === "Acquista"
          )
        );

        engine.stop();
      }

      window.scrollTo(0, 0);

      expect(caught).toStrictEqual([true, true]);
    }
  );

  it("judges a sticky header cell where its table holds it from the start", async () => {
    document.body.innerHTML = `
      <div style="position: absolute; inset: 64px 0 auto; height: 30px; background: #111"></div>
      <table style="position: relative; border-spacing: 0; font: 16px/24px Arial">
        <thead><tr><th style="position: sticky; top: 64px; padding: 0; color: #444">Price</th></tr></thead>
        <tbody><tr><td style="height: 2000px"></td></tr></tbody>
      </table>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(
      [...engine.issues.values()].map(({ el }) => el.textContent)
    ).toStrictEqual(["Price"]);
  });

  it("never fails white text on a band below a float that hangs out of the block before it", async () => {
    document.body.innerHTML = `
      <section style="position: relative; height: 1300px; font: 16px/24px Arial">
        <div style="position: absolute; inset: 221px 0 auto; height: 54px; background: #111"></div>
        <div><div style="height: 200px"></div><a style="float: left">x</a></div>
        <div style="position: sticky; top: 0; clear: both"><p style="margin: 0; color: #fff">White</p></div>
      </section>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(
      [...engine.issues.values()].filter(({ tier }) => tier === "certain")
    ).toStrictEqual([]);
  });

  it("lays a label its component slots over a colored plate above that plate (thuiskompas.nl)", async () => {
    const buttons = {
      dark: [plate("#111"), ""],
      faded: [plate("#111", "width: 40px"), ""],
      striped: [plate("#111"), plate("#fff", "width: 40px")],
      teal: [plate("#03a0ab"), ""],
    };

    document.body.replaceChildren(
      ...Object.entries(buttons).map(([name, [under = "", over = ""]]) => {
        const host = document.createElement("div");

        host.style.cssText =
          "width: 200px; margin: 20px; background: #fff; font: 600 16px/24px Arial";

        host.textContent = name;

        host
          .attachShadow({ mode: "open" })
          .append(
            document
              .createRange()
              .createContextualFragment(
                `<a href="#x" style="position: relative; display: block; color: #fff">${under}<div style="position: relative"><slot></slot></div>${over}</a>`
              )
          );

        return host;
      })
    );

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(
      [...engine.issues.values()].map(
        ({ data, el, tier }) =>
          `${el.textContent}:${tier}${tier === "certain" ? ` ${data?.ratio}` : ""}`
      )
    ).toStrictEqual(["faded:review", "striped:review", "teal:certain 3.17"]);
  });

  it("does not let a closed code sample cover the text after it, and checks it once open (element-plus.org)", async () => {
    document.body.innerHTML = `
      <style>
        details::details-content { content-visibility: auto; height: 0; overflow: hidden; }
        details[open]::details-content { height: auto; }
      </style>
      <main style="background: #fff; font: 14px/20px Arial">
        <details><summary>Show code</summary>
          <div style="position: relative; height: 200px; background: #f5f7fa"><p id="code" style="position: relative; z-index: 1; margin: 0; color: #ccc">function sanitize(url) of the page</p></div>
        </details>
        <p style="margin: 0"><a id="link" href="#1" style="position: relative; color: #949494">a pale link here</a></p>
      </main>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    const closed = found(engine);

    document.querySelector("details")?.setAttribute("open", "");

    await vi.waitUntil(
      () =>
        (document.querySelector("#link")?.getBoundingClientRect().top ?? 0) >
        200
    );

    await settle(engine);

    expect([closed, found(engine)]).toStrictEqual([
      ["link:certain"],
      ["code:certain", "link:certain"],
    ]);
  });

  it("keeps its answer while the menu and the page scroll", async () => {
    document.body.innerHTML = column(
      art("rgb(10, 10, 10)", "rgb(255, 255, 255)"),
      PASSES
    );

    engine = await audit("aa", [contrast]);
    await settle(engine);
    await scrollBy(document.querySelector("aside"), 450.5);
    await settle(engine);

    const deep = mismatches(engine, "aa");

    window.scrollTo(0, 700);
    await scrollBy(document.querySelector("aside"), 0);
    await settle(engine);

    expect([deep, mismatches(engine, "aa")]).toStrictEqual([[], []]);
  });

  it.each([
    [
      "passes a glass bar above a sticky column that starts at its edge (mui.com)",
      page(side("overflow: auto", DARK), PASSES),
    ],
    [
      "asks about a glass bar above a sticky column that slides under it",
      page(side("top: 20px; overflow: auto", DARK), ASKS),
    ],
    [
      "asks about a glass bar above a column whose content sticks out",
      page(
        side(
          "",
          '<div style="position: relative; top: -40px; height: 300px; background: #111"></div>'
        ),
        ASKS
      ),
    ],
  ])("%s", async (_name, html) => {
    document.body.style.margin = "0";
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);
    document.body.style.margin = "";

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
