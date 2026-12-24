import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const PHOTO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#222"/></svg>')}`;

const section = (layer: string, text: string, height = 300): string => `
  <section style="position: relative; width: 400px; height: 260px; background: rgb(255, 255, 255)">
    <div style="position: absolute; inset: 0; overflow: hidden">
      <div style="position: absolute; left: 0; top: 0; width: 100%; height: ${height}px; ${layer}"><img alt="" src="${PHOTO}" style="display: block; width: 100%; height: 100%"></div>
    </div>
    <div style="position: relative; padding: 200px 20px 0; font: 16px/20px Arial">${text}</div>
  </section>`;

const words = (ink: string, want: string): string =>
  `<p style="margin: 0; color: ${ink}" ${want}>Learn more</p>`;

const WHITE = "rgb(255, 255, 255)";
const DARK = "rgb(17, 17, 17)";
const REVIEW = 'data-expect="contrast:review"';
const FAILS = 'data-expect="contrast:certain"';

describe("a photo that a script slides behind a section", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.innerHTML = "";
  });

  it.each([
    [
      "asks about words the photo has not reached yet (gridware.io)",
      section("transform: translate3d(0, -180px, 0)", words(WHITE, REVIEW)),
    ],
    [
      "asks about words that are readable only until the photo comes",
      section("transform: translateY(-180px)", words(DARK, REVIEW)),
    ],
    [
      "asks when the photo is also scaled",
      section("transform: translateY(-230px) scale(1.1)", words(WHITE, REVIEW)),
    ],
    [
      "asks when the translate property moves the photo",
      section("translate: 0 -180px", words(WHITE, REVIEW)),
    ],
    [
      "fails words beside a small photo that a script placed",
      section("transform: translateY(20px)", words(WHITE, FAILS), 80),
    ],
    [
      "fails words on a card above the photo",
      section(
        "transform: translateY(-180px)",
        `<div style="background: rgb(255, 255, 255)">${words("rgb(170, 170, 170)", FAILS)}</div>`
      ),
    ],
  ])("%s", async (_, html) => {
    document.body.innerHTML = html;
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
