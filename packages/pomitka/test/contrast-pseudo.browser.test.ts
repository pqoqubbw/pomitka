import { afterEach, describe, expect, it } from "vitest";
import { server } from "vitest/browser";

import { SPOT_REASON } from "../src/core/reasons";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, REPLAYS } from "./helpers";
import { settle } from "./settle";

const NESTS = server.browser === "chromium";

const spotOr = (reason: string): string => (REPLAYS ? SPOT_REASON : reason);

const FONT = "font: 16px/24px sans-serif;";

const HOST = `position: relative; display: flex; padding: 8px 12px; background: #fff; ${FONT}`;

const DEEP =
  "transform: perspective(600px) rotateY(12deg); transform-style: preserve-3d";

const LABEL = "position: relative; margin: 0;";

const PAGE = `
  <style>
    .tab::before { content: ""; position: absolute; inset: 1px -1px; background: #fcfcfc; border-right: 1px solid rgba(0, 0, 0, 0.08); }
    .clipped { overflow: hidden; }
    .marker::before { content: ""; display: inline-block; width: 16px; height: 16px; margin-right: 4px; background: #000; }
    .gutter::before { content: counter(line); position: sticky; left: 0; display: inline-block; width: 32px; background: #eee; }
    .ringed::after { content: ""; position: absolute; inset: 0; box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.1), 0 1px 3px rgba(0, 0, 0, 0.2); }
    .cross::before { content: ""; position: absolute; left: 0; right: 0; top: 50%; height: 1px; background: rgba(0, 0, 0, 0.05); }
    .hair::before { content: ""; position: absolute; inset: 0; z-index: 0; background-image: linear-gradient(rgba(0, 0, 0, 0.08), rgba(0, 0, 0, 0.08)), linear-gradient(rgba(0, 0, 0, 0.08), rgba(0, 0, 0, 0.08)); background-size: 100% 1px, 100% 1px; background-position: 0 0, 0 100%; background-repeat: no-repeat; }
    .label::before { content: "New"; position: absolute; inset: 0; }
    .line::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 1px; background: #000; }
    .shade::before { content: ""; position: absolute; inset: 0; z-index: 0; background-image: linear-gradient(rgba(0, 0, 0, 0.08), rgba(0, 0, 0, 0.08)), linear-gradient(rgba(0, 0, 0, 0.08), rgba(0, 0, 0, 0.08)); }
    .sunk::before { content: ""; position: absolute; inset: 0; z-index: -1; background: #000; }
    .over::after { content: ""; position: absolute; inset: 0; background: rgba(0, 0, 0, 0.5); }
    .half::before { content: ""; position: absolute; left: 0; top: 0; width: 20px; height: 100%; background: #000; }
    .round::before { content: ""; position: absolute; inset: 0; background: radial-gradient(#000, #fff); }
    .edge::after { content: ""; position: absolute; top: 0; right: 0; bottom: 0; width: 24px; background: linear-gradient(to right, transparent, #fff); }
    .direct::before { content: ""; position: absolute; inset: 0; background: #000; }
  </style>
  <div class="tab" style="${HOST}; z-index: 0"><span id="tab-faint" style="${LABEL}color: #999">index.tsx</span></div>
  <div class="tab" style="${HOST}; z-index: 0"><span id="tab-dark" style="${LABEL}color: #333">index.tsx</span></div>
  <div class="line" style="${HOST}"><span id="line" style="color: #999">Above a hairline</span></div>
  <div class="shade" style="${HOST}"><span id="shade" style="${LABEL}color: #767676">StackBlitz</span></div>
  <div class="sunk" style="${HOST}; z-index: 0"><span id="sunk" style="color: #ccc">On a sunk fill</span></div>
  <div class="sunk" style="${HOST}"><span id="sunk-loose" style="color: #ccc">Sunk without a context</span></div>
  <div class="over" style="${HOST}"><span id="over" style="color: #333">Under a veil</span></div>
  <div class="half" style="${HOST}"><span id="half" style="${LABEL}color: #333">Half on a fill</span></div>
  <div class="round" style="${HOST}"><span id="round" style="${LABEL}color: #333">On a radial fill</span></div>
  <div class="direct" style="${HOST}">Text right in the host</div>
  <div class="shade clipped" style="${HOST}"><span id="clipped" style="${LABEL}color: #767676">Clipped toolbar</span></div>
  <div class="hair clipped" style="${HOST}"><span id="hair" style="color: #999">Between two hairlines</span></div>
  <div class="cross" style="${HOST}"><span id="cross-faint" style="color: #999">Faint under a hairline</span></div>
  <div class="cross" style="${HOST}"><span id="cross-edge" style="color: #757575">Borderline under a hairline</span></div>
  <div class="marker" style="${HOST}"><span id="marker" style="color: #999">After a marker</span></div>
  <div style="${HOST}; overflow-x: auto"><span class="gutter" style="white-space: nowrap"><span id="gutter" style="color: #999">After a line number</span></span></div>
  <div class="ringed" style="${HOST}"><span id="ringed" style="${LABEL}color: #999">Inside a ringed card</span></div>
  <div class="label" style="${HOST}"><span id="label" style="${LABEL}color: #333">Under pseudo text</span></div>
  <div class="edge" style="${HOST}; width: 400px"><span id="edge" style="color: #999">Away from the fade</span></div>
`;

const engines: Engine[] = [];

const snapshot = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map(
      (issue) =>
        `${issue.el.id || issue.el.className}:${issue.tier}:${issue.reason ?? ""}`
    )
    .toSorted();

const tint = (id: string, mode: string, color: string): string =>
  `#${id}::before { content: ""; position: absolute; inset: 0; border-radius: 9px; mix-blend-mode: ${mode}; background: ${color}; }`;

const mock = (id: string, place: string): string =>
  `<div style="position: relative; height: 100px"><div style="position: absolute; left: 20px; ${place}; transform: scale(0.9); transform-origin: 0 0; color: #fff"><span id="${id}">A label in a scaled mock-up</span></div></div>`;

const filmOf = (peak: number): string =>
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 ${peak} 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

const picture = (width: number, height: number): string =>
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}'%3E%3Crect width='${width}' height='${height}' fill='%23102030'/%3E%3C/svg%3E")`;

describe("contrast with pseudo-element fills", () => {
  afterEach(() => {
    for (const engine of engines.splice(0)) {
      engine.stop();
    }

    document.body.innerHTML = "";
  });

  it("reads text away from a tab drawn as a trapezoid", async () => {
    document.body.innerHTML = `
      <style>
        .tab { position: relative; z-index: 1; display: inline-block; margin: 60px 0 0 200px; padding: 8px 24px; font: 16px/24px sans-serif; color: #333; }
        .tab::before { content: ""; position: absolute; inset: 0; z-index: -1; background: #000; transform: perspective(40px) rotateX(-20deg); transform-origin: bottom; }
      </style>
      <div style="position: relative; height: 300px; background: #fff; font: 16px/24px sans-serif">
        <p id="far" style="margin: 0; color: #999">Far above the tab</p>
        <button class="tab" style="border: 0; background: none">A tab with a long label</button>
        <p id="near" style="position: absolute; left: 160px; top: 80px; margin: 0; width: 36px; color: #999">Side</p>
      </div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);

    await settle(engine);

    const verdicts = snapshot(engine).map((line) =>
      line.split(":", 2).join(":")
    );

    expect(verdicts).toStrictEqual([
      "far:certain",
      "near:review",
      "tab:review",
    ]);
  });

  it.each([
    ["white on a trapezoid", "#fff", "perspective(40px) rotateX(-10deg)"],
    ["gray on a trapezoid", "#555", "perspective(40px) rotateX(-10deg)"],
    ["white on a larger box", "#fff", "scale(1.1)"],
    ["gray on a larger box", "#555", "scale(1.1)"],
  ])(
    "sees the pseudo-element under %s when both are scaled",
    async (_, ink, shape) => {
      document.body.innerHTML = `
      <style>
        .shape { position: absolute; left: 20px; top: 14px; width: 120px; height: 24px; }
        .shape::before { content: ""; position: absolute; inset: 0; background: #000; transform: ${shape}; transform-origin: bottom; }
      </style>
      <div style="position: absolute; width: 180px; height: 50px; background: #fff; transform: scale(2); transform-origin: 0 0">
        <div class="shape"></div>
        <p id="word" style="position: absolute; left: 114px; top: 20px; margin: 0; font: 8px/12px Arial; color: ${ink}">Buy</p>
      </div>`;

      const engine = await audit("aa", [contrast]);

      engines.push(engine);

      await settle(engine);

      expect(
        snapshot(engine).map((line) => line.split(":", 2).join(":"))
      ).toStrictEqual(["word:review"]);
    }
  );

  it.each([
    [
      "in its host's perspective",
      ".host { perspective: 60px } .host::before { transform: rotateX(30deg); transform-origin: top }",
      ["edge:review"],
    ],
    [
      "in the perspective around a host with depth",
      ".scene { perspective: 300px } .host { transform-style: preserve-3d } .host::before { transform: translateZ(80px) }",
      ["edge:review"],
    ],
    [
      "in a tilted card",
      ".scene { perspective: 600px } .host { transform-style: preserve-3d; transform: rotateY(20deg) } .host::before { transform: translateZ(80px) scale(1.4) }",
      ["edge:review"],
    ],
    [
      "in a tilted card, moved by its translate property",
      ".scene { perspective: 300px } .host { transform-style: preserve-3d } .host::before { translate: 0 0 80px }",
      ["edge:review"],
    ],
    [
      "in front of a host with perspective",
      ".host { perspective: 300px } .host::before { translate: 0 0 80px }",
      ["edge:review"],
    ],
    [
      "on the back of a card",
      ".scene { perspective: 1000px } .host { transform-style: preserve-3d; transform: rotateY(180deg) } .host::before { transform: rotateY(180deg) translateZ(1px) }",
      [],
    ],
    [
      "in a scroller with perspective",
      ".host { perspective: 60px; overflow-y: auto } .host::before { height: 200px; transform: translateZ(20px) }",
      [],
    ],
    [
      "around a point behind it",
      ".host::before { transform: rotateX(60deg); transform-origin: 50% 50% 200px } .host { left: 210px; top: -100px }",
      ["edge:review"],
    ],
    [
      "turned around",
      ".host { perspective: 1000px } .host::before { transform: rotateY(180deg) }",
      [],
    ],
    [
      "in a zoomed page part",
      ".scene { zoom: 1.25 } .host { position: static } .host::before { left: 100px; top: 60px; width: 120px; height: 40px; transform: scale(1.01) }",
      ["edge:review"],
    ],
  ])("measures a pseudo-element drawn %s", async (_, css, wants) => {
    document.body.innerHTML = `
      <style>
        .scene { height: 100px; }
        .host { position: absolute; left: 100px; top: 60px; width: 120px; height: 40px; }
        .host::before { content: ""; position: absolute; inset: 0; background: #000; }
        ${css}
      </style>
      <div style="position: relative; height: 400px; background: #fff; font: 16px/20px sans-serif">
        <div class="scene"><div class="host"></div></div>
        <p id="edge" style="position: absolute; left: 224px; top: 70px; margin: 0; color: #555">Side</p>
        <p id="far" style="position: absolute; left: 20px; top: 360px; margin: 0; color: #555">Far below</p>
      </div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);

    await settle(engine);

    expect(
      snapshot(engine).map((line) => line.split(":", 2).join(":"))
    ).toStrictEqual(wants);
  });

  it.each([0, 300])(
    "answers the same in a scroller with perspective scrolled by %i px",
    async (top) => {
      document.body.innerHTML = `
      <style>
        #scene { position: relative; height: 200px; background: #fff; perspective: 100px; overflow-y: auto; font: 16px/20px sans-serif; }
        #scene::before { content: ""; position: absolute; left: 0; top: 0; width: 200px; height: 20px; background: #000; transform: translateZ(-100px); }
        #scene p { position: relative; margin: 0 0 80px; width: 40px; left: calc(50% - 100px); color: #555; }
      </style>
      <div id="scene">${["a", "b", "c", "d", "e", "f"].map((id) => `<p id="${id}">Line</p>`).join("")}</div>`;

      document.querySelector("#scene")?.scrollTo(0, top);

      const engine = await audit("aa", [contrast]);

      engines.push(engine);

      await settle(engine);

      expect(
        snapshot(engine).map((line) => line.split(":", 2).join(":"))
      ).toStrictEqual(
        (REPLAYS ? ["b", "c"] : ["a", "b", "c", "d", "e", "f"]).map(
          (id) => `${id}:review`
        )
      );
    }
  );

  it.each([
    ["a turned host", 0, "transform: rotate(-4deg)"],
    ["a turned host", 150, "transform: rotate(-4deg)"],
    ["a host with depth", 0, DEEP],
    ["a host with depth", 150, DEEP],
  ])(
    "finds the bar under %s in a static scroller scrolled by %i px",
    async (_, top, shape) => {
      document.body.innerHTML = `
      <style>
        #scene { height: 260px; overflow: auto; background: #fff; font: 16px/20px sans-serif; }
        .host { position: relative; width: 300px; height: 60px; ${shape}; }
        .host::before { content: ""; position: absolute; left: 0; top: 100%; width: 200px; height: 40px; background: #000; transform: ${shape === DEEP ? "translateZ(20px)" : "none"}; }
        #word { position: relative; z-index: 1; margin: 10px 0 0 40px; color: #555; width: 80px; }
      </style>
      <div id="scene"><div style="height: 180px"></div><div class="host"></div><p id="word">Word</p><div style="height: 600px"></div></div>`;

      document.querySelector("#scene")?.scrollTo(0, top);

      const engine = await audit("aa", [contrast]);

      engines.push(engine);

      await settle(engine);

      expect(
        snapshot(engine).map((line) => line.split(":", 2).join(":"))
      ).toStrictEqual(["word:review"]);
    }
  );

  it("sees where the glass of a shrunk header ends", async () => {
    document.body.innerHTML = `
      <style>
        .bar { position: absolute; left: 0; top: 0; width: 400px; height: 60px; }
        .bar::before { content: ""; position: absolute; inset: 0; background: rgba(255, 255, 255, 0.9); backdrop-filter: blur(8px); }
        .bar p { position: absolute; left: 20px; top: 50px; margin: 0; color: #555; font: 16px/20px sans-serif; }
      </style>
      <div style="position: relative; height: 200px; background: #000">
        <div style="position: absolute; transform: scale(0.8); transform-origin: 0 0">
          <div class="bar"><p id="edge">Half on the glass</p></div>
        </div>
      </div>`;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);

    await settle(engine);

    expect(
      snapshot(engine).map((line) => line.split(":", 2).join(":"))
    ).not.toStrictEqual([]);
  });

  it("measures provable fills and asks about the rest", async () => {
    document.body.innerHTML = PAGE;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);

    await settle(engine);

    expect(snapshot(engine)).toStrictEqual([
      "clipped:certain:",
      ...(REPLAYS
        ? []
        : ["cross-edge:review:a pseudo-element paints over or under the text"]),
      "cross-faint:certain:",
      "direct:review:a pseudo-element paints over or under the text",
      "edge:certain:",
      "gutter:certain:",
      "hair:certain:",
      `half:review:${spotOr("a pseudo-element paints over or under the text")}`,
      "line:certain:",
      "marker:certain:",
      "over:certain:",
      "ringed:certain:",
      REPLAYS
        ? "round:certain:"
        : "round:review:a pseudo-element paints over or under the text",
      "shade:certain:",
      "sunk-loose:certain:",
      "tab-faint:certain:",
    ]);
  });

  it("ignores masks that stay opaque where the text is or can scroll to", async () => {
    const box = `width: 300px; ${FONT} background: #fff; white-space: nowrap;`;

    document.body.innerHTML = `
      <div style="${box} overflow-x: auto; mask-image: linear-gradient(to right, transparent, black 0px, black 100%, transparent), linear-gradient(black, black)"><span id="solid" style="color: #999">Base UI tab label</span></div>
      <div style="${box} overflow-x: auto; mask-image: linear-gradient(to right, transparent, black 24px, black calc(100% - 24px), transparent)"><span id="edges" style="color: #999">Short label</span><span style="display: inline-block; width: 600px"></span></div>
      <div style="${box} overflow-x: auto; mask-image: linear-gradient(to right, transparent, black 24px, black calc(100% - 24px), transparent)"><span id="edges-still" style="color: #333">Fits, so it stays in the fade</span></div>
      <div style="${box} mask-image: linear-gradient(to right, black 50%, transparent)"><span id="fade" style="color: #333">A label that runs into the faded half of the box</span></div>
      <div style="${box} overflow-x: auto; mask-image: linear-gradient(to right, transparent, black 0px, black 100%, transparent), linear-gradient(black, black); mask-size: 100% calc(100% - 1px), 100% 1px; mask-position: 0 0, 0 100%; mask-repeat: no-repeat"><span id="sized" style="color: #999">Sized layers</span></div>
      <div style="${box} mask-image: linear-gradient(black, black); mask-size: 50% 100%; mask-repeat: no-repeat"><span id="left-half" style="color: #333">A label wider than the left half of the box</span></div>
      <div style="${box} height: 200px; overflow-y: auto; mask-image: linear-gradient(rgba(0, 0, 0, 0) 0px, black calc(0% + min(12%, 40px)), black calc(100% - min(12%, 40px)), transparent 100%); mask-composite: intersect"><div style="height: 600px"><span id="faded-side" style="color: #999">Sidebar link</span></div></div>
      <div style="${box} height: 200px; mask-image: linear-gradient(to bottom, transparent, black 0px, black calc(100% - 32px), transparent)"><div style="display: flex; height: 100%"><div style="flex: 1; overflow: auto"><div style="height: 180px"></div><span id="inner-scroller" style="color: #999">Sidebar link</span><div style="height: 600px"></div></div></div></div>
      <div style="${box} height: 200px; display: flex; align-items: flex-end; mask-image: linear-gradient(to bottom, black 20px, transparent 20px)"><div style="height: 100px; flex: 1; overflow: auto"><span id="inner-out-of-reach" style="color: #333">Never under the opaque part</span><div style="height: 600px"></div></div></div>
      <div style="${box} height: 200px; mask-image: linear-gradient(black 60%, transparent), linear-gradient(to right, black 60%, transparent); mask-composite: intersect"><span id="cornered" style="color: #999">Top left</span></div>
      <div style="${box} height: 40px; mask-image: linear-gradient(black 10%, transparent), linear-gradient(to right, black 60%, transparent); mask-composite: intersect"><span id="faded-corner" style="color: #333">Inside the fade</span></div>
      <div style="${box} mask-image: radial-gradient(black, transparent)"><span id="radial" style="color: #333">Radial</span></div>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    expect(snapshot(engine)).toStrictEqual([
      "cornered:certain:",
      `edges-still:review:${spotOr("a mask is applied")}`,
      "edges:certain:",
      `fade:review:${spotOr("a mask is applied")}`,
      `faded-corner:review:${spotOr("a mask is applied")}`,
      "faded-side:certain:",
      "inner-scroller:certain:",
      `left-half:review:${spotOr("a mask is applied")}`,
      REPLAYS ? "radial:certain:" : "radial:review:a mask is applied",
      "sized:certain:",
      "solid:certain:",
    ]);
  });

  it("ignores a blur-only backdrop filter over plain paint and asks when something else is behind it", async () => {
    const glass = `backdrop-filter: blur(16px); background: rgba(255, 255, 255, 0.5); padding: 8px; ${FONT}`;

    document.body.innerHTML = `
      <section style="background: #fff; padding: 80px 8px">
        <div style="${glass}"><span id="glass" style="color: #999">On frosted glass over plain paint</span></div>
      </section>
      <section style="background: #fff; padding: 8px; position: relative">
        <div style="position: absolute; left: 0; top: 0; width: 40px; height: 40px; background: #f00"></div>
        <div style="${glass}"><span id="glass-busy" style="color: #666">On frosted glass near a red box</span></div>
      </section>
      <header style="position: sticky; top: 0; ${glass}"><span id="glass-pinned" style="color: #333">On a frosted header</span></header>
      <div style="height: 2000px"></div>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    expect(snapshot(engine)).toStrictEqual([
      "glass-busy:review:a backdrop filter is applied",
      "glass:certain:",
    ]);
  });

  it("decides gradient backgrounds when every color in them agrees", async () => {
    const dots = `background-color: rgba(0, 0, 0, 0.025); background-image: radial-gradient(rgba(0, 0, 0, 0.05) 1px, transparent 0); background-size: 10px 10px; padding: 8px; ${FONT}`;

    document.body.innerHTML = `
      <section style="background: #fff">
        <div style="${dots}"><span id="dots-dark" style="color: #333">Dark text on dots</span></div>
        <div style="${dots}"><span id="dots-faint" style="color: #aaa">Faint text on dots</span></div>
        <div style="background-color: rgb(15, 16, 17); background-image: linear-gradient(rgba(255, 255, 255, 0.02), rgba(255, 255, 255, 0.02)), none; padding: 8px; ${FONT}"><span id="card-dim" style="color: #555">Dim text on a dark card</span></div>
        <a href="#c" style="display: block; padding: 9px 16px; background-image: linear-gradient(rgb(0, 90, 156), rgb(0, 90, 156) 3px, rgb(238, 238, 238) 3px, rgb(238, 238, 238)); ${FONT}"><span id="tab-top-line" style="color: #333">Contents</span></a>
        <a href="#c" style="display: block; padding: 9px 16px; background-image: linear-gradient(rgb(0, 90, 156), rgb(0, 90, 156) 3px, rgb(238, 238, 238) 3px, rgb(238, 238, 238)); ${FONT}"><span id="tab-faint" style="color: #aaa">Filter</span></a>
        <div style="background: linear-gradient(90deg, #fff, #000 20px); padding: 8px 0; ${FONT}"><span id="ramp" style="color: #888">Gray text that starts on white and runs onto black</span></div>
      </section>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    expect(snapshot(engine)).toStrictEqual([
      "card-dim:certain:",
      "dots-faint:certain:",
      REPLAYS
        ? "ramp:certain:"
        : "ramp:review:the background is an image or gradient",
      "tab-faint:certain:",
    ]);
  });

  it("bolt.new ignores drop shadows under an opaque fill, judges text over black drop shadows by the backdrop with and without them, and asks about other filters", async () => {
    const strip = `padding: 0 4px; ${FONT}`;

    document.body.innerHTML = `
      <p style="background: #fff; ${FONT}">
        <span id="strip" style="${strip} background: rgb(244, 245, 246); color: #999; filter: drop-shadow(rgb(244, 245, 246) 8px 0 0) drop-shadow(rgb(244, 245, 246) -8px 0 0)">400M+</span>
        <span id="clear-strip" style="${strip} color: #333; filter: drop-shadow(#000 8px 0 0)">no fill</span>
        <span id="dimmed" style="${strip} background: #fff; color: #333; filter: brightness(0.5)">dimmed</span>
      </p>
      <p style="margin-top: 60px; background: rgb(28, 39, 59); ${FONT}">
        <span id="glow-free" style="${strip} color: rgb(247, 247, 248); filter: drop-shadow(rgba(0, 0, 0, 0.04) 0 10px 8px) drop-shadow(rgba(0, 0, 0, 0.1) 0 4px 3px)">Build with</span>
      </p>
      <p style="margin-top: 60px; background: rgb(34, 34, 34); ${FONT}">
        <span id="sunk" style="${strip} color: rgb(51, 51, 51); filter: drop-shadow(rgba(0, 0, 0, 0.5) 0 4px 3px)">sunk</span>
      </p>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    expect(snapshot(engine)).toStrictEqual([
      "clear-strip:review:a filter is applied",
      "dimmed:review:a filter is applied",
      "strip:certain:",
      "sunk:certain:",
    ]);
  });

  it("measures text on an opaque fill that hides a gradient, and skips backgrounds that never reach the text", async () => {
    document.body.innerHTML = `
      <style>
        .ghost { position: relative; z-index: 0; padding: 4px 12px; background-image: linear-gradient(rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.24)); }
        .ghost::before { content: ""; position: absolute; inset: 1px; z-index: -1; background: #000; border-radius: 999px; }
        .fade { position: relative; height: 80px; background: #131313; }
        .fade::before { content: ""; position: absolute; inset: 0; z-index: 1; background-image: linear-gradient(transparent, rgba(19, 19, 19, 0.95)); }
      </style>
      <div class="fade" style="${FONT}">
        <div style="position: absolute; inset: 0; z-index: 2; display: flex; align-items: end; justify-content: center; gap: 8px">
          <span class="ghost"><span id="ghost-light" style="color: #e6e6e6">Show code</span></span>
          <span class="ghost"><span id="ghost-dim" style="color: #444">Hide code</span></span>
        </div>
      </div>
      <div style="background: #000; ${FONT}">
        <div style="position: relative">
          <div style="position: absolute; top: 0; left: 0; right: 0; height: 40px"><span id="header-text" style="color: #e6e6e6">Search</span></div>
          <div style="margin-top: 40px; background: #000; height: 80px"></div>
        </div>
      </div>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    expect(snapshot(engine)).toStrictEqual(["ghost-dim:certain:"]);
  });

  it("bounds inset shadows by their colors", async () => {
    const key = `display: inline-block; padding: 2px 6px; background: #000; ${FONT}`;

    document.body.innerHTML = `
      <p style="background: #000; ${FONT}">
        <kbd id="key-dark" style="${key} color: #e6e6e6; text-shadow: rgba(255, 255, 255, 0.533) 0 0 1px; box-shadow: inset 0 -1px 0 #000, inset 0 -1px 10px #212121, 0 0 0 1px #999, inset 0 1px 0 #a3a3a3">Tab</kbd>
        <kbd id="key-glow" style="${key} color: #777; box-shadow: inset 0 0 12px #fff">Esc</kbd>
      </p>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    expect(snapshot(engine)).toStrictEqual([
      `key-glow:review:${spotOr("an inset shadow paints over the background")}`,
    ]);
  });

  it("stops at an opaque gradient and at an opaque card, whatever sits behind them", async () => {
    const card =
      "display: flex; flex-direction: column; position: relative; overflow: hidden; border-radius: 8px; padding: 24px 32px; isolation: isolate; width: 320px; height: 200px;";
    const quote =
      "margin: 0; color: rgb(8, 9, 10); font: 400 32px/36px sans-serif;";

    document.body.innerHTML = `
      <style>
        .frame { display: flex; position: relative; gap: 8px; padding: 12px; }
        .dim { opacity: 0.9; }
        .frame::before { content: ""; position: absolute; inset: -1px; border-radius: 20px; border: 1px solid rgb(35, 37, 42); mask: linear-gradient(#000, transparent) intersect, linear-gradient(to right, #000, transparent 50%) intersect; }
      </style>
      <section style="background: rgb(8, 9, 10); padding: 40px 0">
        <div class="frame">
          <a href="#a" style="${card} background: linear-gradient(0deg, rgba(255, 255, 255, 0.4), rgba(255, 255, 255, 0.4)), linear-gradient(rgb(178, 213, 255), rgb(223, 209, 255))"><p id="veiled" style="${quote}">Build a better product</p></a>
          <a href="#b" style="${card} background: rgb(228, 242, 34)"><p id="carded" class="dim" style="${quote}">Our speed is intense</p></a>
        </div>
        <div class="frame">
          <a href="#c" style="${card} background: linear-gradient(rgba(178, 213, 255, 0.5), rgb(223, 209, 255))"><p id="seethrough" style="${quote}">Half the stops are translucent</p></a>
          <a href="#d" style="${card}"><p id="bare" style="${quote} color: #888">Nothing under this card</p></a>
          <a href="#e" style="${card} background: linear-gradient(#777, #888)"><p id="low" style="${quote} color: #666">Low on a gradient</p></a>
        </div>
      </section>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    expect(snapshot(engine)).toStrictEqual(["low:certain:"]);
  });

  it("decides text on a frosted popup from the darkest and lightest backdrop it could blur", async () => {
    const popup =
      "position: fixed; left: 20px; width: 240px; padding: 4px; backdrop-filter: blur(20px);";
    const label =
      "margin: 0; padding: 6px 8px; font: 450 13px/20px sans-serif;";

    document.body.innerHTML = `
      <section style="background: linear-gradient(90deg, #fff, #f0f, #0ff); height: 400px">
        <div role="listbox" style="${popup} top: 20px; background: rgba(8, 9, 10, 0.9)"><div role="option"><p id="frosted" style="${label} color: rgb(230, 232, 236)">1-19</p></div></div>
        <div role="listbox" style="${popup} top: 120px; background: rgba(8, 9, 10, 0.3)"><div role="option"><p id="thin" style="${label} color: rgb(230, 232, 236)">20-199</p></div></div>
        <div role="listbox" style="${popup} top: 220px; background: rgba(255, 255, 255, 0.85); backdrop-filter: saturate(180%) blur(12px)"><div role="option"><p id="light" style="${label} color: rgb(20, 20, 20)">200-1,999</p></div></div>
        <div role="listbox" style="${popup} top: 300px; background: rgb(42, 42, 42); backdrop-filter: blur(12px)"><div role="option"><p id="solid" style="${label} color: rgb(255, 255, 255)">Recents</p><p id="dim" style="${label} color: rgb(90, 90, 90)">Edited 18d ago</p></div></div>
      </section>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    expect(snapshot(engine)).toStrictEqual([
      "dim:certain:",
      REPLAYS
        ? "thin:certain:"
        : "thin:review:the background is an image or gradient",
    ]);
  });

  it("reads a frame cut out of a pseudo-element by an evenodd clip-path polygon", async () => {
    const frame =
      'content: ""; position: absolute; inset: -1px; z-index: 1; background: rgb(41, 41, 41); pointer-events: none;';
    const folded =
      "polygon(evenodd, 0px 0px, calc(100% - 32px) 0px, calc(100% - 32px) 32px, 100% 32px, 100% 100%, 0px 100%, 0px 0px, 1px 1px, 1px calc(100% - 1px), calc(100% - 1px) calc(100% - 1px), calc(100% - 1px) 33px, calc(100% - 33px) 33px, calc(100% - 33px) 1px, 1px 1px, 0px 0px)";
    const card =
      "position: relative; display: block; width: 300px; padding: 32px; background: #000; font: 16px/24px sans-serif;";

    document.body.innerHTML = `
      <style>
        .frame::before { ${frame} clip-path: ${folded}; }
        .wedge::before { ${frame} clip-path: polygon(0 0, 100% 0, 0 100%); }
      </style>
      <a href="#a" class="frame" style="${card}"><span id="title" style="color: rgb(237, 237, 237)">AI Chat with Notion</span></a>
      <a href="#b" class="frame" style="${card}"><span id="dim" style="color: rgb(70, 70, 70)">Dim description</span></a>
      <a href="#c" class="wedge" style="${card}"><span id="wedged" style="color: rgb(237, 237, 237)">Under a wedge</span></a>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    expect(snapshot(engine)).toStrictEqual([
      "dim:certain:",
      "wedged:review:a pseudo-element paints over or under the text",
    ]);
  });

  it("reads a band cut by clip-path: inset() behind a sticky column (ilgiorno.it)", async () => {
    const band = "position: relative; margin: 0 40px; height: 2400px";
    const column =
      "position: sticky; bottom: 0; height: 1500px; font: 16px/24px sans-serif";

    document.body.innerHTML = `
      <style>
        .band::before { content: ""; position: absolute; inset: 0; z-index: -1; background: #f7f8f9; box-shadow: 0 0 0 100vmax #f7f8f9; clip-path: inset(0 -100vmax); }
        .black::before { background: #000; box-shadow: none; }
        .half::before { background: #000; box-shadow: none; clip-path: inset(0 0 0 200px); }
        .round::before { background: #000; box-shadow: none; clip-path: inset(0 round 24px); }
      </style>
      <div class="band" style="${band}"><div style="${column}"><p id="dark" style="color: #256cb9">Heading</p><p id="faint" style="color: #999">Byline</p></div></div>
      <div class="band black" style="${band}"><div style="${column}"><p id="on-black" style="color: #256cb9">Heading</p><p id="light" style="color: #ccc">Byline</p></div></div>
      <div class="band half" style="${band}"><div style="${column}"><p id="beside" style="color: #333">Heading</p></div></div>
      <div class="band round" style="${band}"><div style="${column}"><p id="rounded" style="color: #ccc">Heading</p></div></div>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    expect(snapshot(engine)).toStrictEqual([
      "faint:certain:",
      "on-black:certain:",
      "rounded:review:a pseudo-element paints over or under the text",
    ]);
  });

  it("a line drawn after floated columns counts only for text below their end (sokszinuvidek.24.hu)", async () => {
    const column = "float: left; position: relative; width: 200px";

    document.body.innerHTML = `
      <style>
        .row { width: 420px; font: 16px/24px sans-serif; }
        .row::after { content: " "; display: table; clear: both; position: relative; left: 10px; width: 400px; height: 40px; margin-top: -1px; box-sizing: border-box; border-bottom: 1px solid #ddd; background: #000; }
        .loose::after { clear: none; }
        .lifted::after { top: -100px; }
      </style>
      <div class="row"><div style="${column}"><p id="dark" style="margin: 0; color: #333">First</p><p id="faint" style="margin: 0; color: #999">Second</p></div><div style="${column}; height: 60px"></div></div>
      <div class="row" style="margin-top: 80px"><div style="${column}; height: 24px"><p style="margin: 0; color: #333">Inside</p><p id="below" style="margin: 0; color: #333">Below the float</p></div></div>
      <div class="row loose" style="margin-top: 80px"><div style="${column}"><p id="loose" style="margin: 0; color: #333">Beside</p></div></div>
      <div class="row lifted" style="margin-top: 80px"><div style="${column}"><p id="lifted" style="margin: 0; color: #333">Under it</p></div></div>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    const why = "review:a pseudo-element paints over or under the text";

    expect(snapshot(engine)).toStrictEqual([
      `below:${why}`,
      "faint:certain:",
      `lifted:${why}`,
      `loose:${why}`,
    ]);
  });

  it("asks at every scroll about a line under a host whose only float is hidden", async () => {
    document.body.innerHTML = `
      <style>.row::after { content: ""; display: table; clear: both; position: relative; top: -1px; width: 100%; height: 1px; background: #ddd; }</style>
      <div style="height: 900px"></div>
      <div class="row" style="width: 300px; font: 16px/24px sans-serif"><div style="float: right; display: none">Ad</div><p id="words" style="margin: 0; color: #333">Words</p></div>
      <div style="height: 3000px"></div>
    `;

    const found: string[][] = [];

    for (const top of [0, 1100]) {
      scrollTo(0, top);

      // eslint-disable-next-line no-await-in-loop
      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      found.push(snapshot(engine));
    }

    scrollTo(0, 0);

    const asks = [
      "words:review:a pseudo-element paints over or under the text",
    ];

    expect(found).toStrictEqual([asks, asks]);
  });

  it("skips a hidden or squashed pseudo-element and reads a scaled one where it lands, under a frosted bar", async () => {
    const bar =
      "position: relative; margin: 8px; padding: 10px; background: rgba(255, 255, 255, 0.925); backdrop-filter: blur(16px); font: 500 14px/20px sans-serif;";
    const strip =
      'content: ""; position: absolute; left: 0; right: 0; background: rgb(255, 56, 92);';

    document.body.innerHTML = `
      <style>
        .hidden::after { ${strip} top: 0; bottom: 0; opacity: 0; }
        .squashed::after { ${strip} top: 0; bottom: 0; transform: scaleX(0); transform-origin: 0 0; }
        .shrunk::after { ${strip} top: 0; height: 40px; transform: scaleY(0.05); transform-origin: 0 100%; }
      </style>
      <div style="height: 300px; background: linear-gradient(#000, #f0f)">
        <div class="hidden" style="${bar}"><a id="hidden" href="#a" style="color: #222">Blog</a></div>
        <div class="squashed" style="${bar}"><a id="squashed" href="#b" style="color: #222">Events</a></div>
        <div class="shrunk" style="${bar}"><a id="shrunk" href="#c" style="color: #222">Careers</a></div>
      </div>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    expect(snapshot(engine)).toStrictEqual([]);
  });

  it("blends a badge tint painted over the text with multiply, screen, darken or lighten", async () => {
    const badge =
      "position: relative; display: inline-block; padding: 0 8px; border-radius: 9px; font: 500 11px/20px sans-serif;";

    document.body.innerHTML = `
      <style>
        ${tint("dark", "screen", "oklch(0.27 0 0)")}
        ${tint("light", "multiply", "oklch(0.94 0 0)")}
        ${tint("washed", "screen", "rgb(200, 200, 200)")}
        ${tint("dim", "darken", "rgb(90, 90, 90)")}
        ${tint("grouped", "screen", "oklch(0.27 0 0)")}
        ${tint("sunk", "multiply", "rgb(100, 100, 100)")}
        ${tint("odd", "overlay", "oklch(0.27 0 0)")}
        .wrap::before { content: ""; position: absolute; inset: 0; border-radius: 9px; mix-blend-mode: screen; background: oklch(0.27 0 0); }
      </style>
      <div style="background: #000; padding: 8px">
        <span id="dark" style="${badge} color: rgb(237, 237, 237)">New</span>
        <span id="grouped" style="${badge} z-index: 1; color: rgb(237, 237, 237)">New</span>
        <span id="sunk" style="${badge} z-index: 1; color: #fff">Soon</span>
        <span class="wrap" style="${badge} z-index: 1"><span id="lifted" style="position: relative; color: rgb(237, 237, 237)">Popular</span></span>
        <span id="odd" style="${badge} color: rgb(237, 237, 237)">New</span>
        <span class="wrap" style="${badge}"><span id="label" style="position: relative; color: rgb(237, 237, 237)">Popular</span></span>
        <span class="wrap" style="${badge}"><span id="faint" style="position: relative; color: rgb(90, 90, 90)">Soon</span></span>
      </div>
      <div style="background: #fff; padding: 8px">
        <span id="light" style="${badge} color: rgb(23, 23, 23)">New</span>
        <span id="washed" style="${badge} color: rgb(110, 110, 110)">Beta</span>
        <span id="dim" style="${badge} color: rgb(60, 60, 60)">Soon</span>
      </div>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    expect(snapshot(engine)).toStrictEqual([
      "dim:certain:",
      "faint:certain:",
      ...(REPLAYS
        ? []
        : ["grouped:review:a pseudo-element paints over or under the text"]),
      ...(REPLAYS
        ? []
        : ["odd:review:a pseudo-element paints over or under the text"]),
      "sunk:review:a pseudo-element paints over or under the text",
      "washed:certain:",
    ]);
  });

  it("asks about text placed over a pseudo-element that sits in the flow of an ancestor or under a panel of a card below, and decides text that stays clear of it", async () => {
    document.body.innerHTML = `
      <style>
        .bar { position: relative; width: 300px; margin-bottom: 40px; background: #ebebeb; ${FONT} }
        .bar::before { content: ""; display: block; height: 40px; background: #08090a; }
        .plate::before { content: ""; position: absolute; inset: 0; background: #08090a; }
      </style>
      <div class="bar"><a id="placed" href="#a" style="position: absolute; inset: 0; color: #f7f8f8">Placed over the block</a></div>
      <div class="bar"><span id="pulled" style="display: block; margin-top: -32px; color: #f7f8f8">Pulled over the block</span></div>
      <div class="bar"><span id="shifted" style="position: relative; top: -32px; color: #f7f8f8">Shifted over the block</span></div>
      <div class="bar"><span id="moved" style="display: block; transform: translateY(-32px); color: #f7f8f8">Moved over the block</span></div>
      <div class="bar"><span id="below" style="color: #f7f8f8">Below the block</span></div>
      <div class="bar"><span id="outside" style="position: absolute; left: 8px; top: 100%; color: #ccc">Tip under the bar</span></div>
      <div style="position: relative; width: 300px; height: 60px; background: #fff; ${FONT}">
        <div class="plate" style="position: absolute; inset: 0; isolation: isolate"><div style="position: absolute; inset: 0; background: #fff"></div></div>
        <span id="plated" style="position: absolute; left: 8px; top: 18px; color: #333">Above a plate with a panel on it</span>
      </div>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    expect(snapshot(engine)).toStrictEqual([
      "below:certain:",
      "moved:review:a pseudo-element paints over or under the text",
      "outside:certain:",
      "placed:review:a pseudo-element paints over or under the text",
      ...(REPLAYS
        ? []
        : [
            "plated:review:measured on its own background, but another element might cover it",
          ]),
      "pulled:review:a pseudo-element paints over or under the text",
      "shifted:review:a pseudo-element paints over or under the text",
    ]);
  });

  it("orders a pseudo-element against flex and grid items by their z-index", async () => {
    document.body.innerHTML = `
      <style>
        .row { display: flex; width: 300px; padding: 8px; margin-bottom: 20px; background: #222; ${FONT} }
        .veil::before { content: ""; position: absolute; inset: 0; z-index: 1; background: rgba(0, 0, 0, 0.5); }
        .base::before { content: ""; position: absolute; inset: 0; z-index: -1; background: #08090a; }
        .chip { background: rgb(191, 10, 48); color: #fff; }
      </style>
      <div style="position: relative"><div class="row veil"><div style="z-index: 2"><span id="raised" class="chip">Raised flex item</span></div></div></div>
      <div style="position: relative"><div class="row veil" style="display: grid"><div style="z-index: 1"><span id="level" class="chip">Later at the same level</span></div></div></div>
      <div style="position: relative"><div class="row veil" style="display: block"><div style="z-index: 2"><span id="block" class="chip">Not an item</span></div></div></div>
      <div style="position: relative"><div class="row veil"><div style="z-index: 0"><span id="under" class="chip">Item under the veil</span></div></div></div>
      <div style="position: relative; display: flex; background: #fff"><div class="base" style="position: static; z-index: 0; width: 300px; ${FONT}"><span id="based" style="color: #eee">On the fill of an item</span></div></div>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    expect(snapshot(engine)).toStrictEqual([
      "block:certain:",
      "under:certain:",
    ]);
  });

  it("bounds a faint pseudo-element it cannot read by its opacity, and asks about text that could tip over the threshold", async () => {
    const grain = `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

    document.body.innerHTML = `
      <style>
        .page { position: relative; width: 300px; margin-bottom: 20px; background: #fff; ${FONT} }
        .page::after { content: ""; position: absolute; inset: 0; z-index: 9; pointer-events: none; opacity: 0.02; background-image: ${grain}; }
        .fixed::after { position: fixed; z-index: 9999; }
        .strong::after { opacity: 0.4; }
        .blend::after { mix-blend-mode: multiply; }
        .pair::before, .pair::after { content: ""; position: absolute; inset: 0; z-index: 9; opacity: 0.15; mix-blend-mode: difference; background-image: ${grain}; }
      </style>
      <div class="page">
        <span id="dark" style="color: #222">Dark text under the grain</span>
        <span id="pale" style="color: #bbb">Pale text under the grain</span>
        <span id="edge" style="color: #767676">Close to the line</span>
      </div>
      <div class="page strong"><span id="strong" style="color: #222">Under a strong layer</span></div>
      <div class="page blend"><span id="blend" style="color: #222">Dark text under a blended layer</span><span id="weak" style="color: #ccc">Pale text under it</span></div>
      <div class="page pair"><span id="twice" style="color: #282828">Dark text under two layers</span></div>
      <div class="page fixed"><span id="screen" style="color: #222">Dark text under a fixed layer</span></div>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    await expect
      .poll(() => snapshot(engine))
      .toStrictEqual([
        "edge:review:a pseudo-element paints over or under the text",
        "pale:certain:",
        ...(NESTS
          ? []
          : ["strong:review:a pseudo-element paints over or under the text"]),
        "twice:review:a pseudo-element paints over or under the text",
        "weak:certain:",
      ]);
  });

  it("reads a gradient that a pseudo-element fixes behind the whole page", async () => {
    document.body.innerHTML = `
      <style>
        .sky { position: relative; isolation: isolate; width: 300px; background: #f4efe6; ${FONT} }
        .sky::before { content: ""; position: fixed; inset: 0; z-index: 0; background: radial-gradient(circle at 50% 34%, #f6f2ea 0%, #f4efe6 58%, #efe8dd 100%); }
        .sky::after { content: ""; position: fixed; inset: 0; z-index: 0; opacity: 0.16; mix-blend-mode: multiply; background: conic-gradient(#000, #fff); }
        .sky p { position: relative; z-index: 1; margin: 0 }
      </style>
      <div class="sky"><p id="ink" style="color: #2a2826">Dark on paper</p><p id="weak" style="color: #ccc8c0">Pale on paper</p><p id="edge" style="color: #706c66">Close to the line</p></div>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    await expect
      .poll(() => snapshot(engine))
      .toStrictEqual([
        "edge:review:a pseudo-element paints over or under the text",
        ...(REPLAYS
          ? ["weak:certain:"]
          : [
              "ink:review:a pseudo-element paints over or under the text",
              "weak:review:a pseudo-element paints over or under the text",
            ]),
      ]);
  });

  it.each([
    [
      "faint",
      0.2,
      [
        "edge:review:a pseudo-element paints over or under the text",
        "weak:certain:",
      ],
    ],
    [
      "heavy",
      2,
      [
        "edge:review:a pseudo-element paints over or under the text",
        "ink:review:a pseudo-element paints over or under the text",
        "weak:review:a pseudo-element paints over or under the text",
      ],
    ],
  ] as const)(
    "bounds a %s film of grain that a pseudo-element fixes over the whole page",
    async (_name, peak, want) => {
      document.body.innerHTML = `
        <style>
          .film { position: relative; isolation: isolate; width: 300px; background: #0a0b0e; ${FONT} }
          .film::before { content: ""; position: fixed; inset: 0; z-index: 200; pointer-events: none; opacity: 0.45; background-image: ${filmOf(peak)}; }
          .film p { margin: 0 }
        </style>
        <div class="film"><p id="ink" style="color: #f4f4f5">Light on dark</p><p id="weak" style="color: #3a3d44">Dim on dark</p><p id="edge" style="color: #7a7d84">Close to the line</p></div>
      `;

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await engine.flushNow();

      await expect
        .poll(() => snapshot(engine))
        .toStrictEqual(
          NESTS
            ? [...want]
            : ["edge", "ink", "weak"].map(
                (id) =>
                  `${id}:review:a pseudo-element paints over or under the text`
              )
        );
    }
  );

  it.each([
    [
      "that paints strongly outside its view box",
      "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='0.9'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.05 0'/%3E%3C/filter%3E%3Crect width='100' height='100' filter='url(%23n)'/%3E%3Cpath d='M-400 0H0V100H-400ZM100 0H500V100H100Z' fill='%23fff' fill-opacity='.8'/%3E%3C/svg%3E",
    ],
    [
      "whose noise is far finer than its view box",
      "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3Cfilter id='n' x='0' y='0' width='1' height='1'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='60'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.9 0'/%3E%3C/filter%3E%3Crect width='1' height='1' filter='url(%23n)'/%3E%3C/svg%3E",
    ],
  ])("asks about text under a film %s", async (_name, film) => {
    document.body.innerHTML = `
        <style>
          .film { position: relative; isolation: isolate; width: 300px; background: #0a0b0e; ${FONT} }
          .film::before { content: ""; position: fixed; inset: 0; z-index: 200; pointer-events: none; background: url("data:image/svg+xml,${film}") 0 0/100% 100%; }
          .film p { margin: 0 }
        </style>
        <div class="film"><p id="ink" style="color: #aaa">Pale on dark</p></div>
      `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    await expect
      .poll(() => snapshot(engine))
      .toStrictEqual([
        "ink:review:a pseudo-element paints over or under the text",
      ]);
  });

  it.each([0, 100])(
    "follows a pseudo-element that scrolls with its box, scrolled by %s px",
    async (top) => {
      document.body.innerHTML = `
        <style>
          .reel { position: relative; width: 300px; height: 200px; overflow: auto; background: #fff; ${FONT} }
          .reel::before { content: ""; position: absolute; inset: 0; background: linear-gradient(#111, #222); }
          .reel p { position: relative; margin: 0; padding: 210px 0 600px; }
        </style>
        <div class="reel"><p id="dark" style="color: #111">Below the fill</p></div>
        <div class="reel"><p id="pale" style="color: #fff">Below the fill</p></div>
      `;

      for (const reel of document.querySelectorAll(".reel")) {
        reel.scrollTop = top;
      }

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await engine.flushNow();

      await expect
        .poll(() => snapshot(engine))
        .toStrictEqual(["pale:certain:"]);
    }
  );

  it("ignores a mask of small marks and a block at the edge of a section when the text stays clear of them", async () => {
    const mark = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M5 2 8 5 5 8 2 5z'/%3E%3C/svg%3E")`;
    const marks = ["0 0", "100% 0", "0 100%", "100% 100%"]
      .map((at) => `${mark} ${at} / 10px auto no-repeat`)
      .join(", ");

    document.body.innerHTML = `
      <style>
        .framed { position: relative; width: 300px; height: 100px; margin: 20px; background: #fff; ${FONT} }
        .framed::after { content: ""; position: absolute; inset: -5px; background: #c7c8ce; mask: ${marks}; }
        .sheet { width: 400px; margin: 20px; background: #000; ${FONT} }
        .sheet::before, .sheet::after { content: ""; display: block; height: 36px; background: #f9f9f9; }
        .sheet::before { border-radius: 0 0 36px 36px; }
      </style>
      <div class="framed"><p style="margin: 30px 40px"><span id="inside" style="color: #222">Between the marks</span></p><span id="over" style="position: absolute; left: 0; top: 40px; color: #222">Over a mark</span></div>
      <div class="sheet"><p style="margin: -20px 0 0; height: 20px"></p>${mock("clear", "top: 20px")}</div>
      <div class="sheet">${mock("meets", "top: -30px")}</div>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    expect(snapshot(engine)).toStrictEqual([
      "meets:review:a pseudo-element paints over or under the text",
      "over:review:a pseudo-element paints over or under the text",
    ]);
  });

  it("reads a card with transform: perspective() like a flat one, and asks about a card that leans", async () => {
    document.body.innerHTML = `
      <style>
        .card { position: relative; width: 300px; margin: 20px; padding: 20px; background: #f4f5f7; ${FONT} }
        .card::after { content: ""; position: absolute; inset: 0; border: 1px solid #ebecf0; }
        .shade { position: absolute; inset: 0; background: #22252b; }
        .card span { position: relative; }
      </style>
      <div style="transform: perspective(1200px)">
        <div class="card"><span id="dark" style="color: #222">Dark on the card</span></div>
        <div class="card"><span id="pale" style="color: #bbb">Pale on the card</span></div>
        <div class="card"><div class="shade"></div><span id="shaded" style="color: #fff">On a shade</span></div>
      </div>
      <div style="margin-top: 200px; transform: perspective(300px) rotateY(20deg)"><div class="card"><div class="shade"></div><span id="leans" style="color: #fff">On a leaning card</span></div></div>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    expect(snapshot(engine)).toStrictEqual([
      "leans:review:a pseudo-element paints over or under the text",
      "pale:certain:",
      ...(REPLAYS
        ? []
        : [
            "shaded:review:measured on its own background, but another element might cover it",
          ]),
    ]);
  });

  it("keeps a turned chevron after the text out of it, and asks when it reaches back (gobble.com)", async () => {
    const chevron =
      'content: ""; display: inline-block; width: 7px; height: 7px; border: solid #fff; border-width: 0 2px 2px 0; transform: rotate(45deg)';

    document.body.innerHTML = `
      <style>
        header { padding: 20px; background: rgb(157, 21, 37); }
        a { display: inline-block; margin-right: 30px; color: #fff; font: 600 18px/23px Arial; }
        #nudged::after { ${chevron}; position: relative; top: -2px; left: 8px; }
        #spaced::after { ${chevron}; margin-left: 8px; }
        #middle::after { ${chevron}; margin-left: 8px; vertical-align: middle; }
        #tight::after { ${chevron}; }
        #back::after { ${chevron}; position: relative; left: -8px; }
        #high::after { ${chevron}; margin-left: 8px; vertical-align: 14px; }
        #low { width: 82px; }
        #low::after { ${chevron}; margin-left: 8px; position: relative; top: -14px; }
      </style>
      <header>
        <a id="nudged">Our plans</a>
        <a id="spaced">Our plans</a>
        <a id="middle">Our plans</a>
        <a id="tight">Our plans</a>
        <a id="back">Our plans</a>
        <a id="high">Our plans</a>
        <a id="low">Our plans</a>
      </header>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    expect(snapshot(engine)).toStrictEqual([
      "back:review:a pseudo-element paints over or under the text",
      "low:review:a pseudo-element paints over or under the text",
      "tight:review:a pseudo-element paints over or under the text",
    ]);
  });

  it("asks about text over a picture in content, and keeps the verdict beside one", async () => {
    document.body.innerHTML = `
      <style>
        section { position: relative; background: #fff; ${FONT} }
        section p { margin: 0; color: #aebccc; }
        .under p { position: relative; }
        .url::before { content: ${picture(900, 60)}; position: absolute; left: 0; top: 0; }
        .dense::before { content: image-set(${picture(900, 60)} 1x, ${picture(900, 60)} 2x); position: absolute; left: 0; top: 0; }
        .pulled::before { content: ${picture(900, 60)}; display: block; margin-bottom: -66px; }
        .named::before { content: ${picture(900, 60)} / "Waves"; position: absolute; left: 0; top: 0; }
        .drawn::before { content: linear-gradient(#102030, #102030); position: absolute; left: 0; top: 0; width: 400px; height: 60px; }
        .stacked { display: grid; }
        .stacked::before { content: ${picture(900, 60)}; grid-area: 1 / 1; }
        .stacked p { grid-area: 1 / 1; }
        .words::before { content: "url(a.png)"; position: absolute; left: 0; top: 40px; }
        .words { padding-bottom: 60px; }
        .row { display: flex; gap: 8px; }
        .row::before { content: ${picture(16, 16)}; }
        .far p { padding-left: 40px; }
        .far::before { content: ${picture(16, 16)}; position: absolute; left: 0; top: 0; }
        #inline::before { content: ${picture(16, 16)}; margin-right: 6px; }
      </style>
      <section class="under url"><p id="url">Read our guide</p></section>
      <section class="under dense"><p id="dense">Read our guide</p></section>
      <section class="under pulled"><p id="pulled">Read our guide</p></section>
      <section class="under named"><p id="named">Read our guide</p></section>
      <section class="under drawn"><p id="drawn">Read our guide</p></section>
      <section class="under stacked"><p id="stacked">Read our guide</p></section>
      <section class="words"><p id="words">Read our guide</p></section>
      <section class="row"><p id="row">Read our guide</p></section>
      <section class="under far"><p id="far">Read our guide</p></section>
      <section><p id="inline">Read our guide</p></section>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    await expect
      .poll(() =>
        [...engine.issues.values()]
          .map((issue) => `${issue.el.id}:${issue.tier}`)
          .toSorted()
      )
      .toStrictEqual([
        "dense:review",
        "drawn:review",
        "far:certain",
        "inline:certain",
        "named:review",
        "pulled:review",
        "row:certain",
        "stacked:review",
        "url:review",
        "words:certain",
      ]);
  });

  it("keeps the verdict of text beside a floated pseudo-element, and asks when the two can meet", async () => {
    document.body.innerHTML = `
      <style>
        section { display: flow-root; margin-bottom: 8px; padding: 0 40px; width: 240px; background: #fff; ${FONT} }
        section p { margin: 0; color: #aebccc; }
        section p.dark { color: #333; }
        .pic::before, .tail::after { content: ${picture(24, 24)}; float: left; margin-right: 8px; }
        .right::before { content: ${picture(24, 24)}; float: right; }
        .hung::before { content: ${picture(24, 24)}; float: left; margin-left: -30px; }
        .fill::before { content: ""; width: 24px; height: 24px; background: #102030; float: left; margin-left: -30px; }
        .toward::before { content: ""; width: 60px; height: 60px; background: #102030; float: left; margin-right: -60px; }
        .low::before { content: ""; width: 60px; height: 60px; background: #102030; float: left; margin-bottom: -60px; }
        .shape::before { content: ""; width: 60px; height: 60px; background: #102030; float: left; shape-outside: circle(5px); }
        .lifted::before { content: ${picture(240, 60)}; display: block; }
        .lifted p { position: relative; margin-top: -50px; }
      </style>
      <section class="pic"><p id="pic">Read our guide</p><p id="pic-dark" class="dark">Read our guide</p></section>
      <section class="tail"><p id="tail">Read our guide</p></section>
      <section><div class="right"><p id="right">Read our guide</p></div></section>
      <section><p class="pic dark" style="line-height: 48px">Read our guide</p><p id="second" class="pic">Read our guide</p></section>
      <section class="hung"><p id="hung">Read our guide</p><p id="hung-dark" class="dark">Read our guide</p></section>
      <section class="fill"><p id="fill">Read our guide</p><p id="fill-dark" class="dark">Read our guide</p></section>
      <section class="toward"><p id="toward" class="dark">Read our guide</p></section>
      <section class="low"><p id="low" class="dark">Read our guide</p></section>
      <section class="shape"><p id="shape" class="dark">Read our guide</p></section>
      <section class="lifted"><p id="lifted">Read our guide</p></section>
      <section class="lifted"><p id="lifted-dark" class="dark">Read our guide</p></section>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    await expect
      .poll(() =>
        [...engine.issues.values()]
          .map((issue) => `${issue.el.id}:${issue.tier}`)
          .toSorted()
      )
      .toStrictEqual([
        "fill:certain",
        "hung:certain",
        "lifted-dark:review",
        "lifted:review",
        "low:review",
        "pic:certain",
        "right:certain",
        "second:certain",
        "shape:review",
        "tail:certain",
        "toward:review",
      ]);
  });

  it("reads a float where it stands, and asks when an earlier float may have pushed it", async () => {
    document.body.innerHTML = `
      <style>
        section { display: flow-root; position: relative; margin-bottom: 8px; width: 240px; background: #fff; ${FONT} }
        section p { margin: 0; color: #333; }
        section .light { color: #fff; }
        .badge { position: absolute; left: 0; top: 0; }
        .step::before { content: ""; float: left; width: 48px; height: 48px; background: #1d4ed8; }
        .drawn::before { content: ${picture(48, 48)}; float: left; }
        .right::before { content: ""; float: right; width: 60px; height: 60px; background: #102030; }
        .start::before { content: ""; float: inline-start; width: 60px; height: 60px; margin-right: -60px; background: #102030; }
        .left::before { content: ""; float: left; width: 60px; height: 60px; background: #102030; }
        .after::after { content: ""; float: right; width: 60px; height: 20px; margin-top: -20px; background: #102030; }
        .tall { float: left; width: 200px; height: 60px; background: #fff; }
      </style>
      <section class="step"><p id="step" class="badge light">1</p><p id="title">Create</p></section>
      <section><div class="drawn" style="position: relative"><p id="drawn" class="badge light">1</p></div></section>
      <section class="right"><div style="width: 160px"><p id="over" style="white-space: nowrap">customer.support@example.com</p></div></section>
      <section class="left"><p id="indent" style="text-indent: -60px">Read</p></section>
      <section class="start"><p id="start">Read our guide</p></section>
      <section class="after"><p id="after" style="text-align: right">Read our guide</p></section>
      <section><div class="tall"></div><div class="right"><p id="pushed">Read our guide</p></div></section>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    await expect
      .poll(() =>
        [...engine.issues.values()]
          .map((issue) => `${issue.el.id}:${issue.tier}`)
          .toSorted()
      )
      .toStrictEqual([
        "after:review",
        "drawn:review",
        "indent:review",
        "over:review",
        "pushed:review",
        "start:review",
      ]);
  });

  it("keeps the verdict beside an icon in content that is nudged or floats in a list", async () => {
    document.body.innerHTML = `
      <style>
        main { width: 360px; background: #fff; ${FONT} }
        main p, main ul { margin: 0; padding: 0; list-style: none; color: #999; }
        .down::before { content: ${picture(16, 16)}; position: relative; top: 3px; margin-right: 6px; }
        .back::before { content: ${picture(16, 16)}; position: relative; left: -2px; margin-right: 6px; }
        .up::after { content: ${picture(16, 16)}; position: relative; top: -1px; margin-left: 4px; }
        .turned::after { content: ${picture(16, 16)}; display: inline-block; transform: rotate(180deg); }
        .icons li::before { content: ${picture(16, 16)}; float: left; margin: 4px 8px 0 0; }
        .boxes li::before { content: ""; float: left; width: 16px; height: 30px; margin-right: 8px; background: #102030; }
        .ends li::after { content: ${picture(16, 16)}; float: right; margin-top: 4px; }
        .far::before { content: ${picture(16, 16)}; position: relative; left: 40px; }
        .hung li { padding-left: 24px; text-indent: -24px; }
        .hung li::before { content: ""; display: inline-block; width: 8px; height: 8px; margin-right: 16px; background: #102030; }
        .margin li::before { content: ${picture(16, 16)}; position: relative; left: -24px; margin-right: -16px; }
        .cell::before { content: ${picture(16, 16)}; position: relative; top: 3px; }
        .band::after { content: ""; float: left; width: 100%; height: 24px; background: #102030; }
        .spun::before { content: ""; float: left; width: 24px; height: 24px; margin-right: 4px; background: #102030; animation: turn 9s linear infinite; }
        .round::before { content: ""; float: left; width: 16px; height: 16px; margin: 4px; background: #102030; animation: turn 9s linear infinite; }
        .slid::before { translate: 10px 0; }
        .wide::before { scale: 1.8; }
        .lifted::after { content: ${picture(10, 10)}; position: relative; top: -5px; margin-left: 4px; }
        @keyframes turn { to { transform: rotate(360deg); } }
        .fallen::before { content: ${picture(16, 16)}; position: relative; top: 24px; }
      </style>
      <main>
        <p class="down" id="down">Read our guide</p>
        <p style="color: #333">Read <a style="color: #999" class="back" id="back">our</a> guide</p>
        <p style="color: #333">Read <a style="color: #999" class="up" id="up">our</a> guide</p>
        <p class="turned" id="turned">Read our guide</p>
        <ul class="icons"><li id="icon-1">Read</li><li><a id="icon-2">Read</a></li><li><p id="icon-3">Read</p></li></ul>
        <ul class="boxes"><li id="box-1">Read</li><li id="box-2">Read</li><li id="box-3">Read</li></ul>
        <ul class="ends"><li id="end-1">Read</li><li id="end-2">Read</li></ul>
        <ul class="icons"><li><p id="pulled" style="text-indent: -40px">Read</p></li></ul>
        <ul class="hung"><li><a id="hung">Read our guide</a></li></ul>
        <ul class="margin" style="padding-left: 24px"><li id="margin">Read</li></ul>
        <table><tbody><tr><td class="cell" id="cell" style="color: #999">Read</td></tr></tbody></table>
        <div class="band" style="width: 60px"><p id="band" style="height: 24px">Read our guide</p></div>
        <div class="spun"><p id="spun">Read</p></div>
        <div class="round"><p id="round">Read</p></div>
        <div class="round slid"><p id="slid">Read</p></div>
        <div class="round wide"><p id="wide">Read</p></div>
        <p style="font-size: 16px; line-height: 24px; color: #333">Read <a style="color: #999" class="lifted" id="lifted">our</a> guide</p>
        <p class="far" id="far">Read our guide</p>
        <p class="fallen" id="fallen">Read our guide</p>
      </main>
    `;

    const engine = await audit("aa", [contrast]);
    const tiers = (): Record<string, string> =>
      Object.fromEntries(
        [...engine.issues.values()].map(({ el, tier }) => [el.id, tier])
      );

    engines.push(engine);
    await engine.flushNow();

    await expect.poll(tiers).toMatchObject({
      band: "review",
      fallen: "review",
      far: "review",
      lifted: "certain",
      pulled: "review",
      slid: "review",
      spun: "review",
      wide: "review",
    });

    const { band, fallen, far, pulled, slid, spun, wide, ...kept } = tiers();

    expect(kept).toStrictEqual({
      back: "certain",
      "box-1": REPLAYS ? "certain" : "review",
      "box-2": REPLAYS ? "certain" : "review",
      "box-3": REPLAYS ? "certain" : "review",
      cell: "certain",
      down: "certain",
      "end-1": "certain",
      "end-2": "certain",
      hung: "certain",
      "icon-1": "certain",
      "icon-2": "certain",
      "icon-3": "certain",
      lifted: "certain",
      margin: "certain",
      round: REPLAYS ? "certain" : "review",
      turned: "certain",
      up: "certain",
    });
  });

  it("asks where a float after the text ends up when its host does not say", async () => {
    document.body.innerHTML = `
      <style>
        section { display: flow-root; position: relative; margin-bottom: 8px; width: 240px; background: #fff; ${FONT} }
        section p { margin: 0; color: #fff; }
        .end { position: absolute; right: 4px; }
        .tail::after { content: ""; float: right; width: 60px; height: 28px; background: #102030; }
        .lead::before { content: ""; float: right; width: 60px; height: 28px; background: #102030; }
      </style>
      <section><div class="tail"><div><div style="margin-bottom: 30px">Hi</div></div><p class="end" id="margin" style="top: 56px">New</p></div></section>
      <section><div class="tail"><img alt="" style="width: 50px; height: 60px; vertical-align: top"></div><p class="end" id="tall" style="top: 2px">New</p></section>
      <section><fieldset class="lead" style="border: 0; margin: 0; padding: 0"><legend style="width: 40px; height: 24px"></legend></fieldset><p class="end" id="legend" style="top: 26px">New</p></section>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    await expect
      .poll(() =>
        [...engine.issues.values()]
          .map((issue) => `${issue.el.id}:${issue.tier}`)
          .toSorted()
      )
      .toStrictEqual(["legend:review", "margin:review", "tall:review"]);
  });

  it("never fails text for certain while a picture in content of an ancestor loads", async () => {
    const key = `content-${crypto.randomUUID()}`;
    const held = `url("/__pomitka/hold/${key}")`;

    document.body.innerHTML = `
      <style>
        section { position: relative; background: #fff; ${FONT} }
        section p { position: relative; margin: 0; color: #aebccc; }
        section p.dark { color: #333; }
        section::before { content: ${held}; position: absolute; left: 0; top: 0; }
        .dense::before { content: image-set(${picture(16, 16)} 0.5x, ${held} 1x); }
        .beside { padding-left: 60px; }
      </style>
      <section><p id="under">Read our guide</p></section>
      <section class="dense"><p id="dense">Read our guide</p></section>
      <section class="beside"><p id="beside">Read our guide</p></section>
      <section><p id="dark" class="dark">Read our guide</p></section>
    `;

    const engine = await audit("aa", [contrast]);
    const tiers = (): string[] =>
      [...engine.issues.values()]
        .map((issue) => `${issue.el.id}:${issue.tier}`)
        .toSorted();

    const ready = new Image();

    ready.src = picture(16, 16).slice('url("'.length, -'")'.length);
    engines.push(engine);
    await ready.decode();
    await engine.flushNow();
    expect(tiers()).toStrictEqual([]);

    await fetch(`/__pomitka/release/${key}`);

    await expect
      .poll(tiers)
      .toStrictEqual([
        "beside:certain",
        "dark:review",
        "dense:review",
        "under:review",
      ]);
  });

  it("reads the pseudo-element of a wrapper with display: contents", async () => {
    document.body.innerHTML = `
      <style>
        section { position: relative; margin-bottom: 8px; background: #fff; ${FONT} }
        section div { display: contents; }
        section p { position: relative; margin: 0; }
        section div::before { content: ""; position: absolute; }
        .dark div::before { inset: 0; background: #102030; }
        .pale div::before { inset: 0; background: #fafafa; }
        .bar div::before { left: -10px; top: 0; bottom: 0; width: 4px; background: #102030; }
        .line div::before { position: static; display: block; height: 4px; background: #102030; }
        .cell { display: grid; }
        .cell p { grid-area: 1 / 1; }
        .cell div::before { position: static; grid-area: 1 / 1; background: #102030; }
      </style>
      <section class="dark"><div><p id="light-on-dark" style="color: #aebccc">Read our guide</p></div></section>
      <section class="dark"><div><p id="dark-on-dark" style="color: #333">Read our guide</p></div></section>
      <section class="pale"><div><p id="dark-on-pale" style="color: #333">Read our guide</p></div></section>
      <section class="pale"><div><p id="light-on-pale" style="color: #aebccc">Read our guide</p></div></section>
      <section class="bar"><div><p id="bar" style="color: #aebccc">Read our guide</p></div></section>
      <section class="line"><div><p id="line" style="color: #aebccc">Read our guide</p></div></section>
      <section class="cell"><div><p id="light-in-cell" style="color: #aebccc">Read our guide</p></div></section>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    expect(snapshot(engine)).toStrictEqual([
      "bar:certain:",
      "dark-on-dark:certain:",
      "light-in-cell:review:a pseudo-element paints over or under the text",
      "light-on-pale:certain:",
      "line:certain:",
    ]);
  });

  it.runIf(REPLAYS)(
    "bounds the glass a bar paints in ::before by its fill (remix.com)",
    async () => {
      document.body.innerHTML = `
      <style>
        nav { position: fixed; z-index: 9; left: 0; right: 0; height: 50px; ${FONT} }
        nav::before { content: ""; position: absolute; inset: 0; z-index: 0; backdrop-filter: blur(10px) saturate(1.4); }
        nav span { position: relative; z-index: 1; display: inline-block; padding: 16px; }
        .thick::before { background: rgba(255, 255, 255, 0.88); }
        .thin::before { background: rgba(255, 255, 255, 0.4); }
        .round::before { background: rgba(255, 255, 255, 0.88); border-radius: 25px; }
        .short::before { right: auto; width: 40px; background: rgba(255, 255, 255, 0.88); }
      </style>
      <nav class="thick" style="top: 0"><span id="dark" style="color: rgb(49, 59, 77)">Solutions</span><span id="pale" style="color: rgb(200, 200, 200)">Solutions</span></nav>
      <nav class="thin" style="top: 60px"><span id="thin" style="color: rgb(49, 59, 77)">Solutions</span></nav>
      <nav class="round" style="top: 120px"><span id="round" style="margin-left: 20px; color: rgb(49, 59, 77)">Solutions</span></nav>
      <nav class="short" style="top: 180px"><span id="short" style="color: rgb(49, 59, 77)">Solutions</span></nav>
      <section style="height: 300px; background: linear-gradient(90deg, #111, #eee)"></section>
    `;

      const engine = await audit("aa", [contrast]);

      engines.push(engine);
      await engine.flushNow();

      expect(snapshot(engine)).toStrictEqual([
        "pale:certain:",
        "short:review:a pseudo-element paints over or under the text",
        "thin:review:a pseudo-element paints over or under the text",
      ]);
    }
  );
});
