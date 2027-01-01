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

const alignedRow = (align: string, text: string): string => `
  <div class="row" style="position: relative; display: flex; align-items: ${align}; justify-content: flex-start; width: 300px; height: 100px; margin: 20px">
    <p style="position: absolute; left: 0; ${text}; margin: 0; color: #333; font: 16px/24px Arial">Words beside a bar</p>
  </div>`;

const SIDE = '<div class="side" style="position: absolute; inset: 0"></div>';

const line = (radius: string): string =>
  `<svg aria-hidden="true" style="position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none"><rect width="100%" height="100%" ${radius} pathLength="100" fill="none" stroke="lab(78.5 -64.9 39.7)" stroke-width="2" stroke-dasharray="12 88" style="animation: run 9s steps(100) infinite"></rect></svg>`;

const dusk = (): string => {
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d");

  canvas.width = 60;
  canvas.height = 38;

  if (pen !== null) {
    pen.fillStyle = "rgb(17, 24, 39)";
    pen.fillRect(0, 0, 60, 38);
  }

  return canvas.toDataURL();
};

const OUT =
  'data-expect="contrast:certain" data-expect-webkit="contrast:review"';

describe("paint near a text", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
    document.body.removeAttribute("style");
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

  it.each([0, 1500])(
    "gives one answer over a pulsing fixed backdrop, from %ipx",
    async (top) => {
      document.body.innerHTML = `
        <style>
          @keyframes breathe { 50% { opacity: 0.3; } }
          .pg { position: relative; background: rgb(255, 255, 255); color: rgb(102, 102, 102); font: 14px Arial; }
          .pg::before { content: ""; position: fixed; inset: 0; background: rgba(0, 0, 0, 0.3); animation: breathe 400s infinite; }
        </style>
        <div class="pg"><p style="margin: 0" ${REVIEW}>First words</p><div style="height: 1600px"></div><p style="margin: 0" ${REVIEW}>Last words</p><div style="height: 1600px"></div></div>`;

      window.scrollTo(0, top);

      engine = await audit("aa", [contrast]);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it("reviews text that a blurred or scaled pulsing glow reaches", async () => {
    document.body.innerHTML = `
      <style>
        @keyframes glow { from { opacity: 0.6; } to { opacity: 1; } }
        .lit { position: relative; width: 340px; height: 60px; margin: 0 0 120px; background: rgb(255, 255, 255); font: 14px Arial; }
        .lit::before { content: ""; position: absolute; animation: glow 200s infinite; background: rgb(0, 0, 0); }
        .soft::before { left: 120px; top: 0; width: 200px; height: 60px; filter: blur(40px); }
        .big { width: 160px; transform-origin: 0 0; }
        .big::before { left: 60px; top: 0; width: 100px; height: 60px; background: rgba(0, 0, 0, 0.4); }
        .lit p { position: absolute; margin: 0; left: 10px; top: 20px; color: rgb(112, 112, 112); }
        .big p { left: 110px; color: rgb(102, 102, 102); }
      </style>
      <div class="lit soft"><p ${REVIEW}>Beside a glow</p></div>
      <div class="lit big" style="zoom: 2"><p ${REVIEW}>Wide</p></div>
      <div class="lit big" style="transform: scale(2)"><p ${REVIEW}>Wide</p></div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("knows where a block or a flex row puts its pseudo-element", async () => {
    document.body.innerHTML = `
      <style>
        .row, .plan { position: relative; width: 360px; margin: 0 0 20px; padding: 10px; background: rgb(255, 255, 255); font: 14px/20px Arial; }
        .row a { display: flex; gap: 8px; align-items: center; color: rgb(17, 17, 17); }
        .row a::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: rgb(34, 197, 94); }
        .row.inline a { display: block; }
        .row.inline a::before { display: inline-block; margin-right: 8px; }
        .plan h3 { margin: 0; color: rgb(17, 17, 17); font: 16px/24px Arial; }
        .plan h3::after { content: ""; display: block; width: 40px; height: 3px; background: rgb(34, 197, 94); }
        .tag { position: absolute; right: 10px; top: 10px; color: rgb(102, 102, 102); }
        .bar h3::after { width: auto; height: 1px; margin-top: 12px; background: rgb(17, 17, 17); }
      </style>
      <div class="row"><a href="#a">Deploy finished</a><span class="tag">2 min ago</span></div>
      <div class="row inline"><a href="#b">Deploy finished</a><span class="tag">2 min ago</span></div>
      <div class="plan"><h3>Team</h3><span class="tag">Popular</span></div>
      <div class="plan bar"><h3>Edit project</h3><button class="tag" type="button" style="border: 0; padding: 0; background: none; font: 14px/20px Arial">Close</button></div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reads a button that a pseudo-element fills under a zoom", async () => {
    document.body.innerHTML = [
      "zoom: 1.5",
      "transform: scale(1.5); transform-origin: 0 0",
    ]
      .map(
        (grown) => `
          <div style="${grown}; width: 240px; margin-bottom: 40px; background: rgb(255, 255, 255)">
            <a class="filled" href="#go">Continue</a>
          </div>`
      )
      .join(
        '<style>.filled { position: relative; z-index: 0; display: block; width: 220px; padding: 8px; box-sizing: border-box; text-align: right; color: rgb(255, 255, 255); font: 14px/20px Arial; } .filled::before { content: ""; position: absolute; inset: 0; z-index: -1; background: rgb(17, 17, 17); }</style>'
      );

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("fails text over a layer that a script holds at part opacity", async () => {
    document.body.innerHTML = `
      <div style="position: relative; width: 300px; height: 80px; background: rgb(255, 255, 255)">
        <div id="tint" style="position: absolute; inset: 0; background: rgb(0, 0, 0)"></div>
        <p style="position: relative; margin: 0; padding: 20px; color: rgb(254, 254, 254); font: 14px Arial" data-expect="contrast:certain">Some words here</p>
      </div>
      <div style="position: relative; width: 300px; height: 60px; background: rgb(255, 255, 255)">
        <span id="pill" style="position: absolute; left: 0; top: 0; width: 90px; height: 40px; background: rgb(17, 17, 17)"></span>
        <button type="button" style="position: relative; width: 90px; height: 40px; border: 0; background: none; color: rgb(190, 190, 190); font: 14px Arial" data-expect="contrast:certain">Members</button>
      </div>`;

    for (const [id, opacity] of [
      ["tint", "0.4"],
      ["pill", "0"],
    ] as const) {
      const layer = document.querySelector<HTMLElement>(`#${id}`);

      layer?.style.setProperty("opacity", opacity);
    }

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("doubts text where a pseudo-element of a host can paint", async () => {
    const shade = "background: rgb(17, 17, 17)";
    const cases: readonly (readonly [string, string, string])[] = [
      [
        "moved child",
        '<i style="display: block; height: 30px; transform: translateY(100%)"></i>',
        `.x::after { display: block; height: 30px; ${shade} }`,
      ],
      [
        "moved flex child",
        '<i style="width: 100px; height: 60px; transform: translateX(200px)"></i>',
        `.x { display: flex } .x::after { width: 200px; height: 60px; ${shade} }`,
      ],
      [
        "child pulled up",
        '<i style="display: block; height: 60px; margin-bottom: -60px"></i>',
        `.x::after { display: block; height: 60px; ${shade} }`,
      ],
      [
        "nested child pulled up",
        '<i style="display: block"><b style="display: block; height: 60px; margin-bottom: -60px"></b></i>',
        `.x::after { display: block; height: 60px; ${shade} }`,
      ],
      [
        "overlapping flex children",
        '<i style="width: 100px; height: 60px"></i><i style="width: 100px; height: 60px; margin-right: -100px"></i>',
        `.x { display: flex } .x::after { width: 200px; height: 60px; ${shade} }`,
      ],
      [
        "centered block",
        "",
        `.x { align-content: center } .x::before { display: block; height: 30px; ${shade} }`,
      ],
      [
        "half turn",
        '<i style="display: block; height: 30px"></i>',
        `.x { transform: rotate(180deg) } .x::after { display: block; height: 30px; ${shade} }`,
      ],
      [
        "mirror",
        '<i style="width: 100px; height: 60px"></i>',
        `.x { display: flex; transform: scaleX(-1) } .x::after { width: 200px; height: 60px; ${shade} }`,
      ],
      [
        "top of the line",
        '<i style="display: inline-block; width: 60px; height: 60px"></i>',
        `.x::after { display: inline-block; vertical-align: top; width: 200px; height: 30px; ${shade} }`,
      ],
      [
        "columns",
        '<i style="display: block; height: 100px"></i>',
        `.x { columns: 2; column-gap: 0 } .x::after { display: block; height: 20px; ${shade} }`,
      ],
      [
        "float",
        '<i style="float: left; width: 120px; height: 60px"></i>',
        `.x::after { display: flow-root; height: 60px; ${shade} }`,
      ],
    ];

    document.body.innerHTML = cases
      .map(
        ([name, kids, css], at) => `
          <style>${css.replaceAll(".x", `.x${at}`)} .x${at}::before, .x${at}::after { content: ""; }</style>
          <div title="${name}" style="position: relative; width: 300px; height: 60px; margin: 0 0 70px; background: rgb(255, 255, 255)">
            <div class="x${at}" style="height: 60px">${kids}</div>
            <p data-inks style="position: absolute; inset: 0; margin: 0; font: 60px/60px Arial; overflow: hidden; color: rgb(80, 80, 80)" ${REVIEW}>MWMWMWMWMWMW</p>
          </div>`
      )
      .join("");

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("knows how a stretched or turned host places a pseudo-element", async () => {
    document.body.innerHTML = `
      <style>
        @keyframes beat { from { opacity: 0.6; } to { opacity: 1; } }
        .host { position: relative; width: 100px; height: 100px; margin: 0 0 40px; transform-origin: 0 0; background: rgb(255, 255, 255); }
        .host::before { content: ""; position: absolute; left: 60px; top: 0; width: 40px; height: 100px; background: rgba(0, 0, 0, 0.4); animation: beat 200s infinite; }
        .host p { position: absolute; left: 65px; top: 40px; margin: 0; color: rgb(102, 102, 102); font: 12px Arial; }
        .flip { transform-origin: 50% 50%; }
        .flip::before { inset: 0 0 auto; width: 100px; height: 40px; }
        .flip p { top: 10px; left: 10px; }
        .go { position: relative; z-index: 0; display: block; width: 100px; height: 40px; color: rgb(255, 255, 255); font: 14px/40px Arial; transform-origin: 0 0; margin: 0 0 60px; }
        .go::before { content: ""; position: absolute; inset: 0; z-index: -1; background: rgb(17, 17, 17); }
      </style>
      <div class="host" style="transform: scale(2, 1)"><p ${REVIEW}>Wide</p></div>
      <div class="host flip" style="transform: rotate(90deg)"><p ${REVIEW}>Wide</p></div>
      <div style="background: rgb(255, 255, 255)"><a class="go" href="#a" style="transform: scale(1.5, 1)">Continue</a></div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("waits for a slow fade before it fails the text", async () => {
    document.body.innerHTML = `
      <div style="position: relative; width: 300px; height: 80px; background: rgb(255, 255, 255)">
        <div id="tint" style="position: absolute; inset: 0; background: rgb(0, 0, 0)"></div>
        <p style="position: relative; margin: 0; padding: 20px; color: rgb(255, 255, 255); font: 14px Arial" ${REVIEW}>Some words here</p>
      </div>`;

    const tint = document.querySelector<HTMLElement>("#tint");

    tint?.style.setProperty("opacity", "0");
    engine = await audit("aa", [contrast]);

    const steps = 45;
    const wrong: string[] = [];
    let step = 0;

    await expect
      .poll(
        () => {
          step += 1;
          tint?.style.setProperty("opacity", String(step / 200));
          wrong.push(...(engine === null ? [] : mismatches(engine, "aa")));

          return step >= steps;
        },
        { interval: 100, timeout: 9000 }
      )
      .toBe(true);

    expect(wrong).toStrictEqual([]);
  });

  it("gives one answer however a strip is scrolled", async () => {
    document.body.innerHTML = `
      <style>
        @keyframes beat { from { opacity: 0.6; } to { opacity: 1; } }
        .edge { position: relative; width: 300px; height: 60px; background: rgb(255, 255, 255); }
        .edge::before { content: ""; position: absolute; inset: 0 auto 0 0; width: 80px; background: rgba(0, 0, 0, 0.4); animation: beat 200s infinite; }
      </style>
      <div class="edge"><div id="strip" style="position: relative; overflow-x: auto; height: 60px"><p style="width: 900px; margin: 0; padding: 20px 0 0 250px; box-sizing: border-box; font: 14px Arial; color: rgb(102, 102, 102)" ${REVIEW}>Next slide</p></div></div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reads text over a dim gradient that a page keeps in place", async () => {
    document.body.style.cssText =
      "margin: 0; background: radial-gradient(120% 90% at 0% -5%, rgba(13, 17, 47, 0.18) 0%, rgba(0, 0, 0, 0) 62%) fixed, radial-gradient(95% 70% at 20% 38%, rgba(9, 10, 26, 0.07) 0%, rgba(0, 0, 0, 0) 62%) fixed, radial-gradient(105% 95% at 58% 58%, rgba(9, 10, 26, 0.133) 0%, rgba(0, 0, 0, 0) 68%) fixed, radial-gradient(115% 105% at 102% 104%, rgba(3, 3, 7, 0.18) 0%, rgba(0, 0, 0, 0) 70%) fixed, rgb(10, 10, 11)";

    document.body.innerHTML = `
      <style>.part { position: relative; isolation: isolate; height: 120px; } .part::before { content: ""; position: absolute; inset: 0; z-index: -1; background: radial-gradient(38% 46% at 12% 62%, rgba(120, 90, 255, 0.12), rgba(0, 0, 0, 0)); }</style>
      <div class="part"><p style="margin: 0; padding: 20px; color: rgb(237, 237, 237); font: 14px Arial">Pick a carrier</p></div>
      <div class="part"><p style="margin: 0; padding: 20px; color: rgb(60, 60, 60); font: 14px Arial" data-expect="contrast:certain">Lost</p></div>
      <div style="height: 3000px"></div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    ["an opaque card", "rgb(204, 221, 238)"],
    ["a see-through card", "rgba(255, 255, 255, 0.6)"],
  ])("sees %s between text and a gradient that stays put", async (_n, fill) => {
    document.body.style.cssText =
      "margin: 0; background: linear-gradient(90deg, rgb(27, 82, 28), rgb(185, 193, 161)) fixed rgb(27, 82, 28)";

    document.body.innerHTML = `
      <div style="position: absolute; left: 0; top: 0; width: 500px; height: 200px; background: ${fill}"></div>
      <p style="position: absolute; left: 40px; top: 80px; margin: 0; font: 16px Arial; color: rgb(255, 255, 255)" data-expect="contrast:certain" data-expect-webkit="contrast:review">Some words here</p>
      <p style="position: absolute; left: 40px; top: 240px; margin: 0; font: 16px Arial; color: rgb(255, 255, 255)">Beside the card</p>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    ["a light page gradient", "rgb(255, 255, 255), rgb(226, 232, 240)", ""],
    [
      "a dark page gradient",
      "rgb(15, 23, 42), rgb(30, 41, 59)",
      'data-expect="contrast:certain"',
    ],
  ])("puts a fill behind the words above %s", async (_n, stops, expects) => {
    const dark = expects !== "";

    document.body.style.cssText = `margin: 0; background: linear-gradient(${stops})`;

    document.body.innerHTML = `
      <style>
        .pill { position: relative; display: inline-block; margin: 20px; padding: 10px 20px; color: rgb(255, 255, 255); font: 16px Arial; }
        .pill::before { content: ""; position: absolute; inset: 0; z-index: -1; background: ${dark ? "rgb(226, 232, 240)" : "rgb(30, 41, 59)"}; }
      </style>
      <a class="pill" ${expects}>Get started now</a>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each([
    [
      "sees words that run out of a box with a gradient",
      `<div class="tag" ${OUT}>Some words here</div><div class="tag" style="line-height: 1; padding: 0 8px">Words</div>`,
    ],
    [
      "sees words that run out of a table whose row hides overflow",
      `<table class="tag" style="table-layout: fixed; padding: 0"><tr style="overflow: hidden"><td data-expect="contrast:review">someone@example.com</td></tr></table>`,
    ],
    [
      "sees placed words that a clip around their inline link does not cut",
      `<div class="tag" style="position: relative"><div style="overflow: hidden"><a style="transform: translateX(0)"><span data-expect="contrast:review" style="position: absolute">Some words here</span></a>&nbsp;</div></div>`,
    ],
  ])("%s", async (_, html) => {
    document.body.innerHTML = `
      <style>.tag { width: 60px; padding: 8px; background: linear-gradient(135deg, rgb(15, 23, 42), rgb(30, 27, 75)); color: rgb(255, 255, 255); font: 16px Arial; white-space: nowrap; }</style>
      <div style="background: rgb(255, 255, 255)">${html}</div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reads a gradient behind inline words by position", async () => {
    document.body.innerHTML = `
      <p style="margin: 0; background: rgb(255, 255, 255); color: rgb(255, 255, 255); font: 16px/24px Arial">
        <span data-expect="contrast:certain" data-expect-webkit="contrast:review" style="background: linear-gradient(90deg, rgb(0, 0, 0), rgb(221, 221, 221))">Some words here</span>
        <span style="background: linear-gradient(90deg, rgb(0, 0, 0), rgb(68, 68, 68))">Other words</span>
      </p>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("skips words for screen readers that no one can see (discord.com)", async () => {
    document.body.innerHTML = `
      <style>
        .menu { position: relative; display: inline-block; padding: 9px 26px; color: rgb(255, 255, 255); font: 16px/20px Arial; }
        .hidden { position: absolute; left: 40px; top: 20px; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; }
      </style>
      <div style="position: relative; background: rgb(26, 32, 129)">
        <img alt="" src="${dusk()}" style="position: absolute; left: 0; top: 0; width: 60px; height: 38px">
        <div class="menu"><div class="hidden">1 of 9</div><span data-expect-webkit="contrast:review">Developers</span></div>
      </div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("keeps the templates of an open drawing away from distant words (turbo.build)", async () => {
    document.body.innerHTML = `
      <div style="position: relative; width: 400px; height: 300px; background: rgb(255, 255, 255)">
        <p style="margin: 0; padding: 40px 20px 0; color: rgb(68, 68, 68); font: 16px/20px Arial">Remote caching</p>
        <svg viewBox="0 0 100 100" style="position: absolute; left: 280px; top: 180px; width: 100px; height: 100px; overflow: visible">
          <defs>
            <mask id="gauge"><path d="M10 10h80v80" stroke="rgb(255, 255, 255)" stroke-width="40" fill="none"></path></mask>
            <filter id="glow"><feGaussianBlur stdDeviation="8"></feGaussianBlur></filter>
          </defs>
          <g mask="url(#gauge)"><path d="M20 20h60v60" stroke="rgb(200, 0, 80)" stroke-width="10" fill="none" filter="url(#glow)"></path></g>
        </svg>
      </div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.each(["remove", "hide"])(
    "fails the words again when a layer in a wrapper without size goes away: %s",
    async (way) => {
      document.body.innerHTML = `<div style="position: relative; width: 300px; background: rgb(255, 255, 255)"><p style="margin: 0; font: 16px/24px Arial; color: rgb(204, 204, 204)">Words</p><div><div class="lid" style="position: absolute; inset: 0; background: rgb(255, 255, 255)"></div></div></div>`;

      engine = await audit("aa", [contrast]);

      const before = engine.issues.size;
      const lid = document.querySelector(".lid");

      if (way === "remove") {
        lid?.remove();
      } else {
        lid?.setAttribute("style", "display: none");
      }

      await expect
        .poll(() => [before, engine?.issues.size], SETTLE)
        .toStrictEqual([0, 1]);
    }
  );

  it("follows a layer that comes and goes in a wrapper without size", async () => {
    document.body.innerHTML = `<div style="position: relative; width: 300px; background: rgb(255, 255, 255)"><p style="margin: 0; font: 16px/24px Arial; color: rgb(204, 204, 204)">Words</p><div class="port"></div></div>`;

    const running = await audit("aa", [contrast]);
    const found = (): number => running.issues.size;
    const wrapper = document.createElement("div");

    engine = running;
    wrapper.innerHTML = `<div style="position: absolute; inset: 0; background: rgb(255, 255, 255)"></div>`;
    expect(found()).toBe(1);

    document.querySelector(".port")?.append(wrapper);
    await expect.poll(found, SETTLE).toBe(0);

    wrapper.remove();
    await expect.poll(found, SETTLE).toBe(1);
  });

  it("forgets nothing when a second layer joins a wrapper without size", async () => {
    document.body.innerHTML = `<div class="box" style="position: relative; width: 300px; background: rgb(255, 255, 255)"><p style="margin: 0; font: 16px/24px Arial; color: rgb(204, 204, 204)">Words</p></div>`;

    const running = await audit("aa", [contrast]);
    const found = (): number => running.issues.size;
    const wrapper = document.createElement("div");
    const lid = document.createElement("div");

    engine = running;
    wrapper.innerHTML = `<div style="position: absolute; right: 0; top: 60px; width: 20px; height: 20px; background: rgb(255, 255, 255)"></div>`;

    lid.setAttribute(
      "style",
      "position: absolute; inset: 0; background: rgb(255, 255, 255)"
    );

    document.querySelector(".box")?.append(wrapper);
    await running.flushNow();
    wrapper.append(lid);
    await expect.poll(found, SETTLE).toBe(0);

    wrapper.remove();
    await expect.poll(found, SETTLE).toBe(1);
  });

  it("checks the cells again when the highlight moves to another column", async () => {
    document.body.innerHTML = `
      <style>
        table { border-spacing: 0; background: rgb(255, 255, 255); color: rgb(55, 65, 81); font: 14px/20px sans-serif; }
        .hl { background: rgb(29, 78, 216); }
      </style>
      <table><colgroup><col><col><col></colgroup><tr><td>Seats</td><td id="mid">Five</td><td id="end">Ten</td></tr></table>`;

    const running = await audit("aa", [contrast]);
    const [, mid, end] = document.querySelectorAll("col");
    const found = (): string[] =>
      [...running.issues.values()].map(({ el, tier }) => `${el.id}:${tier}`);

    engine = running;
    expect(found()).toStrictEqual([]);

    mid?.classList.add("hl");
    await expect.poll(found, SETTLE).toStrictEqual(["mid:certain"]);

    mid?.classList.remove("hl");
    end?.classList.add("hl");
    await expect.poll(found, SETTLE).toStrictEqual(["end:certain"]);

    end?.classList.remove("hl");
    await expect.poll(found, SETTLE).toStrictEqual([]);
  });

  it("places a bar drawn by a pseudo-element when the row aligns it to an edge", async () => {
    document.body.innerHTML = `
      <style>.row::before { content: ""; width: 200px; height: 10px; background: #111 }</style>
      <div style="background: #fff">${alignedRow("flex-start", "bottom: 0")}${alignedRow("flex-end", "top: 0")}</div>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
