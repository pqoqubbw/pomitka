import { afterEach, describe, expect, it } from "vitest";

import { target } from "../src/rules/target";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const STYLES = `<style>
  .row { position: relative; width: 240px; height: 40px }
  .row a { font: 14px/16px sans-serif; display: inline-block; height: 16px }
  .over::before { content: ""; position: absolute; inset: 0 }
</style>`;

const row = (attributes: string, { box = "", more = "" } = {}): string =>
  `<div class="row" role="menuitem" tabindex="-1" style="${box}"><div style="overflow: hidden"><a href="/card" ${attributes}>Card</a></div>${more}</div>`;

const card = (link: string, dots: string, dot = ""): string =>
  `<style>.whole::after { content: ""; position: absolute; inset: 0; ${link} }</style><div style="position: relative; width: 240px; height: 200px"><div style="position: absolute; top: 20px; left: 20px; display: flex; gap: 2px; ${dots}">${["Pink", "Navy"].map((color) => `<button aria-label="${color}" style="width: 16px; height: 16px; border: 0; padding: 0" ${dot}></button>`).join("")}</div><h3 style="margin: 0; padding-top: 80px"><a class="whole" href="/case" style="display: block; font: 14px/30px sans-serif"><span>Case</span></a></h3></div>`;

const AROUND = 'data-expect="target:review"';

const dots = (
  expected: string,
  { banner = "", bar = "", dot = "", note = "", wrap = false } = {}
): string =>
  `<style>.grown { position: relative; width: 15px; height: 15px; border: 0; padding: 0; ${dot} } .grown::before { content: ""; position: absolute; inset: -6px }</style><div style="position: relative; width: 300px; height: 120px"><a href="/sale" aria-label="Sale" style="position: absolute; inset: 0; ${banner}"></a><div style="position: absolute; left: 100px; top: 60px; display: flex; gap: 12px; ${bar}">${wrap ? '<a href="/new" aria-label="New" style="display: flex; gap: 12px; padding: 20px">' : ""}${["1", "2", "3"].map((label) => `<button class="grown" aria-label="Slide ${label}" ${expected}></button>`).join("")}${wrap ? "</a>" : ""}</div>${note && `<p style="position: absolute; z-index: 1; left: 90px; top: 70px; margin: 0; width: 120px; height: 11px; background: #fff; font: 10px/11px sans-serif">${note}</p>`}</div>`;

const grown = (side: number, gap: number, expected = ""): string =>
  `<style>.heart { position: relative; width: 16px; height: 16px; border: 0; padding: 0 } .heart::before { content: ""; position: absolute; left: 50%; top: 50%; width: ${side}px; height: ${side}px; transform: translate(-50%, -50%) }</style><div style="display: flex; align-items: center; gap: ${gap}px"><button class="heart" aria-label="Save" ${expected}></button><button aria-label="Play" style="width: 30px; height: 30px; border: 0; padding: 0"></button></div>`;

describe("target size of stretched links", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each([
    [
      "takes the row a pseudo-element stretches the link over (naiveui.com)",
      row('class="over"') + row('class="over"'),
    ],
    ["asks about a link inside a larger target", row(AROUND)],
    [
      "passes slide dots a pseudo-element enlarges over a linked banner (99bikes.com.au)",
      dots(""),
    ],
    [
      "asks when the linked banner lies over the enlarged dots",
      dots(AROUND, { banner: "z-index: 1" }),
    ],
    [
      "asks when enlarged dots over a banner share their areas",
      dots(AROUND, { bar: "gap: 2px" }),
    ],
    [
      "passes slide dots a pseudo-element enlarges inside a link",
      dots("", { wrap: true }),
    ],
    [
      "fails dots over a banner when their strip cuts the enlarged area",
      dots('data-expect="target:certain"', {
        bar: "height: 15px; overflow: auto hidden",
      }),
    ],
    [
      "asks when a layer drawn by CSS lies over the enlarged dots",
      `<style>.shade::after { content: ""; position: absolute; inset: 0; z-index: 1; background: linear-gradient(#0000, #0008) }</style><div class="shade" style="position: relative; width: 300px">${dots(AROUND)}</div>`,
    ],
    [
      "asks when a label lies over a part of the enlarged dots",
      dots(AROUND, { note: "Winter sale" }),
    ],
    [
      "fails dots over a banner that cut their own enlarged area",
      dots('data-expect="target:certain"', { dot: "overflow: hidden" }),
    ],
    [
      "asks when the stretched area lets clicks through",
      `<style>.off::before { pointer-events: none }</style>${row(`class="over off" ${AROUND}`)}`,
    ],
    [
      "asks when the row cuts the stretched area",
      row(`class="over" ${AROUND}`, { box: "height: 16px; overflow: hidden" }),
    ],
    [
      "fails a small button whose pseudo-element only paints inside it",
      '<style>.dot::after { content: ""; position: absolute; inset: 0; background: #ddd }</style><button class="dot" data-expect="target:certain" aria-label="Mute" style="position: relative; width: 12px; height: 12px; border: 0; padding: 0"></button><button aria-label="Play" style="width: 30px; height: 30px; border: 0; padding: 0"></button>',
    ],
    [
      "fails small bars drawn by a pseudo-element behind them (bonprix.sk)",
      `<style>.bar { position: relative; width: 18px; height: 5px; border: 0; padding: 0; background: none } .bar::before { content: ""; position: absolute; inset: 3px 0 0; z-index: -1; background: #888 }</style><div style="display: flex; gap: 3px">${'<button class="bar" data-expect="target:certain" aria-label="Photo"></button>'.repeat(2)}</div>`,
    ],
    [
      "asks about small bars whose pseudo-element behind them is larger",
      `<style>.bar { position: relative; width: 18px; height: 5px; border: 0; padding: 0; background: none } .bar::before { content: ""; position: absolute; inset: -12px 0; z-index: -1; background: #888 }</style><div style="display: flex; gap: 3px">${'<button class="bar" data-expect="target:review" aria-label="Photo"></button>'.repeat(2)}</div>`,
    ],
    [
      "fails a small button that cuts its turned arrow (woah.org)",
      '<style>.dot::after { content: ""; position: absolute; inset: 2px 5px 5px 2px; transform: rotate(-135deg) }</style><button class="dot" data-expect="target:certain" aria-label="Mute" style="position: relative; overflow: hidden; width: 12px; height: 12px; border: 0; padding: 0"></button><button aria-label="Play" style="width: 30px; height: 30px; border: 0; padding: 0"></button>',
    ],
    ["passes a small button a centered pseudo-element enlarges", grown(28, 8)],
    [
      "passes a tall button whose pseudo-element is large but shorter (sersimo.ro)",
      grown(28, 8, 'style="height: 31px"'),
    ],
    [
      "asks about a small button with a clear tooltip beside it",
      `<style>.help { position: relative; width: 16px; height: 16px; border: 0; padding: 0 } .help::after { content: "What is this?"; position: absolute; bottom: calc(100% + 6px); left: 0; opacity: 0; padding: 6px 8px; font: 12px/16px sans-serif }</style><div style="display: flex; gap: 4px; padding-top: 50px"><button aria-label="Edit" style="width: 16px; height: 16px; border: 0; padding: 0" data-expect="target:certain"></button><button class="help" aria-label="Help" ${AROUND}></button></div>`,
    ],
    [
      "asks about small buttons whose pseudo-element moves",
      `<style>@keyframes ride { to { transform: translateX(30px) } } .ride { position: relative; overflow: visible; width: 16px; height: 16px; border: 0; padding: 0 } .ride::after { content: ""; position: absolute; inset: 0; transform: translateX(0); animation: ride 9s paused }</style><div style="display: flex; gap: 2px"><button class="ride" aria-label="Back" ${AROUND}></button><button class="ride" aria-label="Next" ${AROUND}></button></div>`,
    ],
    [
      "asks when a caption drawn by CSS lies over the enlarged part of the dots",
      `<style>.strip::after { content: ""; position: absolute; left: 0; right: 0; top: 76px; height: 20px; z-index: 1; background: #000 }</style><div class="strip" style="position: relative; width: 300px">${dots(AROUND)}</div>`,
    ],
    [
      "fails a small button whose centered pseudo-element is small too",
      grown(20, 2, 'data-expect="target:certain"'),
    ],
    [
      "asks about a turned arrow the small button does not hold",
      '<style>.dot::after { content: ""; position: absolute; inset: 0; transform: rotate(-135deg) }</style><div style="position: relative; width: 60px; height: 40px"><button class="dot" data-expect="target:review" aria-label="Mute" style="overflow: hidden; width: 12px; height: 12px; border: 0; padding: 0"></button><button aria-label="Play" style="width: 30px; height: 30px; border: 0; padding: 0"></button></div>',
    ],
    [
      "asks about an inline link whose overflow cannot cut its turned arrow",
      '<style>.cut { position: relative; overflow: hidden; font: 10px/12px sans-serif } .cut::after { content: ""; position: absolute; inset: -8px; transform: rotate(10deg) }</style><div><a class="cut" href="/1" aria-label="Page 1" data-expect="target:review"><svg width="12" height="10"></svg></a></div><button aria-label="Play" style="width: 30px; height: 30px; border: 0; padding: 0"></button>',
    ],
    [
      "asks about an inline link whose overflow cannot cut the enlarged area",
      `<style>.cut { position: relative; overflow: hidden; font: 10px/12px sans-serif } .cut::after { content: ""; position: absolute; inset: -8px }</style><div style="display: flex; flex-direction: column; padding: 20px">${["1", "2"].map((label) => `<div style="height: 14px"><a class="cut" href="/${label}" aria-label="Page ${label}" ${AROUND}><svg width="12" height="10"></svg></a></div>`).join("")}</div>`,
    ],
    [
      "asks when a turned pseudo-element may reach past the button",
      '<style>.dot::after { content: ""; position: absolute; inset: -20px; transform: rotate(10deg) }</style><button class="dot" data-expect="target:review" aria-label="Mute" style="position: relative; width: 12px; height: 12px; border: 0; padding: 0"></button><button aria-label="Play" style="width: 30px; height: 30px; border: 0; padding: 0"></button>',
    ],
    [
      "asks when a stretched pseudo-element is scaled",
      '<style>.dot::after { content: ""; position: absolute; inset: -20px; scale: 0.2 }</style><button class="dot" data-expect="target:review" aria-label="Mute" style="position: relative; width: 12px; height: 12px; border: 0; padding: 0"></button><button aria-label="Play" style="width: 30px; height: 30px; border: 0; padding: 0"></button>',
    ],
    [
      "fails a small button that opens a menu 5px above another button",
      '<button aria-haspopup="menu" data-expect="target:certain" aria-label="More" style="display: block; width: 12px; height: 12px; border: 0; padding: 0"></button><button aria-label="Play" style="display: block; margin-top: 5px; width: 30px; height: 30px; border: 0; padding: 0"></button>',
    ],
    [
      "asks about small buttons whose stretched areas cover each other",
      `<style>.grow { position: relative; display: block; width: 16px; height: 16px; margin: 0 0 4px 40px; border: 0; padding: 0 } .grow::after { content: ""; position: absolute; inset: -4px }</style>${["Bold", "Italic", "Strike"].map((label) => `<button class="grow" aria-label="${label}" ${AROUND}></button>`).join("")}`,
    ],
    [
      "fails small dots whose stretched areas are still too low (pampili.com.br)",
      `<style>.low { position: relative; width: 6px; height: 6px; margin: 0; border: 0; padding: 0 } .low::before { content: ""; position: absolute; inset: -5.5px }</style><div style="display: flex; gap: 5px; padding: 30px">${["1", "2", "3"].map((label) => `<button class="low" aria-label="Photo ${label}" data-expect="target:certain"></button>`).join("")}</div>`,
    ],
    [
      "asks about an inline icon link whose picture sticks out of its box",
      `<style>.icon { position: relative; font: 14px/20px Arial } .icon::after { content: ""; position: absolute; inset: -3px }</style><div style="padding: 40px; width: 100px"><a class="icon" href="/a" aria-label="Cart" ${AROUND}><svg width="30" height="20"></svg></a><button style="display: block; width: 100px; height: 40px">Buy</button></div>`,
    ],
    [
      "asks about small buttons whose label has a pseudo-element of its own",
      `<style>.own { position: relative; display: block; width: 12px; height: 12px; margin: 0 0 4px 40px; border: 0; padding: 0 } .own::before, .own span::after { content: ""; position: absolute; inset: -2px } .own span::after { inset: -7px }</style>${["Bold", "Italic"].map((label) => `<button class="own" aria-label="${label}" ${AROUND}><span></span></button>`).join("")}`,
    ],
    [
      "fails small dots in a section above a sticky banner with a negative z-index (pampili.com.br)",
      `<main style="position: relative; z-index: 1"><div style="position: sticky; top: 0; z-index: -1; height: 600px; background: #ccc">Sale</div><div style="position: relative; display: flex; gap: 5px; height: 1400px">${["1", "2", "3"].map((label) => `<button aria-label="Photo ${label}" data-expect="target:certain" style="width: 6px; height: 6px; border: 0; padding: 0"></button>`).join("")}</div></main>`,
    ],
    [
      "asks about small dots whose stretched areas hang to one side",
      `<style>.low { position: relative; width: 6px; height: 6px; margin: 0; border: 0; padding: 0 } .low::before { content: ""; position: absolute; inset: 0 -5px 0 0 }</style><div style="display: flex; gap: 5px; padding: 30px">${["1", "2", "3"].map((label) => `<button class="low" aria-label="Photo ${label}" ${AROUND}></button>`).join("")}</div>`,
    ],
    [
      "fails small swatches above the link stretched over their card (smaphocase.com)",
      card("z-index: 1", "z-index: 2", 'data-expect="target:certain"'),
    ],
    [
      "fails small swatches under a stretched layer that lets clicks through",
      card(
        "z-index: 2; pointer-events: none",
        "",
        'data-expect="target:certain"'
      ),
    ],
    [
      "asks about small swatches under the link stretched over their card",
      card("z-index: 2", "z-index: 1", AROUND),
    ],
    [
      "asks about small swatches the stretched link covers by order alone",
      card("", "", AROUND),
    ],
    [
      "asks about small swatches under a stretched link that holds its own words",
      card("", "", AROUND).replaceAll(/<\/?span>/gu, ""),
    ],
  ])("%s", async (_name, html) => {
    document.body.innerHTML = STYLES + html;
    engine = await audit("aa", [target]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
