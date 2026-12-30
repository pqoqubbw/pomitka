import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, REPLAYS } from "./helpers";
import { settle } from "./settle";

const COPIES = 6;

type Strip = {
  color?: string;
  extra?: string;
  ground?: string;
  move?: string;
  port?: string;
  words?: string;
};

const strip = ({
  color = "#fff",
  extra = "",
  ground = "inset: 0; background: #000",
  move = "animation: ride 40s linear infinite",
  port = "overflow: hidden",
  words = "Free shipping",
}: Strip): string => `
  <style>
    html { background: none; }
    body { margin: 0; background: #fff; }
    @keyframes ride { to { transform: translate3d(calc(-50% - 16px), 0, 0); } }
    #strip { position: relative; width: 360px; font: 16px/22px Arial; }
    #ground { position: absolute; z-index: -2; ${ground}; }
    #port { position: relative; display: grid; padding: 12px 0; color: ${color}; ${port}; }
    #track { display: flex; gap: 32px; width: max-content; ${move}; }
    #track span { flex: none; }
  </style>
  <div id="strip">
    <div id="ground"></div>
    <div id="port"><div id="track">${`<span>${words}</span>`.repeat(COPIES)}</div></div>
    ${extra}
  </div>`;

const seen = (engine: Engine): string[] => [
  ...new Set([...engine.issues.values()].map(({ tier }) => tier)),
];

describe("text on a solid layer beside it", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it.each<{ name: string; page: Strip; tiers: string[] }>([
    {
      name: "passes in a ticker the layer covers from end to end (elegancecamisas.com.br)",
      page: {},
      tiers: [],
    },
    {
      name: "passes where the end of the strip cuts a word",
      page: { move: "" },
      tiers: REPLAYS ? [] : ["review"],
    },
    {
      name: "asks when the layer is turned and its corners leave the ticker",
      page: {
        ground: "inset: -20px; background: #000; transform: rotate(20deg)",
      },
      tiers: ["review"],
    },
    {
      name: "asks when a capital first letter reaches a light bar on the layer",
      page: {
        extra:
          '<style>#track span { display: inline-block } #track span::first-letter { text-transform: uppercase }</style><div style="position: absolute; z-index: -1; top: 13px; left: 0; width: 360px; height: 5px; background: #ddd"></div>',
        words: "ocean sea",
      },
      tiers: ["review"],
    },
    {
      name: "asks when the layer ends before the ticker does",
      page: { ground: "inset: 0 160px 0 0; background: #000" },
      tiers: ["review"],
    },
    {
      name: "asks when nothing cuts the ticker off",
      page: { port: "" },
      tiers: ["review"],
    },
    {
      name: "asks when the words are too dark for the layer",
      page: { color: "#444" },
      tiers: ["review"],
    },
    {
      name: "asks when a light box hangs over a part of the way",
      page: {
        extra:
          '<div style="position: absolute; z-index: -1; top: 0; left: 200px; width: 60px; height: 46px; background: #ddd"></div>',
      },
      tiers: ["review"],
    },
    {
      name: "asks when the layer is see-through",
      page: { ground: "inset: 0; background: rgb(0 0 0 / 70%)" },
      tiers: ["review"],
    },
  ])("$name", async ({ page, tiers }) => {
    document.body.innerHTML = strip(page);
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(seen(engine)).toStrictEqual(tiers);
  });
});
