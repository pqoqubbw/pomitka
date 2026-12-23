import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

type Look = { ink: string; page: string; under: string; want?: string };

const FULL = "position: absolute; inset: 0";

const BLACK = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><rect width="80" height="40"/></svg>')}`;

const FADED = `<img alt="" src="${BLACK}" style="${FULL}; width: 100%; height: 100%; opacity: 0.05">`;

const stage = ({ ink, page, under, want = "" }: Look): string => `
  <style>
    @keyframes pulse { 50% { opacity: 0.5; } }
    @keyframes drift { to { transform: translate(-60px, 30px); } }
  </style>
  <div style="position: relative; isolation: isolate; overflow: hidden; width: 380px; height: 104px; background: ${page}">
    ${under}
    <a style="position: absolute; z-index: 1; left: 40px; top: 30px; padding: 8px 16px; background: rgba(128, 128, 128, 0.06); color: ${ink}; font: 14px/20px Arial" ${want}>Get a quote</a>
  </div>`;

const REVIEW = 'data-expect="contrast:review"';

const FAILS =
  'data-expect="contrast:certain" data-expect-webkit="contrast:review"';

const SCROLL_TIMELINES = CSS.supports("animation-timeline: scroll()");

const drawing = (shape: string): string =>
  `<svg viewBox="0 0 40 40" style="position: absolute; left: 0; top: 0; width: 40px; height: 40px; overflow: visible">${shape}</svg>`;

describe("layers that add up under a text", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it.each<[string, Look]>([
    [
      "reviews text over a pulsing group that also holds a faded photo",
      {
        ink: "rgb(72, 72, 72)",
        page: "rgb(255, 255, 255)",
        under: `<div style="${FULL}; animation: pulse 200s linear infinite">${FADED}<div style="${FULL}; background: linear-gradient(90deg, rgb(153, 153, 153) 50%, rgb(0, 0, 0))"></div></div>`,
        want: REVIEW,
      },
    ],
    [
      "reviews text beside a solid block that pulses",
      {
        ink: "rgb(72, 72, 72)",
        page: "rgb(255, 255, 255)",
        under: `<div style="${FULL}; background: rgb(153, 153, 153); animation: pulse 200s linear infinite"></div>`,
        want: REVIEW,
      },
    ],
    [
      "passes text over a block that pulses between light shades",
      {
        ink: "rgb(72, 72, 72)",
        page: "rgb(255, 255, 255)",
        under: `<div style="${FULL}; background: rgb(229, 231, 235); animation: pulse 2s linear infinite"></div>`,
      },
    ],
    [
      "reviews text over a wide glow whose gradients multiply",
      {
        ink: "rgb(51, 51, 51)",
        page: "rgb(255, 255, 255)",
        under:
          '<div style="position: absolute; inset: -300px; background: linear-gradient(#bbb, #bbb), linear-gradient(#bbb, #bbb), #bbb; background-blend-mode: multiply; filter: blur(80px)"></div>',
        want: REVIEW,
      },
    ],
    [
      "fails text over gradients that multiply",
      {
        ink: "rgb(51, 51, 51)",
        page: "rgb(255, 255, 255)",
        under: `<div style="${FULL}; background: linear-gradient(#bbb, #bbb), linear-gradient(#bbb, #bbb), #bbb; background-blend-mode: multiply"></div>`,
        want: FAILS,
      },
    ],
    [
      "fails text over two see-through layers that are fine one by one",
      {
        ink: "rgb(212, 248, 230)",
        page: "rgb(78, 15, 6)",
        under: `<div style="${FULL}; background: rgba(238, 25, 27, 0.63); opacity: 0.75"></div><div style="${FULL}; background: rgba(243, 17, 210, 0.68)"></div>`,
        want: FAILS,
      },
    ],
    [
      "passes text over two see-through layers that stay fine together",
      {
        ink: "rgb(255, 255, 255)",
        page: "rgb(10, 10, 14)",
        under: `<div style="${FULL}; background: rgba(80, 40, 160, 0.2)"></div><div style="${FULL}; background: rgba(40, 90, 160, 0.2)"></div>`,
      },
    ],
    [
      "never fails text that drifting and blended layers lift together",
      {
        ink: "rgb(27, 27, 27)",
        page: "rgb(59, 9, 233)",
        under: `<div style="${FULL}; background: rgba(34, 37, 48, 0.93); opacity: 0.54"></div><div style="${FULL}; background: rgba(224, 213, 28, 0.88); filter: blur(60px); animation: drift 300s linear infinite; opacity: 0.24"></div><div style="${FULL}; z-index: 0"><div style="${FULL}; background: rgba(204, 226, 224, 0.3)"></div><div style="${FULL}; background: rgba(203, 47, 227, 0.63); mix-blend-mode: screen"></div></div>`,
        want: REVIEW,
      },
    ],
    [
      "sees a ring whose stroke leaves the box of its svg",
      {
        ink: "rgb(68, 68, 68)",
        page: "rgb(255, 255, 255)",
        under: drawing(
          '<circle cx="20" cy="20" r="20" fill="none" stroke="rgb(50, 50, 50)" stroke-width="220"></circle>'
        ),
        want: FAILS,
      },
    ],
    [
      "sees a line that its viewBox makes thicker",
      {
        ink: "rgb(68, 68, 68)",
        page: "rgb(255, 255, 255)",
        under:
          '<svg viewBox="0 0 4 4" style="position: absolute; left: 0; top: 0; width: 40px; height: 40px; overflow: visible"><path d="M0 4h40" stroke="rgb(50, 50, 50)" stroke-width="7"></path></svg>',
        want: FAILS,
      },
    ],
    [
      "sees an arrow head past the end of its line",
      {
        ink: "rgb(68, 68, 68)",
        page: "rgb(255, 255, 255)",
        under: drawing(
          '<defs><marker id="arrow-head" markerWidth="160" markerHeight="100" refX="0" refY="50" markerUnits="userSpaceOnUse"><rect width="160" height="100" fill="rgb(50, 50, 50)"></rect></marker></defs><path d="M0 40h36" stroke="rgb(50, 50, 50)" marker-end="url(#arrow-head)"></path>'
        ),
        want: REVIEW,
      },
    ],
  ])("%s", async (_, look) => {
    document.body.innerHTML = stage(look);
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.runIf(SCROLL_TIMELINES)(
    "gives one answer for pinned text over a layer that scrolling dims",
    async () => {
      document.body.innerHTML = `
        <style>@keyframes dim { to { opacity: 0.1; } }</style>
        <div style="position: relative; height: 2400px; background: rgb(255, 255, 255)">
          <div style="position: fixed; inset: 0; background: rgb(20, 20, 20); animation: dim linear both; animation-timeline: scroll(); animation-range: 0 200px"></div>
          <p style="position: sticky; top: 20px; margin: 0; width: 200px; color: rgb(230, 230, 230); font: 16px/24px Arial" ${REVIEW}>Pinned words</p>
        </div>`;

      engine = await audit("aa", [contrast]);

      const running = engine;

      const shown = async (): Promise<void> => {
        await expect
          .poll(() => mismatches(running, "aa"), {
            interval: 50,
            timeout: 5000,
          })
          .toStrictEqual([]);
      };

      await shown();

      try {
        for (const top of [300, 0]) {
          window.scrollTo(0, top);
          engine.rescan();
          await engine.flushNow();
          await shown();
        }
      } finally {
        window.scrollTo(0, 0);
      }
    }
  );

  it.each([
    ["a clip path", "clip-path: inset(0)"],
    ["an isolated wrapper", "isolation: isolate"],
    ["a wrapper with a z-index", "position: relative; z-index: 1"],
  ])("sees a fixed layer inside %s under a fixed header", async (_, wrap) => {
    document.body.innerHTML = `
      <header style="position: fixed; z-index: 100; top: 0; left: 0; right: 0">
        <p style="margin: 30px 0 0 100px; width: 130px; color: rgb(255, 255, 255); font: 20px/27px Arial" ${FAILS}>How it works</p>
      </header>
      <section style="height: 700px; background: rgb(0, 0, 0)">
        <div style="${wrap}; height: 700px">
          <div style="position: fixed; inset: 0"><div style="${FULL}; background: rgb(204, 204, 204)"></div></div>
        </div>
      </section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
