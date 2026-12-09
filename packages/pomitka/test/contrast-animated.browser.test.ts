import { afterEach, describe, expect, it, vi } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const MOVING = "the text is animating, so its colors may still change";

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

    expect(engine.loading()).toBeTruthy();
    expect(reasons(engine)).toContain(`waapi:review:${MOVING}`);

    await vi.waitFor(
      () => {
        expect(engine.loading()).toBeFalsy();

        expect(reasons(engine)).toStrictEqual([
          `loop:review:${MOVING}`,
          "plain:certain:",
          `slow:review:${MOVING}`,
        ]);
      },
      { interval: 50, timeout: 4000 }
    );
  });
});
