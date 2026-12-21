import { afterEach, describe, expect, it, vi } from "vitest";

import { COVERED_REASON, MEDIA_REASON } from "../src/core/reasons";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, REPLAYS } from "./helpers";

type Drawn = { x: number; y: number; w: number; h: number };

const draw = (
  canvas: HTMLCanvasElement | null,
  rects: readonly Drawn[]
): void => {
  const paint = canvas?.getContext("2d") ?? null;

  if (paint === null) {
    return;
  }

  paint.fillStyle = "rgb(0, 0, 0)";

  for (const { h, w, x, y } of rects) {
    paint.fillRect(x, y, w, h);
  }
};

const REDRAW_WITHIN_A_SECOND_MS = 650;

const REDRAW_BEFORE_LAST_READ_MS = 300;

const BELOW_TEXT = 16;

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
      `<canvas width="1600" height="600" style="pointer-events: none; position: absolute; left: 0; top: 0; z-index: -10; width: 800px; height: 300px"></canvas>`,
      `<h3 data-expect="contrast:certain" style="margin: 0; font: 14px sans-serif; color: rgb(163, 163, 163)">Explore</h3>`
    ),
    ink: [
      { h: 600, w: 120, x: 0, y: 0 },
      { h: 600, w: 120, x: 1480, y: 0 },
    ],
    name: "a canvas backed at twice its css size that draws only at the sides",
  },
  {
    html: FOOTER(
      `<canvas width="1600" height="600" style="pointer-events: none; position: absolute; left: 0; top: 0; z-index: -10; width: 800px; height: 300px"></canvas>`,
      `<h3 data-expect="contrast:review" style="margin: 0; font: 14px sans-serif; color: rgb(10, 10, 10)">Explore</h3>`
    ),
    ink: [
      { h: 600, w: 120, x: 0, y: 0 },
      { h: 4, w: 4, x: 420, y: 12 },
    ],
    name: "a canvas backed at twice its css size with a dot under the text",
    reason: MEDIA_REASON,
  },
  {
    html: FOOTER(
      `<canvas width="800" height="300" style="pointer-events: none; position: absolute; left: -20px; top: -20px; z-index: -10; width: 800px; height: 300px; padding: 20px"></canvas>`,
      `<h3 data-expect="contrast:review" style="margin: 0; font: 14px sans-serif; color: rgb(10, 10, 10)">Explore</h3>`
    ),
    ink: [...SIDES, { h: 2, w: 2, x: 210, y: 6 }],
    name: "a padded canvas maps its content box under the text",
    reason: MEDIA_REASON,
  },
  {
    html: FOOTER(
      `<canvas width="800" height="300" style="pointer-events: none; position: absolute; left: -20px; top: -20px; z-index: -10; width: 800px; height: 300px; padding: 20px"></canvas>`,
      `<h3 data-expect="contrast:certain" style="margin: 0; font: 14px sans-serif; color: rgb(163, 163, 163)">Explore</h3>`
    ),
    ink: SIDES,
    name: "a padded canvas that draws only at the sides",
  },
  {
    html: FOOTER(
      `<div style="position: absolute; inset: 0; z-index: -10; filter: blur(4px)"><canvas width="800" height="300" style="pointer-events: none; display: block; width: 800px; height: 300px"></canvas></div>`,
      `<h3 data-expect="contrast:review" style="margin: 0; font: 14px sans-serif; color: rgb(10, 10, 10)">Explore</h3>`
    ),
    ink: SIDES,
    name: "a canvas under a blurring ancestor stays unknown",
    reason: COVERED_REASON,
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

const confirmed = async (running: Engine | null = null): Promise<Engine> => {
  const engine = running ?? (await audit("aa", [contrast]));

  await vi.waitFor(
    async () => {
      expect(engine.loading()).toBe(false);
      await engine.flushNow();
      expect(engine.loading()).toBe(false);
    },
    { interval: 50, timeout: 6000 }
  );

  return engine;
};

const reviews = (engine: Engine): (string | undefined)[] =>
  [...engine.issues.values()].flatMap((issue) =>
    issue.tier === "review" ? [issue.reason] : []
  );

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

    engine = await confirmed();

    expect(mismatches(engine, "aa")).toStrictEqual([]);

    expect(reviews(engine)).toStrictEqual(reason === undefined ? [] : [reason]);
  });

  it("keeps text in review when a still canvas redraws under it within a second", async () => {
    document.body.innerHTML = `<section>${FOOTER(
      SUNK_CANVAS,
      `<h3 style="margin: 0; font: 14px sans-serif; color: rgb(10, 10, 10)">Explore</h3>`
    )}</section>`;

    const canvas = document.querySelector("canvas");

    draw(canvas, SIDES);

    window.setTimeout(() => {
      draw(canvas, [{ h: 300, w: 800, x: 0, y: 0 }]);
    }, REDRAW_WITHIN_A_SECOND_MS);

    engine = await confirmed();

    expect(reviews(engine)).toStrictEqual([MEDIA_REASON]);
  });

  it("never judges text by the canvas as it was before a redraw", async () => {
    document.body.innerHTML = `<section>${FOOTER(
      SUNK_CANVAS,
      `<h3 style="margin: 0; font: 14px sans-serif; color: rgb(10, 10, 10)">Explore</h3>`
    )}</section>`;

    const canvas = document.querySelector("canvas");

    draw(canvas, SIDES);

    window.setTimeout(() => {
      draw(canvas, [{ h: 300, w: 800, x: 0, y: 0 }]);
    }, REDRAW_BEFORE_LAST_READ_MS);

    engine = await confirmed();

    expect(
      [...engine.issues.values()].map(
        (issue) => `${issue.tier}:${issue.reason ?? ""}`
      )
    ).toStrictEqual([REPLAYS ? "certain:" : `review:${MEDIA_REASON}`]);
  });

  it.each([
    { below: 250, expected: [], name: "far from the text", x: 100 },
    {
      below: BELOW_TEXT,
      expected: REPLAYS ? [] : [MEDIA_REASON],
      name: "inside the margin around the text",
      x: 205,
    },
  ])(
    "judges text over a canvas that keeps animating $name",
    async ({ below, expected, x }) => {
      document.body.innerHTML = `<section>${FOOTER(
        SUNK_CANVAS,
        `<h3 style="margin: 0; font: 14px sans-serif; color: rgb(10, 10, 10)">Explore</h3>`
      )}</section>`;

      const canvas = document.querySelector("canvas");
      const paint = canvas?.getContext("2d") ?? null;
      const text = document.querySelector("h3")?.getBoundingClientRect();
      const top = canvas?.getBoundingClientRect().top ?? 0;
      const at = { x, y: Math.ceil((text?.bottom ?? 0) - top) + below };
      let step = 0;
      const timer = window.setInterval(() => {
        step += 1;
        paint?.clearRect(at.x, at.y, 12, 4);
        draw(canvas, [{ h: 2, w: 2, x: at.x + (step % 2) * 8, y: at.y }]);
      }, 50);

      draw(canvas, SIDES);

      try {
        engine = await confirmed();

        expect(reviews(engine)).toStrictEqual(expected);

        engine.rescan();
        await confirmed(engine);

        expect(reviews(engine)).toStrictEqual(expected);
      } finally {
        window.clearInterval(timer);
      }
    }
  );
});
