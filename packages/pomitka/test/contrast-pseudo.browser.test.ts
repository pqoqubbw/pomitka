import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const FONT = "font: 16px/24px sans-serif;";

const HOST = `position: relative; display: flex; padding: 8px 12px; background: #fff; ${FONT}`;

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

const SETTLE_MS = 400;

const engines: Engine[] = [];

const snapshot = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map(
      (issue) =>
        `${issue.el.id || issue.el.className}:${issue.tier}:${issue.reason ?? ""}`
    )
    .toSorted();

describe("contrast with pseudo-element fills", () => {
  afterEach(() => {
    for (const engine of engines.splice(0)) {
      engine.stop();
    }

    document.body.innerHTML = "";
  });

  it("measures provable fills and asks about the rest", async () => {
    document.body.innerHTML = PAGE;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);

    await new Promise((resolve) => {
      setTimeout(resolve, SETTLE_MS);
    });

    await engine.flushNow();

    expect(snapshot(engine)).toStrictEqual([
      "clipped:certain:",
      "cross-edge:review:a pseudo-element paints behind the text",
      "cross-faint:certain:",
      "direct:review:a pseudo-element paints behind the text",
      "edge:certain:",
      "gutter:certain:",
      "hair:certain:",
      "half:review:a pseudo-element paints behind the text",
      "line:certain:",
      "marker:certain:",
      "over:certain:",
      "ringed:certain:",
      "round:review:a pseudo-element paints behind the text",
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
      <div style="${box} height: 200px; mask-image: linear-gradient(black 60%, transparent), linear-gradient(to right, black 60%, transparent); mask-composite: intersect"><span id="cornered" style="color: #999">Top left of a faded card</span></div>
      <div style="${box} height: 40px; mask-image: linear-gradient(black 10%, transparent), linear-gradient(to right, black 60%, transparent); mask-composite: intersect"><span id="faded-corner" style="color: #333">Inside the fade</span></div>
      <div style="${box} mask-image: radial-gradient(black, transparent)"><span id="radial" style="color: #333">Radial</span></div>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    expect(snapshot(engine)).toStrictEqual([
      "cornered:certain:",
      "edges-still:review:a mask is applied",
      "edges:certain:",
      "fade:review:a mask is applied",
      "faded-corner:review:a mask is applied",
      "faded-side:certain:",
      "left-half:review:a mask is applied",
      "radial:review:a mask is applied",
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
        <div style="${glass}"><span id="glass-busy" style="color: #333">On frosted glass near a red box</span></div>
      </section>
      <header style="position: sticky; top: 0; ${glass}"><span id="glass-pinned" style="color: #333">On a frosted header</span></header>
      <div style="height: 2000px"></div>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    expect(snapshot(engine)).toStrictEqual([
      "glass-busy:review:a backdrop filter is applied",
      "glass-pinned:review:a backdrop filter is applied",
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
      "ramp:review:the background is an image or gradient",
      "tab-faint:certain:",
    ]);
  });

  it("ignores drop shadows under an opaque fill and asks about other filters", async () => {
    const strip = `padding: 0 4px; ${FONT}`;

    document.body.innerHTML = `
      <p style="background: #fff; ${FONT}">
        <span id="strip" style="${strip} background: rgb(244, 245, 246); color: #999; filter: drop-shadow(rgb(244, 245, 246) 8px 0 0) drop-shadow(rgb(244, 245, 246) -8px 0 0)">400M+</span>
        <span id="clear-strip" style="${strip} color: #333; filter: drop-shadow(#000 8px 0 0)">no fill</span>
        <span id="dimmed" style="${strip} background: #fff; color: #333; filter: brightness(0.5)">dimmed</span>
      </p>
    `;

    const engine = await audit("aa", [contrast]);

    engines.push(engine);
    await engine.flushNow();

    expect(snapshot(engine)).toStrictEqual([
      "clear-strip:review:a filter is applied",
      "dimmed:review:a filter is applied",
      "strip:certain:",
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
      "key-glow:review:a pseudo-element paints behind the text",
    ]);
  });
});
