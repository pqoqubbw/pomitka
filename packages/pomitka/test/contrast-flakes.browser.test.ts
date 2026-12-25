import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";
import { settle } from "./settle";

const FALL = "fall 20s linear -10s infinite";

const STAR = "width: 100px; height: 1px";

const DOT = "width: 6px; height: 6px; border-radius: 50%";

const KEYFRAMES = `
  @keyframes fall { to { transform: translate3d(6px, 500px, 0) } }
  @keyframes fly { from { transform: rotate(40deg) translateX(-300px) } to { transform: rotate(40deg) translateX(300px) scale(0.4) } }
  @keyframes bob { from { transform: translateY(244px) } to { transform: translateY(256px) } }
  @keyframes land { 10%, 90% { transform: translateY(250px) } to { transform: translateY(500px) } }
  @keyframes rest { to { transform: translateY(250px) } }
  @keyframes swell { to { transform: translateY(500px) scale(9) } }
`;

const scene = (flake: string, inner = ""): string => `
  <style>${KEYFRAMES}</style>
  <div style="position: relative; isolation: isolate; overflow: hidden; height: 500px; background: #20124d">
    <p style="position: absolute; left: 20px; top: 240px; margin: 0; font: 16px/24px Arial; color: #fff">WWWWWWWWWWWWWW</p>
    <i style="position: absolute; left: 60px; top: 0; opacity: 0.8; background: #fff; font: 14px/16px Arial; ${flake}">${inner}</i>
  </div>`;

const PASSING: readonly [string, string][] = [
  ["a snowflake falls", `${DOT}; animation: ${FALL}`],
  ["a snowflake waits", `${DOT}; animation: ${FALL} paused`],
  [
    "a glowing dot falls",
    `${DOT}; box-shadow: 0 0 6px #fff; animation: ${FALL}`,
  ],
  [
    "a snowflake falls slower at both ends",
    `${DOT}; animation: fall 20s ease-in-out -10s infinite`,
  ],
  [
    "a shooting star crosses",
    `${STAR}; top: 250px; animation: fly 6s linear -3s infinite`,
  ],
];

const STAYING: readonly [string, string, string][] = [
  [
    "a large ball falls",
    `width: 60px; height: 60px; animation: ${FALL} paused`,
    "",
  ],
  ["a dot bobs", `${DOT}; animation: bob 2s linear infinite`, ""],
  [
    "a dot stops on the way",
    `${DOT}; animation: land 20s linear -10s infinite`,
    "",
  ],
  [
    "a dot slows down and rests",
    `${DOT}; animation: rest 4s cubic-bezier(0.16, 1, 0.3, 1) -3s infinite`,
    "",
  ],
  [
    "a dot rests between two leaps",
    `${DOT}; animation: fall 20s linear(0, 0.5 5%, 0.5 95%, 1) -10s infinite`,
    "",
  ],
  [
    "a dot swells",
    `${DOT}; animation: swell 20s linear -10s infinite paused`,
    "",
  ],
  ["a word falls", `background: #fff; animation: ${FALL} paused`, "New"],
  ["a dot falls once", `${DOT}; animation: fall 20s linear -10s paused`, ""],
  ["a dot creeps", `${DOT}; animation: fall 2000s linear -1000s infinite`, ""],
];

describe("contrast under small shapes that fly past", () => {
  let engine: Engine | null = null;

  const tiers = async (html: string): Promise<string[]> => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    return [...engine.issues.values()]
      .filter(({ el }) => el.localName === "p")
      .map(({ tier }) => tier);
  };

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each(PASSING)("passes text while %s over it", async (_name, flake) => {
    await expect(tiers(scene(flake))).resolves.toStrictEqual([]);
  });

  it.each(STAYING)(
    "asks about text when %s over it",
    async (_name, flake, inner) => {
      await expect(tiers(scene(flake, inner))).resolves.toStrictEqual([
        "review",
      ]);
    }
  );

  it("still fails text that is too light on its own background", async () => {
    await expect(
      tiers(
        scene(`${DOT}; animation: ${FALL}`).replace(
          'color: #fff">',
          'color: #55467f">'
        )
      )
    ).resolves.toStrictEqual(["certain"]);
  });
});
