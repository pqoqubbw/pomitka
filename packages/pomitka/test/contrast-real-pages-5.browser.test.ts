import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import { placeholderContrast } from "../src/rules/placeholder";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";
import { settle } from "./settle";

const FAILS = 'data-expect="contrast:certain"';

const FAILS_IN_REPLAY = `${FAILS} data-expect-webkit="contrast:review"`;

const PASSES = 'data-expect=""';

const PASSES_IN_REPLAY = `${PASSES} data-expect-webkit="contrast:review"`;

const UNSURE = 'data-expect="contrast:review"';

const TYPE = "margin: 0; font: 14px/20px Arial";

const FOLDED_NAV = `
  <style>
    .fold { position: sticky; top: 0; z-index: 2; height: 60px; }
    .fold div { height: 50px; background: #fff; }
    .fold ul { display: flex; flex-wrap: wrap; width: 150px; height: 50px; margin: 0; padding: 0; overflow: hidden; list-style: none; }
    .fold a { display: block; position: relative; width: 100px; height: 50px; color: #666; }
    .fold span { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); }
  </style>
  <div class="fold"><div><ul>
    <li><a href="#home"><span style="${TYPE}">Home</span></a></li>
    <li><a href="#society"><span style="${TYPE}" ${PASSES}>Society</span></a></li>
  </ul></div></div>
  <section style="height: 300px; background: #e77b12"></section>
  <div style="height: 3000px"></div>`;

const FIELD_FAILS = 'data-expect="placeholder-contrast:certain"';

const fieldIn = (wrapper: string, shape: string): string => `
  <style>.field { box-sizing: border-box; width: 300px; height: 34px; padding: 4px 16px; border: 1px solid #555; background: #fff; font: 16px/24px Arial; } .field::placeholder { color: #999; opacity: 1; }</style>
  <div style="position: relative; padding: 20px; background: #fff; ${wrapper}">
    <div style="position: absolute; top: 0; left: 0; width: 150px; height: 60px; background: #333"></div>
    <form style="display: flex; position: relative; flex-direction: column; margin: 0">
      <input class="field" style="${shape}" aria-label="Search" placeholder="Search" ${FIELD_FAILS}>
      <p style="${TYPE}; width: 300px">Search the store</p>
    </form>
  </div>`;

const card = (shade: string, verdict: string): string => `
  <style>.card::before { content: ""; position: absolute; inset: 0; z-index: 1; background: linear-gradient(transparent, ${shade}); }</style>
  <div style="position: relative; overflow: hidden; width: 380px; height: 210px; border-radius: 8px">
    <a class="card" href="#recipe">
      <div style="position: relative; height: 210px; background: #fff"></div>
      <div style="position: absolute; right: 0; bottom: 0; left: 0; z-index: 1; padding: 16px">
        <h3 style="margin: 0; font: 700 18px/24px Arial; color: #fff" ${verdict}>Cooked once, eaten twice</h3>
      </div>
    </a>
  </div>`;

const arrow = (margin: string, verdict: string): string => `
  <style>.arrow::before { content: ""; display: inline-block; box-sizing: border-box; width: 10px; height: 10px; border: 5px solid transparent; border-top-color: #000; margin: ${margin}; }</style>
  <div style="width: 60px; background: #fff"><span class="arrow" style="${TYPE}; color: #000" ${verdict}>Stock Status</span></div>`;

const footer = (
  { line = "", wide = "" }: { line?: string; wide?: string },
  color: string,
  verdict: string
): string => `
  <style>
    .grid { display: grid; grid-template: "logo menu" 35px "border border" 1px "copy copy" 20px / 120px 1fr; gap: 20px; width: 800px; padding: 30px 0; background: #fff; }
    .grid::before { content: ""; grid-area: border; align-self: center; width: 100%; height: 1px; background: #000; ${line} }
  </style>
  <footer class="grid">
    <i style="${wide}"></i>
    <p style="${TYPE}; grid-area: menu; color: ${color}" ${verdict}>About us</p>
  </footer>`;

const WIDE = "grid-area: 3 / 1 / 4 / -1; height: 5px";

const BACKWARDS = "grid-area: -8 / 1 / -7 / -1; height: 5px";

const filled = (color: string, verdict: string): string => `
  <div style="background: #fff"><span style="${TYPE}; color: ${color}; background: linear-gradient(90deg, #000, #111); background-clip: text; -webkit-background-clip: text" ${verdict}>Shop our bestsellers</span></div>`;

const price = (line: string, color: string, verdict: string): string => `
  <style>.price { position: relative; display: inline-block; } .price::after { content: ""; position: absolute; top: 50%; left: 0; width: 100%; ${line} }</style>
  <div style="background: #fff"><span class="price" style="${TYPE}; color: ${color}" ${verdict}>29.90 EUR</span></div>`;

const crossedBy = (background: string): string =>
  `top: 0; height: 100%; background: ${background}`;

const drawnLines = (inside: string, more = "no-repeat"): string =>
  crossedBy(
    `url("data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28">${inside}</svg>`
    ).replaceAll("'", "%27")}") ${more}`
  );

const CROSS_LINES =
  '<line x1="0" y1="0" x2="28" y2="28" stroke="#444"/><path d="M28 0L0 28" stroke="#444" stroke-width="0.5"/>';

const ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Crect width='24' height='24'/%3E%3C/svg%3E";

const preloaded = (box: string, verdict: string): string => `
  <style>
    .page::after { content: "loading" url("${ICON}"); position: absolute; top: 20px; left: 20px; color: #fff; ${box} }
    .badge i { position: absolute; inset: 0; background: linear-gradient(90deg, #fd0, #fe4 60%, #000); }
  </style>
  <div class="page" style="position: relative; background: #000">
    <div class="badge" style="position: relative; width: 300px; height: 60px"><i></i><span style="${TYPE}; position: relative; color: #000" ${verdict}>Selling fast</span></div>
  </div>`;

const flipCard = (
  turn: string,
  front: string,
  back: string,
  side = ""
): string => `
  <style>@keyframes spin { to { transform: rotateY(360deg); } }</style>
  <style>
    .scene { position: relative; width: 200px; height: 120px; perspective: 1000px; }
    .flip { position: relative; width: 200px; height: 120px; transform-style: preserve-3d; transform: ${turn}; }
    .side { position: absolute; inset: 0; backface-visibility: hidden; background: #fff; ${side} }
    .back { z-index: 2; background: #222; transform: rotateY(180deg); }
  </style>
  <div class="scene"><div class="flip">
    <div class="side"><p style="${TYPE}; color: #aaa" ${front}>Night vision</p></div>
    <div class="side back"><p style="${TYPE}; color: #333" ${back}>Range 300 m</p></div>
  </div></div>`;

const installments = (
  {
    area = "1 / before / span 2",
    names = "",
  }: { area?: string; names?: string },
  color: string,
  verdict: string
): string => `
  <style>
    .terms { display: grid; grid-template: "before first" "before second" / 16px ${names} 1fr; gap: 2px 5px; width: 160px; background: #fff; }
    .terms::before { content: ""; grid-area: ${area}; background: linear-gradient(#000, #333); }
  </style>
  <div class="terms">
    <p style="${TYPE}; grid-area: first; color: ${color}" ${verdict}>10x no fee</p>
    <p style="${TYPE}; grid-area: second; color: ${color}" ${verdict}>21x with fee</p>
  </div>`;

const PANEL = `
  <ul style="position: absolute; top: 0; right: 0; z-index: 10; width: 100%; height: 100%; margin: 0; padding: 0; overflow: hidden auto; background: #fff; transform: translateX(100%)">
    <li style="${TYPE}; padding: 8px; background: #fff; color: #222" ${PASSES}>Back</li>
  </ul>`;

const DRAWERS = `
  <header style="position: fixed; top: 0; left: 0; z-index: 20; width: 600px; height: 0">
    <div style="position: relative; overflow: hidden auto; box-sizing: border-box; width: 300px; height: 200px; border: 1px solid #ddd; background: #fff">
      ${PANEL}${PANEL}${PANEL}
    </div>
  </header>`;

const shelf = (verdict: string): string => `
  <div style="position: fixed; top: 0; left: 0; z-index: 9; display: flex; flex-direction: column; width: 100%; height: 100%; translate: 100%">
    <div style="padding: 8px; background: #111"><a href="#new" style="${TYPE}; color: #fff" ${verdict}>New in</a></div>
    <div style="flex-grow: 1; overflow: hidden auto; padding: 8px; background: #fff"><a href="#all" style="${TYPE}; color: #222" ${verdict}>All fabrics</a></div>
  </div>`;

const shelves = (
  verdict: string,
  { head = "will-change: transform", panel = "translate: 100%" } = {}
): string => `
  <header style="position: fixed; top: 0; left: 0; z-index: 20; width: 100%; height: 40px; background: #111; ${head}">
    <div style="position: fixed; top: 0; left: 0; z-index: 10; display: flex; flex-direction: column; width: 100%; height: 400px; background: #fff; ${panel}">
      <ul style="overflow: hidden auto; margin: 0; padding: 16px"><li>${shelf(verdict)}</li><li>${shelf(PASSES)}</li><li>${shelf(PASSES)}</li></ul>
    </div>
  </header>`;

const CASES: Readonly<Record<string, readonly [name: string, html: string][]>> =
  {
    "aek365.org": [
      [
        "keeps quiet about menu labels parked far off the page",
        `<style>.item::after { content: ""; position: absolute; inset: 0; background: conic-gradient(#fff, #000); }</style>
        <div style="position: relative; height: 40px; background: #fff"><div style="position: absolute; top: 0; left: -9999px"><span class="item" style="${TYPE}; position: relative; color: #000" ${PASSES}>Opinions</span></div></div>`,
      ],
    ],
    "bt.dk": [
      [
        "reads a headline as tall as the screen",
        `<div style="position: relative; z-index: 0; width: 1200px; height: 300px"><div style="position: absolute; inset: 0; z-index: -1; background: #212121"></div><h1 style="margin: 0; font: 700 250px/260px Arial; color: #fff" ${PASSES_IN_REPLAY}>All gone</h1></div>`,
      ],
    ],
    "cookidoo.de": [
      ["reads a shade from an inline link", card("#000", PASSES_IN_REPLAY)],
      ["fails a title on a pale shade", card("rgba(0, 0, 0, 0.2)", FAILS)],
    ],
    "driessenstoffen.nl": [
      [
        "keeps quiet about stacked drawers under a header ready to move",
        shelves(PASSES),
      ],
      [
        "asks about drawers under a header that has moved",
        shelves(UNSURE, { head: "transform: translateX(1px)" }),
      ],
      [
        "asks about a panel laid out past the edge under such a header",
        shelves(UNSURE, { panel: "left: 100%; translate: 20px" }),
      ],
      [
        "asks about a slide past the edge of such a header",
        shelves(UNSURE, { panel: "position: absolute; translate: 100%" }),
      ],
    ],
    "meyson.fr": [
      [
        "reads a line drawn across an old price as a strikethrough",
        price("height: 1px; background: #000", "#444", PASSES_IN_REPLAY),
      ],
      [
        "reads a line drawn with a gradient the same way (sskamo.co.jp)",
        price(
          "height: 100%; top: 0; background: linear-gradient(rgba(0, 0, 0, 0) 47%, gray 47%, gray 52%, rgba(0, 0, 0, 0) 52%)",
          "#444",
          PASSES_IN_REPLAY
        ),
      ],
      [
        "asks about a gradient bar as thick as the digits",
        price(
          "height: 100%; top: 0; background: linear-gradient(rgba(0, 0, 0, 0) 30%, gray 30%, gray 70%, rgba(0, 0, 0, 0) 70%)",
          "#444",
          UNSURE
        ),
      ],
      [
        "reads a slanted line the same way",
        price(
          "height: 2px; background: #e00; transform: rotate(-10deg)",
          "#444",
          PASSES_IN_REPLAY
        ),
      ],
      [
        "reads a line drawn from corner to corner with a gradient",
        price(
          crossedBy(
            "linear-gradient(to top right, transparent calc(50% - 1px), #444, transparent calc(50% + 1px))"
          ),
          "#444",
          PASSES_IN_REPLAY
        ),
      ],
      [
        "reads a cross drawn with two gradients",
        price(
          crossedBy(
            "linear-gradient(to top right, transparent calc(50% - 1px), #444, transparent calc(50% + 1px)), linear-gradient(to bottom right, transparent calc(50% - 1px), #444, transparent calc(50% + 1px))"
          ),
          "#444",
          PASSES_IN_REPLAY
        ),
      ],
      [
        "asks about two gradient lines that touch and form a bar",
        price(
          crossedBy(
            "linear-gradient(transparent 5px, #444 5px, #444 7px, transparent 7px), linear-gradient(transparent 7px, #444 7px, #444 9px, transparent 9px)"
          ),
          "#444",
          UNSURE
        ),
      ],
      [
        "asks about a slanted gradient bar as thick as the digits",
        price(
          crossedBy(
            "linear-gradient(to top right, transparent 35%, #444 35%, #444 65%, transparent 65%)"
          ),
          "#444",
          UNSURE
        ),
      ],
      [
        "asks about a slanted line repeated across the price",
        price(
          crossedBy(
            "linear-gradient(to top right, transparent calc(50% - 1px), #444, transparent calc(50% + 1px)) 0 0 / 6px 6px"
          ),
          "#444",
          UNSURE
        ),
      ],
      [
        "reads a cross drawn with an SVG background (dasha.ro)",
        price(
          drawnLines(CROSS_LINES, "0 0 / 100% 100% no-repeat"),
          "#444",
          PASSES_IN_REPLAY
        ),
      ],
      [
        "asks about a filled triangle whose numbers share their dots",
        price(
          drawnLines(
            '<path d="M.5.5 27.5.5 27.5 27.5"/>',
            "0 0 / 100% 100% no-repeat"
          ),
          "#444",
          UNSURE
        ),
      ],
      [
        "asks about thick lines in an SVG background",
        price(
          drawnLines(
            '<line x1="0" y1="14" x2="28" y2="14" stroke="#444" stroke-width="12"/>',
            "0 0 / 100% 100% no-repeat"
          ),
          "#444",
          UNSURE
        ),
      ],
      [
        "asks about an SVG background that holds a box too",
        price(
          drawnLines(
            `<rect width="28" height="28" fill="#555"/>${CROSS_LINES}`,
            "0 0 / 100% 100% no-repeat"
          ),
          "#444",
          UNSURE
        ),
      ],
      [
        "still fails a pale size under an SVG cross",
        price(
          drawnLines(CROSS_LINES, "0 0 / 100% 100% no-repeat"),
          "#999",
          FAILS_IN_REPLAY
        ),
      ],
      [
        "still fails a pale old price",
        price("height: 1px; background: #999", "#999", FAILS_IN_REPLAY),
      ],
      [
        "asks about a line stretched into a bar",
        price(
          "height: 2px; background: #444; transform: scaleY(8)",
          "#444",
          UNSURE
        ),
      ],
      [
        "asks about a pale price behind two lines",
        price(
          "height: 2px; background: #fff; } .price::before { content: ''; position: absolute; top: calc(50% - 2px); left: 0; width: 100%; height: 2px; background: #fff;",
          "#444",
          UNSURE
        ),
      ],
      ...["::before", "::after"].map((name): [string, string] => [
        `reads a strikethrough drawn with ${name} next to an underline`,
        `<style>
          .was { position: relative; display: inline-block; }
          .was::before, .was::after { content: ""; position: absolute; left: 0; width: 100%; bottom: 0; height: 1px; background: #ddd; }
          .was${name} { bottom: auto; top: 50%; background: #444; }
        </style>
        <div style="background: #fff"><span class="was" style="${TYPE}; color: #444" ${PASSES_IN_REPLAY}>29.90 EUR</span></div>`,
      ]),
      [
        "judges the side of a flip card that faces the reader",
        flipCard("none", FAILS, PASSES),
      ],
      [
        "judges the side that faces the reader when each side keeps its depth",
        flipCard("none", FAILS, PASSES, "transform-style: preserve-3d;"),
      ],
      [
        "judges the other side once the card is turned",
        flipCard("rotateY(180deg)", PASSES, FAILS),
      ],
    ],
    "oloapteekki.fi": [
      ["keeps quiet about stacked drawers pushed out of their box", DRAWERS],
    ],
    "oralb.co.uk": [
      [
        "reads a solid text color over a background clipped to the text",
        filled("#234", PASSES),
      ],
      ["fails a pale solid text color", filled("#999", FAILS)],
      [
        "fails a see-through color on its own opaque box inside a clipped background",
        `<div style="background: #fff"><p style="${TYPE}; color: #000; background: linear-gradient(#000, #000); background-clip: text; -webkit-background-clip: text">Shop <span style="background: #fff; color: rgba(0, 0, 0, 0.3)" ${FAILS}>all</span></p></div>`,
      ],
      [
        "asks about text over a second background outside of the clip",
        `<div style="background: #fff"><p style="${TYPE}; color: #111; background: linear-gradient(90deg, #fff, #eee) text, linear-gradient(90deg, #000, #222) border-box" ${UNSURE}>Shop all</p></div>`,
      ],
      [
        "asks about a see-through color inside a clipped background",
        `<div style="background: #fff"><p style="${TYPE}; color: #000; background: linear-gradient(#000, #000); background-clip: text; -webkit-background-clip: text">Shop <span style="color: rgba(0, 0, 0, 0.3)" ${UNSURE}>all</span></p></div>`,
      ],
      [
        "asks about a see-through text color",
        filled("rgba(0, 0, 0, 0.4)", UNSURE),
      ],
    ],
    "pensachi.com": [
      [
        "reads a label after an inline arrow that dips below the baseline",
        arrow("0 10px -2px 0", PASSES),
      ],
      [
        "asks about an arrow pulled into the next line",
        arrow("0 10px -20px 0", UNSURE),
      ],
    ],
    "smsticket.cz": [
      [
        "passes over a preload box without a size",
        preloaded("width: 0; height: 0; overflow: hidden", PASSES_IN_REPLAY),
      ],
      [
        "asks about a preload box that shows its content",
        preloaded("width: 0; height: 0", UNSURE),
      ],
    ],
    "trocafone.com.br": [
      [
        "judges text beside an icon in its own grid column",
        installments({}, "#333", PASSES),
      ],
      [
        "fails pale text beside an icon in its own grid column",
        installments({}, "#aaa", FAILS),
      ],
      [
        "asks when a named line puts the icon in the column of the text",
        installments({ names: "[before-start]" }, "#333", UNSURE),
      ],
      ...[
        ["spans back past the first column", "grid-column: span 1 / 1"],
        ["ends at the first line", "grid-column: auto / before-start"],
        ["sits above the first row", "grid-row: -5"],
        [
          "counts a named line back past the first column",
          "grid-column: -9 price",
        ],
      ].map(([name, item = ""]): [string, string] => [
        `asks when a wrapped item ${name}`,
        installments({}, "#333", UNSURE).replace(
          "</div>",
          `<b style="display: contents"><i style="${item}"></i></b></div>`
        ),
      ]),
      ...[
        ["spans two columns up to the last line", "grid-column: span 2 / -1"],
        ["ends at a named line", "grid-column: span 1 / first-end"],
        ["is not drawn", "display: none; grid-column: span 1 / 1"],
        ["is out of the flow", "position: absolute; grid-column: span 1 / 1"],
      ].map(([name, item = ""]): [string, string] => [
        `judges the text when another item ${name}`,
        installments({}, "#333", PASSES).replace(
          "</div>",
          `<i style="${item}"></i></div>`
        ),
      ]),
      [
        "asks when the icon spans into the column of the text",
        installments({ area: "1 / before / span 2 / second" }, "#333", UNSURE),
      ],
    ],
    "well.pl": [
      [
        "finds a line in a named grid area",
        footer({}, "#000", PASSES_IN_REPLAY),
      ],
      [
        "fails a pale label beside the line",
        footer({}, "#999", FAILS_IN_REPLAY),
      ],
      [
        "allows an item that spans to the last line",
        footer({ wide: WIDE }, "#000", PASSES_IN_REPLAY),
      ],
      [
        "asks when an item is counted back past the first line",
        footer({ wide: BACKWARDS }, "#000", UNSURE),
      ],
      [
        "asks when the line is pulled out of its area",
        footer({ line: "margin-top: -60px" }, "#000", UNSURE),
      ],
    ],
  };

const verdictsOf = (engine: Engine): string[] =>
  [...engine.issues.values()].map(
    ({ el, tier }) => `${el.textContent}:${tier}`
  );

const slides = (
  first: string,
  second: string,
  verdict: string,
  strip = ""
): string => `
  <style>
    body { margin: 0; overflow-x: hidden; }
    .strip { display: flex; width: 300vw; }
    .strip > div { flex: 0 0 var(--slide, 100vw); background: #fff; }
  </style>
  <div style="${strip}"><div class="strip">
    <div style="opacity: ${first}"><p style="${TYPE}">Free returns</p></div>
    <div id="next" style="opacity: ${second}"><p style="${TYPE}; color: #888" ${verdict}>Free delivery</p></div>
    <div><p style="${TYPE}">Free samples</p></div>
  </div></div>`;

describe("quiet pages", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  describe.each(Object.entries(CASES))("%s", (_site, cases) => {
    it.each(cases)("%s", async (_name, html) => {
      document.body.innerHTML = html;
      engine = await audit("aa", [contrast]);
      await settle(engine);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    });
  });

  describe("crazystore.co.za search fields", () => {
    it.each([
      ["a pill over a picture", fieldIn("", "border-radius: 9999px")],
      [
        "a form that casts a drop shadow",
        fieldIn("filter: drop-shadow(0 9px 7px rgb(0 0 0 / 0.1))", ""),
      ],
    ])("fails the hint of %s", async (_, html) => {
      document.body.innerHTML = html;
      engine = await audit("aa", [placeholderContrast]);
      await settle(engine);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    });
  });

  it("keeps the kewpie.co.jp verdict under a bar drawn with a pseudo-element", async () => {
    document.body.innerHTML = `
      <style>.bar::after { content: ""; position: fixed; top: -100px; left: 0; z-index: 9; width: 100%; height: 70px; background: #fff; }</style>
      <header class="bar" style="height: 90px"></header>
      <div style="height: 4000px; padding-top: 650px"><p style="${TYPE}; color: #999" ${FAILS}>Pasta sauce</p></div>`;

    const text = document.querySelector("p")?.getBoundingClientRect().top ?? 0;
    const seen: string[][] = [];

    for (const top of [0, text + 80, text - 200]) {
      window.scrollTo({ behavior: "instant", top });
      // eslint-disable-next-line no-await-in-loop
      engine = await audit("aa", [contrast]);
      // eslint-disable-next-line no-await-in-loop
      await settle(engine);
      seen.push(mismatches(engine, "aa"));
      engine.stop();
    }

    window.scrollTo({ behavior: "instant", top: 0 });

    expect(seen).toStrictEqual([[], [], []]);
  });

  it("counts a bar drawn with a pseudo-element under the text on it", async () => {
    document.body.innerHTML = `
      <style>
        .call::after { content: ""; position: fixed; bottom: 0; left: 0; z-index: 5; width: 100%; height: 60px; background: #123; }
        .band::after { content: ""; position: fixed; top: 150px; left: 0; z-index: 0; width: 100%; height: 300px; background: #123; }
      </style>
      <header class="call" style="height: 90px"></header>
      <a href="#x" style="${TYPE}; position: fixed; bottom: 20px; left: 20px; z-index: 10; color: #333" ${FAILS_IN_REPLAY}>Call us today</a>
      <a href="#x" style="${TYPE}; position: fixed; bottom: 20px; left: 180px; z-index: 10; color: #fff" data-expect-webkit="contrast:review">Write to us</a>
      <header class="band" style="height: 90px"></header>
      <h2 style="${TYPE}; position: relative; z-index: 1; margin: 0; color: #333" ${UNSURE}>Our services</h2>
      <div style="height: 3000px"></div>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("asks about lematin.ch menu items only while they show", async () => {
    document.body.innerHTML = FOLDED_NAV;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    const folded = mismatches(engine, "aa");

    document.querySelector("ul")?.style.setProperty("overflow", "visible");
    await settle(engine);

    expect(folded).toStrictEqual([]);
    expect(verdictsOf(engine)).toHaveLength(1);
  });

  it("keeps the failure of a gocar.gr date when a style sheet arrives late", async () => {
    document.body.innerHTML = `
      <style>.shade::after { content: ""; position: absolute; inset: 0; z-index: 3; background: linear-gradient(rgb(27 32 38), rgb(27 32 38 / .8)); }</style>
      <div style="position: relative; width: 260px; height: 170px">
        <span style="${TYPE}; position: absolute; top: 8px; left: 8px; z-index: 5; color: rgb(102 107 114)" ${FAILS_IN_REPLAY}>30 December 2026</span>
        <h4 style="position: absolute; top: 22px; left: 8px; z-index: 5; margin: 0; padding: 8px; font: 700 14px/20px Arial; color: #fff" data-expect-webkit="contrast:review">The new hatchbacks</h4>
        <figure class="shade" style="position: absolute; inset: 0; z-index: 0; margin: 0"><img alt="A car" width="260" height="170" style="display: block" src="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22260%22 height=%22170%22><rect width=%22260%22 height=%22170%22 fill=%22%23567%22/></svg>"></figure>
      </div>`;

    const late = document.createElement("style");

    late.textContent = 'h4::after { content: ""; display: none; }';
    engine = await audit("aa", [contrast]);
    await settle(engine);

    const clear = mismatches(engine, "aa");

    document.head.append(late);
    await settle(engine);

    const styled = mismatches(engine, "aa");

    late.remove();

    expect([clear, styled]).toStrictEqual([[], []]);
  });

  it("keeps the verdicts of a card a script turns", async () => {
    document.body.innerHTML = flipCard("none", "", "");

    const flip = document.querySelector<HTMLElement>(".flip");
    const seen: string[][] = [];

    for (const angle of [40, 140, 179, 320]) {
      flip?.style.setProperty("transform", `rotateY(${angle}deg)`);
      // eslint-disable-next-line no-await-in-loop
      engine = await audit("aa", [contrast]);
      // eslint-disable-next-line no-await-in-loop
      await settle(engine);
      seen.push(verdictsOf(engine));
      engine.stop();
    }

    expect(new Set(seen.map((verdicts) => verdicts.join("|"))).size).toBe(1);
    expect(seen[0]).toHaveLength(2);
  });

  it("keeps the verdicts of a card that never stops turning", async () => {
    const seen: string[][] = [];

    for (const delay of ["0s", "-1.6s"]) {
      document.body.innerHTML = flipCard(
        `none; animation: spin 4s linear ${delay} infinite`,
        "",
        ""
      );

      engine = await audit("aa", [contrast]);
      await settle(engine);
      seen.push(verdictsOf(engine));
      engine.stop();
    }

    expect(seen[1]).toStrictEqual(seen[0]);
    expect(seen[0]).toHaveLength(2);
  });

  it("keeps a question while a dialog locks the scroll", async () => {
    document.body.innerHTML = `
      <style>.item::after { content: ""; position: absolute; inset: 0; background: conic-gradient(#fff, #000); }</style>
      <div style="height: 9000px"><span class="item" style="${TYPE}; position: relative; color: #000" ${UNSURE}>Opinions</span></div>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    const open = mismatches(engine, "aa");

    document.body.style.cssText = "position: fixed; top: -6000px";
    await settle(engine);

    const locked = mismatches(engine, "aa");

    document.body.removeAttribute("style");

    expect([open, locked]).toStrictEqual([[], []]);
  });

  it("fails the same slide wherever a script leaves the track", async () => {
    document.body.innerHTML = `
      <div class="track" style="overflow-x: hidden; width: 200px; height: 60px; background: #fff"><div style="display: flex; width: 400px">
        <p style="${TYPE}; flex: 0 0 200px">Free returns</p>
        <p style="${TYPE}; flex: 0 0 200px; color: #aaa" ${FAILS}>Free delivery</p>
      </div></div>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    const seen = [mismatches(engine, "aa")];

    for (const left of [200, 0]) {
      document.querySelector(".track")?.scrollTo({ behavior: "instant", left });
      // eslint-disable-next-line no-await-in-loop
      await settle(engine);
      seen.push(mismatches(engine, "aa"));
    }

    expect(seen).toStrictEqual([[], [], []]);
  });

  it("judges a slide that is dimmed past the edge of the page once it slides in (voyo.markiza.sk)", async () => {
    document.body.innerHTML = slides("1", "0.6", PASSES);

    engine = await audit("aa", [contrast]);
    await settle(engine);

    const waiting = mismatches(engine, "aa");
    const strip = document.querySelector<HTMLElement>(".strip");
    const next = document.querySelector<HTMLElement>("#next");

    if (strip !== null && next !== null) {
      strip.style.transform = "translateX(-100vw)";
      next.style.opacity = "1";

      for (const words of next.querySelectorAll("p")) {
        words.dataset.expect = "contrast:certain";
      }
    }

    await settle(engine);

    expect([waiting, mismatches(engine, "aa")]).toStrictEqual([[], []]);
  });

  it.each([
    ["every slide on the page is as dim", slides("0.6", "0.6", FAILS)],
    ["the strip scrolls", slides("1", "0.6", FAILS, "overflow-x: auto")],
    [
      "it shows beside the active one",
      slides("1", "0.6", FAILS, "--slide: 40vw"),
    ],
  ])("fails a dim slide when %s", async (_name, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("judges a link that only says it is not disabled (voyo.markiza.sk)", async () => {
    document.body.innerHTML = `
      <div style="padding: 8px; background: #fff">
        <a href="#join" disabled="false" style="${TYPE}; color: #aaa" ${FAILS}>Join</a>
        <a href="#leave" disabled style="${TYPE}; color: #aaa; pointer-events: none" ${UNSURE}>Leave</a>
        <button disabled="false" style="${TYPE}; border: 0; background: #fff; color: #aaa"><span data-expect="contrast:review">Save</span></button>
      </div>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
