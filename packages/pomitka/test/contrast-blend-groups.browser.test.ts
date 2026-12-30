import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";
import { settle } from "./settle";

const BLUES = "linear-gradient(135deg, #1d4ed8, #6d28d9)";

const pictureOf = (color: string): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 200;
  canvas.height = 60;

  const brush = canvas.getContext("2d");

  if (brush !== null) {
    brush.fillStyle = color;
    brush.fillRect(0, 0, 200, 60);
  }

  return canvas.toDataURL();
};

const glass = (
  fill: string,
  layer: string,
  color: string,
  wants = ""
): string =>
  `<div style="position: relative; backdrop-filter: blur(12px); background: ${fill}"><div style="position: absolute; inset: 0; ${layer}"></div><p style="position: relative; color: ${color}" ${wants}>Plans that grow with you</p></div>`;

const CERTAIN =
  'data-expect="contrast:certain" data-expect-webkit="contrast:review"';

const REVIEW = 'data-expect="contrast:review"';

const over = (style: string, tag = "div"): string =>
  tag === "img"
    ? `<img alt="" src="${pictureOf("#e8c9a0")}" style="position: absolute; inset: 0; width: 200px; height: 60px; ${style}">`
    : `<div style="position: absolute; inset: 0; background: #e8c9a0; ${style}"></div>`;

describe("contrast with blended layers", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each([
    [
      "keeps the blend of a glass card away from the page behind it",
      glass(
        "rgba(255, 255, 255, 0.1)",
        `background: ${BLUES}; mix-blend-mode: overlay`,
        "#fff",
        'data-expect-webkit="contrast:review"'
      ),
    ],
    [
      "fails words on a glass card whose blended fill has their color",
      glass(
        "none",
        "background: #334155; mix-blend-mode: soft-light",
        "#334155",
        CERTAIN
      ),
    ],
    [
      "does not blend words with the page behind the glass they sit on",
      '<div style="background: #e8c9a0"><div style="position: relative; backdrop-filter: blur(8px)"><p style="color: #111; mix-blend-mode: screen" data-expect-webkit="contrast:review">Plans that grow with you</p></div></div>',
    ],
    [
      "asks about words under a picture that multiplies into them",
      `<p style="color: #767676" ${REVIEW}>Paper texture</p>${over("mix-blend-mode: multiply", "img")}`,
    ],
    [
      "asks about words under a solid layer that multiplies into them",
      `<p style="color: #767676" ${REVIEW}>Paper texture</p>${over("mix-blend-mode: multiply")}`,
    ],
    [
      "says nothing about words an opaque picture hides",
      `<p style="color: #767676">Paper texture</p>${over("", "img")}`,
    ],
    [
      "sees the shade that a block without height draws under a sticky one",
      `<style>.shade::before { content: ""; position: absolute; inset: 0; background: #334155; opacity: 0.8 }</style><div class="shade"></div><div style="position: sticky; top: 0"><p style="color: #334155" ${CERTAIN}>Plans that grow with you</p></div>`,
    ],
    [
      "looks past a positioned wrapper that has no box",
      `<style>.shade::before { content: ""; position: absolute; inset: 0; background: rgba(203, 213, 225, 0.6) }</style><div style="height: 200px"></div><div style="position: relative; z-index: 0; height: 60px; background: #111"><div style="position: relative; display: contents"><div class="shade"></div><p style="position: relative; color: #0b1020" data-expect-webkit="contrast:review">Plans that grow with you</p></div></div>`,
    ],
    [
      "sees the shade drawn inside a positioned wrapper that has no box",
      `<style>.shade::before { content: ""; position: absolute; inset: 0; background: rgba(51, 65, 85, 0.8) }</style><div style="height: 200px"></div><div style="position: relative; z-index: 0; height: 60px; background: #fff"><div style="position: relative; display: contents"><div class="shade"></div><p style="position: relative; color: #334155" ${CERTAIN}>Plans that grow with you</p></div></div>`,
    ],
    [
      "reads pictures inside a sticky wrapper that has no box",
      `<div style="height: 200px"></div><div style="position: relative; z-index: 0; height: 60px; background: #111"><div style="position: sticky; top: 0; display: contents"><div style="position: absolute; inset: 0; background: url(${pictureOf("#9ca3af")}); opacity: 0.7"></div><div style="position: absolute; inset: 0; background: url(${pictureOf("#0b1020")}); mix-blend-mode: screen"></div></div><div style="display: contents"><p style="position: relative; color: #111" data-expect-webkit="contrast:review">Plans that grow with you</p></div></div>`,
    ],
    [
      "does not blend with the background of a wrapper that has no box",
      `<div style="position: relative; height: 60px; isolation: isolate"><div style="display: contents; background: #fff"><div style="position: absolute; inset: 0; background: #334155; mix-blend-mode: soft-light"></div><p style="position: relative; color: #334155" ${CERTAIN}>Plans that grow with you</p></div></div>`,
    ],
    [
      "keeps the order of layers inside a wrapper that has no box",
      `<div style="position: relative; z-index: 2; display: contents"><p style="position: relative; color: #334155">Plans that grow with you</p></div><div style="position: absolute; z-index: 1; inset: 0; background: #334155"></div>`,
    ],
  ])("%s", async (_name, html) => {
    document.body.innerHTML = `<style>p { margin: 0; padding: 10px; font: 16px Arial }</style><section style="position: relative; width: 200px; height: 60px; background: #fff">${html}</section>`;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
