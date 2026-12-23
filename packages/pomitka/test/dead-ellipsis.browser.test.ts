import { afterEach, describe, expect, it } from "vitest";

import { deadEllipsis } from "../src/rules/dead-ellipsis";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const LONG = "quarterly-report-with-a-very-long-file-name-that-never-ends.pdf";

const DEAD = 'data-expect="dead-ellipsis:improve"';

const CUT = "overflow:hidden;text-overflow:ellipsis;white-space:nowrap";

const BOX = "width:200px;font:14px/20px sans-serif";

const flex = (inner: string, style = ""): string =>
  `<div style="${BOX};display:flex;gap:8px;${style}">${inner}</div>`;

const FAILS: Record<string, string> = {
  "a centered flex box": `<div ${DEAD} style="${BOX};display:flex;justify-content:center;${CUT}">${LONG}</div>`,
  "a flex box cuts its own text": `<div ${DEAD} style="${BOX};display:flex;${CUT}">${LONG}</div>`,
  "a flex box cuts the text of a plain child": `<div ${DEAD} style="${BOX};display:flex;${CUT}"><i>#</i><span>${LONG}</span></div>`,
  "a flex item grows with the text": flex(
    `<div><p ${DEAD} style="margin:0;${CUT}">${LONG}</p></div>`
  ),
  "a grid item grows with the text": `<div style="${BOX};display:grid;grid-template-columns:24px 1fr"><i>#</i><div><p ${DEAD} style="margin:0;${CUT}">${LONG}</p></div></div>`,
  "a nested flex item grows": flex(
    `<div style="flex:1"><div style="display:flex"><div style="min-width:0"><p ${DEAD} style="margin:0;${CUT}">${LONG}</p></div></div></div>`
  ),
  "a name beside an icon in a nested row": flex(
    `<div style="display:flex;gap:4px"><i>#</i><p ${DEAD} style="margin:0;${CUT}">${LONG}</p></div>`
  ),
  "an inline element": `<div style="${BOX}"><span ${DEAD} style="${CUT}">${LONG}</span></div>`,
  "no overflow: hidden": `<p ${DEAD} style="${BOX};text-overflow:ellipsis;white-space:nowrap">${LONG}</p>`,
  "an item too long for a row that wraps": flex(
    `<div><p ${DEAD} style="margin:0;${CUT}">${LONG}</p></div><i>#</i>`,
    "flex-wrap:wrap"
  ),
  "no overflow: hidden, right to left": `<p dir="rtl" ${DEAD} style="${BOX};margin-left:400px;text-overflow:ellipsis;white-space:nowrap">${LONG}</p>`,
  "the item pushes a button out": flex(
    `<div><p ${DEAD} style="margin:0;${CUT}">a name that nearly fits here</p></div><button style="flex:none;width:80px">Open</button>`
  ),
};

const PASSES: Record<string, string> = {
  "a chip in a row that wraps": `<div style="${BOX};display:flex;flex-wrap:wrap;gap:8px"><div style="display:inline-flex"><span style="${CUT}">React</span></div><div style="display:inline-flex"><span style="${CUT}">Svelte and friends</span></div><div style="display:inline-flex"><span style="${CUT}">Something longer</span></div></div>`,
  "a box that fits, scaled up": `<div style="width:300px;transform:scale(1.5);transform-origin:0 0"><span style="display:inline-block;text-overflow:ellipsis;white-space:nowrap">a name that fits exactly</span></div>`,
  "a flex box that fits, scaled up": `<div style="width:300px;transform:scale(1.5);transform-origin:0 0"><span style="display:inline-flex;${CUT}">a name that fits exactly</span></div>`,
  "an inline element that fits, scaled up": `<div style="${BOX};width:190px;transform:scale(1.5);transform-origin:0 0"><span style="${CUT}">a name that fits exactly</span></div>`,
  "a carousel of cards that do not shrink": `<div style="${BOX};overflow:hidden">${flex(`<div style="flex:none"><p style="margin:0;${CUT}">${LONG}</p></div><div style="flex:none"><p style="margin:0;${CUT}">${LONG}</p></div>`)}</div>`,
  "a flex box with a truncated child": `<div style="${BOX};display:flex;${CUT}"><span style="min-width:0;${CUT}">${LONG}</span></div>`,
  "a flex item that can shrink": flex(
    `<div style="min-width:0"><p style="margin:0;${CUT}">${LONG}</p></div>`
  ),
  "a flex item with overflow: hidden": flex(
    `<div style="overflow:hidden"><p style="margin:0;${CUT}">${LONG}</p></div>`
  ),
  "a row that scrolls": `<div style="${BOX};overflow-x:auto">${flex(`<div><p style="margin:0;${CUT}">${LONG}</p></div>`)}</div>`,
  "a table cell": `<table style="${BOX}"><tbody><tr><td><span style="${CUT}">${LONG}</span></td></tr></tbody></table>`,
  "a fixed grid column pushes past the edge": `<div style="${BOX};display:grid;grid-template-columns:200px 90px"><div style="display:flex;justify-content:space-between"><b>Logo</b><span style="${CUT}">Install the app</span></div><button>Open</button></div>`,
  "a grid item pulled over the padding": `<div style="${BOX};display:grid;padding:0 8px"><div style="display:flex;margin:0 -8px"><p style="margin:0;${CUT}">a name that nearly fills the row</p></div></div>`,
  "a working ellipsis": `<p style="${BOX};${CUT}">${LONG}</p>`,
  "an inline element in a truncated block": `<p style="${BOX};${CUT}"><b style="${CUT}">${LONG}</b></p>`,
  "another item is too wide": flex(
    `<div><p style="margin:0;${CUT}">Name</p></div><img alt="" style="flex:none;width:260px;height:20px">`
  ),
  "hidden text": `<p style="${BOX};visibility:hidden;text-overflow:ellipsis;white-space:nowrap">${LONG}</p>`,
  "short text": `<div style="${BOX}"><span style="${CUT}">Notes.pdf</span></div>`,
  "text that wraps": `<p style="${BOX};text-overflow:ellipsis">several words that wrap over a few lines in this box</p>`,
};

describe("dead-ellipsis", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each(Object.entries({ ...FAILS, ...PASSES }))(
    "%s",
    async (_name, html) => {
      document.body.innerHTML = `<section>${html}</section>`;
      engine = await audit("aa", [deadEllipsis]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("finds the ellipsis through a class and follows the fix", async () => {
    document.body.innerHTML = `<style>.name{text-overflow:ellipsis;white-space:nowrap;margin:0}.fixed{overflow:hidden}</style><section style="${BOX}"><p class="name">${LONG}</p></section>`;
    engine = await audit("aa", [deadEllipsis]);

    expect(engine.issues.size).toBe(1);

    document.querySelector("p")?.classList.add("fixed");

    await expect.poll(() => engine?.issues.size, { timeout: 6000 }).toBe(0);
  });
});
