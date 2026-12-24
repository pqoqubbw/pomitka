import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, REPLAYS } from "./helpers";
import { settle } from "./settle";

const VEIL = "rgba(240, 190, 60, 0.35)";

const SHEET = `<i style="position: absolute; inset: 0; background: ${VEIL}"></i>`;

const CARD =
  "position: relative; isolation: isolate; width: 300px; height: 80px; margin: 10px;";

const words = (id: string): string =>
  `<p id="${id}" style="position: relative; margin: 0; padding: 20px; color: #000; font: 700 30px Arial">Words</p>`;

const DRAWN = `<svg width="300" height="80" style="position: absolute; inset: 0"><rect width="300" height="80" fill="${VEIL}"/></svg>`;

const engines: Engine[] = [];

const tiersOf = async (html: string): Promise<string[]> => {
  document.body.innerHTML = html;

  for (const canvas of document.querySelectorAll("canvas")) {
    const context = canvas.getContext("2d");

    if (context !== null) {
      context.fillStyle = canvas.dataset.tone ?? "";
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
  }

  const engine = await audit("aa", [contrast]);

  engines.push(engine);
  await settle(engine);

  return [...engine.issues.values()]
    .map(({ el, tier }) => `${el.id}:${tier}`)
    .toSorted();
};

describe("contrast under several layers", () => {
  afterEach(() => {
    for (const engine of engines.splice(0)) {
      engine.stop();
    }

    document.body.innerHTML = "";
  });

  it("counts a pseudo-element, a wrapper's opacity and a sibling layer over the same text together", async () => {
    const found = await tiersOf(`
    <style>
      .stacked-veil::after { content: ""; position: absolute; inset: 0; background: ${VEIL}; }
      .stacked-fade::after { content: ""; position: absolute; inset: 0; background: #f0be3c; opacity: 0.35; }
    </style>
    <div style="${CARD} background: #888">${words("sheet")}${SHEET}</div>
    <div class="stacked-veil" style="${CARD} background: #888">${words("pseudo")}</div>
    <div class="stacked-veil" style="${CARD} background: #888">${words("both")}${SHEET}</div>
    <div class="stacked-fade" style="${CARD} background: #888">${words("faded-both")}${SHEET}</div>
    <div style="${CARD} background: #a0a4aa; opacity: 0.5">${words("group")}${SHEET}</div>
    <div style="${CARD} background: #fff"><div style="opacity: 0.45">${words("wrapper")}</div><i style="position: absolute; inset: 0; background: rgba(0, 0, 0, 0.4)"></i></div>
    <div style="${CARD} background: #fff"><div style="opacity: 0.8">${words("grain")}</div><i style="position: absolute; inset: 0; background: rgba(0, 0, 0, 0.04)"></i></div>
    <div class="stacked-veil" style="${CARD} background: #ddd"><i style="position: absolute; inset: 0; background: rgba(0, 0, 0, 0.1)"></i>${words("under")}</div>
  `);

    expect(found).toStrictEqual([
      "both:review",
      "faded-both:review",
      ...(REPLAYS ? ["group:certain"] : ["group:review", "sheet:review"]),
      "wrapper:review",
    ]);
  });

  it("sees a veil drawn by a canvas, a border, a border image or an svg", async () => {
    const found = await tiersOf(`
      <style>
        .drawn-veil::after { content: ""; position: absolute; inset: 0; background: ${VEIL}; }
        .drawn-over > :last-child { position: absolute; inset: 0; box-sizing: border-box; }
      </style>
      <div class="drawn-over" style="${CARD} background: #b4b1a5">${words("canvas")}<canvas width="300" height="80" data-tone="rgba(255, 255, 255, 0.6)"></canvas></div>
      <div class="drawn-over" style="${CARD} background: #b4b1a5">${words("blank")}<canvas width="300" height="80" data-tone="transparent"></canvas></div>
      <div class="drawn-over" style="${CARD} background: #777">${words("border")}<i style="border: 40px solid rgba(119, 119, 119, 0.6)"></i></div>
      <div class="drawn-over" style="${CARD} background: #777">${words("hairline")}<i style="border: 1px solid rgba(119, 119, 119, 0.6)"></i></div>
      <div class="drawn-over" style="${CARD} background: #777">${words("frame")}<i style="border: 1px solid; border-image: linear-gradient(rgba(119, 119, 119, 0.6), rgba(119, 119, 119, 0.6)) 1 fill"></i></div>
      <div style="${CARD} background: #888">${words("svg")}${DRAWN}</div>
      <div class="drawn-veil" style="${CARD} background: #888">${words("svg-both")}${DRAWN}</div>
    `);

    expect(found.filter((line) => !line.startsWith("svg:"))).toStrictEqual([
      "border:review",
      "canvas:review",
      "frame:review",
      "svg-both:review",
    ]);
  });

  it("lays a pseudo-element of the wrapper over text that fades inside it", async () => {
    const found = await tiersOf(`
      <style>.outer-veil::after { content: ""; position: absolute; inset: 0; background: rgba(217, 217, 217, 0.32); }</style>
      <div class="outer-veil" style="${CARD} background: rgb(0, 12, 0)"><p id="low" style="margin: 0; padding: 20px; color: rgba(197, 223, 201, 0.79); opacity: 0.66; font: 700 30px Arial">Words</p></div>
      <div class="outer-veil" style="${CARD} background: rgb(0, 12, 0)"><p id="high" style="margin: 0; padding: 20px; color: rgba(197, 223, 201, 0.79); opacity: 0.8; font: 700 30px Arial">Words</p></div>
      <div style="${CARD} background: #101010"><div style="position: relative; height: 80px; opacity: 0.6"><i style="position: absolute; inset: 0; background: rgba(255, 255, 255, 0.37)"></i><p id="sheet-under" style="position: relative; margin: 0; padding: 20px; color: #cfc4c7; font: 700 30px Arial">Words</p></div></div>
    `);

    expect(found).toStrictEqual([
      "low:certain",
      REPLAYS ? "sheet-under:certain" : "sheet-under:review",
    ]);
  });
});
