import { afterEach, describe, expect, it } from "vitest";

import { replayIdle } from "../src/core/replay";
import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const photo = (from: number, to: number): string => {
  const canvas = document.createElement("canvas");
  const paint = canvas.getContext("2d");

  canvas.width = 300;
  canvas.height = 80;

  if (paint) {
    for (let x = 0; x < canvas.width; x += 4) {
      const tone = from + ((to - from) * ((x / 4) % 9)) / 8;

      paint.fillStyle = `rgb(${tone}, ${tone}, ${tone})`;
      paint.fillRect(x, 0, 4, canvas.height);
    }
  }

  return canvas.toDataURL("image/png");
};

const over = (image: string, attrs: string, style: string): string =>
  `<div style="position: relative; width: 300px; height: 80px">
    <img alt="" src="${image}" style="position: absolute; inset: 0; width: 300px; height: 80px">
    <p ${attrs} style="position: relative; margin: 0; padding: 20px; font: 16px/24px sans-serif; ${style}">Track your expenses</p>
  </div>`;

const tierOf = (engine: Engine): string | undefined =>
  [...engine.issues.values()].find((issue) => issue.rule === "contrast")?.tier;

const ASKS_WEBKIT = 'data-expect-webkit="contrast:review"';

const ASKS = 'data-expect="contrast:review"';

const DARK = [10, 60] as const;

const MIDDLE = [60, 170] as const;

const LIGHT = [215, 250] as const;

const onTint = (attrs: string, color: string, shadow: string): string =>
  `<div style="position: relative; background: #202024"><div style="position: absolute; inset: 0; background: rgba(255, 255, 255, 0.03)"></div><div style="position: relative; z-index: 1"><a ${attrs} style="position: relative; font: 500 14px/50px Arial; color: ${color}; text-shadow: ${shadow}">Home page</a></div></div>`;

const PALE = "rgb(225, 225, 229)";

const cases = (): { name: string; html: string }[] => [
  {
    html: over(
      photo(...DARK),
      ASKS_WEBKIT,
      "color: rgb(255, 255, 255); text-shadow: rgba(0, 0, 0, 0.5) 0 2px 4px"
    ),
    name: "passes white text with a black shadow over a dark photo",
  },
  {
    html: over(
      photo(...DARK),
      ASKS_WEBKIT,
      "color: rgb(255, 255, 255); text-shadow: rgba(0, 0, 0, 0.9) 0 1px 2px, rgba(0, 0, 0, 0.5) 0 2px 10px"
    ),
    name: "passes white text with two black shadows over a dark photo",
  },
  {
    html: over(
      photo(...DARK),
      ASKS_WEBKIT,
      "color: rgba(255, 255, 255, 0.9); text-shadow: rgba(0, 0, 0, 0.5) 0 2px 4px"
    ),
    name: "passes see-through white text with a black shadow over a dark photo",
  },
  {
    html: over(
      photo(...LIGHT),
      ASKS_WEBKIT,
      "color: rgb(51, 51, 51); text-shadow: rgb(255, 255, 255) 0.4px 0 0, rgb(255, 255, 255) -0.4px 0 0"
    ),
    name: "passes dark text with a white outline over a light photo",
  },
  {
    html: over(
      photo(...MIDDLE),
      ASKS,
      "color: rgb(255, 255, 255); text-shadow: rgba(0, 0, 0, 0.5) 0 2px 4px"
    ),
    name: "asks about white text whose photo is too light without the shadow",
  },
  {
    html: over(
      photo(...DARK),
      ASKS_WEBKIT,
      "color: rgb(255, 255, 255); filter: drop-shadow(0 4px 3px rgb(0 0 0 / 0.07)) drop-shadow(0 2px 2px rgb(0 0 0 / 0.06))"
    ),
    name: "passes white text with a dark drop shadow over a dark photo (mfrural.com.br)",
  },
  {
    html: over(
      photo(...MIDDLE),
      ASKS,
      "color: rgb(255, 255, 255); filter: drop-shadow(0 4px 3px rgb(0 0 0 / 0.07)) drop-shadow(0 2px 2px rgb(0 0 0 / 0.06))"
    ),
    name: "asks about white text with a dark drop shadow over a middle photo",
  },
  {
    html: over(
      photo(...DARK),
      ASKS,
      "color: rgb(255, 255, 255); filter: drop-shadow(0 0 4px rgb(255 255 255 / 0.9))"
    ),
    name: "asks about white text with a white drop shadow over a dark photo",
  },
  {
    html: over(
      photo(...LIGHT),
      ASKS,
      "color: rgb(51, 51, 51); filter: drop-shadow(0 1px 3px rgb(0 0 0 / 0.9))"
    ),
    name: "asks about dark text with a dark drop shadow over a light photo",
  },
  {
    html: over(
      photo(...DARK),
      ASKS,
      "color: rgb(255, 255, 255); background: rgba(0, 0, 0, 0.2); filter: drop-shadow(0 4px 3px rgb(0 0 0 / 0.07)) drop-shadow(0 2px 2px rgb(0 0 0 / 0.06))"
    ),
    name: "asks about a see-through box with a drop shadow over a dark photo",
  },
  {
    html: over(
      photo(...DARK),
      ASKS,
      "color: rgb(255, 255, 255); text-shadow: rgba(255, 255, 255, 0.6) 0 0 12px"
    ),
    name: "asks about white text with a white glow over a dark photo",
  },
  {
    html: `<div style="position: relative; width: 300px; height: 80px">
      <img alt="" src="${photo(0, 12)}" style="position: absolute; inset: 0; width: 300px; height: 80px">
      <div style="position: relative; opacity: 0.6"><p ${ASKS} style="margin: 0; padding: 20px; color: rgb(255, 255, 255); font: 700 17px/24px Arial; text-shadow: -1px -1px 0 #767676, 1px -1px 0 #767676, -1px 1px 0 #767676, 1px 1px 0 #767676">Sample words</p></div>
    </div>`,
    name: "asks about outlined text in a faded block over a photo",
  },
  {
    html: `<div style="background: rgb(0, 0, 0)"><div style="background: rgb(255, 255, 255); opacity: 0.7">
      <p ${ASKS} style="margin: 0; padding: 18px 20px; color: rgb(85, 85, 85); font: 700 17px/24px Arial; text-shadow: rgba(245, 158, 11, 0.8) 0 0 10px, rgb(245, 158, 11) 2px 4px 10px">Sample words</p>
      <p style="margin: 0; padding: 18px 20px; color: rgb(20, 20, 20); font: 700 17px/24px Arial; text-shadow: rgb(255, 255, 255) 0 0 10px">Sample words</p>
    </div></div>`,
    name: "reads a shadow inside a faded card",
  },
  {
    html: over(
      photo(0, 6),
      ASKS,
      "color: rgb(118, 118, 118); font-size: 28px; text-shadow: rgb(255, 255, 255) 0 0 6px"
    ),
    name: "asks about gray text between a black photo and a white shadow",
  },
  {
    html: `<div style="padding: 20px; background: rgb(23, 57, 112)">
      <p style="margin: 0; color: rgba(255, 255, 255, 0.94); font: 18px/28px sans-serif; text-shadow: rgba(16, 48, 96, 0.34) 0 1px 22px">Natural</p>
      <p ${ASKS} style="margin: 0; color: rgba(255, 255, 255, 0.94); font: 18px/28px sans-serif; text-shadow: rgba(255, 255, 255, 0.6) 0 1px 22px">Natural</p>
      <p data-expect="contrast:certain" style="margin: 0; color: rgba(255, 255, 255, 0.45); font: 18px/28px sans-serif; text-shadow: rgba(16, 48, 96, 0.34) 0 1px 22px">Natural</p>
      <div style="opacity: 0.4"><p data-expect="contrast:certain" style="margin: 0; color: rgb(255, 255, 255); font: 18px/28px sans-serif; text-shadow: rgba(23, 57, 112, 0.34) 0 1px 22px">Natural</p></div>
    </div>`,
    name: "reads see-through text and its shadow over a flat fill",
  },
  {
    html: `<p  style="margin: 0; padding: 8px; font: 13px/20px sans-serif; background: #fff; color: #000; text-shadow: #000 0 0 0, #fff 0 0 0">All episodes</p>
      <p  style="margin: 0; padding: 8px; font: 13px/20px sans-serif; background: #3f3f3f; color: #fff; text-shadow: #000 0 0 0, #fff 0 0 0">All episodes</p>
      <p  style="margin: 0; padding: 8px; font: 13px/20px sans-serif; background: #fff; color: #000; text-shadow: #000 0 0 0, #fff 0 0 13px">All episodes</p>
      <p data-expect="contrast:certain" style="margin: 0; padding: 8px; font: 13px/20px sans-serif; background: #fff; color: #999; text-shadow: #999 0 0 0">All episodes</p>`,
    name: "ignores a shadow that lies under the letters (turkishtv.co)",
  },
  {
    html: `<p ${ASKS} style="margin: 0; padding: 8px; font: 13px/20px sans-serif; background: #fff; color: rgba(0, 0, 0, 0.9); text-shadow: #fff 0 0 0, #000 0 0 0">All episodes</p>
      <p ${ASKS} style="margin: 0; padding: 8px; font: 13px/20px sans-serif; background: #fff; color: #000; text-shadow: #000 1px 0 0">All episodes</p>`,
    name: "keeps a shadow that shows through or beside the letters",
  },
  {
    html: `<p ${ASKS} style="margin: 0; padding: 8px; font: 13px/20px sans-serif; background: #fff; color: #777; text-shadow: #000 0 0 0, #fff 0 0 0">All episodes</p>
      <p ${ASKS} style="margin: 0; padding: 8px; font: 13px/20px sans-serif; background: #333; color: #888; text-shadow: #fff 0 0 0">All episodes</p>
      <p data-expect="contrast:certain" style="margin: 0; padding: 8px; font: 13px/20px sans-serif; background: #fff; color: #777; text-shadow: #aaa 0 0 0">All episodes</p>
      <p data-expect="contrast:certain" style="margin: 0; padding: 8px; font: 13px/20px sans-serif; background: #fff; color: #777; text-shadow: rgba(0, 0, 0, 0) 0 0 0">All episodes</p>`,
    name: "asks about failing text whose hidden shadow has more contrast",
  },
  {
    html: `<p data-expect="contrast:certain" style="margin: 0; padding: 8px; font: 13px/20px sans-serif; background: #fff; color: #bbb; text-shadow: #aaa 0 0 0">All episodes</p>
      <p data-expect="contrast:certain" style="margin: 0; padding: 8px; font: 13px/20px sans-serif; background: #fff; color: #aaa; text-shadow: rgba(0, 0, 0, 0.05) 0 0 0">All episodes</p>
      <p data-expect="contrast:certain" style="margin: 0; padding: 8px; font: 13px/20px sans-serif; background: #fff; color: #333; opacity: 0.4; text-shadow: currentColor 0 0 0">All episodes</p>
      <p ${ASKS} style="margin: 0; padding: 8px; font: 13px/20px sans-serif; background: #fff; color: #f00; text-shadow: #009a00 0 0 0">All episodes</p>`,
    name: "weighs the colors the letters and a hidden shadow can mix to",
  },
  {
    html: `<p ${ASKS} style="margin: 0; padding: 8px; font: 700 24px/32px sans-serif; background: #fff; color: #000; paint-order: stroke; -webkit-text-stroke: 4px rgba(255, 255, 255, 0.5); text-shadow: #000 0 0 0">All episodes</p>`,
    name: "keeps a shadow that a see-through outline widens",
  },
  {
    html: `${onTint("", PALE, `-0.2px 0 0 ${PALE}, 0.2px 0 0 ${PALE}`)}
      ${onTint("", PALE, "-0.2px 0 0 currentColor, 0.2px 0 0 currentColor")}
      ${onTint('data-expect="contrast:certain"', "#555", "-0.2px 0 0 #555, 0.2px 0 0 #555")}`,
    name: "ignores a hair of shadow that makes the letters bolder (Mintlify docs)",
  },
  {
    html: `${onTint(ASKS, PALE, `-3px 0 0 ${PALE}, 3px 0 0 ${PALE}`)}
      ${onTint(ASKS, PALE, `-0.2px 0 0 ${PALE}, 0.2px 0 0 ${PALE}, 0 1px 2px #fff`)}`,
    name: "keeps echoes of the letters and a glow next to them",
  },
];

describe("contrast of text with a shadow", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each(cases())("$name", async ({ html }) => {
    document.body.innerHTML = `<section>${html}</section>`;

    for (const image of document.images) {
      await image.decode();
    }

    engine = await audit("aa", [contrast]);
    await engine.flushNow();
    await replayIdle();
    await engine.flushNow();

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("reports the ratio of the two colors it names, not the one the shadow could reach at best (cekin.si)", async () => {
    document.body.innerHTML =
      '<p style="margin: 0; padding: 8px; font: 700 12px/22px sans-serif; background: rgb(193, 156, 90); color: rgb(255, 255, 255); text-shadow: rgba(0, 0, 0, 0.25) 0 0 4px">Label</p>';

    engine = await audit("aa", [contrast]);

    const [found] = engine.issues.values();

    expect(found).toMatchObject({
      data: { bg: "rgb(193 156 90)", fg: "rgb(255 255 255)", ratio: 2.57 },
      tier: "certain",
    });
  });

  it("still fails text in the color of its background when the shadow alone is too weak to show it", async () => {
    document.body.innerHTML =
      '<div style="height: 4000px"></div><p style="margin: 0; padding: 20px; font: 16px/24px sans-serif; background: #fff; color: #fff; text-shadow: rgba(0, 0, 0, 0.4) 0 1px 2px">Label</p>';

    engine = await audit("aa", [contrast]);

    expect(tierOf(engine)).toBe("certain");
  });

  it("reads the hidden shadow a component sets around its slot", async () => {
    document.body.innerHTML =
      "<div data-expect='contrast:review'>All episodes</div>";

    document
      .querySelector("div")
      ?.attachShadow({ mode: "open" })
      .setHTMLUnsafe(
        '<p style="margin: 0; padding: 8px; font: 13px/20px sans-serif; background: #fff; color: #777; text-shadow: #000 0 0 0"><slot></slot></p>'
      );

    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });

  it("drops a failure at once when a hidden shadow appears", async () => {
    document.body.innerHTML =
      '<p style="margin: 0; padding: 8px; font: 13px/20px sans-serif; background: #fff; color: #777">All episodes</p>';

    engine = await audit("aa", [contrast]);

    expect(tierOf(engine)).toBe("certain");

    document.querySelector("p")?.style.setProperty("text-shadow", "#000 0 0 0");
    await Promise.resolve();
    await engine.flushNow();

    expect(tierOf(engine)).toBe("review");
  });
});
