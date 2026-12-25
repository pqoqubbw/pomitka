import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";
import { settle } from "./settle";

const DOTS = "box-shadow: 19px 0 0 #febc2e, 38px 0 0 #28c840";

const bar = (
  left: number,
  { dots = "", host = "" }: { dots?: string; host?: string } = {}
): string =>
  `<style>.bar::before { content: ""; width: 11px; height: 11px; border-radius: 50%; background: #ff5f57; ${dots} }</style><main style="padding: 20px; background: #fafaf7"><div class="bar" style="position: relative; display: flex; align-items: center; box-sizing: border-box; width: 600px; height: 36px; padding: 0 14px; background: #fff; ${host}"><span style="position: absolute; left: ${left}px; top: 8px; font: 12px/19px Arial; color: #6e6c66">Studio</span></div></main>`;

const BIG = "width: 60px; height: 30px; border-radius: 0; background: #333";

const CASES: [name: string, html: string, tiers: string[]][] = [
  ["beside three dots", bar(72, { dots: DOTS }), []],
  ["on the last dot", bar(40, { dots: DOTS }), ["review"]],
  [
    "on the last dot of a plain box",
    bar(40, {
      dots: `${DOTS}; display: block; height: 24px`,
      host: "display: block",
    }),
    ["review"],
  ],
  ["on the first dot", bar(10), ["review"]],
  [
    "beside a box pushed to the end",
    bar(72, { dots: `${BIG}; margin-left: auto` }),
    [],
  ],
  [
    "on a box pushed to the end",
    bar(545, { dots: `${BIG}; margin-left: auto` }),
    ["review"],
  ],
  [
    "on dots in the middle",
    bar(290, { dots: DOTS, host: "justify-content: center" }),
    ["review"],
  ],
];

describe("contrast of a title in a window bar", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each(CASES)("judges a title %s", async (_name, html, tiers) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect([...engine.issues.values()].map(({ tier }) => tier)).toStrictEqual(
      tiers
    );
  });
});
