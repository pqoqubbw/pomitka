import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, REPLAYS } from "./helpers";
import { settle } from "./settle";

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

const ONLY_WEBKIT_ASKS = 'data-expect-webkit="contrast:review"';

const NIGHT = "linear-gradient(150deg, #1c1c1c 16%, #0b0b0b 80%)";

const DARK_CARD = "background: linear-gradient(#242424, #262626)";

const GECKO = CSS.supports("-moz-appearance", "none");

const SCROLL_TIMELINES = CSS.supports("animation-timeline: scroll()");

const halves = (top: string, low: string): string => {
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d");

  canvas.width = 40;
  canvas.height = 80;

  for (const [at, tone] of [top, low].entries()) {
    if (pen !== null) {
      pen.fillStyle = tone;
      pen.fillRect(0, at * 40, 40, 40);
    }
  }

  return `url(${canvas.toDataURL()})`;
};

const stripes = async (): Promise<string> => {
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d");

  canvas.width = 38;
  canvas.height = 38;

  if (pen !== null) {
    pen.globalAlpha = 0.24;
    pen.fillRect(0, 0, 38, 4);
  }

  const file = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve);
  });

  return file === null ? "none" : `url(${URL.createObjectURL(file)})`;
};

const drawing = (shape: string): string =>
  `<svg viewBox="0 0 40 40" style="position: absolute; left: 0; top: 0; width: 40px; height: 40px; overflow: visible">${shape}</svg>`;

const over = (under: string, ink: string, want: string): string => `
  <style>
    @keyframes glow { 50% { opacity: 0.4; } }
    .veil::before { content: ""; position: absolute; inset: 0; opacity: 0.1; background: rgb(0, 0, 0); animation: glow 200s linear var(--wait) infinite; }
  </style>
  <div style="position: relative; isolation: isolate; width: 300px; height: 60px; background: rgb(255, 255, 255)">
    ${under}
    <p style="position: absolute; z-index: 1; left: 40px; top: 10px; margin: 0; color: ${ink}; font: 14px/20px Arial" ${want}>Get a quote</p>
  </div>`;

const inner = (tone: string): string => `box-shadow: inset 0 0 0 200px ${tone}`;

const DARK_INK = "rgb(80, 80, 80)";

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
          '<div style="position: absolute; inset: -300px; background: linear-gradient(#bbb, #bbb), linear-gradient(#bbb, #bbb), #bbb; background-blend-mode: multiply; filter: blur(200px)"></div>',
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
        want: FAILS,
      },
    ],
  ])("%s", async (_, look) => {
    document.body.innerHTML = stage(look);
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each(["linear-gradient(#222 0 0)", "conic-gradient(#222 0 0)"])(
    "reads the color that blended gradients paint (%s)",
    async (top) => {
      document.body.innerHTML = `
        <main style="padding: 20px; font: 16px/24px Arial; background: ${top}, linear-gradient(#ddd, #ddd); background-blend-mode: difference">
          <p style="color: #fff" data-expect="contrast:certain" data-expect-webkit="contrast:review">Light words</p>
          <p style="color: #111" data-expect="" data-expect-webkit="contrast:review">Dark words</p>
        </main>`;

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([
    ["#888 linear-gradient(#000, #000)", "screen"],
    ["#888 linear-gradient(#fff, #fff)", "multiply"],
    ["rgba(0, 0, 0, 0.47) linear-gradient(#ffffff80, #ffffff80)", "multiply"],
  ])(
    "blends the color of the page with its own gradient (%s, %s)",
    async (background, mode) => {
      document.body.innerHTML = `<style>body { background: ${background}; background-blend-mode: ${mode}; font: 16px/24px Arial; }</style>
        <p style="color: #000" ${ONLY_WEBKIT_ASKS}>Dark words</p><p style="color: #555" ${FAILS}>Gray words</p>`;

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("reads a faint pattern that the page blends into its color (oplatisanaladitsa.sk)", async () => {
    document.body.innerHTML = `<style>body { background: ${await stripes()} #76cfe8; background-blend-mode: overlay; font: 16px/24px Arial; }</style>
      <p style="color: #004552" ${ONLY_WEBKIT_ASKS}>Dark words</p><p style="color: #577" ${FAILS}>Pale words</p>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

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

  const sheets = (css: string, count: number): string =>
    `<div style="${FULL}; ${css}"></div>`.repeat(count);

  it.each([
    ["photos", "rgb(72, 72, 72)", FADED.replace("0.05", "0.12").repeat(4)],
    [
      "sheets with a shadow",
      "rgb(72, 72, 72)",
      sheets(
        "background: rgba(0, 0, 0, 0.12); box-shadow: 0 0 4px rgb(0, 0, 0)",
        4
      ),
    ],
    [
      "blended wrappers",
      "rgb(72, 72, 72)",
      `<div style="${FULL}; mix-blend-mode: multiply">${sheets("background: rgba(0, 0, 0, 0.12)", 1)}</div>`.repeat(
        4
      ),
    ],
    [
      "a photo and a sheet",
      "rgb(72, 72, 72)",
      FADED.replace("0.05", "0.22") +
        sheets("background: rgba(0, 0, 0, 0.24)", 1),
    ],
    [
      "pseudo-elements",
      "rgb(72, 72, 72)",
      `<div class="twice" style="${FULL}; --tone: rgba(0, 0, 0, 0.25)"></div>`,
    ],
  ])("never passes text that a stack of %s darkens", async (_, ink, under) => {
    document.body.innerHTML = `
      <style>
        .twice::before, .twice::after { content: ""; position: absolute; inset: 0; background: var(--tone); }
      </style>
      <div style="position: relative; isolation: isolate; width: 380px; height: 104px; background: rgb(255, 255, 255)">
        ${under}
        <p style="position: absolute; z-index: 1; left: 40px; top: 30px; margin: 0; color: ${ink}; font: 14px/20px Arial">Get a quote</p>
      </div>`;

    engine = await audit("aa", [contrast]);

    expect(
      [...engine.issues.values()].map((issue) => issue.tier)
    ).not.toStrictEqual([]);
  });

  it("does not fail text that two pseudo-elements lighten enough", async () => {
    document.body.innerHTML = `
      <style>
        .twice::before, .twice::after { content: ""; position: absolute; inset: 0; background: rgba(255, 255, 255, 0.2); }
      </style>
      <div style="position: relative; isolation: isolate; width: 380px; height: 104px; background: rgb(110, 110, 110)">
        <div class="twice" style="${FULL}"></div>
        <p style="position: absolute; z-index: 1; left: 40px; top: 30px; margin: 0; color: rgb(40, 40, 40); font: 14px/20px Arial" data-expect-webkit="contrast:review">Get a quote</p>
      </div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    [
      "a tinted chip",
      "color: rgb(43, 43, 43); background: rgba(0, 0, 0, 0.3)",
      sheets("background: rgba(191, 191, 191, 0.6)", 2),
    ],
    [
      "faded text",
      "color: rgb(60, 60, 60); opacity: 0.75",
      sheets("background: rgba(0, 0, 0, 0.06)", 4),
    ],
  ])("adds the sheets up below %s", async (_, look, under) => {
    document.body.innerHTML = `
      <div style="position: relative; isolation: isolate; width: 380px; height: 104px; background: rgb(255, 255, 255)">
        ${under}
        <a style="position: absolute; z-index: 1; left: 40px; top: 30px; padding: 8px; font: 14px/20px Arial; ${look}" ${FAILS}>Get a quote</a>
      </div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    ["passes", "rgba(0, 0, 0, 0.5)", "rgba(255, 255, 255, 0.4)", ""],
    [
      "fails",
      "rgba(255, 255, 255, 0.4)",
      "rgba(0, 0, 0, 0.5)",
      'data-expect="contrast:certain"',
    ],
  ])(
    "%s text whose ::before is raised above the ::after by z-index",
    async (_, before, after, want) => {
      document.body.innerHTML = `
        <style>
          .pair::before, .pair::after { content: ""; position: absolute; inset: 0; }
          .pair::before { z-index: 1; background: ${before}; }
          .pair::after { background: ${after}; }
        </style>
        <div class="pair" style="position: relative; isolation: isolate; width: 300px; background: rgb(255, 255, 255)">
          <p style="position: relative; margin: 0; color: rgb(0, 0, 0); font: 30px/40px Arial" ${want}>Get a quote</p>
        </div>`;

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([
    ["rgb(17, 17, 17)", ""],
    ["rgb(153, 153, 153)", "contrast:certain"],
  ])(
    "reads an opaque bar with a drop shadow under %s text (contentmarketinginstitute.com)",
    async (ink, want) => {
      document.body.innerHTML = `
        <div style="position: relative; width: 380px; height: 52px; background: rgb(30, 41, 59)">
          <div style="position: absolute; inset: 0; background: rgb(255, 255, 255); filter: drop-shadow(rgba(0, 0, 0, 0.12) 0 3px 3px)"></div>
          <p style="position: relative; margin: 0; padding: 16px; color: ${ink}; font: 16px/20px Arial" data-expect="${want}" data-expect-webkit="contrast:review">Resources</p>
        </div>`;

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("passes text over glows that drift without fading", async () => {
    document.body.innerHTML = `
      <style>@keyframes blob { 50% { transform: translate(20px, -20px); } }</style>
      <div style="position: relative; isolation: isolate; width: 380px; height: 104px; background: rgb(255, 255, 255)">
        ${sheets("background: rgb(120, 80, 240); filter: blur(24px); opacity: 0.2; animation: blob 7s infinite", 1)}
        ${sheets("background: rgb(120, 80, 240); opacity: 0.02; animation: blob 7s infinite", 1)}
        <p style="position: absolute; z-index: 1; left: 40px; top: 30px; margin: 0; color: rgb(55, 65, 81); font: 14px/20px Arial">Get a quote</p>
      </div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("keeps the rule running beside an svg marker with a colon in its id", async () => {
    const host = document.createElement("div");

    host.attachShadow({ mode: "open" }).innerHTML = `
      <div style="position: relative; background: rgb(255, 255, 255)">
        <svg width="40" height="20" style="overflow: visible; position: absolute"><defs><marker id=":r1:" markerWidth="4" markerHeight="4"><path d="M0 0L4 2L0 4z"/></marker></defs><path d="M0 5H30" stroke="#333" marker-end="url(#:r1:)"/></svg>
        <p style="position: relative; margin: 0; color: rgb(200, 200, 200); font: 14px/20px Arial">Get a quote</p>
      </div>`;

    document.body.replaceChildren(host);

    engine = await audit("aa", [contrast]);

    expect(
      [...engine.issues.values()].map((issue) => issue.tier)
    ).toStrictEqual([REPLAYS ? "certain" : "review"]);
  });

  it.each(["scale: 0 1", "scale: 1 0", "scale: 0"])(
    "ignores an underline collapsed with %s until hover",
    async (scale) => {
      document.body.innerHTML = `
        <style>
          .line::before { content: ""; position: absolute; left: 0; bottom: 0; width: 100%; height: 1px; background: rgb(23, 23, 23); transform-origin: left; ${scale}; transition: scale 0.3s; }
        </style>
        <div style="background: rgb(255, 243, 173)">
          <a class="line" href="/fr" style="position: relative; display: inline-block; color: rgb(23, 23, 23); font: 16px/24px Arial">Francais</a>
        </div>`;

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([
    ["rgba(255, 255, 255, 0.88)", ""],
    ["rgba(255, 255, 255, 0.2)", REVIEW],
  ])(
    "weighs a shifted photo in a pseudo-element under a button of %s",
    async (fill, want) => {
      document.body.innerHTML = `
        <style>
          .hero::before { content: ""; position: absolute; top: 0; left: 50%; width: 120%; height: 100%; transform: translateX(-50%) rotate(2deg) skewX(4deg); opacity: 0.9; background: url("${BLACK}") center / cover; }
        </style>
        <section class="hero" style="position: relative; isolation: isolate; overflow: hidden; width: 380px; height: 120px; background: rgb(255, 255, 255)">
          <button type="button" style="position: relative; margin: 40px; border: 0; padding: 8px 16px; background: ${fill}; color: rgb(23, 25, 28); font: 14px/20px Arial" data-expect-webkit="contrast:review" ${want}>Book a demo</button>
        </section>`;

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each([
    ["one", inner("rgba(0, 0, 0, 0.4)"), 1, DARK_INK, FAILS],
    ["four", inner("rgba(0, 0, 0, 0.12)"), 4, DARK_INK, FAILS],
    [
      "a soft one",
      "box-shadow: inset 0 0 120px 40px rgba(0, 0, 0, 0.8)",
      1,
      DARK_INK,
      FAILS,
    ],
    [
      "one over a fill",
      `background: rgba(0, 0, 0, 0.2); ${inner("rgba(0, 0, 0, 0.2)")}`,
      1,
      DARK_INK,
      FAILS,
    ],
    [
      "a dark one under light text",
      `background: rgba(0, 0, 0, 0.3); ${inner("rgba(0, 0, 0, 0.5)")}`,
      1,
      "rgb(255, 255, 255)",
      'data-expect-webkit="contrast:review"',
    ],
    ["a thin one", "box-shadow: inset 0 0 0 1px rgb(0, 0, 0)", 1, DARK_INK, ""],
  ])("counts the inner shadow of a layer: %s", async (...row) => {
    const [, css, count, ink, want] = row;

    document.body.innerHTML = over(sheets(css, count), ink, want);
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("keeps an inner shadow wider than its box inside that box", async () => {
    document.body.innerHTML = over(
      `<div style="position: absolute; left: 0; top: 0; width: 30px; height: 60px; ${inner("rgb(0, 0, 0)")}"></div>`,
      DARK_INK,
      ""
    );

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each(["0s", "-50s", "-100s", "-170s"])(
    "gives one answer over a pseudo-element that fades in a loop, started at %s",
    async (wait) => {
      document.body.innerHTML = over(
        `<div class="veil" style="${FULL}; --wait: ${wait}"></div>`,
        DARK_INK,
        REVIEW
      );

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("passes header text beside a sticky sidebar it never meets", async () => {
    document.body.innerHTML = `
      <header style="position: fixed; z-index: 50; top: 0; left: 0; right: 0; height: 44px">
        <a style="position: absolute; left: 240px; top: 12px; color: rgb(34, 34, 34); font: 14px/20px Arial">Pricing page</a>
      </header>
      <div style="isolation: isolate; display: flex; align-items: flex-start; background: rgb(255, 255, 255)">
        <aside style="position: sticky; top: 0; flex: none; width: 200px; height: 300px; background: rgb(17, 17, 17)"></aside>
        <main style="flex: 1; height: 2400px; background: rgb(255, 255, 255)"></main>
      </div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    ["a layer that hides the failure", "rgb(25, 26, 29)", "", REVIEW],
    [
      "a layer that keeps the failure",
      "rgb(240, 240, 240)",
      "",
      'data-expect="contrast:certain"',
    ],
    [
      "a layer off to the side",
      "rgb(25, 26, 29)",
      "left: 340px",
      'data-expect="contrast:certain"',
    ],
  ])(
    "weighs %s, once a script fades it in under light text",
    async (_, fill, place, want) => {
      document.body.innerHTML = `
        <div style="position: relative; background: rgb(255, 255, 255)">
          <div id="dark" style="${FULL}; background: ${fill}; ${place}"></div>
          <h2 style="position: relative; margin: 0; width: 300px; color: rgb(250, 250, 250); font: 30px/40px Arial" ${want}>Hours saved</h2>
        </div>`;

      document
        .querySelector<HTMLElement>("#dark")
        ?.style.setProperty("opacity", "0");

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each<[string, { back: string; card: string; ink: string; want?: string }]>(
    [
      [
        "passes light text on a dark card that lets a dark gradient through",
        { back: NIGHT, card: "background: #242424", ink: "#d9d9d9" },
      ],
      [
        "never fails light text on a gradient card that lets a dark gradient through",
        { back: NIGHT, card: DARK_CARD, ink: "#fff", want: ONLY_WEBKIT_ASKS },
      ],
      [
        "fails light text on a dark card that lets a light gradient through",
        {
          back: "linear-gradient(#fff, #eee)",
          card: DARK_CARD,
          ink: "#d9d9d9",
          want: FAILS,
        },
      ],
      [
        "fails dark text on a white card that lets a dark gradient through",
        {
          back: NIGHT,
          card: "background: #fff",
          ink: "#555",
          want: 'data-expect="contrast:certain"',
        },
      ],
    ]
  )("%s", async (_name, { back, card, ink, want = "" }) => {
    document.body.innerHTML = `
      <div style="padding: 20px; background: ${back}">
        <div style="padding: 16px; opacity: 0.6; ${card}">
          <p style="margin: 0; color: ${ink}; font: 16px/24px Arial" ${want}>Read more</p>
        </div>
      </div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("passes text on a dark card whose wrapper lets a dark gradient through", async () => {
    document.body.innerHTML = `
      <div style="padding: 20px; background: ${NIGHT}">
        <div style="opacity: 0.6">
          <p style="margin: 0; padding: 16px; ${DARK_CARD}; color: #fff; font: 16px/24px Arial" ${ONLY_WEBKIT_ASKS}>Read more</p>
        </div>
      </div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each<[string, { back: string; card: string; ink: string; want: string }]>([
    [
      "fails light text on a dark card that lets a white sibling through",
      { back: "#fff", card: "#242424", ink: "#d9d9d9", want: FAILS },
    ],
    [
      "passes light text on a dark card that lets a dark sibling through",
      {
        back: "#111",
        card: "#242424",
        ink: "#fff",
        want: ONLY_WEBKIT_ASKS,
      },
    ],
  ])("%s", async (_name, { back, card, ink, want }) => {
    document.body.innerHTML = `
      <style>body { background: #000; }</style>
      <div style="position: relative; isolation: isolate; padding: 20px">
        <div style="${FULL}; z-index: -1; background: ${back}"></div>
        <div style="position: relative; opacity: 0.6">
          <p style="margin: 0; padding: 16px; background: ${card}; color: ${ink}; font: 16px/24px Arial" ${want}>Read more</p>
        </div>
      </div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reports the painted colors of a card that lets a dark sibling through", async () => {
    document.body.innerHTML = `
      <div style="position: relative; isolation: isolate; padding: 20px">
        <div style="${FULL}; z-index: -1; background: #111"></div>
        <div style="position: relative; opacity: 0.6">
          <p style="margin: 0; padding: 16px; background: #fff; color: #555; font: 16px/24px Arial" data-expect="contrast:certain">Read more</p>
        </div>
      </div>`;

    engine = await audit("aa", [contrast]);

    const [issue] = engine.issues.values();

    expect(mismatches(engine, "aa")).toStrictEqual([]);

    expect(Number(issue?.data?.ratio) > 4).toBe(REPLAYS);
  });

  it.each<[string, { ink: string; top: number; want: string }]>([
    [
      "passes dark text on the light half of a page picture",
      { ink: "#222", top: 700, want: ONLY_WEBKIT_ASKS },
    ],
    [
      "fails light text on the light half of a page picture",
      { ink: "#ddd", top: 700, want: FAILS },
    ],
    [
      "passes light text on the dark half of a page picture",
      { ink: "#ddd", top: 900, want: ONLY_WEBKIT_ASKS },
    ],
  ])("%s", async (_name, { ink, top, want }) => {
    document.body.innerHTML = `
      <style>body { margin: 0 30px; padding-top: 50px; height: 1550px; background: ${halves("#fff", "#333")} 0 0 / 100% 100% no-repeat; }</style>
      <p style="position: absolute; left: 100px; top: ${top}px; margin: 0; color: ${ink}; font: 16px/24px Arial" ${want}>Read more</p>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reads text near a wrapper whose pseudo-element paints only below the text", async () => {
    document.body.innerHTML = `
      <style>
        .art { position: absolute; left: 0; top: 0; width: 600px; height: 400px; }
        .art::before { content: ""; position: absolute; inset: 140px 0 0; background: #e14; }
      </style>
      <div style="position: relative; width: 600px; height: 400px">
        <div class="art"></div>
        <div style="${FULL}; background: radial-gradient(circle at 20% 80%, #222 10px, transparent 12px)"></div>
        <p style="position: relative; margin: 0; padding: 20px; color: #0f1b29; font: 16px/24px Arial" ${ONLY_WEBKIT_ASKS}>Read more</p>
      </div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each<[string, string, string]>([
    ["flex", "#eee", ONLY_WEBKIT_ASKS],
    ["flex", "#444", FAILS],
    ["grid", "#eee", ONLY_WEBKIT_ASKS],
    ["grid", "#444", FAILS],
  ])(
    "paints an absolute hero background with an order under later text in %s (att.com, %s)",
    async (display, ink, want) => {
      document.body.innerHTML = `
      <div style="position: relative; display: ${display}; width: 380px; height: 104px; background: #fff">
        <div style="${FULL}; order: 1; background: #222"></div>
        <div style="position: relative"><p style="margin: 0; padding: 20px; color: ${ink}; font: 16px/24px Arial" ${want}>Read more</p></div>
      </div>`;

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each<[string, string, string, string]>([
    [
      "centered with auto margins",
      "inset: 0; margin: auto; width: 300px; height: 80px",
      "#eee",
      "",
    ],
    [
      "centered with negative margins",
      "left: 50%; top: 50%; width: 300px; height: 80px; margin: -40px 0 0 -150px",
      "#555",
      'data-expect="contrast:certain"',
    ],
    [
      "moved off the text by its margin",
      "inset: 0; margin-top: 130px",
      "#555",
      "",
    ],
  ])("places a pseudo-element %s", async (_name, place, ink, want) => {
    document.body.innerHTML = `
      <style>
        .box { position: relative; isolation: isolate; width: 500px; height: 160px; background: #fff; }
        .box::before { content: ""; position: absolute; z-index: -1; ${place}; background: linear-gradient(#222, #333); }
      </style>
      <div class="box"><p style="margin: 0; padding: 68px 180px; color: ${ink}; font: 16px/24px Arial" ${want}>Read more</p></div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each<[string, string, string, string]>([
    [
      "asks about",
      "left: 0; width: 4px; animation: beam 6s linear infinite alternate",
      "#666",
      REVIEW,
    ],
    ["passes", "left: 0; width: 1px", "#666", ONLY_WEBKIT_ASKS],
    ["fails", "left: 0; width: 1px", "#888", 'data-expect="contrast:certain"'],
    ["asks about", "left: 120px; width: 4px", "#666", REVIEW],
  ])(
    "%s a link in a sticky glass bar under page rails at %s (stateofpixel.com)",
    async (_name, rail, ink, want) => {
      document.body.innerHTML = `
      <style>
        body { margin: 0; }
        .page { position: relative; isolation: isolate; overflow: clip; height: 1500px; background: #fafafa; }
        .bar { position: sticky; top: 0; z-index: 40; height: 64px; background: rgba(250, 250, 250, 0.8); backdrop-filter: blur(8px); }
        @keyframes beam { to { transform: translateX(400px); } }
        .rails { position: absolute; inset: 0; z-index: 45; pointer-events: none; }
        .rails::before { content: ""; position: absolute; top: 0; bottom: 0; ${rail}; background: #000; }
      </style>
      <div class="page"><div class="rails"></div><div class="bar"><a style="position: absolute; left: 100px; top: 20px; color: ${ink}; font: 14px/20px Arial" ${want}>Pricing</a></div></div>`;

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each<[string, string, string]>([
    ["passes", "none", ONLY_WEBKIT_ASKS],
    ["asks about", "-14px 0 3px #000, -16px 0 3px #000", REVIEW],
  ])(
    "%s a link in a glass bar beside a label above it with a shadow of %s",
    async (_name, shadow, want) => {
      document.body.innerHTML = `
      <style>
        body { margin: 0; }
        .page { position: relative; isolation: isolate; height: 1500px; background: linear-gradient(90deg, #fff, #eee); }
        .bar { position: sticky; top: 0; z-index: 40; height: 64px; background: rgba(250, 250, 250, 0.8); backdrop-filter: blur(8px); }
        .label { position: absolute; z-index: 60; left: 152px; top: 20px; font: 900 14px/20px Arial; text-shadow: ${shadow}; }
      </style>
      <div class="page"><div class="label" ${shadow === "none" ? "" : REVIEW}>Beta label</div><div class="bar"><a style="position: absolute; left: 100px; top: 20px; color: #666; font: 14px/20px Arial" ${want}>Pricing</a></div></div>`;

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each<[string, string, string]>([
    ["over", "both", ONLY_WEBKIT_ASKS],
    ["under", "none", 'data-expect="contrast:certain"'],
  ])(
    "counts a sunk sheet %s the background of a box whose entrance animation fills %s",
    async (_name, fill, want) => {
      document.body.innerHTML = `
      <style>@keyframes enter { from { opacity: 0 } }</style>
      <div style="isolation: isolate"><div style="position: relative; background: #ddd; animation: enter 1ms ${fill}">
        <div style="position: absolute; inset: 0; z-index: -1; background: #111"></div>
        <p style="position: relative; margin: 0; padding: 12px; font: 16px/20px Arial; color: #fff" ${want}>Text on the sheet</p>
      </div></div>`;

      engine = await audit("aa", [contrast]);
      await settle(engine);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each<[string, string, string, boolean]>([
    ["a block after mask-position", "block", "mask-position: 5px 5px", false],
    [
      "a block after perspective-origin",
      "block",
      "perspective-origin: 0 0",
      false,
    ],
    ["a block after clip-path", "block", "clip-path: inset(9px)", !GECKO],
    ["a block after scale", "block", "scale: 2", true],
    ["an inline box after transform", "inline", "transform: scale(0)", false],
    ["an inline box after opacity", "inline", "opacity: 0", GECKO],
  ])(
    "knows whether %s keeps its sheet above its background",
    async (_name, display, from, lifts) => {
      document.body.innerHTML = `
      <style>@keyframes enter { from { ${from} } }</style>
      <div style="isolation: isolate; padding: 20px"><span style="display: ${display}; position: relative; background: #ddd; font: 16px/20px Arial; color: #fff; animation: enter 1ms both"><span style="position: absolute; inset: -6px; z-index: -1; background: #111"></span><b ${lifts ? ONLY_WEBKIT_ASKS : 'data-expect="contrast:certain"'}>Text on the sheet</b></span></div>`;

      engine = await audit("aa", [contrast]);
      await settle(engine);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.each<[string, string, string]>([
    ["isolation", "isolation: isolate; z-index: 0", "both"],
    ["an opacity animation", "animation: enter 1ms both", "both"],
    ["a transform animation", "animation: grow 1ms both", "placed"],
    ["a clip-path animation", "animation: cut 1ms both", "placed"],
  ])(
    "paints an inline box with %s over its sheet and the sheet over the parent",
    async (_name, group, stacks) => {
      const lifts = stacks === "both" || !GECKO;
      const line = (own: string, id: string): string =>
        `<section style="isolation: isolate; padding: 20px"><div style="background: #fff; padding: 10px"><span id="${id}" style="position: relative; font: 16px/20px Arial; color: #fff; ${group}; ${own}"><span style="position: absolute; inset: -6px; z-index: -1; background: #111"></span>Text here</span></div></section>`;

      document.body.innerHTML = `<style>@keyframes enter { from { opacity: 0 } } @keyframes grow { from { transform: scale(0) } } @keyframes cut { from { clip-path: inset(9px) } }</style>${line("", "clear")}${line("background: #eee", "own")}`;

      engine = await audit("aa", [contrast]);
      await settle(engine);

      const found = new Map(
        [...engine.issues.values()].map(({ el, tier }) => [el.id, tier])
      );

      expect(found.get("clear") === "certain").toBe(!lifts);
      expect(found.get("own") === "certain").toBe(!GECKO || !lifts);
    }
  );

  it("paints an inline box over a pseudo-element that sinks inside it", async () => {
    document.body.innerHTML = `<style>.tag { position: relative; isolation: isolate; z-index: 0; font: 16px/20px Arial; color: #fff } .tag::before { content: ""; position: absolute; inset: -6px; z-index: -1; background: #111 }</style><section style="padding: 20px"><div style="background: #fff; padding: 10px"><span class="tag" id="clear">Text here</span></div><div style="background: #fff; padding: 10px"><span class="tag" id="own" style="background: #eee">Text here</span></div></section>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(
      [...engine.issues.values()].map(({ el, tier }) => `${el.id}: ${tier}`)
    ).toStrictEqual(GECKO ? [] : ["own: certain"]);
  });

  it("knows that an inline box covers text that sinks inside it", async () => {
    document.body.innerHTML = `<section style="padding: 20px; background: #fff"><span style="position: relative; z-index: 0; background: #eee; font: 16px/20px Arial; color: #111">A longer line of text<span id="sunk" style="position: absolute; left: 4px; top: 0; z-index: -1; color: #ddd">Below</span></span></section>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    const tiers = [...engine.issues.values()]
      .filter(({ el }) => el.id === "sunk")
      .map(({ tier }) => tier);

    expect(tiers.includes("certain")).toBe(GECKO);
  });

  it("does not let a transform on an inline box lift the sheet under it", async () => {
    document.body.innerHTML = `<div style="isolation: isolate; padding: 20px"><span style="position: relative; background: #ddd; font: 16px/20px Arial; color: #fff; transform: translateX(1px)"><span style="position: absolute; inset: -6px; z-index: -1; background: #111"></span><b data-expect="contrast:certain">Text on the sheet</b></span></div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each<[string, string, string, string, string[]]>([
    [
      "white text on a dark mark",
      "transform: translateY(0)",
      "#fff",
      "#1e3a8a",
      ["certain"],
    ],
    [
      "dark text on a dark mark",
      "transform: translateY(0)",
      "#111",
      "#334155",
      [],
    ],
    ["gray text on a yellow mark", "scale: 1.02", "#6b7280", "#fde047", []],
  ])(
    "keeps the mark inside a positioned inline box with a transform under %s",
    async (_name, style, color, mark, hidden) => {
      document.body.innerHTML = `<main style="background: #fff"><h2 style="margin: 0; padding: 20px; font: 16px/20px Arial; color: #111">Build it <span style="position: relative; ${style}; color: ${color}"><span style="position: absolute; inset: 0; z-index: -1; background: ${mark}"></span>faster today</span></h2></main>`;

      engine = await audit("aa", [contrast]);
      await settle(engine);

      expect([...engine.issues.values()].map(({ tier }) => tier)).toStrictEqual(
        GECKO ? hidden : ["review"]
      );
    }
  );

  it("sees an entrance animation that runs inside a shadow root", async () => {
    const host = document.createElement("div");

    document.body.replaceChildren(host);

    host.attachShadow({ mode: "open" }).innerHTML = `
      <style>@keyframes enter { from { opacity: 0 } }</style>
      <div style="isolation: isolate"><div style="position: relative; background: #ddd; animation: enter 1ms both">
        <div style="position: absolute; inset: 0; z-index: -1; background: #111"></div>
        <p style="position: relative; margin: 0; padding: 12px; font: 16px/20px Arial; color: #222">Text on the sheet</p>
      </div></div>`;

    await Promise.all(
      (host.shadowRoot?.getAnimations() ?? []).map(
        async (run) => await run.finished
      )
    );

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect([...engine.issues.values()].map(({ tier }) => tier)).toStrictEqual([
      REPLAYS ? "certain" : "review",
    ]);
  });

  it("keeps a layer beside the text when a colored inline box wraps its block", async () => {
    document.body.innerHTML = `<section style="background: rgb(74, 238, 98)"><div style="position: relative; background: rgba(133, 20, 41, 0.5)">
      <div style="position: absolute; inset: -4px; background: linear-gradient(135deg, rgba(26, 242, 91, 0.38), rgba(155, 174, 22, 0.38))"></div>
      <a style="position: relative; background: rgb(200, 10, 177)"><p data-expect="contrast:review" style="margin: 0; font: 16px/20px Arial; color: rgb(20, 20, 20)">Text in a block</p></a>
    </div></section>`;

    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
