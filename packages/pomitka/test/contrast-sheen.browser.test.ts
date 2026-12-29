import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";
import { settle } from "./settle";

const PAGE = `
  <style>
    a { position: relative; isolation: isolate; overflow: hidden; display: inline-block; padding: 12px 24px; color: #fff; font: 700 16px/24px Arial; }
    a::before, a::after { position: absolute; top: 0; left: 0; }

    .sheen::before { content: ""; top: -20%; bottom: -20%; width: 34%; z-index: 1; background: linear-gradient(100deg, transparent, #fff 50%, transparent); mix-blend-mode: screen; animation: fades 1000s linear infinite; }
    .moves::before { animation-name: moves; }
    .inset::before { animation-name: inset; }
    .dark { background: linear-gradient(#1b2440, #10172a); }
    .light { background: linear-gradient(#b4bec8, #aab4be); }

    @keyframes fades { from { opacity: 0; transform: translate(-140%) skew(-22deg) scaleX(0.35); } 50% { opacity: 0.6; transform: translate(100%) skew(-22deg) scaleX(1.9); } to { opacity: 0; transform: translate(340%) skew(-22deg) scaleX(0.35); } }
    @keyframes moves { from { transform: translateX(-140%); } to { transform: translateX(340%); } }
    @keyframes inset { from { left: -60%; } to { left: 130%; } }

    .tile { background: #ddd; }
    .tile::before, .pair::after { content: ""; width: 100%; height: 100%; z-index: -1; background: #222; animation: turns 1000s linear infinite; }
    #turns::after { left: 100%; }
    #scaled { padding: 12px 700px; }
    #scaled::before { animation-name: swings; }
    #stretched::before { inset: 0; width: auto; animation-name: stretches; }
    #crossing { width: 152.6px; }
    #crossing::before, #crossing::after { animation-name: crosses; }
    #crossing::after { animation-delay: -500s; }
    #resting::before { animation-name: rests; }

    @keyframes turns { to { transform: translateX(-100%); } }
    @keyframes swings { from { transform: translateX(-42%); } to { transform: translateX(42%); } }
    @keyframes stretches { 0%, 100% { left: -100%; } 50% { left: 0; } }
    @keyframes crosses { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
    @keyframes rests { 0% { transform: translateX(-101%); } 10% { transform: translateX(0); } 90% { transform: none; } 100% { transform: translateX(101%); } }
  </style>
  <p><a id="fades-dark" class="sheen dark">Book a demo</a> <a id="fades-light" class="sheen light">Book a demo</a></p>
  <p><a id="moves-dark" class="sheen moves dark">Book a demo</a> <a id="moves-light" class="sheen moves light">Book a demo</a></p>
  <p><a id="inset-dark" class="sheen inset dark">Book a demo</a> <a id="inset-light" class="sheen inset light">Book a demo</a></p>
  <p><a id="turns" class="tile pair">Book a demo</a> <a id="crossing" class="tile pair">Book a demo</a></p>
  <p><a id="stretched" class="tile">Book a demo</a> <a id="resting" class="tile">Book a demo</a></p>
  <div style="transform: scale(0.4); transform-origin: 0 0"><a id="scaled" class="tile">Book a demo</a></div>`;

const LIGHT = ["fades-light", "inset-light", "moves-light"];

const live: Engine[] = [];

const idsOf = (engine: Engine, tier: string): string[] =>
  [...engine.issues.values()]
    .filter((issue) => issue.tier === tier)
    .map(({ el }) => el.id)
    .toSorted();

describe("labels under a sheen", () => {
  afterEach(() => {
    for (const engine of live.splice(0)) {
      engine.stop();
    }

    document.body.innerHTML = "";
  });

  it.each([150_000, 300_000, 500_000, 850_000])(
    "judges a label without the sheen that leaves its button, and keeps every other layer, %i ms into the loop (usewhale.io)",
    async (at) => {
      document.body.innerHTML = PAGE;

      for (const animation of document.getAnimations()) {
        animation.currentTime = at;
      }

      const engine = await audit("aa", [contrast]);

      live.push(engine);
      await settle(engine);

      const asked = idsOf(engine, "review");

      expect(idsOf(engine, "certain")).toStrictEqual(LIGHT);
      expect(asked.filter((id) => id.endsWith("-dark"))).toStrictEqual([]);
    }
  );
});
