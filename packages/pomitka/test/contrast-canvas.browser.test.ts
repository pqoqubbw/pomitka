import { afterEach, describe, expect, it } from "vitest";

import { COVERED_REASON } from "../src/core/reasons";
import { contrast, MEDIA_REASON } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

type Drawn = { x: number; y: number; w: number; h: number };

const draw = (canvas: HTMLCanvasElement, rects: readonly Drawn[]): void => {
  const paint = canvas.getContext("2d");

  if (paint === null) {
    return;
  }

  paint.fillStyle = "rgb(0, 0, 0)";

  for (const { h, w, x, y } of rects) {
    paint.fillRect(x, y, w, h);
  }
};

const SIDES: readonly Drawn[] = [
  { h: 300, w: 60, x: 0, y: 0 },
  { h: 300, w: 60, x: 740, y: 0 },
];

const FOOTER = (canvas: string, body: string): string => `
  <div style="background: rgb(255, 255, 255); font: 14px sans-serif">
    <footer style="position: relative; padding-top: 40px">
      <div style="position: relative; isolation: isolate; display: grid; padding: 0 200px 40px">
        ${canvas}
        <div style="display: flex; flex-direction: column; gap: 16px">${body}</div>
      </div>
    </footer>
  </div>`;

const SUNK_CANVAS = `<canvas width="800" height="300" style="pointer-events: none; position: absolute; left: 0; top: 0; z-index: -10; width: 800px; height: 300px"></canvas>`;

const CASES: readonly {
  html: string;
  ink: readonly Drawn[];
  name: string;
  reason?: string;
}[] = [
  {
    html: FOOTER(
      SUNK_CANVAS,
      `<h3 data-expect="contrast:certain" style="margin: 0; font: 14px sans-serif; color: rgb(163, 163, 163)">Explore</h3>
       <ul style="margin: 0; padding: 0; list-style: none"><li><a style="position: relative; display: block; color: rgb(10, 10, 10)">Startups</a></li></ul>`
    ),
    ink: SIDES,
    name: "mintlify.com footer links over a sunk dot canvas that draws only at the sides",
  },
  {
    html: FOOTER(
      SUNK_CANVAS,
      `<h3 data-expect="contrast:certain" style="margin: 0; font: 14px sans-serif; color: rgb(163, 163, 163)">Explore</h3>`
    ),
    ink: [{ h: 1, w: 1, x: 797, y: 297 }],
    name: "a canvas with a single dot far from the text",
  },
  {
    html: FOOTER(
      SUNK_CANVAS,
      `<div style="position: relative; padding: 16px; background: rgb(255, 255, 255)">
         <p data-expect="contrast:certain" style="margin: 0; color: rgb(163, 163, 163)">Lovable builds its coding platform</p>
         <a style="display: block; color: rgb(10, 10, 10)">Read Lovable's story</a>
       </div>`
    ),
    ink: [{ h: 300, w: 800, x: 0, y: 0 }],
    name: "a card with an opaque fill over a sunk canvas drawn everywhere",
  },
  {
    html: FOOTER(
      SUNK_CANVAS,
      `<h3 data-expect="contrast:review" style="margin: 0; font: 14px sans-serif; color: rgb(10, 10, 10)">Explore</h3>`
    ),
    ink: [...SIDES, { h: 2, w: 2, x: 210, y: 6 }],
    name: "a dot the canvas draws under the text keeps it in review as a background",
    reason: MEDIA_REASON,
  },
  {
    html: FOOTER(
      `<canvas width="800" height="300" style="pointer-events: none; position: absolute; left: 0; top: 0; z-index: 1; width: 800px; height: 300px"></canvas>`,
      `<h3 data-expect="contrast:review" style="margin: 0; font: 14px sans-serif; color: rgb(163, 163, 163)">Explore</h3>`
    ),
    ink: [{ h: 2, w: 2, x: 210, y: 6 }],
    name: "a canvas drawn above failing text still covers it",
    reason: COVERED_REASON,
  },
  {
    html: FOOTER(
      `<canvas width="800" height="300" style="pointer-events: none; position: absolute; left: 0; top: 0; z-index: 1; width: 800px; height: 300px"></canvas>`,
      `<h3 data-expect="contrast:certain" style="margin: 0; font: 14px sans-serif; color: rgb(163, 163, 163)">Explore</h3>`
    ),
    ink: SIDES,
    name: "a canvas above the text that draws nothing over it",
  },
  {
    html: FOOTER(
      SUNK_CANVAS,
      `<h3 data-expect="contrast:review" style="margin: 0; font: 14px sans-serif; color: rgb(10, 10, 10)">Explore</h3>`
    ),
    ink: [],
    name: "a canvas that reads back empty everywhere stays unknown",
    reason: MEDIA_REASON,
  },
];

describe("contrast over a canvas", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each(CASES)("$name", async ({ html, ink, reason }) => {
    document.body.innerHTML = `<section>${html}</section>`;

    for (const canvas of document.querySelectorAll("canvas")) {
      draw(canvas, ink);
    }

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);

    expect(
      [...engine.issues.values()].flatMap((issue) =>
        issue.tier === "review" ? [issue.reason] : []
      )
    ).toStrictEqual(reason === undefined ? [] : [reason]);
  });
});
