import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";
import { settle } from "./settle";

const page = (under: string, box: string, text: string): string => `
  <section style="padding: 20px 20px 20px 80px; background: ${under}">
    <div style="width: 90px; ${box}">
      <p style="width: 260px; margin: 0; font: 13px/20px Arial; white-space: nowrap; ${text.slice(0, text.indexOf("|"))}" ${text.slice(text.indexOf("|") + 1)}>1.799,99 lei recommended price</p>
    </div>
  </section>`;

const FAILS = '|data-expect="contrast:certain"';

const PROVEN =
  '|data-expect="contrast:certain" data-expect-webkit="contrast:review"';

const PAGES: readonly [string, string][] = [
  [
    "fails gray text that leaves a white box on a white page (evomag.ro)",
    page("#fff", "background: #fff", `color: #777${FAILS}`),
  ],
  [
    "passes text that is dark enough on the box and beside it",
    page("#fff", "background: #fff", "color: #767676|"),
  ],
  [
    "passes text that is dark enough on two colors",
    page("#ddd", "background: #fff", "color: #333|"),
  ],
  [
    "fails text that is too pale on the box and beside it",
    page("#eee", "background: #fff", `color: #999${FAILS}`),
  ],
  [
    "fails text when half of it lies on a color that is too close",
    page("#222", "background: #fff", `color: #555${PROVEN}`),
  ],
  [
    "fails text that runs onto the shadow of its box",
    page(
      "#fff",
      "background: #fff; box-shadow: 0 0 60px 20px #000",
      `color: #666${PROVEN}`
    ),
  ],
  [
    "passes text that leaves a box with a shadow on the other side",
    page(
      "#fff",
      "background: #fff; box-shadow: -40px 0 10px #000",
      "color: #666|"
    ),
  ],
  [
    "passes text that scrolls inside a box with a shadow",
    page(
      "#fff",
      "overflow: auto; background: #fff; box-shadow: 0 0 60px 20px #000",
      "color: #666|"
    ),
  ],
  [
    "fails text when half of it lies on a dark gradient",
    page(
      "#fff",
      "background: linear-gradient(#000, #555)",
      `color: #666${PROVEN}`
    ),
  ],
  [
    "fails text with an ellipsis that runs onto the shadow of its box",
    page(
      "#fff",
      "background: #fff; box-shadow: 100px 0 0 0 #000",
      `overflow: hidden; text-overflow: ellipsis; color: #666${PROVEN}`
    ),
  ],
  [
    "fails text that runs onto the shadow of a box without a fill",
    page("#fff", "box-shadow: 100px 0 0 0 #000", `color: #666${PROVEN}`),
  ],
  [
    "passes text that is cut before it reaches the shadow of its box",
    `<section style="padding: 20px 20px 20px 80px; background: #fff"><div style="width: 90px; background: #fff; box-shadow: 0 0 60px 20px #000"><div style="overflow: hidden"><p style="width: 260px; margin: 0; font: 13px/20px Arial; white-space: nowrap; color: #666">1.799,99 lei recommended price</p></div></div></section>`,
  ],
  [
    "passes text that scrolls inside a white box on a dark page",
    page("#222", "overflow: auto; background: #fff", "color: #555|"),
  ],
  [
    "fails text when half of it lies on a dark gradient over a white fill",
    page(
      "#fff",
      "background: linear-gradient(#000, #555) #fff",
      `color: #666${PROVEN}`
    ),
  ],
  [
    "passes dark text that leaves a light glass box on a light page",
    page(
      "#eee",
      "background: rgb(255 255 255 / 0.5); backdrop-filter: blur(6px)",
      'color: #333|data-expect="" data-expect-webkit="contrast:review"'
    ),
  ],
];

describe("text that hangs over the edge of the box it is in", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each(PAGES)("%s", async (_name, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);
    await settle(engine);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
