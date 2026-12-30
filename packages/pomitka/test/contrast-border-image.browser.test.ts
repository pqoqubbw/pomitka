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
    .cone { border-image: conic-gradient(#222 0 0) fill 0 / 0 / 0 100vw; }
    .ring { border-image: conic-gradient(#222 0 50%, #ddd 0) fill 0 / 0 / 0 100vw; }
    .disc { border-image: radial-gradient(circle at center, #222, #222) fill 0 / 0 / 0 100vw; }
    .wheel { border-image: conic-gradient(from 90deg in hsl longer hue, #f00 0 0, #f00) fill 0 / 0 / 0 100vw; }
    .vivid { border-image: linear-gradient(color(display-p3 0 1 0), #222) fill 0 / 0 / 0 100vw; }
    .blend { border-image: linear-gradient(#222, #ddd) fill 0 / 0 / 0 100vw; }
    .cut { border-image: linear-gradient(#222, #222) 10 fill / 20px / 0 100vw; }
    .rim { border: 2px solid transparent; border-image: linear-gradient(#222, #999) 1; }
    .under { position: absolute; inset: 0; z-index: -1; }
    .over::before { content: ""; position: absolute; inset: 0; z-index: -1; border-image: linear-gradient(#222, #222) fill 0; }
  </style>
  <div class="page">
    <p class="plate" id="plate" style="color: #fff">Book a call</p>
    <div class="band"><p id="band" style="color: #fff">A band as wide as the page</p></div>
    <div class="band"><p id="band-faint" style="color: #555">Faint on the band</p></div>
    <div class="cone"><p id="cone" style="color: #fff">On a band of one cone</p></div>
    <div class="cone"><p id="cone-faint" style="color: #555">Faint on the cone</p></div>
    <div class="ring"><p id="ring" style="color: #fff">On a cone of two colors</p></div>
    <div class="disc"><p id="disc" style="color: #fff">On a band of one disc</p></div>
    <div class="wheel"><p id="wheel" style="color: #fff">On a wheel of every hue</p></div>
    <div class="vivid"><p id="vivid" style="color: #fff">On a band that starts vivid</p></div>
    <div class="blend"><p id="blend" style="color: #fff">On a band of two colors</p></div>
    <div class="cut"><p id="cut" style="color: #fff">On a band with cut corners</p></div>
    <p class="rim" id="rim" style="color: #333">Inside a gradient rim</p>
    <p class="rim" id="rim-faint" style="color: #ccc">Faint inside a gradient rim</p>
    <p style="z-index: 0"><i class="under plate"></i><span id="under" style="color: #fff">Over a plate beside it</span></p>
    <p class="over" id="over" style="z-index: 0; color: #fff">Over a plate drawn by CSS</p>
  </div>`;

const FILL = "border-image: linear-gradient(#222, #222) fill 0 / 0 / 0";

const TABLES = `
  <style>
    .sheet { background: #fff; font: 16px/24px sans-serif; }
    .sheet td { padding: 0; }
    .dark { color: #222; }
    .light { color: #fff; }
  </style>
  <div class="sheet">
    <table style="border-collapse: collapse"><tr style="${FILL}"><td class="dark">Row</td><td class="light">Row</td></tr></table>
    <table style="border-collapse: collapse"><tr><td class="dark" style="${FILL}">Cell</td><td class="light" style="${FILL}">Cell</td></tr></table>
    <table><tr style="${FILL}"><td class="dark">Apart</td><td class="light">Apart</td></tr></table>
    <table style="border-collapse: collapse; ${FILL}"><tr><td class="dark">Table</td><td class="light">Table</td></tr></table>
  </div>`;

const STACKED = `
  <div style="background: #fff; font: 16px/24px sans-serif">
    <p id="ramp" style="color: #fff; background: linear-gradient(#fff, #eee); ${FILL}">Over a gradient</p>
    <p id="inset" style="color: #222; box-shadow: inset 0 0 0 200px #ddd; ${FILL}">Over an inset shadow</p>
  </div>`;

describe("text over a border image", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("onmarker.com, cleanip.io reads a fill of one color drawn by a border image and no other", async () => {
    document.body.innerHTML = PAGE;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    const found = [...engine.issues.values()].map(
      ({ el, reason, tier }) => `${el.id}:${tier}:${reason ?? ""}`
    );

    expect(found.toSorted()).toStrictEqual([
      "band-faint:certain:",
      `blend:review:${REASON}`,
      "cone-faint:certain:",
      `cut:review:${REASON}`,
      "over:review:a pseudo-element paints over or under the text",
      `plate:review:${REASON}`,
      "rim-faint:certain:",
      `ring:review:${REASON}`,
      "under:review:measured on its own background, but another element might cover it",
      `vivid:review:${REASON}`,
      `wheel:review:${REASON}`,
    ]);
  });

  it.each([
    ["on table parts, where browsers may not draw it", TABLES],
    ["over a gradient or an inset shadow", STACKED],
  ])("never fails text on a fill %s", async (_, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    const found = [...engine.issues.values()];
    const texts = document.querySelectorAll("p, td");

    expect(found.map(({ tier }) => tier)).toStrictEqual(
      [...texts].map(() => "review")
    );
  });

  it.each([
    [
      "body",
      `<style>html, body { height: 100%; } body { margin: 0; background: #fff; ${FILL}; }</style><div style="height: 150vh"></div><p class="dark">Dark below the fold</p><p class="light">Light below the fold</p>`,
    ],
    [
      "the legend of a fieldset",
      `<div style="background: #fff"><fieldset style="border: 0; ${FILL}"><legend><p class="dark">Dark</p></legend></fieldset><fieldset style="border: 0; ${FILL}"><legend><p class="light">Light</p></legend></fieldset></div>`,
    ],
  ])("never judges text by the border image of %s", async (_, html) => {
    document.body.innerHTML = `<style>p { margin: 0; font: 16px/24px sans-serif; } .dark { color: #222; } .light { color: #fff; }</style>${html}`;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect([...engine.issues.values()].map(({ tier }) => tier)).toStrictEqual([
      "review",
      "review",
    ]);
  });

  it("judges text on its gradient inside a border image that only draws a rim", async () => {
    document.body.innerHTML = `<style>p { margin: 0; padding: 8px; font: 16px/24px sans-serif; background: linear-gradient(#222, #333); border-image: linear-gradient(red, blue) 1 / 2px; }</style><p id="light" style="color: #fff">Light</p><p id="faint" style="color: #444">Faint</p>`;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(
      [...engine.issues.values()].map(({ el, tier }) => `${el.id}:${tier}`)
    ).toStrictEqual(["faint:certain"]);
  });
});
