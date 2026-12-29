import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import { audit } from "./helpers";

const PING =
  "@keyframes ping { 75%, 100% { transform: scale(2); opacity: 0 } }";

const WAVE = `@keyframes wave {
  0% { opacity: 0.8; transform: translate(-50%, -50%) scale(1) }
  100% { opacity: 0; transform: translate(-50%, -50%) scale(2.5) }
}`;

const label = (gap: number): string =>
  `<p style="margin: ${gap}px 0 0; font: 700 11px/13px Arial; color: #f00">Live</p>`;

const card = (content: string): string =>
  `<div style="background: #fff; padding: 40px">${content}</div>`;

const dot = (gap: number): string => `
  <style>${PING}</style>
  ${card(`<div style="position: relative; width: 14px; height: 14px">
    <span style="position: absolute; inset: 0; border-radius: 50%; background: #06c; animation: ping 100000s infinite"></span>
  </div>${label(gap)}`)}`;

const wave = (gap: number): string => `
  <style>
    ${WAVE}
    .dot { position: relative; width: 14px; height: 14px }
    .dot::before { content: ""; position: absolute; left: 50%; top: 50%; width: 11px; height: 11px; border: 1px solid #06c; border-radius: 50%; animation: wave 100000s infinite }
  </style>
  ${card(`<div class="dot"></div>${label(gap)}`)}`;

const skeleton = `
  <style>
    @keyframes shimmer { to { background-position: -200% 0 } }
    .bone { position: absolute; inset: 0; background: #246 linear-gradient(90deg, #246, #357, #246) 0 0 / 200% 100%; animation: shimmer 100000s linear infinite }
  </style>
  ${card(`<div style="position: relative"><p style="margin: 0; font: 14px/20px Arial; color: #aaa">Loading the report</p><div class="bone"></div></div>`)}`;

const moveTo = (share: number): void => {
  for (const animation of document.getAnimations()) {
    animation.currentTime =
      share * Number(animation.effect?.getComputedTiming().duration);
  }
};

describe("text beside a dot that pulses", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it.each([
    ["a pinging dot reaches", dot(0), "review"],
    ["a pinging dot never reaches", dot(12), "certain"],
    ["a wave around a dot reaches", wave(0), "review"],
    ["a wave around a dot never reaches", wave(12), "certain"],
  ])("gives text %s one answer in every frame", async (_name, html, want) => {
    document.body.innerHTML = html;

    const tiers: string[][] = [];

    for (const share of [0, 0.4, 0.74, 0.99]) {
      moveTo(share);

      const engine = await audit("aa", [contrast]);

      tiers.push([...engine.issues.values()].map(({ tier }) => tier));
      engine.stop();
    }

    expect(tiers).toStrictEqual([[want], [want], [want], [want]]);
  });

  it("stays quiet about text under a solid skeleton while its shimmer runs", async () => {
    document.body.innerHTML = skeleton;

    const counts: number[] = [];

    for (const share of [0, 0.4, 0.74, 0.99]) {
      moveTo(share);

      const engine = await audit("aa", [contrast]);

      counts.push(engine.issues.size);
      engine.stop();
    }

    expect(counts).toStrictEqual([0, 0, 0, 0]);
  });
});
