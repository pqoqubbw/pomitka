import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";
import { settle } from "./settle";

const FAILS = 'data-expect="contrast:certain"';

const PASSES = 'data-expect=""';

const UNSURE = 'data-expect="contrast:review"';

const DRAWN = `${FAILS} data-expect-webkit="contrast:review"`;

const TYPE = "margin: 0; font: 14px/20px Arial";

const LAZY =
  "content-visibility: auto; contain-intrinsic-size: auto 100px; background: #fff";

const BUTTON =
  "display: block; width: 200px; padding: 10px; background: #00ab04; color: #fff; font: 14px/20px Arial";

const sizes = (
  verdict: string,
  { button = "", extra = "", section = "" } = {}
): string => `
  <div style="height: 20000px"></div>
  <section style="${LAZY}; position: relative; ${section}">
    <div style="height: 300px">${"<b></b>".repeat(700)}</div>
    <span style="${BUTTON}; ${button}" ${verdict}>Select</span>${extra}
  </section>`;

const WHITE_SHADE = "#fff 1.33px 0 0";

const lines = (
  verdict: string,
  { css = "", own = UNSURE, shadow = WHITE_SHADE } = {}
): string => `
  <style>*::before, *::after { box-sizing: border-box; } .line { position: relative; color: #999; text-shadow: ${WHITE_SHADE}; } .first { text-shadow: ${shadow}; } ${css}</style>
  <p style="${TYPE}; width: 300px; background: #fff"><span class="first line" ${own}>We store and read data on your device and share it with </span><span class="line" ${verdict}>partners, on this site and in our mail, as well as in other places.</span></p>`;

const consent = (
  verdict: string,
  { floor = "#fff", more = "" } = {}
): string => `
  <div style="height: 4000px; background: #fff"></div>
  <div style="position: fixed; z-index: 100; inset: auto 0 0 0; height: 200px">
    <div style="position: relative; height: 200px; background: ${floor}">
      <span style="${TYPE}; display: block; padding: 10px; background: #fff; color: #06a000; filter: contrast(0.95)" ${verdict}>Continue without accepting</span>${more}
    </div>
  </div>`;

const DRAWER =
  "position: fixed; top: 0; left: 0; z-index: 70; width: 100%; height: 100%; background: #fff; transform: translateX(-100%)";

const UNREAD = `${PASSES} data-expect-webkit="contrast:review"`;

const BLACK =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10'%3E%3Crect width='10' height='10'/%3E%3C/svg%3E";

const pagePicture = (background: string): string =>
  `<style>body::before { content: ""; position: fixed; inset: 0; z-index: -1; background: ${background}; }</style>`;

const inner = (verdict: string): string =>
  `<div style="height: 100px; overflow: auto"><p style="${TYPE}; color: #999" ${verdict}>Our policy on privacy</p><div style="height: 400px"></div></div>`;

const SOFT = "0 25px 50px -12px rgba(0, 0, 0, 0.25)";

const footer = (
  color: string,
  verdict: string,
  shadow: string,
  { css = "" } = {}
): string => `
  <div style="height: 1500px; background: #fff"></div>
  <footer style="padding: 16px; background: rgb(233, 246, 251)"><a style="${TYPE}; color: ${color}" ${verdict}>Buy a car</a></footer>
  <div style="height: 2000px; background: #fff"></div>
  <div style="${DRAWER}; box-shadow: ${shadow}; ${css}"></div>`;

const GRAY = "rgb(107, 114, 128)";

const CASES: Record<string, string> = {
  "blackcircles.ca: a pale button low in a long section still to be laid out":
    sizes(FAILS),
  "a dark button low in a long section still to be laid out": sizes(PASSES, {
    button: "color: #000",
  }),
  "a pale button on a gradient waits for its section": sizes(UNSURE, {
    button: "background-image: linear-gradient(#00ab04, #00b804)",
  }),
  "a pale button waits in a section that stops growing": sizes(UNSURE, {
    section: "max-height: 200px",
  }),
  "a pale button waits in a section with a stretched layer": sizes(UNSURE, {
    extra:
      '<i style="position: absolute; inset: auto 0 0 0; height: 10px; background: #000"></i>',
  }),
  "lemondeducampingcar.fr: a line after words whose white shadow ends in the space between":
    lines(FAILS, { own: FAILS }),
  "a line over the far shadow of the words before it": lines(UNSURE, {
    shadow: "#000 60px 0 0",
  }),
  "a line over the blurred shadow of the words before it": lines(UNSURE, {
    shadow: "#000 0 0 16px",
  }),
  "a line over words drawn after the words before it": lines(UNSURE, {
    css: '.first::after { content: "more"; margin-right: -60px; color: #000; }',
  }),
  "a line over a shadow that a scaled box stretches": `<div style="scale: 3; transform-origin: 0 0">${lines(UNSURE, { shadow: "#000 3px 0 0" })}</div>`,
  "lemondeducampingcar.fr: a consent layer over a fixed header while the footer is still to be laid out": `
    <div style="position: fixed; z-index: 10; top: 0; left: 0; width: 100%; height: 50px"><svg width="30" height="30" fill="#fff"><path d="M0 0h30v30z"></path></svg></div>
    <div style="height: 20000px; background: #fff"></div>
    <section style="${LAZY}"><div style="height: 300px">Legal</div></section>
    <div style="position: fixed; z-index: 20; inset: 150px 0 0 0"><div style="position: relative; height: 100%; overflow: auto; background: #fff">
      <p style="${TYPE}; color: #999" ${FAILS}>We store and read data</p>
      <div style="height: 2000px"></div>
    </div></div>`,
  "tomato-a.co.jp: a broken page picture paints nothing": `${pagePicture("url(blob:nothing) no-repeat")}
    <p style="${TYPE}; color: #999" ${DRAWN}>Our policy on privacy</p>
    <p style="${TYPE}; color: #111" ${UNREAD}>We keep your data safe</p>`,
  "a broken page picture over a dark fill": `${pagePicture("#000 url(blob:nothing) no-repeat")}
    ${inner(UNSURE)}`,
  "a dark page picture that loads": `${pagePicture(`url("${BLACK}") 0 0 / 100% 100%`)}
    ${inner(UNSURE)}`,
  "a broken page picture under a scroller": `${pagePicture("url(blob:nothing) no-repeat")}
    ${inner(DRAWN)}`,
  "bilweb.se: pale text under the soft shadow of a closed drawer": footer(
    GRAY,
    FAILS,
    SOFT
  ),
  "dark text under the soft shadow of a closed drawer": footer(
    "#111",
    PASSES,
    SOFT
  ),
  "pale text under the hard shadow of a closed drawer": footer(
    GRAY,
    UNSURE,
    "0 0 4px 40px #000"
  ),
  "dark text under the edge of a half-open see-through drawer": footer(
    "#111",
    UNSURE,
    SOFT,
    { css: "transform: translateX(-80%); background: rgba(0, 0, 0, 0.5)" }
  ),
  "pale text under the crisp shadow of a closed drawer": footer(
    GRAY,
    UNSURE,
    "0 25px 20px 4px rgba(0, 0, 0, 0.25)"
  ),
  "pale text under the two-colored shadow of a closed drawer": footer(
    GRAY,
    UNSURE,
    "0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 60px 20px rgba(255, 255, 255, 0.9)"
  ),
};

describe("contrast on real pages, part seven", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    scrollTo(0, 0);
    document.body.replaceChildren();
  });

  it.each(Object.entries(CASES))("%s", async (_, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("judges a filtered button in a consent layer opened far down the page (lemondeducampingcar.fr)", async () => {
    document.body.innerHTML = consent(DRAWN);
    scrollTo(0, 900);
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
