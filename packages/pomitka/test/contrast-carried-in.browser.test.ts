import { afterEach, describe, expect, it, vi } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const LONG_MS = 12_000;

const LAP_MS = 5000;

type Loop = { port: string; shift: string; text: string };

const LOOPS: Record<string, Loop> = {
  "over the top edge of its box": {
    port: "height: 300px; overflow: hidden",
    shift: "0 -600px",
    text: "left: 20px; top: 300px",
  },
  "past the left edge of its box": {
    port: "margin-left: 200px; width: 300px; height: 60px; overflow: hidden",
    shift: "-900px 0",
    text: "left: 300px; top: 20px",
  },
  "past the left edge of the page": {
    port: "height: 60px",
    shift: "-1600px 0",
    text: "left: 500px; top: 20px",
  },
  "out of a one line box": {
    port: "height: 24px; overflow: hidden",
    shift: "0 -120px",
    text: "left: 20px; top: 24px",
  },
};

const ridden = ({ port, shift, text }: Loop, color: string): string => `
  <style>html { overflow-x: hidden; } #track { position: relative; animation: ride ${LAP_MS}ms linear infinite; } @keyframes ride { to { translate: ${shift}; } }</style>
  <main style="position: relative; background: #fff; ${port}"><div id="track"><p style="position: absolute; ${text}; margin: 0; white-space: nowrap; font: 16px/24px Arial; color: ${color}">Breaking news</p></div></main>`;

const held = (at: number): Animation[] => {
  const loops = document.getAnimations();

  for (const loop of loops) {
    loop.pause();
    loop.currentTime = at;
  }

  return loops;
};

describe("text a loop carries into view after the check", () => {
  let engine: Engine | null = null;

  const tiers = (): string[] =>
    [...(engine?.issues.values() ?? [])].map(({ tier }) => tier);

  afterEach(() => {
    engine?.stop();
    engine = null;
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it.each(Object.entries(LOOPS))(
    "reports faint text that starts %s, with no word from an intersection observer",
    async (_, loop) => {
      vi.spyOn(IntersectionObserver.prototype, "observe").mockReturnValue();

      document.body.innerHTML = ridden(loop, "#ccc");

      const loops = held(LAP_MS * 0.6);

      engine = await audit("aa", [contrast]);

      const before = tiers();

      for (const animation of loops) {
        animation.play();
      }

      await expect.poll(tiers, { timeout: LONG_MS }).toStrictEqual(["certain"]);

      expect(before).toStrictEqual([]);
    }
  );
});
