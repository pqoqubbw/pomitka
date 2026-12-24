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

const engines: Engine[] = [];

describe("contrast under several layers", () => {
  afterEach(() => {
    for (const engine of engines.splice(0)) {
      engine.stop();
    }

    document.body.innerHTML = "";
  });

  it("counts a pseudo-element, a wrapper's opacity and a sibling layer over the same text together", async () => {
    document.body.innerHTML = `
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
  `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await settle(engine);

    expect(
      [...engine.issues.values()]
        .map(({ el, tier }) => `${el.id}:${tier}`)
        .toSorted()
    ).toStrictEqual([
      "both:review",
      "faded-both:review",
      ...(REPLAYS ? ["group:certain"] : ["group:review", "sheet:review"]),
      "wrapper:review",
    ]);
  });
});
