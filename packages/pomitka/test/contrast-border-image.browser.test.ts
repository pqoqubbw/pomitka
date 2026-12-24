import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";
import { settle } from "./settle";

const REASON = "a border image paints under the text";

const PLATE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='40'%3E%3Cpath d='M0 0H120L110 40H0Z' fill='%232B2B2B'/%3E%3C/svg%3E";

const PAGE = `
  <style>
    .page { background: #f6f6f6; padding: 24px; font: 16px/24px sans-serif; }
    .page p { position: relative; margin: 0 0 24px; width: 320px; }
    .plate { border: 8px solid transparent; border-image: url("${PLATE}") 8 14 8 8 fill; }
    .band { border-image: linear-gradient(#222, #222) fill 0 / 0 / 0 100vw; }
    .rim { border: 2px solid transparent; border-image: linear-gradient(#222, #999) 1; }
    .under { position: absolute; inset: 0; z-index: -1; }
    .over::before { content: ""; position: absolute; inset: 0; z-index: -1; border-image: linear-gradient(#222, #222) fill 0; }
  </style>
  <div class="page">
    <p class="plate" id="plate" style="color: #fff">Book a call</p>
    <div class="band"><p id="band" style="color: #fff">A band as wide as the page</p></div>
    <p class="rim" id="rim" style="color: #333">Inside a gradient rim</p>
    <p class="rim" id="rim-faint" style="color: #ccc">Faint inside a gradient rim</p>
    <p style="z-index: 0"><i class="under plate"></i><span id="under" style="color: #fff">Over a plate beside it</span></p>
    <p class="over" id="over" style="z-index: 0; color: #fff">Over a plate drawn by CSS</p>
  </div>`;

describe("text over a border image", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("onmarker.com never fails text on a fill drawn by a border image", async () => {
    document.body.innerHTML = PAGE;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    const found = [...engine.issues.values()].map(
      ({ el, reason, tier }) => `${el.id}:${tier}:${reason ?? ""}`
    );

    expect(found.toSorted()).toStrictEqual([
      `band:review:${REASON}`,
      "over:review:a pseudo-element paints over or under the text",
      `plate:review:${REASON}`,
      "rim-faint:certain:",
      "under:review:measured on its own background, but another element might cover it",
    ]);
  });
});
