import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, REPLAYS } from "./helpers";
import { settle } from "./settle";

const LINE =
  "background: linear-gradient(#222, #222) 0 100% / 100% 2px no-repeat";
const SIDEWAYS = "background: linear-gradient(90deg, #111 50%, #fff 0)";
const ASKED = "review";

const grainOf = (): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 8;
  canvas.height = 8;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    paint.fillStyle = "rgba(255, 255, 255, 0.05)";
    paint.fillRect(0, 0, 4, 4);
  }

  return canvas.toDataURL("image/png");
};

const measured = (verdict: string): string => (REPLAYS ? verdict : ASKED);

describe("contrast of inline text whose background breaks over several lines", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  const verdictOf = async (html: string): Promise<string> => {
    document.body.innerHTML = `<div style="width: 220px; padding: 16px; font: 16px/32px Arial; background: #fff">${html}</div>`;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    return [...engine.issues.values()].map(({ tier }) => tier).join(",");
  };

  it.each([
    [
      "words with a line in their own color drawn under them (bpb.de)",
      `color: #222; ${LINE}`,
      measured(""),
    ],
    [
      "words whose second line lands on the white half of the box",
      `color: #fff; ${SIDEWAYS}`,
      measured("certain"),
    ],
    [
      "words that stay clear of the white end of the box",
      `color: #fff; padding-right: 150px; background: linear-gradient(90deg, #111 310px, #fff 0)`,
      measured(""),
    ],
    [
      "words whose box turns dark a fixed length along the joined lines",
      "color: #111; background: linear-gradient(90deg, #fff 150px, #111 0)",
      ASKED,
    ],
    [
      "words whose box ends its pale strip a fixed length along the joined lines",
      "color: #111; background: linear-gradient(#fff, #fff) 0 0 / 150px 100% no-repeat #111",
      ASKED,
    ],
    [
      "words whose box has pale grain over a strip that turns dark",
      `color: #111; background: url('${grainOf()}'), linear-gradient(90deg, #fff 230px, #111 0)`,
      ASKED,
    ],
    [
      "words whose box is drawn again on each line",
      `color: #222; ${LINE}; -webkit-box-decoration-break: clone; box-decoration-break: clone`,
      ASKED,
    ],
    [
      "words that throw the shadow of their box",
      `color: #222; ${LINE}; box-shadow: 0 0 4px #000`,
      ASKED,
    ],
    [
      "words whose background stays with the window",
      `color: #222; ${LINE}; background-attachment: fixed`,
      ASKED,
    ],
  ])("%s", async (_, style, expected) => {
    await expect(
      verdictOf(
        `<span style="${style}">Words that go on and on over a second line</span>`
      )
    ).resolves.toBe(expected);
  });

  it("asks about vertical words whose box turns dark along the joined lines", async () => {
    await expect(
      verdictOf(
        '<p style="writing-mode: vertical-rl; height: 200px; margin: 0"><span style="color: #111; background: linear-gradient(#fff 190px, #111 0)">Words that go on and on over a second line</span></p>'
      )
    ).resolves.toBe(ASKED);
  });
});
