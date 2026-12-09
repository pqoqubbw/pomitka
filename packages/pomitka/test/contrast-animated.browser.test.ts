import { afterEach, describe, expect, it, vi } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const MOVING = "the text is animating, so its colors may still change";

const RANGE =
  "its opacity is animated, and it passes at only some of the values";

const reasons = (engine: Engine): string[] =>
  [...engine.issues.values()]
    .map((issue) => `${issue.el.id}:${issue.tier}:${issue.reason ?? ""}`)
    .toSorted();

describe("contrast while an entrance animation runs", () => {
  let current: Engine | null = null;

  afterEach(() => {
    current?.stop();
    current = null;
    document.body.replaceChildren();
  });

  it("does not wait on a decorative svg burst away from the text", async () => {
    document.body.innerHTML = `
      <div style="background: rgb(253, 253, 252); font: 16px/24px sans-serif">
        <p id="plain" style="margin: 0; color: rgb(119, 119, 119)">Gray line</p>
        <svg width="12" height="12"><circle id="spark" cx="6" cy="6" r="4"></circle></svg>
        <section id="faded"><p id="near" style="margin: 0; color: rgb(0, 0, 0)">Fades in</p></section>
      </div>`;

    document
      .querySelector("#spark")
      ?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 3000 });

    const engine = await audit("aa", [contrast]);

    current = engine;

    expect(engine.loading()).toBeFalsy();

    document
      .querySelector("#faded")
      ?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 3000 });

    expect(engine.loading()).toBeTruthy();
  });

  it("checks the text again once a one-shot animation ends", async () => {
    document.body.innerHTML = `
      <style>
        @keyframes calm-in { from { opacity: 0; } to { opacity: 1; } }
        @keyframes pulse { from { opacity: 0.2; } to { opacity: 1; } }
      </style>
      <div style="background: rgb(253, 253, 252); font: 16px/24px sans-serif">
        <section style="animation: calm-in 600ms ease 100ms both"><h2 id="css" style="margin: 0; color: rgb(0, 0, 0)">Work</h2></section>
        <section id="waapi-box"><p id="waapi" style="margin: 0; color: rgb(0, 0, 0)">Faster app launch</p></section>
        <section style="animation: calm-in 600s linear"><p id="slow" style="margin: 0; color: rgb(0, 0, 0)">Slow slide</p></section>
        <section style="animation: pulse 1s infinite alternate"><p id="loop" style="margin: 0; color: rgb(0, 0, 0)">Pulsing</p></section>
        <div style="transition: all 0s"><p id="plain" style="margin: 0; color: rgb(119, 119, 119)">Gray line</p></div>
      </div>`;

    document
      .querySelector("#waapi-box")
      ?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700 });

    const engine = await audit("aa", [contrast]);

    current = engine;

    const settled = [
      `loop:review:${RANGE}`,
      "plain:certain:",
      `slow:review:${MOVING}`,
    ];

    expect(engine.loading()).toBeTruthy();
    expect(reasons(engine)).toStrictEqual(settled);

    await vi.waitFor(
      () => {
        expect(engine.loading()).toBeFalsy();
      },
      { interval: 50, timeout: 4000 }
    );

    await engine.flushNow();

    expect(reasons(engine)).toStrictEqual(settled);
  });

  it("keeps each verdict while a finite fade replays over the text", async () => {
    document.body.innerHTML = `
      <div style="background: rgb(255, 255, 255); font: 16px/24px sans-serif">
        <div id="card-a"><p id="dim" style="margin: 0; color: rgb(150, 150, 150)">Lovable builds its platform</p></div>
        <div id="card-b"><p id="ok" style="margin: 0; color: rgb(10, 10, 10)">Read Lovable's story</p></div>
      </div>`;

    const engine = await audit("aa", [contrast]);

    current = engine;

    const before = reasons(engine);

    expect(before).toStrictEqual(["dim:certain:"]);

    for (const id of ["#card-a", "#card-b"]) {
      document
        .querySelector(id)
        ?.animate([{ opacity: 1 }, { opacity: 0.4 }, { opacity: 1 }], {
          duration: 600,
        });

      const box = document.querySelector<HTMLElement>(id);

      if (box) {
        box.dataset.step = "1";
      }
    }

    await engine.flushNow();

    expect(reasons(engine)).toStrictEqual(before);

    await vi.waitFor(
      () => {
        expect(engine.loading()).toBeFalsy();
      },
      { interval: 50, timeout: 4000 }
    );

    await engine.flushNow();

    expect(reasons(engine)).toStrictEqual(before);
  });

  it.skipIf(!CSS.supports("animation-timeline: view()"))(
    "judges a carousel card dimmed by its scroll position over every opacity it can take",
    async () => {
      document.body.innerHTML = `
        <style>
          @keyframes card-dim { 0% { opacity: 0.4; } 40% { opacity: 1; } 60% { opacity: 1; } 100% { opacity: 0.4; } }
          .card-dim { animation: card-dim linear both; animation-timeline: view(inline); }
        </style>
        <div id="track" style="display: flex; gap: 16px; width: 600px; overflow-x: auto; background: rgb(255, 255, 255); font: 16px/24px sans-serif">
          <div class="card-dim" style="flex: 0 0 400px"><p id="one" style="margin: 0; color: rgb(10, 10, 10)">Lovable</p></div>
          <div class="card-dim" style="flex: 0 0 400px"><p id="two" style="margin: 0; color: rgb(150, 150, 150)">Kalshi powers its docs</p></div>
          <div class="card-dim" style="flex: 0 0 400px"><p id="three" style="margin: 0; color: rgb(10, 10, 10)">Decagon</p></div>
        </div>`;

      const engine = await audit("aa", [contrast]);

      current = engine;

      const expected = [
        `one:review:${RANGE}`,
        `three:review:${RANGE}`,
        "two:certain:",
      ];

      expect(reasons(engine)).toStrictEqual(expected);

      document.querySelector("#track")?.scrollTo({ left: 300 });
      const track = document.querySelector<HTMLElement>("#track");

      if (track) {
        track.dataset.step = "1";
      }

      await engine.flushNow();

      expect(reasons(engine)).toStrictEqual(expected);
    }
  );
});
