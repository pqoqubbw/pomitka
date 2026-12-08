import { afterEach, describe, expect, it } from "vitest";

import { contrast } from "../src/rules/contrast";
import type { Engine } from "../src/watch/engine";
import { audit, mismatches } from "./helpers";

const tinted = (fill: string): string => {
  const canvas = document.createElement("canvas");

  canvas.width = 4;
  canvas.height = 4;

  const paint = canvas.getContext("2d");

  if (paint !== null) {
    paint.fillStyle = fill;
    paint.fillRect(0, 0, 4, 4);
  }

  return `url("${canvas.toDataURL("image/png")}")`;
};

const toc = (z: string): string => `
  <div class="almond-layout" style="position: fixed; inset: 0; overflow: auto">
    <span style="position: fixed; inset: 0; z-index: ${z}; pointer-events: none; background: ${tinted("rgb(220, 237, 255)")} 0 0 / cover"></span>
    <div style="display: flex">
      <main style="flex: 1; background: rgb(255, 255, 255); padding: 24px">
        <div style="display: flex; gap: 48px">
          <div style="width: 300px; height: 1600px"></div>
          <div style="position: sticky; top: 0; z-index: 21; align-self: flex-start; font: 14px/24px sans-serif">
            <nav><ul class="toc"><li class="toc-item"><a href="#add" data-expect="${z === "auto" ? "contrast:review" : ""}" style="color: rgb(112, 117, 119)">1. Add your Resend API Key</a></li></ul></nav>
          </div>
        </div>
      </main>
    </div>
  </div>`;

const header = (opacity: string, verdict: string): string => `
  <style>.header-compact_header-container { opacity: ${opacity} }</style>
  <div style="background: rgb(255, 255, 255)">
    <div class="header_sticky-header" style="position: fixed; top: 0; left: 0; right: 0; z-index: 10001; height: 72px">
      <header style="position: sticky; top: 0; z-index: 10001; display: flex; height: 72px; padding: 0 58px; background: rgba(255, 255, 255, 0.95); backdrop-filter: blur(32px)">
        <div class="header-compact_header-container" style="position: relative; display: flex; justify-content: flex-end; width: 100%; padding: 6px 0 16px">
          <div style="display: flex"><a href="/abbonati" data-expect="${verdict}" style="display: flex; align-items: center; padding: 0 16px; height: 45px; border-radius: 8px; background: rgb(255, 231, 38); color: rgb(0, 0, 0); font: 600 14px sans-serif">Abbonati</a></div>
        </div>
      </header>
    </div>
    <div style="height: 2000px; padding-top: 400px"><div style="width: 100%; height: 600px; background: rgb(17, 17, 17)"></div></div>
  </div>`;

const CASES: readonly { name: string; html: string }[] = [
  {
    html: `
      <div style="background: rgb(17, 17, 17); color: rgb(255, 255, 255); padding: 20px; font: 15px sans-serif">
        <div class="blog-overview_pagination-btns">
          <a href="?page=2" data-expect="contrast:certain" style="color: hsl(none 0% 100% / 0.4)">2</a>
          <a href="?page=3" style="color: hwb(none 100% 0% / 0.9)">3</a>
          <a href="?page=4" data-expect="contrast:certain" style="color: hwb(none 30% 70%)">4</a>
        </div>
      </div>`,
    name: "aikido.dev pagination links with a none hue in hsl() and hwb()",
  },
  {
    html: toc("auto"),
    name: "react.email toc links over a fixed background image that paints above the white main",
  },
  {
    html: toc("-10"),
    name: "react.email toc links over a fixed background image sunk below the white main",
  },
  {
    html: header("0.12", "contrast:certain"),
    name: "ilpost.it compact header frozen early in its fade-in, so its button no longer hides what scrolls under it",
  },
  {
    html: header("1", ""),
    name: "ilpost.it compact header after its fade-in seals what scrolls under it",
  },
];

describe("contrast on weak spots", () => {
  let engine: Engine | null = null;

  afterEach(() => {
    engine?.stop();
    engine = null;
    document.body.replaceChildren();
  });

  it.each(CASES)("$name", async ({ html }) => {
    document.body.innerHTML = `<section>${html}</section>`;
    engine = await audit("aa", [contrast]);

    expect(mismatches(engine, "aa")).toStrictEqual([]);
  });
});
