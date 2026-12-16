import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const SEAM = 1;

const ROWS = 8;

const stripe = (): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 1;
  canvas.height = ROWS;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    paint.fillStyle = "rgb(0, 0, 0)";
    paint.fillRect(0, 0, 1, ROWS);
    paint.fillStyle = "rgb(255, 255, 255)";
    paint.fillRect(0, 0, 1, SEAM);
  }

  return canvas.toDataURL("image/png");
};

const line = (id: string, top: number, color: string, want: string): string =>
  `<p id="${id}" data-expect="${want}" data-expect-webkit="contrast:review" style="position: absolute; left: 12px; top: ${top}px; margin: 0; font: 16px/24px sans-serif; white-space: nowrap; color: ${color}">Text over a stretched picture</p>`;

describe("contrast over a picture the browser stretches", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it("bounds every pixel the smoothing can blend in, so text near a seam that shows a mid tone is never judged by the nearest source pixel", async () => {
    document.body.innerHTML = `<section style="position: relative; width: 320px; height: 1600px">
      <img alt="" src="${stripe()}" style="position: absolute; inset: 0; width: 100%; height: 100%">
      ${line("dark-near", 206, "rgb(0, 0, 0)", "contrast:review")}
      ${line("light-near", 236, "rgb(255, 255, 255)", "contrast:review")}
      ${line("dark-deep", 1000, "rgb(0, 0, 0)", "contrast:certain")}
      ${line("light-deep", 1040, "rgb(255, 255, 255)", "")}
    </section>`;

    await document.querySelector("img")?.decode();

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
