import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const drawn = (attributes: string): string =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" ${attributes}><rect width="100%" height="100%" fill="#111"/></svg>`)}")`;

const SIZED = drawn('width="9" height="14" viewBox="0 0 9 14"');

const UNSIZED = drawn('viewBox="0 0 9 14"');

const FLUID = drawn('width="100%" height="100%" viewBox="0 0 9 14"');

const SHAPELESS = drawn("");

const UNDRAWN =
  'data-expect-firefox="contrast:review" data-expect-webkit="contrast:review"';

const SHOWN_WIDTH = 257;

type Word = { color: string; expect?: string; left: number };

const panel = (image: string, words: readonly Word[]): string =>
  `<div style='width: 400px; height: 400px; background: ${image} 0 0 no-repeat'>${words
    .map(
      ({ color, expect: verdict, left }) =>
        `<p style="position: relative; left: ${left}px; top: 200px; width: 90px; margin: 0; font: 14px/20px Arial; color: ${color}"${verdict === undefined ? "" : ` data-expect="${verdict}"`}${left < SHOWN_WIDTH ? ` ${UNDRAWN}` : ""}>Words</p>`
    )
    .join("")}</div>`;

const link = (image: string, size: string): string =>
  `<p style="margin: 0; font: 12px/20px Arial"><a href="/faq" style='padding-left: 15px; color: #000; background: ${image} 0 4px / ${size} no-repeat'>Liquor sales</a></p>`;

describe("text beside or over a background SVG", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it("woolworths.co.za reads links beside an arrow with one side left to the browser", async () => {
    document.body.innerHTML = `<section style="background: #fff">${[
      SIZED,
      UNSIZED,
      FLUID,
    ]
      .flatMap((image) => [
        link(image, "auto 10px"),
        link(image, "6px"),
        link(image, "6px auto"),
      ])
      .join("")}</section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("stretches a drawing with proportions and no size to its box", async () => {
    document.body.innerHTML = `<section style="background: #fff">${panel(
      UNSIZED,
      [
        { color: "#ddd", left: 120 },
        { color: "#111", expect: "contrast:certain", left: 120 },
        { color: "#333", left: 280 },
      ]
    )}</section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reads the proportions of a drawing whose root tag has a style or automatic sides", async () => {
    document.body.innerHTML = `<section style="background: #fff">${[
      drawn(
        'viewBox="0 0 9 14" style="enable-background:new 0 0 9 14; max-width:9px"'
      ),
      drawn('viewBox="0 0 9 14" width="auto" height="auto"'),
    ]
      .map((image) => link(image, "contain"))
      .join("")}</section>`;

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("asks about a drawing with no proportions that stretches under the text", async () => {
    document.body.innerHTML = `<section style="background: #fff">${link(SHAPELESS, "auto 10px")}</section>`;

    engine = await audit("aa", [contrast]);

    expect([...engine.issues.values()].map(({ tier }) => tier)).toStrictEqual([
      "review",
    ]);
  });
});
