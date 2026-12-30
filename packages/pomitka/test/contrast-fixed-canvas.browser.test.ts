import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches, REPLAYS } from "./helpers";
import { settle } from "./settle";

const GLOW =
  "radial-gradient(62% 55% at 4% 104%, rgb(146 188 98 / 28%), transparent 62%), radial-gradient(50% 46% at 98% 10%, rgb(237 189 69 / 24%), transparent 66%), radial-gradient(66% 44% at 50% -8%, rgb(142 191 215 / 16%), transparent 60%), radial-gradient(54% 50% at 88% 96%, rgb(109 176 143 / 16%), transparent 64%), linear-gradient(168deg, rgb(247 237 215), rgb(240 225 196) 55%, rgb(236 220 185))";

const SHADE =
  "linear-gradient(90deg, #000 40%, transparent 55%), linear-gradient(#fff, #fefefe)";

const words = (expected: string, style: string): string =>
  `<p style="position: relative; margin: 0; width: 120px; font: 16px/24px sans-serif; ${style}" ${expected}>Pick a plan</p>`;

const chips = (gap: number, shadow: string): string =>
  `<div style="display: flex; gap: ${gap}px"><span style="padding: 6px 14px; font: 12px/18px sans-serif; background: rgb(255 253 250 / 60%); backdrop-filter: blur(12px) saturate(1.3)">Text</span><span style="padding: 6px 14px; font: 12px/18px sans-serif; background: rgb(255 253 250 / 60%); backdrop-filter: blur(12px) saturate(1.3); box-shadow: ${shadow}">Image</span></div>`;

const paint = (image: string, color: string): void => {
  document.body.style.cssText = `margin: 0; color: ${color}; background-image: ${image}; background-attachment: fixed`;
};

describe("text over a page background fixed to the viewport", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
    document.body.removeAttribute("style");
    scrollTo(0, 0);
  });

  it("passes dark text on every tone of layered glows with no color under them (native.no)", async () => {
    paint(GLOW, "rgb(22 48 79)");
    document.body.innerHTML = `${words("", "")}<div style="height: 200vh"></div>${words("", "")}`;
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it.runIf(REPLAYS)(
    "judges text by the part of the background it can cross, at every scroll position",
    async () => {
      paint(SHADE, "rgb(100 100 100)");
      document.body.innerHTML = `${words("", "left: 60vw")}${words('data-expect="contrast:certain"', "left: 60vw; color: rgb(170 170 170)")}${words('data-expect="contrast:certain"', "left: 0; color: rgb(60 60 60)")}<div style="height: 200vh"></div>${words("", "left: 60vw")}`;

      const seen: string[][] = [];

      for (const top of [0, innerHeight, innerHeight * 2]) {
        scrollTo(0, top);
        engine?.stop();
        engine = await audit("aa", [contrast]);
        await settle(engine);
        seen.push(mismatches(engine, "aa"));
      }

      expect(seen).toStrictEqual([[], [], []]);
    }
  );

  it.runIf(REPLAYS)(
    "judges a glass chip beside another one whose shadow stays clear of the words (native.no)",
    async () => {
      paint(GLOW, "rgb(55 75 96)");
      document.body.innerHTML = chips(8, "0 6px 16px -8px rgb(22 48 79 / 28%)");
      engine = await audit("aa", [contrast]);
      await settle(engine);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );

  it.runIf(REPLAYS)(
    "asks about a glass chip whose words the shadow of the next chip reaches",
    async () => {
      paint(GLOW, "rgb(55 75 96)");
      document.body.innerHTML = chips(2, "0 0 30px 20px rgb(22 48 79)");

      const [first] = document.querySelectorAll("span");

      if (first !== undefined) {
        first.dataset.expect = "contrast:review";
      }

      engine = await audit("aa", [contrast]);
      await settle(engine);

      expect(mismatches(engine, "aa")).toStrictEqual([]);
    }
  );
});
