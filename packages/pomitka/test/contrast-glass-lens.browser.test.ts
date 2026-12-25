import { afterEach, describe, expect, it } from "vitest";

import { lensed } from "../src/core/fills";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit } from "./helpers";
import { settle } from "./settle";

const sheet = (filter: string, tint = "transparent"): string =>
  `<div style="position: absolute; inset: 0; backdrop-filter: ${filter}; background: ${tint}"></div>`;

const bar = (page: string, sheets: string, color: string): string =>
  `<main style="background: ${page}; padding: 20px"><header style="position: relative; padding: 20px">${sheets}<p style="position: relative; margin: 0; font: 14px/20px Arial; color: ${color}">Text on it</p></header></main>`;

const HEADER = "saturate(180%) blur(20px)";

const pseudo = (page: string, filter: string, color: string): string =>
  `<style>.lens::before { content: ""; position: absolute; inset: 0; z-index: -1; backdrop-filter: ${filter} }</style><main style="position: relative; z-index: 0; background: ${page}; padding: 20px"><header class="lens" style="position: relative; padding: 20px"><p style="margin: 0; font: 14px/20px Arial; color: ${color}">Text on it</p></header></main>`;

const strip = (blur: number): string =>
  `<main style="position: relative; padding: 40px; background: #fff"><div style="position: absolute; inset: 40px 0 auto; height: 20px; background: #666"></div>${sheet(`blur(${blur}px)`)}<p style="position: relative; margin: 0; font: 14px/20px Arial; color: #333">Text on the strip</p></main>`;

const PAINTS = [
  [30, 58, 138],
  [119, 119, 119],
  [91, 111, 174],
  [120, 140, 90],
];

const ASKED: [name: string, html: string][] = [
  [
    "a pseudo-element that darkens the page behind it",
    pseudo("#fff", "brightness(0.3)", "#444"),
  ],
  [
    "a pseudo-element that saturates a blue page behind it",
    pseudo("#1d6ff2", HEADER, "#fff"),
  ],
  [
    "glass that darkens a pale page",
    bar("#cbd5e1", sheet("blur(8px) brightness(0.3)"), "#dcdcdc"),
  ],
  [
    "tinted glass that darkens a pale page",
    bar(
      "#cbd5e1",
      sheet("brightness(0.3)", "rgba(15, 23, 42, 0.1)"),
      "#dcdcdc"
    ),
  ],
  ["glass that inverts the page", bar("#1e3a8a", sheet("invert(1)"), "#fff")],
  [
    "glass that lifts a gray page",
    bar("#777", sheet("blur(4px) brightness(1.5)"), "#fff"),
  ],
  [
    "glass that flattens a dark page",
    bar("#111", sheet("contrast(0.4) blur(4px)"), "#999"),
  ],
  [
    "glass that saturates a blue page",
    bar("#5b6fae", sheet("saturate(3) blur(4px)"), "#fff"),
  ],
  [
    "glass with a filter the checker cannot follow",
    bar("#fff", sheet("drop-shadow(0 0 4px #000)"), "#333"),
  ],
  [
    "a second sheet under glass that darkens",
    bar(
      "#e2e8f0",
      `${sheet("none", "rgba(148, 163, 184, 0.2)")}${sheet("brightness(0.7)")}`,
      "#444"
    ),
  ],
  ["glass that blurs a thin strip", strip(8)],
  [
    "a gradient on glass that inverts a tinted page",
    `<main style="background: #aaa; padding: 20px"><section style="padding: 4px; backdrop-filter: invert(1) blur(12px); background: linear-gradient(90deg, rgba(246, 87, 166, 0.5), rgba(117, 67, 118, 0.2))"><p style="margin: 0; font: 16px/20px Arial; color: #fff">Text on it</p></section></main>`,
  ],
  [
    "a card of glass over a sheet that darkens the page",
    `<main style="background: #04a3d2; padding: 20px"><div style="position: relative; padding: 8px">${sheet("blur(12px) brightness(0.5)")}<div style="position: relative; padding: 8px; backdrop-filter: blur(12px); background: rgba(91, 118, 174, 0.1)"><p style="margin: 0; font: 16px/20px Arial; color: #141414">Text on it</p></div></div></main>`,
  ],
];

const QUIET: [name: string, html: string][] = [
  [
    "a pseudo-element that only blurs the page behind it",
    pseudo("#fff", "blur(20px)", "#444"),
  ],
  [
    "a white header",
    bar("#fff", sheet(HEADER, "rgba(255, 255, 255, 0.7)"), "#555"),
  ],
  [
    "a dark header",
    bar("#0a0a0a", sheet(HEADER, "rgba(10, 10, 10, 0.6)"), "#bbb"),
  ],
  [
    "a blue header",
    bar("#1e3a8a", sheet(HEADER, "rgba(255, 255, 255, 0.1)"), "#fff"),
  ],
  [
    "a cream header",
    bar("#fdf6e3", sheet(HEADER, "rgba(255, 255, 255, 0.5)"), "#444"),
  ],
  [
    "a gray sheet under a header that only saturates",
    bar(
      "#fff",
      `${sheet("none", "rgba(0, 0, 0, 0.05)")}${sheet(HEADER)}`,
      "#555"
    ),
  ],
  [
    "glass that turns the hue of a yellow page",
    bar("#fde047", sheet("hue-rotate(180deg)"), "#444"),
  ],
  [
    "tinted rows over an empty sheet",
    `<main style="position: relative; background: #0f172a">${sheet("blur(8px)")}${`<div style="position: relative; padding: 2px; background: rgba(255, 255, 255, 0.04)"><span style="font: 14px/20px Arial; color: #fff">Row of text</span></div>`.repeat(3)}</main>`,
  ],
  [
    "a gradient on a header that only saturates",
    `<main style="background: #fff; padding: 20px"><header style="padding: 4px; backdrop-filter: ${HEADER}; background: linear-gradient(rgba(255, 255, 255, 0.9), rgba(255, 255, 255, 0.5))"><p style="margin: 0; font: 16px/20px Arial; color: #555">Text on it</p></header></main>`,
  ],
  ["glass in gray scale", bar("#fff", sheet("grayscale(1)"), "#666")],
  ["glass with neutral values", bar("#fff", sheet("brightness(1)"), "#666")],
];

describe("contrast over glass that changes what it shows", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  const tiersOn = async (html: string): Promise<string[]> => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    return [...engine.issues.values()].map(({ tier }) => tier);
  };

  it.each(ASKED)("asks about %s", async (_name, html) => {
    await expect(tiersOn(html)).resolves.toStrictEqual(["review"]);
  });

  it.each(QUIET)("passes text on %s", async (_name, html) => {
    await expect(tiersOn(html)).resolves.toStrictEqual([]);
  });

  it("keeps a failure under a header that only saturates", async () => {
    await expect(
      tiersOn(bar("#fff", sheet(HEADER, "rgba(255, 255, 255, 0.7)"), "#999"))
    ).resolves.toStrictEqual(["certain"]);
  });

  it.each([
    "saturate(180%)",
    "saturate(0.4)",
    "brightness(0.5)",
    "brightness(1.3)",
    "contrast(1.4)",
    "contrast(60%)",
    "invert(0.3)",
    "hue-rotate(90deg)",
    "hue-rotate(0.5turn)",
    "hue-rotate(2rad)",
    "grayscale(0.5)",
    "sepia(0.6)",
    "saturate(1.8) brightness(0.9)",
  ])("computes %s as the browser does", (filter) => {
    const pen = document
      .createElement("canvas")
      .getContext("2d", { willReadFrequently: true });

    if (pen === null || pen.filter === undefined) {
      return;
    }

    pen.filter = filter;

    for (const levels of PAINTS) {
      const [r = 0, g = 0, b = 0] = levels;

      pen.fillStyle = `rgb(${levels.join(" ")})`;
      pen.fillRect(0, 0, 4, 4);

      const seen = lensed(filter, { a: 1, b: b / 255, g: g / 255, r: r / 255 });
      const drawn = pen.getImageData(1, 1, 1, 1).data;

      expect(seen).not.toBeNull();

      expect(
        Math.max(
          Math.abs((seen?.r ?? 9) * 255 - (drawn[0] ?? 0)),
          Math.abs((seen?.g ?? 9) * 255 - (drawn[1] ?? 0)),
          Math.abs((seen?.b ?? 9) * 255 - (drawn[2] ?? 0))
        )
      ).toBeLessThanOrEqual(2);
    }
  });
});
