import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const FAILS = 'data-expect="contrast:certain"';

const PASSES = 'data-expect=""';

const SHADED =
  'data-expect="contrast:certain" data-expect-webkit="contrast:review"';

const ASKS = 'data-expect="contrast:review"';

const GLASS =
  "background: rgba(255, 255, 255, 0.1); backdrop-filter: blur(12px) saturate(180%)";

const LIGHT = "color: #ddd";

const table = (caption: string, expected: string, own = ""): string =>
  `<table style="width: 200px; background: #fff; ${own}"><caption style="${LIGHT}; ${caption}" ${expected}>Orders</caption><tbody><tr><td style="color: #444; padding: 10px" ${PASSES}>First row</td></tr></tbody></table>`;

const dark = (inside: string): string =>
  `<main style="background: #111; padding: 20px; font: 16px/20px Arial">${inside}</main>`;

const ROWS = Array.from(
  { length: 6 },
  (_, index) => `<tr><td ${PASSES}>Row ${index}</td></tr>`
).join("");

const LABELS = Array.from(
  { length: 12 },
  (_, index) =>
    `<label style="display: block" ${PASSES}>Option ${index}</label>`
).join("");

const SPLIT = Array.from(
  { length: 10 },
  (_, index) => `<tr><td style="padding: 6px">Row ${index}</td></tr>`
).join("");

const splitIn = (firefox: string): string =>
  `${ASKS} data-expect-firefox="${firefox}"`;

const beside = (color: string, expected: string): string =>
  `<main style="background: #fff; columns: 2; width: 460px; font: 16px/20px Arial"><p style="color: ${color}" ${expected}>Some intro paragraph</p><p style="color: ${color}" ${expected}>Another paragraph</p><table style="width: 200px; background: #0f172a; color: #fff"><tbody>${SPLIT}</tbody></table><p style="color: ${color}" ${expected}>A note after the table</p></main>`;

const blue = (inside: string): string =>
  `<main style="background: #0284c7; padding: 20px; font: 16px/20px Arial">${inside}</main>`;

const layered = (inside: string): string =>
  `<main style="position: relative; background: #fff; padding: 20px; font: 16px/20px Arial"><div style="position: absolute; inset: 0; background: #0f172a"></div><div style="position: relative">${inside}</div></main>`;

describe("text beside the fill of a table or a fieldset", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it.each([
    ["a caption above its table", dark(table("", PASSES))],
    [
      "a caption with margins of its own",
      dark(table("margin: 6px 0 14px; padding: 4px", PASSES)),
    ],
    [
      "a caption pulled into its table",
      dark(table("margin-bottom: -20px", FAILS)),
    ],
    [
      "a caption lowered into its table",
      dark(table("position: relative; top: 20px", FAILS)),
    ],
    [
      "a caption moved into its table",
      dark(table("transform: translateY(20px)", FAILS)),
    ],
    [
      "a caption below, pulled up into its table",
      dark(table("caption-side: bottom; margin-top: -20px", FAILS)),
    ],
    [
      "a caption in a wrapper without a box",
      dark(
        `<div style="display: table; background: #fff"><div style="display: contents"><div style="display: table-caption; ${LIGHT}" ${PASSES}>Orders</div></div><div style="display: table-cell; color: #444" ${PASSES}>First row</div></div>`
      ),
    ],
    [
      "a caption beside a table that is written downwards",
      dark(table("", PASSES, "writing-mode: vertical-rl")),
    ],
    [
      "a caption under a scaled wrapper",
      dark(
        `<div style="transform: scale(1.5); transform-origin: 0 0; height: 90px">${table("", PASSES)}</div>`
      ),
    ],
    [
      "a caption on a wide shadow of its table",
      dark(table("", SHADED, "box-shadow: 0 0 0 40px #fff")),
    ],
    [
      "a caption clear of a small shadow of its table",
      dark(table("padding-bottom: 12px", PASSES, "box-shadow: 0 1px 3px #fff")),
    ],
    [
      "a dark caption over a dark layer",
      layered(
        `<table style="background: #1e293b"><caption style="color: #1e293b" ${SHADED}>Quarterly results</caption><tbody><tr><td style="color: #fff" ${PASSES}>Revenue</td></tr></tbody></table>`
      ),
    ],
    [
      "a dark caption of a light table over a dark layer",
      layered(
        `<table style="background: #fff"><caption style="color: #1e293b" ${SHADED}>Quarterly results</caption><tbody><tr><td style="color: #222" ${PASSES}>Revenue</td></tr></tbody></table>`
      ),
    ],
    [
      "a dark legend of a light fieldset over a dark layer",
      layered(
        `<fieldset style="border: 0; background: #fff; width: 300px"><legend style="color: #1e293b; height: 44px" ${SHADED}>Plan</legend><p style="margin: 0; color: #222" ${PASSES}>Free</p></fieldset>`
      ),
    ],
    [
      "a gray caption of a light table over a see-through layer",
      `<main style="position: relative; background: #aa9cf1; font: 16px/20px Arial"><div style="position: absolute; inset: 0; background: rgba(22, 101, 52, 0.5)"></div><div style="position: relative"><table style="background: #fff"><caption style="color: #3c3c3c" ${SHADED}>Quarterly results</caption><tbody><tr><td style="color: #222" ${PASSES}>Revenue</td></tr></tbody></table></div></main>`,
    ],
    [
      "a legend drawn larger than its place",
      dark(
        `<fieldset style="border: 0; background: #fff; width: 300px"><legend style="${LIGHT}; height: 60px; transform: scale(0.5)" ${PASSES}>Plan</legend><p style="margin: 0; color: #222" ${PASSES}>Free</p></fieldset>`
      ),
    ],
    [
      "a caption in the glass of its table",
      blue(
        `<table style="${GLASS}"><caption style="color: #0f172a" ${ASKS}>Orders</caption><tbody><tr><td>&nbsp;</td></tr></tbody></table>`
      ),
    ],
    [
      "a legend in the glass of its fieldset",
      blue(
        `<fieldset style="border: 0; ${GLASS}"><legend style="height: 44px; color: #fff" ${ASKS}>Plan</legend>&nbsp;</fieldset>`
      ),
    ],
    [
      "a caption in glass that only blurs a flat color",
      blue(
        `<table style="backdrop-filter: blur(12px)"><caption style="color: #0f172a" ${FAILS}>Orders</caption><tbody><tr><td>&nbsp;</td></tr></tbody></table>`
      ),
    ],
    [
      "the last row in the glass of a table with a caption above",
      blue(
        `<table style="${GLASS}"><caption>&nbsp;</caption><tbody><tr><td style="height: 100px">&nbsp;</td></tr><tr><td style="color: #0f172a" data-expect-webkit="contrast:review">Total</td></tr></tbody></table>`
      ),
    ],
    [
      "a table with a caption split by columns",
      `<main style="background: #fff; columns: 2; width: 460px; font: 16px/20px Arial"><table style="width: 200px; background: #0f172a; color: #fff"><caption>&nbsp;</caption><tbody>${ROWS}</tbody></table></main>`,
    ],
    ["dark text beside a table split by columns", beside("#000", splitIn(""))],
    [
      "pale text beside a table split by columns",
      beside("#ccc", splitIn("contrast:certain")),
    ],
    [
      "a fieldset with a legend split by columns",
      `<main style="background: #fff; columns: 2; width: 460px; font: 16px/20px Arial"><fieldset style="border: 0; margin: 0; padding: 0; background: #0f172a; color: #fff"><legend style="height: 44px">&nbsp;</legend>${LABELS}</fieldset></main>`,
    ],
    [
      "a legend across the edge of a gradient",
      `<main style="background: #fff; padding: 20px; font: 16px/20px Arial"><fieldset style="border: 0; background: linear-gradient(#1e293b, #0f172a)"><legend style="color: #fff" ${ASKS}>Delivery</legend>&nbsp;</fieldset></main>`,
    ],
    [
      "a legend whose last line stands on the fill",
      `<main style="background: #fff; padding: 20px; font: 16px/20px Arial"><fieldset style="width: 300px; border: 0; background: #1e293b"><legend style="color: #0f172a" ${ASKS}>How would you like <b>to receive</b> the updates about your order and delivery?</legend>&nbsp;</fieldset></main>`,
    ],
  ])("%s", async (_name, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("keeps the rows quiet while a caption sticks above them", async () => {
    const rows = Array.from(
      { length: 40 },
      (_, index) =>
        `<tr><td style="padding: 10px; color: #444" ${PASSES}>Row ${index}</td></tr>`
    ).join("");

    document.body.innerHTML = `<div id="box" style="height: 200px; overflow-y: auto; background: #111; font: 16px/20px Arial"><table style="width: 300px; background: #fff"><caption style="position: sticky; top: 0; ${LIGHT}">Orders</caption><tbody>${rows}</tbody></table></div>`;
    engine = await audit("aa", [contrast]);

    const found: string[][] = [];

    for (const top of [0, 600, 0]) {
      document.querySelector("#box")?.scrollTo(0, top);

      for (const cell of document.querySelectorAll("td")) {
        cell.style.color = top === 0 ? "#444" : "#454545";
      }

      await engine.flushNow();

      found.push(
        [...engine.issues.values()]
          .filter(({ el }) => el.localName === "td")
          .map(({ tier }) => tier)
      );
    }

    expect(found).toStrictEqual([[], [], []]);
  });
});
