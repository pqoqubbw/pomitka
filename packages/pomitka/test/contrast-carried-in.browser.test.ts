import { afterEach, describe, expect, it, vi } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";

const LONG_MS = 12_000;

const LAP_MS = 5000;

const BREAK_MS = 1500;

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

const LATE_SHIFT = 120;

const SLIVER = 0.5;

const LATE: Loop = {
  port: "height: 24px; overflow: hidden",
  shift: `0 -${LATE_SHIFT}px`,
  text: "left: 20px; top: 84px",
};

const ridden = ({ port, shift, text }: Loop, color: string): string => `
  <style>html { overflow-x: hidden; } #track { position: relative; animation: ride ${LAP_MS}ms linear infinite; } @keyframes ride { to { translate: ${shift}; } }</style>
  <main style="position: relative; background: #fff; ${port}"><div id="track"><p style="position: absolute; ${text}; margin: 0; white-space: nowrap; font: 16px/24px Arial; color: ${color}">Breaking news</p></div></main>`;

const DELAYED = `
  <style>#track { position: relative; animation: ride 1.5s 0.75s linear infinite; } @keyframes ride { to { translate: 0 -600px; } }</style>
  <main style="position: relative; background: #fff; height: 120px; overflow: hidden"><div id="track"><p style="position: absolute; left: 20px; top: 300px; margin: 0; white-space: nowrap; font: 16px/24px Arial; color: #ccc">Breaking news</p></div></main>`;

const outOfPort = (): boolean => {
  const port = document.querySelector("main")?.getBoundingClientRect();
  const words = document.querySelector("p")?.getBoundingClientRect();

  return (words?.bottom ?? 0) < (port?.top ?? 0);
};

const sliver = (): number => {
  const words = document.createRange();

  words.selectNodeContents(document.querySelector("p") ?? document.body);

  const { bottom } = words.getBoundingClientRect();
  const top = document.querySelector("main")?.getBoundingClientRect().top ?? 0;

  return (bottom - top - SLIVER) / LATE_SHIFT;
};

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

  it.each([
    {
      name: "leaves half a pixel in view at the check",
      pause: (): (() => void) => vi.fn<() => void>(),
      start: sliver,
    },
    {
      name: "sits in a box that is taken out of the page and put back",
      pause: (): (() => void) => {
        const port = document.querySelector("main");

        port?.remove();

        return () => {
          if (port) {
            document.body.append(port);
          }
        };
      },
      start: (): number => 0.1,
    },
  ])("reports a ticker line that $name", async ({ pause, start }) => {
    const observe = vi.spyOn(IntersectionObserver.prototype, "observe");

    observe.mockReturnValue();

    document.body.innerHTML = ridden(LATE, "#ccc");

    held(0);

    const loops = held(LAP_MS * start());

    engine = await audit("aa", [contrast]);

    const before = tiers();

    for (const animation of loops) {
      animation.play();
    }

    const resume = pause();

    await document.body.animate([], BREAK_MS).finished;
    resume();

    await expect.poll(tiers, { timeout: LONG_MS }).toStrictEqual(["certain"]);

    expect(before).toStrictEqual([]);
  });

  it("reports faint text again when its loop started after a delay", async () => {
    document.body.innerHTML = DELAYED;

    const words = document.querySelector("p");

    engine = await audit("aa", [contrast]);

    await expect.poll(tiers, { timeout: LONG_MS }).toStrictEqual(["certain"]);

    words?.style.setProperty("color", "#000");

    await expect.poll(tiers, { timeout: LONG_MS }).toStrictEqual([]);
    await expect.poll(outOfPort, { interval: 16 }).toBe(true);

    words?.style.setProperty("color", "#ccc");

    await expect.poll(tiers, { timeout: LONG_MS }).toStrictEqual(["certain"]);
  });
});
