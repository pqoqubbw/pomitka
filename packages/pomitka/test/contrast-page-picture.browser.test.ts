import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, REPLAYS } from "./helpers";
import { settle } from "./settle";

const DARK = "rgb(17, 17, 17)";
const PALE = "rgb(238, 238, 238)";

const pictureOf = async (...rows: string[]): Promise<string> => {
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d");

  canvas.width = 100;
  canvas.height = rows.length * 100;

  for (const [at, color] of rows.entries()) {
    if (pen) {
      pen.fillStyle = color;
      pen.fillRect(0, at * 100, 100, 100);
    }
  }

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve);
  });

  return URL.createObjectURL(blob ?? new Blob());
};

describe("contrast of text below the root box of a page with a picture", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    scrollTo(0, 0);
    document.body.innerHTML = "";
  });

  const verdict = (): string =>
    [...(engine?.issues.values() ?? [])].map(({ tier }) => tier).join(",");

  it.each([
    ["repeats the picture", [DARK], "", 620, DARK, PALE],
    ["repeats each part of it", [DARK, PALE], "", 720, PALE, DARK],
    ["ends with the picture", [DARK], "no-repeat", 620, "white", DARK],
    ["starts from a position", [DARK, PALE], "0 100px", 620, PALE, DARK],
    ["counts from the end", [DARK, PALE], "0 100%", 620, DARK, PALE],
    ["covers the root box", [DARK, PALE], "0 0 / 100% 100%", 520, DARK, PALE],
  ])("%s", async (_, rows, place, top, back, ink) => {
    const url = await pictureOf(...rows);

    const seen = [];

    for (const color of [ink, back === "white" ? PALE : back]) {
      document.body.innerHTML = `<style>html { height: 400px } body { height: 100%; margin: 0; background: url("${url}") ${place} }</style>
          <p style="position: absolute; top: ${top}px; left: 20px; margin: 0; font: 16px/24px Arial; color: ${color}">Words far below</p>`;

      engine?.stop();
      // eslint-disable-next-line no-await-in-loop
      engine = await audit("aa", [contrast]);
      // eslint-disable-next-line no-await-in-loop
      await settle(engine);
      seen.push(verdict());
    }

    expect(seen).toStrictEqual(
      REPLAYS || rows.length === 1 ? ["", "certain"] : ["review", "review"]
    );
  });
});
