import { afterEach, describe, expect, it } from "vitest";

import { LATE } from "../src/core/pixels";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const SEAM = 1;

const TIMINGS = 250;

const LISTED_WAIT = { interval: 50, timeout: LATE * 3 };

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

const split = (): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 400;
  canvas.height = 100;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    paint.fillStyle = "rgb(34, 34, 34)";
    paint.fillRect(0, 0, 400, 100);
    paint.fillStyle = "rgb(255, 255, 255)";
    paint.fillRect(0, 0, 200, 100);
  }

  return canvas.toDataURL("image/png");
};

const dense = (id: string, left: number, want: string): string =>
  `<div style="position: relative; width: 200px; height: 50px; margin-bottom: 8px"><img alt="" srcset="${split()} 2x" style="position: absolute; left: 0; top: 0"><p id="${id}" data-expect="${want}" data-expect-webkit="contrast:review" style="position: absolute; left: ${left}px; top: 13px; margin: 0; font: 16px/24px sans-serif; white-space: nowrap; color: rgb(255, 255, 255)">Snow</p></div>`;

const over = (inside: string): string =>
  `<div style="position: relative; width: 400px; height: 100px; margin-bottom: 8px"><img alt="" src="${split()}" style="position: absolute; inset: 0; width: 100%; height: 100%">${inside}</div>`;

const placed = (
  id: string,
  left: number,
  words: string,
  want: string
): string =>
  `<p id="${id}" data-expect="${want}" data-expect-webkit="contrast:review" style="position: absolute; left: ${left}px; top: 38px; margin: 0; font: 16px/24px sans-serif; white-space: nowrap; color: rgb(255, 255, 255)">${words}</p>`;

const EMPTY_GIF =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

const MOVING_GIF =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEKAAAALAAAAAABAAEAAAICRAEAIfkEAQoAAAAsAAAAAAEAAQAAAgJEAQA7";

const CUT_GIF = EMPTY_GIF.replace(/7$/u, "=");

const waiting = (src: string, color: string, want: string): string =>
  `<div style="position: relative; width: 400px; height: 60px; background: #fff"><img alt="" src="${src}" style="position: absolute; inset: 0; width: 100%; height: 100%"><p data-expect="${want}" data-expect-webkit="contrast:review" style="position: absolute; left: 12px; top: 18px; margin: 0; font: 16px/24px sans-serif; color: ${color}">Text over a placeholder</p></div>`;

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

  it("fails a line when one of its letters fails at its best, as the ACT rule judges each character, and keeps a line review when only punctuation sits on the light part", async () => {
    document.body.innerHTML = `<section>
      ${over(placed("split", 120, "Snow fell on the dark hills tonight", "contrast:certain"))}
      ${over(placed("dots", 184, "... dark hills tonight", "contrast:review"))}
      ${over(placed("dark", 220, "Dark hills tonight", ""))}
    </section>`;

    await Promise.all(
      [...document.querySelectorAll("img")].map(async (img) => {
        await img.decode();
      })
    );

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("maps a picture drawn from a 2x srcset candidate by its pixels, not by its size on the page", async () => {
    document.body.innerHTML = `<section>
      ${dense("on-light", 30, "contrast:certain")}
      ${dense("on-dark", 130, "")}
    </section>`;

    await Promise.all(
      [...document.querySelectorAll("img")].map(async (img) => {
        await img.decode();
      })
    );

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("passes text over the empty GIF that holds the place of a lazy picture, never fails it for certain, and leaves a moving or cut GIF for review (backtrace.io)", async () => {
    document.body.innerHTML = [
      waiting(EMPTY_GIF, "#222", ""),
      waiting(EMPTY_GIF, "#aaa", "contrast:review"),
      waiting(MOVING_GIF, "#222", "contrast:review"),
      waiting(CUT_GIF, "#222", "contrast:review"),
    ].join("");

    await Promise.all(
      [...document.querySelectorAll("img")].map(async (img) => {
        await img.decode();
      })
    );

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reads a picture the page loads with crossorigin once the browser no longer lists its request", async () => {
    const key = `photo-listed-${crypto.randomUUID()}-png`;

    await fetch(`/__pomitka/release/${key}`);
    performance.setResourceTimingBufferSize(0);
    performance.clearResourceTimings();

    try {
      document.body.innerHTML = `<div style="position: relative; width: 300px; height: 100px"><img alt="" crossorigin="anonymous" src="/__pomitka/hold/${key}" style="position: absolute; inset: 0; width: 100%; height: 100%"><p id="listed" data-expect="contrast:certain" data-expect-webkit="contrast:review" style="position: absolute; left: 160px; top: 38px; margin: 0; font: 16px/24px sans-serif; color: rgb(90, 90, 90)">Product</p></div>`;

      await document.querySelector("img")?.decode();
    } finally {
      performance.setResourceTimingBufferSize(TIMINGS);
    }

    engine = await audit("aa", [contrast]);

    const run = engine;

    await expect
      .poll(async () => {
        await run.flushNow();

        return [run.loading(), mismatches(run, "aa")];
      }, LISTED_WAIT)
      .toStrictEqual([false, []]);
  });
});
