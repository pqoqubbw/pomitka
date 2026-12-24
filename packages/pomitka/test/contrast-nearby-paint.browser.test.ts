import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const REVIEW = 'data-expect="contrast:review"';

const SCROLL_TIMELINES = CSS.supports("animation-timeline: scroll()");

const GRAY = "color: rgb(80, 80, 80)";

const SETTLE = { interval: 50, timeout: 6000 };

const stage = (css: string, layer: string, text: string): string => `
  <style>${css}</style>
  <div style="position: relative; width: 300px; height: 120px; background: rgb(255, 255, 255)">
    ${layer}
    <p style="position: absolute; z-index: 1; margin: 0; white-space: nowrap; font: 14px Arial; ${text}" ${REVIEW}>Some words here</p>
  </div>`;

const ringed = (box: string): string =>
  `<div style="position: absolute; left: 0; top: 0; width: 200px; height: 80px; ${box}"></div>`;

const SIDE = '<div class="side" style="position: absolute; inset: 0"></div>';

describe("paint near a text", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
    window.scrollTo(0, 0);
  });

  it.each([
    [
      "an inner shadow that starts inside a border",
      stage(
        "",
        ringed(
          "box-sizing: border-box; border: 16px solid transparent; box-shadow: inset 0 0 0 8px rgba(0, 0, 0, 0.6)"
        ),
        `left: 20px; top: 15px; ${GRAY}`
      ),
    ],
    [
      "an inner ring in a round corner",
      stage(
        "",
        ringed("border-radius: 30px; box-shadow: inset 0 0 0 7px rgb(0, 0, 0)"),
        `left: 9px; top: 8px; ${GRAY}`
      ),
    ],
    [
      "an inner ring inside a zoomed parent",
      stage(
        "",
        `<div style="zoom: 1.25">${ringed("box-shadow: inset 0 0 0 26px rgba(0, 0, 0, 0.6)")}</div>`,
        `left: 40px; top: 28px; ${GRAY}`
      ),
    ],
    [
      "an inner ring on a scaled box",
      stage(
        "",
        '<div style="position: absolute; left: 0; top: 0; width: 60px; height: 25px; transform: scale(4); transform-origin: 0 0; box-shadow: inset 0 0 0 4px rgba(0, 0, 0, 0.4)"></div>',
        `left: 20px; top: 12px; ${GRAY}`
      ),
    ],
    [
      "the shadow of a zoomed box",
      stage(
        "",
        '<div style="zoom: 4; position: absolute; left: 0; top: 0; width: 10px; height: 15px; box-shadow: 0 0 12px rgb(0, 0, 0)"></div>',
        "left: 52px; top: 20px; color: rgb(110, 110, 110)"
      ),
    ],
    [
      "a block pseudo-element of a sibling",
      stage(
        '.side::before { content: ""; display: block; height: 60px; background: rgba(0, 0, 0, 0.5); }',
        SIDE,
        `left: 20px; top: 20px; ${GRAY}`
      ),
    ],
    [
      "a pseudo-element painted over the text",
      stage(
        '.side { z-index: 2; } .side::before { content: ""; position: absolute; inset: 0; background: rgba(0, 0, 0, 0.5); }',
        SIDE,
        `left: 20px; top: 20px; ${GRAY}`
      ),
    ],
  ])("counts %s", async (_, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("does not fade the text with its pseudo-element", async () => {
    document.body.innerHTML = `
      <style>
        @keyframes pulse { from { opacity: 0.05; } to { opacity: 0.1; } }
        .lit { position: relative; width: 300px; padding: 20px; background: rgb(255, 255, 255); color: rgb(17, 17, 17); font: 14px Arial; }
        .lit::before { content: ""; position: absolute; inset: 0; background: rgb(0, 0, 0); animation: pulse 200s infinite; }
        .dot::before { inset: 26px auto auto 6px; width: 8px; height: 8px; }
      </style>
      <div class="lit" ${REVIEW}>Some words here</div>
      <div class="lit dot">Some words here</div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([0, -250, -500, -750])(
    "gives one answer over a looping background color %is into it",
    async (delay) => {
      document.body.innerHTML = stage(
        "@keyframes tone { 0%, 100% { background-color: rgba(0, 0, 0, 0.02); } 50% { background-color: rgba(0, 0, 0, 0.6); } }",
        `<div style="position: absolute; inset: 0; animation: tone 1000s linear ${delay}s infinite"></div>`,
        `left: 20px; top: 20px; ${GRAY}`
      );

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.runIf(SCROLL_TIMELINES).each([0, 1100, 2000])(
    "reviews pinned text under a cover that scrolling fades in, from %ipx",
    async (top) => {
      document.body.innerHTML = `
        <style>@keyframes rise { from { opacity: 0; } to { opacity: 0.6; } }</style>
        <div style="height: 2400px; background: rgb(255, 255, 255)">
          <p style="position: sticky; top: 20px; margin: 0; width: 200px; font: 14px Arial; ${GRAY}" ${REVIEW}>Pinned words</p>
        </div>
        <div style="position: fixed; inset: 0; background: rgb(0, 0, 0); animation: rise linear both; animation-timeline: scroll()"></div>`;

      window.scrollTo(0, top);

      engine = await audit("aa", [contrast]);

      const running = engine;

      await expect
        .poll(() => mismatches(running, "aa"), SETTLE)
        .toStrictEqual([]);
    }
  );

  it.each([0, 1400])(
    "passes text under an empty full-screen canvas, from %ipx",
    async (top) => {
      document.body.innerHTML = `
        <canvas width="300" height="200" style="position: fixed; inset: 0; z-index: 9; width: 100%; height: 100%; pointer-events: none"></canvas>
        <div style="height: 1600px"></div>
        <p style="margin: 0; width: 200px; color: rgb(0, 0, 0); font: 16px/24px Arial">Built on your systems</p>
        <div style="height: 1600px"></div>`;

      window.scrollTo(0, top);

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("reads text inside a line that runs around a card", async () => {
    const line = (radius: string): string =>
      `<svg aria-hidden="true" style="position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none"><rect width="100%" height="100%" ${radius} pathLength="100" fill="none" stroke="lab(78.5 -64.9 39.7)" stroke-width="2" stroke-dasharray="12 88" style="animation: run 9s steps(100) infinite"></rect></svg>`;

    document.body.innerHTML = `<style>@keyframes run { to { stroke-dashoffset: -100; } }</style>${[
      `rx="16"`,
      `rx="50%"`,
      "",
    ]
      .map(
        (radius) => `
        <div style="position: relative; width: 320px; height: 120px; margin: 20px; background: rgb(0, 0, 0); color: rgb(255, 255, 255); font: 14px/20px Arial">
          ${line(radius)}
          <p style="position: absolute; left: 100px; top: 50px; margin: 0">Builds in half the time</p>
          <p style="position: absolute; left: 100px; top: -10px; margin: 0" ${REVIEW}>Fast</p>
        </div>`
      )
      .join("")}`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
