import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";
import { settle } from "./settle";

const LINES =
  "Shares of the company rose after the report was published late on Tuesday evening";

const page = (
  after: string,
  { clip = "", text = "" }: { clip?: string; text?: string }
): string => `
  <div style="position: relative; width: 175px; background: #f8f8f8">
    <div style="overflow: hidden; height: 40px; font: 15px/20px Arial; ${clip}">
      <span style="${text}">${LINES}</span>
    </div>
    ${after}
  </div>`;

const block = (extra: string): string =>
  `<div style="height: 60px; background: #101010; ${extra}"></div>`;

const APART: readonly [string, string][] = [
  ["text", '<p style="margin: 0; color: #333">By our staff</p>'],
  ["a dark block", block("")],
];

const MET: readonly [string, string][] = [
  [
    "a block under the lines on screen",
    page(
      `<div style="position: absolute; inset: 0">${block("height: 20px")}</div>`,
      { clip: "position: relative; z-index: 1", text: "color: #444" }
    ),
  ],
  [
    "a block under an inline box, which cuts nothing",
    page(block("margin-top: -40px"), {
      clip: "display: inline",
      text: "position: relative; color: #444",
    }),
  ],
  [
    "a block under lines that escape the box",
    page(block(""), {
      text: "position: absolute; left: 0; top: 0; color: #444",
    }),
  ],
];

describe("contrast of text that a box cuts off", () => {
  let engine: Engine | null = null;

  const tiers = async (html: string): Promise<string[]> => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    return [...engine.issues.values()].map(({ tier }) => tier);
  };

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each(APART)("ignores %s below the box", async (_name, after) => {
    await expect(
      tiers(page(after, { text: "color: #7f7d7d" }))
    ).resolves.toStrictEqual(["certain"]);
  });

  it.each(MET)("counts %s", async (_name, html) => {
    await expect(tiers(html)).resolves.not.toStrictEqual([]);
  });
});
